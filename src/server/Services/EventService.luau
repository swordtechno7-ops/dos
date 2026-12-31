--!strict
-- Runs ocean events. State is published as workspace attributes, so late joiners see it too.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Events = require(Shared.Config.Events)
local Net = require(Shared.Net)
local Regions = require(Shared.Config.Regions)
local Species = require(Shared.Config.Species)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local CreatureService = require(script.Parent.CreatureService)
local DataService = require(script.Parent.DataService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local WorldService = require(script.Parent.WorldService)

type Running = {
	event: any, region: any, center: Vector3, ends: number, goal: number, progress: number,
	species: Species.Species?, helpers: { [Player]: number }, herd: { number }, spawned: number,
}

local EventService = {}
EventService.current = nil :: Running?

local random = Random.new()
local nextAt = 0
local lastEvent, lastRegion = "", ""

local function publish(running: Running?)
	workspace:SetAttribute("EventRegion", running and running.region.id)
	workspace:SetAttribute("EventPosition", running and running.center)
	workspace:SetAttribute("EventEnds", running and workspace:GetServerTimeNow() + running.ends - os.clock())
	workspace:SetAttribute("EventProgress", running and math.min(1, running.progress / running.goal))
	workspace:SetAttribute("EventId", running and running.event.id)
end

-- Open water well away from the station, deep enough for whatever is coming.
local function findCenter(region: any): Vector3?
	for _ = 1, 30 do
		local angle, distance = random:NextNumber(0, math.pi * 2), region.radius * random:NextNumber(0.4, 0.7)
		local x, z = region.x + math.cos(angle) * distance, region.z + math.sin(angle) * distance
		local shallowest = WorldMap.floorDepth(x, z)
		for step = 0, 11 do
			local turn = step / 12 * math.pi * 2
			shallowest = math.min(shallowest, WorldMap.floorDepth(x + math.cos(turn) * Events.Orbit, z + math.sin(turn) * Events.Orbit))
		end
		local point = Vector3.new(x, -shallowest + 36, z)
		if shallowest > 62 and distance > 240 and WorldMap.columnRegion(x, z).id == region.id and WorldMap.insideWorld(point) then
			return point
		end
	end
	return nil
end

-- Regions somebody online can enter, preferring the deeper half of what they have.
local function chooseRegion(): any
	local options: { any } = {}
	for _, player in Players:GetPlayers() do
		local profile = DataService.get(player)
		if profile then
			for _, region in Regions do
				if region.order == 1 or profile.regions[region.id] then
					if region.id ~= lastRegion then
						table.insert(options, region)
					end
				end
			end
		end
	end
	return if #options > 0 then options[random:NextInteger(math.ceil(#options / 2), #options)] else Regions[1]
end

local function herdSpecies(running: Running): (Species.Species?, boolean)
	local id = running.event.id
	if id == "migration" then
		return running.species, false
	end
	local floor = WorldMap.floorDepth(running.center.X, running.center.Z)
	local depth = -running.center.Y
	local night = WorldService.isNight(depth)
	for _ = 1, 6 do
		local rarity = if id == "frenzy" then random:NextInteger(3, 5) else random:NextInteger(1, 3)
		local options = CreatureService.candidates(running.region.id, rarity, depth, floor, night)
		if #options > 0 then
			local species = options[random:NextInteger(1, #options)]
			if not species.hidden then
				return species, id == "bloom"
			end
		end
	end
	return nil, false
end

-- Begins an event. `regionId` is optional. Returns false when no suitable place exists.
function EventService.begin(eventId: string, regionId: string?): boolean
	local event = Events.ById[eventId]
	local region = if regionId then WorldMap.RegionById[regionId] else chooseRegion()
	local center = event and region and findCenter(region)
	if not center then
		return false
	end
	local species: Species.Species? = nil
	if eventId == "migration" then
		local herd: { Species.Species } = {}
		for _, option in Species.ByRegion[region.id] do
			if option.rarity >= 2 and option.rarity <= 4 and option.band ~= "B" and not option.hidden and option.size >= 3 then
				table.insert(herd, option)
			end
		end
		if #herd == 0 then
			return false
		end
		species = herd[random:NextInteger(1, #herd)]
	end
	local divers = 0
	for _, player in Players:GetPlayers() do
		local profile = DataService.get(player)
		if profile and (region.order == 1 or profile.regions[region.id]) then
			divers += 1
		end
	end
	local running: Running = {
		event = event, region = region, center = center, ends = os.clock() + Events.Length, progress = 0,
		goal = math.ceil(event.goal * (1 + Events.GrowthPerDiver * math.max(0, divers - 1))),
		species = species, helpers = {}, herd = {}, spawned = 0,
	}
	EventService.current = running
	lastEvent, lastRegion = eventId, region.id
	publish(running)
	Net.event("Announce"):FireAllClients(event.name .. ": " .. string.format(event.text, region.name), event.color)
	return true
end

local function finish(success: boolean)
	local running = EventService.current
	if not running then
		return
	end
	EventService.current = nil
	nextAt = os.clock() + random:NextNumber(Events.Between[1], Events.Between[2])
	publish(nil)
	if not success then
		Net.event("Announce"):FireAllClients("The " .. running.event.name .. " has moved on.", running.event.color)
		return
	end
	local credits = Events.Reward[running.region.order]
	for player, share in running.helpers do
		-- A token effort is not enough: a tenth of one diver's goal.
		if player.Parent and DataService.get(player) and share >= math.min(running.event.goal * 0.1, 3) then
			ProgressService.reward(player, { type = "event", id = running.event.id, region = running.region.id, credits = credits, xp = math.floor(credits / 2) })
			ProgressService.stat(player, "events", 1)
		end
	end
end

local function help(player: Player, amount: number)
	local running = EventService.current
	if running then
		running.helpers[player] = (running.helpers[player] or 0) + amount
		running.progress += amount
		workspace:SetAttribute("EventProgress", math.min(1, running.progress / running.goal))
		if running.progress >= running.goal then
			finish(true)
		end
	end
end

function EventService.step()
	local running = EventService.current
	if not running then
		if os.clock() >= nextAt and #Players:GetPlayers() > 0 then
			nextAt = os.clock() + 20 -- try again soon if nowhere fits
			local options = {}
			for _, event in Events.List do
				if event.id ~= lastEvent then
					table.insert(options, event.id)
				end
			end
			EventService.begin(options[random:NextInteger(1, #options)])
		end
		return
	end
	if os.clock() > running.ends then
		finish(false)
		return
	end
	local giant = Events.leviathan(running.center, workspace:GetServerTimeNow()).Position
	local audience = false
	for _, player in Players:GetPlayers() do
		local root = PresenceService.root(player)
		if root and DataService.get(player) then
			audience = audience or (root.Position - running.center).Magnitude < 320
			if running.event.id == "leviathan" and (root.Position - giant).Magnitude < Events.WatchRange and root.Position.Y < -2 then
				help(player, 1)
			end
		end
	end
	if EventService.current ~= running or not audience or running.event.herd == 0 then
		return
	end
	-- Keep the herd at full strength while somebody is there to see it.
	for index = #running.herd, 1, -1 do
		if not CreatureService.get(running.herd[index]) then
			table.remove(running.herd, index)
		end
	end
	for _ = #running.herd + 1, math.min(running.event.herd, #running.herd + 4) do
		if running.spawned >= running.event.limit then
			break
		end
		local species, variant = herdSpecies(running)
		if species then
			local x, z = running.center.X + random:NextNumber(-85, 85), running.center.Z + random:NextNumber(-85, 85)
			local floor = WorldMap.floorDepth(x, z)
			local y = math.clamp(running.center.Y + random:NextNumber(-20, 20), -floor + 5, -6)
			local creature = CreatureService.spawn(species.id, Vector3.new(x, y, z), variant)
			table.insert(running.herd, creature.id)
			running.spawned += 1
		end
	end
end

function EventService.start()
	nextAt = os.clock() + Events.First
	Bus.Fired:connect(function(name: string, player: Player, info: any)
		local running = EventService.current
		local root = running and PresenceService.root(player)
		if not running or not root or (root.Position - running.center).Magnitude > Events.Radius then
			return
		end
		local id = running.event.id
		local find = name == "scan" or name == "photo"
		if (id == "migration" and find and running.species and info.id == running.species.id) or (id == "frenzy" and find and info.rarity >= 3) or (id == "bloom" and name == "variant") then
			help(player, 1)
		end
	end)
	Players.PlayerRemoving:Connect(function(player)
		if EventService.current then
			EventService.current.helpers[player] = nil
		end
	end)
	task.spawn(function()
		while true do
			task.wait(1)
			local ok, message = pcall(EventService.step)
			if not ok then
				warn("[ABYSSAL] Ocean event failed: " .. tostring(message))
			end
		end
	end)
end

return EventService
