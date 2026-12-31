--!strict
-- Where every player is and what that means: region, station, oxygen, pressure, charting, landmarks,
-- and a sanity check on movement speed.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)
local Landmarks = require(Shared.Config.Landmarks)
local Stats = require(Shared.Logic.Stats)
local Teams = require(Shared.Config.Teams)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local DataService = require(script.Parent.DataService)
local ProgressService = require(script.Parent.ProgressService)
local SubmarineService = require(script.Parent.SubmarineService)

local TICK = 0.5
local UNCALIBRATED_LIMIT = 110 -- depth anyone may reach above a region they have not unlocked

type Presence = {
	oxygen: number,
	region: string,
	station: string?,
	dry: boolean,
	sprinting: boolean,
	last: Vector3?,
	good: CFrame?,
	strikes: number,
	transit: { from: Vector3, untilTime: number }?, -- a server teleport the client may not have applied yet
	uncalibratedWarned: string?,
}

local PresenceService = {}
local presences: { [Player]: Presence } = {}

-- Returns true if any extra oxygen source covers this position; set by ToolService.
PresenceService.portableAir = function(_position: Vector3): boolean
	return false
end

function PresenceService.root(player: Player): BasePart?
	local character = player.Character
	return character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
end

function PresenceService.get(player: Player): Presence?
	return presences[player]
end

-- Station the player is currently at, with its tier.
function PresenceService.station(player: Player): (string?, number)
	local root = PresenceService.root(player)
	local stationId = root and WorldMap.stationAt(root.Position)
	return stationId, if stationId then WorldMap.StationById[stationId].order else 0
end

-- Moves a character without tripping the movement check. Only the old and new positions are excused,
-- so a teleport never opens a window for a modified client to go somewhere else.
function PresenceService.teleport(player: Player, target: CFrame)
	local presence = presences[player]
	local character = player.Character
	local root = PresenceService.root(player)
	if presence then
		presence.transit = if root then { from = root.Position, untilTime = os.clock() + 3 } else nil
		presence.last = target.Position
		presence.good = target
	end
	if character then
		character:PivotTo(target)
	end
end

function PresenceService.reset(player: Player)
	local profile = DataService.get(player)
	presences[player] = {
		oxygen = if profile then Stats.equipped(profile, "suit").oxygen else 100,
		region = "coral",
		station = nil,
		dry = true,
		sprinting = false,
		last = nil,
		good = nil,
		strikes = 0,
		transit = nil,
	}
end

function PresenceService.nearbyDivers(player: Player, radius: number): number
	local root = PresenceService.root(player)
	local count = 0
	if root then
		for _, other in Players:GetPlayers() do
			local otherRoot = other ~= player and PresenceService.root(other)
			if otherRoot and (otherRoot.Position - root.Position).Magnitude < radius then
				count += 1
			end
		end
	end
	return count
end

-- Members of the player's dive team who are in the water close by. The Team attribute is set by TeamService.
function PresenceService.teammates(player: Player): { Player }
	local team, root = player:GetAttribute("Team"), PresenceService.root(player)
	local found = {}
	if team and root then
		for _, other in Players:GetPlayers() do
			local otherRoot = other ~= player and other:GetAttribute("Team") == team and not other:GetAttribute("Dry") and PresenceService.root(other)
			if otherRoot and (otherRoot.Position - root.Position).Magnitude < Teams.Range then
				table.insert(found, other)
			end
		end
	end
	return found
end

-- XP after the bonus for working near teammates or, failing that, any other diver.
function PresenceService.teamXp(player: Player, xp: number): number
	if #PresenceService.teammates(player) > 0 then
		return math.floor(xp * (1 + Teams.XpBonus) + 0.5)
	elseif PresenceService.nearbyDivers(player, Economy.TeamRadius) > 0 then
		return math.floor(xp * (1 + Economy.TeamXpBonus) + 0.5)
	end
	return xp
end

local function chart(player: Player, profile: any, position: Vector3)
	local key = WorldMap.cellKey(position)
	if not profile.cells[key] and WorldMap.insideWorld(position) then
		PresenceService.chartCell(player, key)
	end
	for _, landmark in Landmarks.List do
		if not profile.landmarks[landmark.id] then
			local region = WorldMap.RegionById[landmark.region]
			local x, z = region.x + landmark.x, region.z + landmark.z
			local dx, dz = position.X - x, position.Z - z
			if dx * dx + dz * dz < Landmarks.Radius * Landmarks.Radius then
				local ground = -WorldMap.floorDepth(x, z)
				if position.Y - ground < 130 then
					profile.landmarks[landmark.id] = os.time()
					DataService.mark(player, "landmarks")
					Bus.fire("landmark", player, { id = landmark.id, region = landmark.region })
					ProgressService.reward(player, { type = "landmark", id = landmark.id, credits = 60 * region.order * region.order, xp = 45 * region.order * region.order })
				end
			end
		end
	end
end

function PresenceService.chartCell(player: Player, key: string)
	local profile = DataService.get(player)
	if profile and not profile.cells[key] then
		profile.cells[key] = true
		DataService.mark(player, "cells")
		Bus.fire("map", player, { key = key })
		ProgressService.reward(player, { type = "map", credits = Economy.MapCellCredits, xp = Economy.MapCellXp })
	end
end

local function checkMovement(player: Player, presence: Presence, root: BasePart, limit: number, dt: number)
	local position = root.Position
	local last = presence.last
	local transit = presence.transit
	if transit and last then
		if os.clock() < transit.untilTime and (position - last).Magnitude > 60 and (position - transit.from).Magnitude < 80 then
			return -- the client has not caught up yet
		end
		presence.transit = nil
	end
	presence.last = position
	if last then
		local moved = (position - last).Magnitude
		local tolerated = limit * dt * 1.7 + 24
		if moved > tolerated then
			-- Small overshoots happen with lag and need repeating; a jump across the map does not.
			presence.strikes += if moved > tolerated + 90 then 4 else 2
			if presence.strikes >= 4 and presence.good then
				PresenceService.teleport(player, presence.good)
				presence.strikes = 0
			end
			return
		end
	end
	presence.strikes = math.max(0, presence.strikes - 1)
	if presence.strikes == 0 then
		presence.good = root.CFrame
	end
end

local function step(player: Player, dt: number)
	local profile = DataService.get(player)
	local root = PresenceService.root(player)
	local humanoid = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	local presence = presences[player]
	if not profile or not root or not humanoid or humanoid.Health <= 0 or not presence then
		return
	end
	local position = root.Position
	local depth = math.max(0, -position.Y)
	local region = WorldMap.regionAt(position)
	local stationId, dry = WorldMap.stationAt(position)
	local craft, driving = SubmarineService.current(player)
	local suit = Stats.equipped(profile, "suit")

	local speed = root.AssemblyLinearVelocity.Magnitude
	-- Falling through air or riding along are both legitimately faster than swimming.
	local allowed = if craft then craft.stats.speed * 1.3 elseif dry or depth < 6 then 90 else suit.swim * 1.45
	if not craft or driving then
		checkMovement(player, presence, root, allowed, dt)
	else
		presence.last, presence.good = nil, nil
	end
	presence.sprinting = not craft and not dry and speed > suit.swim * 1.12

	-- Depth rating: submarine hull if aboard, otherwise the suit; both are capped in regions that have
	-- not been calibrated yet.
	local limit = if craft then craft.stats.depth else suit.depth
	local calibrated = profile.regions[region.id] == true
	if not calibrated then
		limit = math.min(limit, math.max(UNCALIBRATED_LIMIT, region.top))
	end
	local over = if dry then 0 else math.max(0, (depth - limit) / limit)

	local breathing = dry or craft ~= nil or depth < 2 or PresenceService.portableAir(position)
	if breathing then
		presence.oxygen = math.min(suit.oxygen, presence.oxygen + suit.oxygen * (if dry then 0.25 else 0.15) * dt)
	else
		local drain = 1 + math.min(over * 8, 6)
		if presence.sprinting then
			drain *= 1.7
		end
		if (player:GetAttribute("Light") or "off") ~= "off" then
			drain += 0.25 / Stats.equipped(profile, "light").efficiency
		end
		presence.oxygen = math.max(0, presence.oxygen - drain * dt)
	end
	if presence.oxygen <= 0 then
		humanoid:TakeDamage(9 * dt)
	end
	if over > 0.03 then
		humanoid:TakeDamage((4 + over * 60) * dt)
	end

	if not calibrated and depth > UNCALIBRATED_LIMIT * 0.8 and presence.uncalibratedWarned ~= region.id then
		presence.uncalibratedWarned = region.id
		ProgressService.notify(player, "Your equipment is not calibrated for the " .. region.name .. ". Register more species in the previous region or buy a calibration at a station.", "error")
	elseif calibrated then
		presence.uncalibratedWarned = nil
	end

	if stationId and not profile.stations[stationId] and calibrated then
		profile.stations[stationId] = true
		DataService.mark(player, "stations")
		ProgressService.reward(player, { type = "station", id = stationId, xp = 80 * region.order })
	end
	if stationId and dry and calibrated and profile.lastStation ~= stationId then
		profile.lastStation = stationId
		DataService.mark(player, "lastStation")
	end

	if over <= 0.03 and not dry then
		Bus.fire("depth", player, { region = region.id }, depth)
	end
	if not dry then
		chart(player, profile, position)
	end
	profile.stats.playtime += dt

	presence.region, presence.station, presence.dry = region.id, stationId, dry
	player:SetAttribute("Region", region.id)
	player:SetAttribute("Station", stationId)
	player:SetAttribute("Dry", dry)
	player:SetAttribute("Oxygen", math.floor(presence.oxygen + 0.5))
	player:SetAttribute("OxygenMax", math.floor(suit.oxygen + 0.5))
	player:SetAttribute("DepthLimit", math.floor(limit + 0.5))
	player:SetAttribute("Calibrated", calibrated)
end

function PresenceService.start()
	Players.PlayerRemoving:Connect(function(player)
		presences[player] = nil
	end)
	task.spawn(function()
		while true do
			local dt = task.wait(TICK)
			for _, player in Players:GetPlayers() do
				local ok, message = pcall(step, player, dt)
				if not ok then
					warn("[ABYSSAL] Presence step failed: " .. tostring(message))
				end
			end
		end
	end)
end

return PresenceService
