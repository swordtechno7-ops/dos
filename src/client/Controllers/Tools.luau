--!strict
-- Exploration tools, sampling, flashlight modes, sonar contacts and navigation markers.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Landmarks = require(Shared.Config.Landmarks)
local Minerals = require(Shared.Config.Minerals)
local Net = require(Shared.Net)
local Rarity = require(Shared.Config.Rarity)
local Stats = require(Shared.Logic.Stats)
local WorldMap = require(Shared.Logic.WorldMap)
local ClientState = require(script.Parent.ClientState)
local Creatures = require(script.Parent.Creatures)
local Markers = require(script.Parent.Markers)
local Waypoint = require(script.Parent.Waypoint)
local Popups = require(script.Parent.Parent.UI.Popups)
local Sound = require(script.Parent.Sound)

local Tools = {}
Tools.ready = {} :: { [string]: { at: number, length: number } }
Tools.heading = nil :: { position: Vector3, label: string, distance: number }?

local SAMPLE_RANGE = 16
local MODES = { "off", "flood", "focus", "observe", "uv" }
local MODE_NAMES = { off = "Light off", flood = "Flood light", focus = "Focused beam", observe = "Observation light: wildlife stays calm", uv = "Ultraviolet: reveals hidden species" }
local elapsed = 0

function Tools.use(slot: number)
	local toolId = ClientState.profile.equipped.tools[slot]
	if not toolId or toolId == "" then
		Popups.toast("Tool slot " .. slot .. " is empty. Equip a tool in your inventory.")
		return
	end
	if toolId == "tool_kit" then
		Tools.sample()
		return
	end
	local ok, result = Net.call("UseTool", toolId)
	if ok then
		Tools.ready[toolId] = { at = os.clock() + result.cooldown, length = result.cooldown }
		Popups.toast(result.text)
		Sound.play(if toolId == "tool_sonar" then "sonar" else "tool")
	else
		Popups.toast(result)
	end
end

-- Nearest animal that could be sampled right now.
function Tools.sampleTarget(): Creatures.Entry?
	local root = ClientState.root()
	local best: Creatures.Entry?, bestDistance = nil, math.huge
	if root and ClientState.hasTool("tool_kit") then
		for _, entry in Creatures.entries do
			local record = ClientState.profile.species[entry.species.id]
			local distance = (entry.position - root.Position).Magnitude - entry.species.size * 0.5
			if entry.built and record and record.scans > 0 and distance < math.min(SAMPLE_RANGE, bestDistance) then
				best, bestDistance = entry, distance
			end
		end
	end
	return best
end

function Tools.sample()
	if not ClientState.hasTool("tool_kit") then
		Popups.toast("Equip a Specimen Collection Kit to take samples.")
		return
	end
	local target = Tools.sampleTarget()
	if not target then
		Popups.toast("Get close to a species you have already scanned.")
		return
	end
	local ok, message = Net.call("CollectSample", target.record.id)
	if not ok then
		Popups.result(false, message)
	end
end

function Tools.cycleLight()
	local _, features = ClientState.equipped("light")
	local index = table.find(MODES, ClientState.attribute("Light", "off")) or 1
	repeat
		index = index % #MODES + 1
	until index <= 2 or features[MODES[index]]
	local mode = MODES[index]
	if Net.call("SetLight", mode) then
		Sound.play("light")
		if index > 2 then
			Popups.toast(MODE_NAMES[mode])
		end
	end
end

local KINDS = {
	mineral = { "Mineral", "FFD166" }, landmark = { "Unknown location", "F2CF7C" }, relic = { "Relic", "FF9F5A" },
} :: { [string]: { string } }

local function contacts(kind: string, list: { any }, duration: number)
	local keep: { [string]: boolean } = {}
	for index, contact in list do
		if index > 40 then
			break
		end
		-- Several deposits share a mineral id, so everything but creatures is keyed by place.
		local place: Vector3 = contact.position
		local key = kind .. contact.kind .. (if contact.kind == "creature" then tostring(contact.id) else string.format("%d_%d", place.X, place.Z))
		keep[key] = true
		local look = KINDS[contact.kind]
		local text: string? = if look then look[1] elseif contact.new then "New species" else nil
		local tint: string = if look then look[2] elseif contact.new then Rarity[contact.rarity].color else "7FA7BA"
		Markers.set(key, {
			position = function(): Vector3?
				local entry = if contact.kind == "creature" then Creatures.entries[contact.id] else nil
				return if entry then entry.position else contact.position
			end,
			text = text,
			color = Color3.fromHex(tint),
			size = if contact.new or look then 12 else 7,
			untilTime = os.clock() + duration,
			distance = text ~= nil,
		})
	end
	Markers.prune(kind, keep)
end

local function geology(root: BasePart)
	local keep: { [string]: boolean } = {}
	local world = workspace:FindFirstChild("World")
	local deposits = world and world:FindFirstChild("Deposits")
	if deposits and ClientState.hasTool("tool_geo") then
		local range = Stats.item(ClientState.profile, "tool_geo").range
		for _, model in deposits:GetChildren() do
			local mineral = Minerals.ById[(model:GetAttribute("Mineral") or "") :: string]
			local position = (model :: Model):GetPivot().Position
			if mineral and (position - root.Position).Magnitude < range then
				local key = "geo" .. string.format("%d_%d", position.X, position.Z)
				keep[key] = true
				Markers.set(key, { position = position + Vector3.new(0, 3, 0), text = mineral.name, color = Color3.fromHex(mineral.color), size = 9 })
			end
		end
	end
	Markers.prune("geo", keep)
end

local function navigation(root: BasePart)
	local heading = nil
	if Waypoint.position then
		heading = { position = Waypoint.position, label = Waypoint.label or "Waypoint", distance = 0 }
		Markers.set("waypoint", { position = function()
			return Waypoint.position
		end, text = Waypoint.label, color = Color3.fromHex("FF4DC4"), size = 14 })
	else
		Markers.clear("waypoint")
	end
	local keep: { [string]: boolean } = {}
	local nearest, nearestDistance = nil :: string?, math.huge
	for id in WorldMap.StationById do
		local distance = (WorldMap.stationPosition(id) - root.Position).Magnitude
		if distance < nearestDistance then
			nearest, nearestDistance = id, distance
		end
	end
	if ClientState.hasTool("tool_nav") then
		if nearest and nearestDistance > 100 then
			local station = WorldMap.StationById[nearest]
			keep.navstation = true
			Markers.set("navstation", { position = WorldMap.stationPosition(nearest) + Vector3.new(0, 45, 0), text = station.name, color = Color3.fromHex("6CF0C2"), size = 12 })
			heading = heading or { position = WorldMap.stationPosition(nearest), label = station.name, distance = 0 }
		end
		for _, landmark in Landmarks.List do
			if not ClientState.profile.landmarks[landmark.id] then
				local region = WorldMap.RegionById[landmark.region]
				local x, z = region.x + landmark.x, region.z + landmark.z
				local position = Vector3.new(x, -WorldMap.floorDepth(x, z) + 14, z)
				if (position - root.Position).Magnitude < 420 then
					keep["nav" .. landmark.id] = true
					Markers.set("nav" .. landmark.id, { position = position, text = "Unknown location", color = Color3.fromHex("F2CF7C"), size = 10 })
				end
			end
		end
	elseif nearest and nearestDistance > (if nearest == "harbour" then 300 else 100) and nearestDistance < 480 then
		-- Station beacons are visible to everyone from close by.
		keep.navstation = true
		Markers.set("navstation", { position = WorldMap.stationPosition(nearest) + Vector3.new(0, 45, 0), text = WorldMap.StationById[nearest].name, color = Color3.fromHex("6CF0C2"), size = 12 })
	end
	Markers.prune("nav", keep)
	if heading then
		heading.distance = (heading.position - root.Position).Magnitude
	end
	Tools.heading = heading
end

-- Relics are one per player, so hide the ones already recovered.
local function hideRelics()
	local world = workspace:FindFirstChild("World")
	local relics = world and world:FindFirstChild("Relics")
	if relics then
		for _, model in relics:GetChildren() do
			if ClientState.profile.relics[model:GetAttribute("Relic") or ""] then
				model:Destroy()
			end
		end
	end
end

function Tools.update(dt: number)
	elapsed += dt
	local root = ClientState.root()
	if elapsed < 0.5 or not root then
		return
	end
	elapsed = 0
	geology(root)
	navigation(root)
	hideRelics()
end

function Tools.start()
	Net.event("Contacts").OnClientEvent:Connect(function(kind: string, list: { any }, duration: number)
		contacts(kind, list, duration)
	end)
end

return Tools
