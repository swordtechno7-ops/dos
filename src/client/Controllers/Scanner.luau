--!strict
-- Picks a scan target, runs scans and shows what advanced scanners detect.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Rarity = require(Shared.Config.Rarity)
local ClientState = require(script.Parent.ClientState)
local Creatures = require(script.Parent.Creatures)
local Markers = require(script.Parent.Markers)
local Movement = require(script.Parent.Movement)
local Popups = require(script.Parent.Parent.UI.Popups)
local Sound = require(script.Parent.Sound)

local Scanner = {}
Scanner.target = nil :: Creatures.Entry?
Scanner.inRange = false
Scanner.active = nil :: { entry: Creatures.Entry, started: number, duration: number }?

local elapsed, sweep = 0, 0
local starting = false

local function range(): number
	local stats = ClientState.equipped("scanner")
	local craft = Movement.submarine
	if craft and craft.PrimaryPart then
		return stats.range * (1 + (craft:GetAttribute("scan") :: number)) + craft.PrimaryPart.Size.Z * 0.5
	end
	return stats.range
end

function Scanner.known(entry: Creatures.Entry): boolean
	local record = ClientState.profile.species[entry.species.id]
	return record ~= nil and record.scans > 0
end

-- Best candidate: close to the middle of the view, then close to the diver.
local function pick(): (Creatures.Entry?, boolean)
	local root = ClientState.root()
	if not root then
		return nil, false
	end
	local camera = workspace.CurrentCamera.CFrame
	local reach = range()
	local best: Creatures.Entry?, bestScore, bestInRange = nil, math.huge, false
	for _, entry in Creatures.entries do
		if entry.built and not entry.scanned then
			local offset = entry.position - camera.Position
			local facing = if offset.Magnitude > 0.1 then camera.LookVector:Dot(offset.Unit) else 1
			local distance = (entry.position - root.Position).Magnitude - entry.species.size * 0.5
			local near = distance <= reach
			if facing > 0.55 and distance < reach * 2.2 then
				local score = (1 - facing) * 3 + distance / reach * 0.6 + (if near then 0 else 2) - (if Scanner.known(entry) then 0 else 0.25)
				if score < bestScore then
					best, bestScore, bestInRange = entry, score, near
				end
			end
		end
	end
	return best, bestInRange
end

-- Professional scanners mark undiscovered and rare animals further out.
local function detect()
	local stats, features = ClientState.equipped("scanner")
	local root = ClientState.root()
	local keep: { [string]: boolean } = {}
	if root and stats.detect > 0 then
		for id, entry in Creatures.entries do
			local fresh = features.undiscovered and not Scanner.known(entry)
			local rare = entry.species.rarity >= 3
			if (fresh or rare) and not entry.scanned and Creatures.visible(entry) and (entry.position - root.Position).Magnitude < stats.detect then
				local key = "detect" .. id
				keep[key] = true
				Markers.set(key, {
					position = function()
						return entry.position
					end,
					text = if fresh then "Undiscovered" else Rarity[entry.species.rarity].name,
					color = Color3.fromHex(Rarity[entry.species.rarity].color),
					size = 9,
				})
			end
		end
	end
	-- Prismatic variants shimmer from a distance; everyone can spot them.
	if root then
		for id, entry in Creatures.entries do
			if entry.record.variant and entry.built and not entry.scanned and (entry.position - root.Position).Magnitude < 130 then
				keep["detect" .. id] = true
				Markers.set("detect" .. id, {
					position = function()
						return entry.position
					end,
					text = "Prismatic",
					color = Color3.fromHex("FFB3F5"),
					size = 14,
				})
			end
		end
	end
	Markers.prune("detect", keep)

	local anomaly = workspace:GetAttribute("Anomaly") :: Vector3?
	if anomaly and features.anomaly then
		Markers.set("anomaly", { position = anomaly, text = "Anomaly", color = Color3.fromHex("E27BFF"), size = 16 })
	else
		Markers.clear("anomaly")
	end
end

function Scanner.toggle()
	if starting then
		return
	end
	if Scanner.active then
		Scanner.active = nil
		Net.call("CancelScan")
		return
	end
	local target = Scanner.target
	if not target then
		Popups.toast("Point your view at a creature to scan it.")
		return
	elseif not Scanner.inRange then
		Popups.toast("Move closer to scan.")
		return
	end
	starting = true
	local ok, result = Net.call("StartScan", target.record.id)
	starting = false
	if ok then
		Scanner.active = { entry = target, started = os.clock(), duration = result.duration }
		Sound.play("scan")
	else
		if result == "You have already scanned this individual." then
			target.scanned = true
		end
		Popups.result(false, result)
	end
end

function Scanner.progress(): number
	local active = Scanner.active
	return if active then math.clamp((os.clock() - active.started) / active.duration, 0, 1) else 0
end

function Scanner.update(dt: number)
	elapsed += dt
	sweep += dt
	if elapsed > 0.1 then
		elapsed = 0
		if Scanner.active then
			Scanner.target, Scanner.inRange = Scanner.active.entry, true
		else
			Scanner.target, Scanner.inRange = pick()
		end
	end
	if sweep > 0.75 then
		sweep = 0
		detect()
	end
end

function Scanner.start()
	Net.event("Scan").OnClientEvent:Connect(function(status: string, info: any)
		Scanner.active = nil
		if status == "complete" then
			local entry = Creatures.entries[info.creature]
			if entry then
				entry.scanned = true
			end
			Sound.play("success")
		else
			Popups.result(false, info)
		end
	end)
end

return Scanner
