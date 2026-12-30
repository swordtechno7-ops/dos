--!strict
-- Session-locked saves.
--  * Only one server may own a profile. The lock is taken and checked inside UpdateAsync, so two
--    servers cannot both write (this is what prevents item and currency duplication).
--  * A profile that fails to load is never replaced with a blank one: the player is asked to rejoin.
--  * Autosave refreshes the lock; leaving and shutdown release it.
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage.Abyssal
local Net = require(Shared.Net)
local Signal = require(Shared.Signal)
local Util = require(Shared.Util)
local ProfileTemplate = require(script.Parent.Parent.ProfileTemplate)

local STORE_NAME = "AbyssalProfiles_v1"
local AUTOSAVE = 120
local LOCK_TIMEOUT = 420 -- a lock older than this belongs to a crashed server
local LOCK_RETRIES = 8
local LOCK_RETRY_DELAY = 5
local WRITE_RETRIES = 4

type Session = { data: any, saving: boolean, closed: boolean, dirty: { [string]: boolean }, savedAt: number }

local DataService = {}
DataService.Loaded = Signal.new() -- (player, profile)
DataService.Leaving = Signal.new() -- (player, profile), fired before the final save

local serverId = if game.JobId ~= "" then game.JobId else HttpService:GenerateGUID(false)
local sessions: { [Player]: Session } = {}
local store: any = nil
local closing = false

-- In-memory stand-in for Studio places without API access. Never used in a live server.
local function memoryStore(): any
	local values: { [string]: any } = {}
	return {
		UpdateAsync = function(_: any, key: string, transform: (any) -> any): any
			local result = transform(Util.deepCopy(values[key]))
			if result ~= nil then
				values[key] = Util.deepCopy(result)
			end
			return result
		end,
	}
end

local function openStore()
	local ok, result = pcall(function()
		local opened = DataStoreService:GetDataStore(STORE_NAME)
		if RunService:IsStudio() then
			opened:GetAsync("connection_test")
		end
		return opened
	end)
	if ok then
		store = result
	elseif RunService:IsStudio() then
		warn("[ABYSSAL] DataStores are unavailable in this Studio session; progress will not be saved. (" .. tostring(result) .. ")")
		store = memoryStore()
	else
		error("[ABYSSAL] Could not open the DataStore: " .. tostring(result))
	end
end

local function update(key: string, transform: (any) -> any, retries: number): (boolean, any)
	local lastError
	for attempt = 1, retries do
		local ok, result = pcall(function()
			return store:UpdateAsync(key, transform)
		end)
		if ok then
			return true, result
		end
		lastError = result
		if attempt < retries then
			task.wait(if closing then 1 else 2 ^ attempt)
		end
	end
	warn("[ABYSSAL] DataStore write failed for " .. key .. ": " .. tostring(lastError))
	return false, lastError
end

local function keyFor(player: Player): string
	return "player_" .. player.UserId
end

local function prepare(data: any): any
	data = data or {}
	local version = data.version or ProfileTemplate.Version
	while version < ProfileTemplate.Version do
		local migrate = ProfileTemplate.Migrations[version]
		if migrate then
			migrate(data)
		end
		version += 1
	end
	Util.reconcile(data, ProfileTemplate.Default)
	data.version = ProfileTemplate.Version
	return data
end

local function load(player: Player)
	local key = keyFor(player)
	for attempt = 1, LOCK_RETRIES do
		local lockedElsewhere = false
		local ok, payload = update(key, function(old: any): any
			lockedElsewhere = false
			old = old or {}
			local lock = old.lock
			if lock and lock.server ~= serverId and os.time() - lock.time < LOCK_TIMEOUT then
				lockedElsewhere = true
				return nil -- cancels the write
			end
			old.lock = { server = serverId, time = os.time() }
			return old
		end, WRITE_RETRIES)

		if not player:IsDescendantOf(Players) then
			-- Left while loading: release the lock we may have just taken.
			if ok and not lockedElsewhere then
				update(key, function(old: any): any
					if old and old.lock and old.lock.server == serverId then
						old.lock = nil
						return old
					end
					return nil
				end, WRITE_RETRIES)
			end
			return
		end
		if ok and not lockedElsewhere then
			local data = prepare(payload.data)
			sessions[player] = { data = data, saving = false, closed = false, dirty = {}, savedAt = os.clock() }
			DataService.Loaded:fire(player, data)
			return
		end
		if not ok then
			break
		end
		if attempt < LOCK_RETRIES then
			task.wait(LOCK_RETRY_DELAY)
		end
	end
	player:Kick("ABYSSAL could not load your save safely, so it was left untouched. Please rejoin in a minute.")
end

-- Writes the profile. With `release` the session lock is dropped. Returns true once stored.
local function save(player: Player, release: boolean): boolean
	local session = sessions[player]
	if not session or session.closed then
		return false
	end
	-- One write at a time per profile, so a purchase save never races an autosave.
	while session.saving do
		task.wait(0.1)
	end
	if session.closed then
		return false
	end
	session.saving = true
	if release then
		session.closed = true
	end
	local snapshot = Util.deepCopy(session.data)
	local lostLock = false
	local ok = update(keyFor(player), function(old: any): any
		if old and old.lock and old.lock.server ~= serverId then
			lostLock = true
			return nil
		end
		local payload = old or {}
		payload.data = snapshot
		payload.lock = if release then nil else { server = serverId, time = os.time() }
		return payload
	end, WRITE_RETRIES)
	session.saving = false
	if ok and lostLock then
		session.closed = true
		player:Kick("Your save was opened on another server. Please rejoin.")
		return false
	end
	if ok then
		session.savedAt = os.clock()
	end
	return ok
end

function DataService.get(player: Player): any
	local session = sessions[player]
	return session and not session.closed and session.data or nil
end

-- Waits for a profile; returns nil if the player leaves first or the wait times out.
function DataService.wait(player: Player, timeout: number): any
	local deadline = os.clock() + timeout
	while not DataService.get(player) and os.clock() < deadline and player:IsDescendantOf(Players) do
		task.wait(0.2)
	end
	return DataService.get(player)
end

-- Saves immediately and reports whether the write was confirmed. Yields.
function DataService.saveNow(player: Player): boolean
	return save(player, false)
end

-- Queues parts of the profile to be sent to the owning client on the next frame.
function DataService.mark(player: Player, ...: string)
	local session = sessions[player]
	if session then
		for _, key in { ... } do
			session.dirty[key] = true
		end
	end
end

-- What the client may see: everything except purchase receipts.
function DataService.view(player: Player): any
	local profile = DataService.get(player)
	if not profile then
		return nil
	end
	local view = table.clone(profile)
	view.receipts = nil
	return view
end

local function flush()
	for player, session in sessions do
		if next(session.dirty) and not session.closed then
			local slices = {}
			for key in session.dirty do
				slices[key] = session.data[key]
			end
			session.dirty = {}
			Net.event("State"):FireClient(player, slices)
		end
	end
end

local function leave(player: Player)
	local session = sessions[player]
	if session then
		DataService.Leaving:fire(player, session.data)
		save(player, true)
		sessions[player] = nil
	end
end

function DataService.start()
	openStore()
	Players.PlayerAdded:Connect(load)
	for _, player in Players:GetPlayers() do
		task.spawn(load, player)
	end
	Players.PlayerRemoving:Connect(leave)
	RunService.Heartbeat:Connect(flush)

	task.spawn(function()
		while true do
			task.wait(5)
			for player, session in sessions do
				if not session.closed and not session.saving and os.clock() - session.savedAt > AUTOSAVE then
					session.savedAt = os.clock() -- avoid re-queueing while this one runs
					task.spawn(save, player, false)
				end
			end
		end
	end)

	game:BindToClose(function()
		closing = true
		local pending = 0
		for player in sessions do
			pending += 1
			task.spawn(function()
				pcall(leave, player)
				pending -= 1
			end)
		end
		local deadline = os.clock() + 25
		while pending > 0 and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

return DataService
