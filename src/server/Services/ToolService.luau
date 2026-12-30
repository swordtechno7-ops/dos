--!strict
-- Exploration tools: sonar, drone, tripod and the portable research station.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Equipment = require(Shared.Config.Equipment)
local Landmarks = require(Shared.Config.Landmarks)
local Make = require(Shared.Build.Make)
local Net = require(Shared.Net)
local Relics = require(Shared.Config.Relics)
local Species = require(Shared.Config.Species)
local Stats = require(Shared.Logic.Stats)
local WorldMap = require(Shared.Logic.WorldMap)
local CreatureService = require(script.Parent.CreatureService)
local DataService = require(script.Parent.DataService)
local PresenceService = require(script.Parent.PresenceService)
local Requests = require(script.Parent.Requests)
local SubmarineService = require(script.Parent.SubmarineService)
local WorldService = require(script.Parent.WorldService)

type Deployed = { model: Model, position: Vector3, untilTime: number, radius: number }

local ToolService = {}
local cooldowns: { [Player]: { [string]: number } } = {}
local tripods: { [Player]: Deployed } = {}
local portables: { [Player]: Deployed } = {}
local folder: Folder

local function active(set: { [Player]: Deployed }, position: Vector3): boolean
	for _, deployed in set do
		if (deployed.position - position).Magnitude < deployed.radius then
			return true
		end
	end
	return false
end

function ToolService.nearPortable(position: Vector3): boolean
	return active(portables, position)
end

function ToolService.tripodBonus(position: Vector3): number
	return if active(tripods, position) then Equipment.ById.tool_tripod.stats.bonus else 0
end

local function retire(set: { [Player]: Deployed }, player: Player)
	local deployed = set[player]
	if deployed then
		set[player] = nil
		deployed.model:Destroy()
	end
end

local function deploy(set: { [Player]: Deployed }, player: Player, model: Model, position: Vector3, radius: number, duration: number)
	retire(set, player)
	model.Parent = folder
	local deployed = { model = model, position = position, untilTime = os.clock() + duration, radius = radius }
	set[player] = deployed
	task.delay(duration, function()
		if set[player] == deployed then
			retire(set, player)
		end
	end)
end

-- Everything detectable around a point: { kind, label, position, colour, extra }.
function ToolService.contacts(profile: any, center: Vector3, range: number): { any }
	local list = {}
	local _, features = Stats.equipped(profile, "scanner")
	for id, creature in CreatureService.all() do
		local position = CreatureService.position(creature)
		local species = Species.ById[creature.species]
		if (position - center).Magnitude < range and (not species.hidden or features.hidden) then
			local found = profile.species[species.id] ~= nil
			table.insert(list, { kind = "creature", id = id, position = position, new = not found, rarity = species.rarity })
		end
	end
	for _, deposit in WorldService.Deposits do
		if (deposit.position - center).Magnitude < range then
			table.insert(list, { kind = "mineral", id = deposit.id, position = deposit.position })
		end
	end
	for _, landmark in Landmarks.List do
		if not profile.landmarks[landmark.id] then
			local region = WorldMap.RegionById[landmark.region]
			local x, z = region.x + landmark.x, region.z + landmark.z
			local position = Vector3.new(x, -WorldMap.floorDepth(x, z) + 10, z)
			if (position - center).Magnitude < range * 1.6 then
				table.insert(list, { kind = "landmark", id = landmark.id, position = position })
			end
		end
	end
	for _, relic in Relics.List do
		if not profile.relics[relic.id] then
			local region = WorldMap.RegionById[relic.region]
			local x, z = region.x + relic.x, region.z + relic.z
			local position = Vector3.new(x, -WorldMap.floorDepth(x, z) + 3, z)
			if (position - center).Magnitude < range then
				table.insert(list, { kind = "relic", id = relic.id, position = position })
			end
		end
	end
	return list
end

local handlers: { [string]: (Player, any, BasePart, any) -> (boolean, any) } = {}

function handlers.tool_sonar(player, profile, root, stats)
	local craft = SubmarineService.current(player)
	local range = math.max(stats.range, if craft then craft.stats.sonar else 0)
	Net.event("Contacts"):FireClient(player, "sonar", ToolService.contacts(profile, root.Position, range), 9, range)
	return true, "Sonar ping sent."
end

function handlers.tool_tripod(player, _profile, root, stats)
	local position = root.Position - Vector3.new(0, 2, 0)
	local model = Instance.new("Model")
	model.Name = "Tripod"
	for i = 0, 2 do
		local angle = i / 3 * math.pi * 2
		Make.beam(position + Vector3.new(math.cos(angle) * 1.6, -2.4, math.sin(angle) * 1.6), position + Vector3.new(0, 1.4, 0), 0.18, { color = Make.color("2B2F36"), material = Enum.Material.Metal, parent = model })
	end
	Make.part({ size = Vector3.new(0.9, 0.7, 0.9), cf = CFrame.new(position + Vector3.new(0, 1.7, 0)), color = Make.color("F2B632"), parent = model })
	deploy(tripods, player, model, position, stats.radius, stats.duration)
	return true, "Tripod deployed. Photographs taken beside it are steadier."
end

function handlers.tool_station(player, _profile, root, stats)
	local position = root.Position + root.CFrame.LookVector * 5
	local model = Instance.new("Model")
	model.Name = "PortableStation"
	local at = CFrame.new(position)
	Make.part({ shape = "cylinder", size = Vector3.new(0.8, 6, 6), cf = at * CFrame.new(0, -2.5, 0) * CFrame.Angles(0, 0, math.pi / 2), color = Make.color("26323D"), material = Enum.Material.Metal, parent = model })
	Make.part({ size = Vector3.new(2.4, 4, 2.4), cf = at, color = Make.color("E9EEF2"), parent = model })
	local screen = Make.part({ size = Vector3.new(2, 1.4, 0.2), cf = at * CFrame.new(0, 0.7, 1.2), color = Make.color("5FD38D"), material = Enum.Material.Neon, parent = model })
	Make.part({ shape = "ball", size = Vector3.one * stats.radius * 2, cf = at, color = Make.color("9FE7FF"), material = Enum.Material.ForceField, transparency = 0.6, parent = model })
	local light = Instance.new("PointLight")
	light.Range, light.Brightness, light.Color = 40, 1.6, Make.color("BFF5DA")
	light.Parent = screen
	deploy(portables, player, model, position, stats.radius, stats.duration)
	return true, "Portable station online. Open your research menu nearby to sell."
end

function handlers.tool_drone(player, profile, root, stats)
	local model = Instance.new("Model")
	model.Name = "Drone"
	local start = root.CFrame * CFrame.new(0, 4, -8)
	local body = Make.part({ shape = "ball", size = Vector3.new(3, 1.4, 3), cf = start, color = Make.color("F2B632"), parent = model })
	for i = 0, 3 do
		local angle = i / 4 * math.pi * 2 + math.pi / 4
		Make.part({ shape = "cylinder", size = Vector3.new(0.5, 1.4, 1.4), cf = start * CFrame.new(math.cos(angle) * 1.9, 0, math.sin(angle) * 1.9) * CFrame.Angles(0, 0, math.pi / 2), color = Make.color("26323D"), parent = model })
	end
	local lamp = Instance.new("PointLight")
	lamp.Range, lamp.Brightness = 40, 2
	lamp.Parent = body
	model.PrimaryPart = body
	model.Parent = folder
	task.spawn(function()
		local deadline = os.clock() + stats.duration
		local center = start.Position
		while os.clock() < deadline and player:IsDescendantOf(Players) do
			if DataService.get(player) ~= profile then
				break
			end
			Net.event("Contacts"):FireClient(player, "drone", ToolService.contacts(profile, center, stats.range), 5.5, stats.range)
			for step = 1, 25 do
				local angle = (os.clock() + step) * 0.35
				local x, z = center.X + math.cos(angle) * 60, center.Z + math.sin(angle) * 60
				local y = math.max(center.Y + 10, -WorldMap.floorDepth(x, z) + 14)
				model:PivotTo(CFrame.lookAt(Vector3.new(x, y, z), Vector3.new(center.X, y, center.Z)))
				PresenceService.chartCell(player, WorldMap.cellKey(Vector3.new(center.X + math.cos(angle) * stats.range, 0, center.Z + math.sin(angle) * stats.range)))
				task.wait(0.2)
			end
		end
		model:Destroy()
	end)
	return true, "Drone launched. It reports for " .. math.floor(stats.duration) .. " seconds."
end

function ToolService.start()
	folder = Instance.new("Folder")
	folder.Name = "Deployed"
	folder.Parent = workspace
	PresenceService.portableAir = ToolService.nearPortable

	Requests.bind("UseTool", function(player, profile, toolId)
		local item = Equipment.ById[toolId]
		local handler = handlers[toolId]
		local root = PresenceService.root(player)
		if not item or not handler or not root then
			return false, "That tool works automatically while equipped."
		end
		if not Stats.hasTool(profile, toolId) then
			return false, "Equip the " .. item.name .. " first."
		end
		local stats = Stats.item(profile, toolId)
		local timers = cooldowns[player] or {}
		cooldowns[player] = timers
		local remaining = (timers[toolId] or 0) - os.clock()
		if remaining > 0 then
			return false, item.name .. " is ready in " .. math.ceil(remaining) .. " s."
		end
		timers[toolId] = os.clock() + (stats.cooldown or 3)
		local ok, message = handler(player, profile, root, stats)
		return ok, { text = message, cooldown = stats.cooldown or 3 }
	end)

	Requests.bind("SetLight", function(player, profile, mode)
		local _, features = Stats.equipped(profile, "light")
		if mode ~= "off" and mode ~= "flood" and not features[mode] then
			return false, "Your light does not have that mode."
		end
		player:SetAttribute("Light", mode)
		return true
	end)

	Players.PlayerRemoving:Connect(function(player)
		cooldowns[player] = nil
		retire(tripods, player)
		retire(portables, player)
	end)
end

return ToolService
