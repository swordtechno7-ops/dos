--!strict
-- Spawns creatures around players and tells nearby clients about them. Only spawn records are sent;
-- movement is computed on both sides by Logic/CreatureMotion.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local CreatureMotion = require(Shared.Logic.CreatureMotion)
local Economy = require(Shared.Config.Economy)
local Net = require(Shared.Net)
local Rarity = require(Shared.Config.Rarity)
local Regions = require(Shared.Config.Regions)
local Species = require(Shared.Config.Species)
local Stats = require(Shared.Logic.Stats)
local Util = require(Shared.Util)
local WorldMap = require(Shared.Logic.WorldMap)
local DataService = require(script.Parent.DataService)
local PresenceService = require(script.Parent.PresenceService)
local WorldService = require(script.Parent.WorldService)

export type Creature = CreatureMotion.Record & {
	born: number,
	life: number,
	scanned: { [number]: boolean },
	photographed: { [number]: number },
	sampled: boolean,
}

local TARGET_NEAR = 24 -- creatures kept around each player
local COUNT_RADIUS = 210
local SPAWN_MIN, SPAWN_MAX = 60, 180
local SEND_RADIUS, FORGET_RADIUS = 330, 400
local WORLD_CAP = 600
local ANOMALY_INTERVAL, ANOMALY_LENGTH, ANOMALY_RADIUS, ANOMALY_BOOST = 420, 300, 170, 6

local CreatureService = {}
local creatures: { [number]: Creature } = {}
local known: { [Player]: { [number]: boolean } } = {}
local random = Random.new()
local nextId = 0
local anomaly: { position: Vector3, untilTime: number }? = nil

function CreatureService.now(): number
	return workspace:GetServerTimeNow()
end

function CreatureService.get(id: number): Creature?
	return creatures[id]
end

function CreatureService.all(): { [number]: Creature }
	return creatures
end

function CreatureService.position(creature: Creature): Vector3
	return CreatureMotion.position(creature, CreatureService.now())
end

function CreatureService.isKnown(player: Player, id: number): boolean
	return known[player] ~= nil and known[player][id] == true
end

-- Spawn odds. Exposed for the balance tests.
function CreatureService.rarityWeights(regionRare: number, boost: number): { any }
	local weights = {}
	for order, info in Rarity do
		local multiplier = if order >= 3 then regionRare * boost elseif order == 2 then math.sqrt(regionRare) else 1
		table.insert(weights, { weight = info.weight * multiplier, order = order })
	end
	return weights
end

-- Species of one rarity that can live at this point right now.
function CreatureService.candidates(regionId: string, rarity: number, depth: number, floor: number, night: boolean): { Species.Species }
	local result = {}
	for _, species in Species.ByRegion[regionId] do
		if species.rarity == rarity and (species.time == "any" or (species.time == "night") == night) then
			if species.band == "B" then
				-- Seabed species need the seabed to be within reach.
				if floor - depth < 95 then
					table.insert(result, species)
				end
			elseif depth >= species.depth[1] - 12 and depth <= species.depth[2] + 12 then
				table.insert(result, species)
			end
		end
	end
	return result
end

function CreatureService.spawn(speciesId: string, home: Vector3, variant: boolean?): Creature
	nextId += 1
	local creature: Creature = {
		id = nextId,
		species = speciesId,
		home = home,
		seed = random:NextNumber(0, 100),
		flee = nil,
		variant = variant == true,
		born = os.clock(),
		life = random:NextNumber(300, 540),
		scanned = {},
		photographed = {},
		sampled = false,
	}
	creatures[creature.id] = creature
	return creature
end

local function trySpawnNear(center: Vector3)
	local angle, distance = random:NextNumber(0, math.pi * 2), random:NextNumber(SPAWN_MIN, SPAWN_MAX)
	local x, z = center.X + math.cos(angle) * distance, center.Z + math.sin(angle) * distance
	local floor = WorldMap.floorDepth(x, z)
	if floor < 26 then
		return -- too shallow, or the harbour island itself
	end
	local depth = math.clamp(-center.Y + random:NextNumber(-65, 65), 4, floor - 4)
	local point = Vector3.new(x, -depth, z)
	if not WorldMap.insideWorld(point) then
		return
	end
	local under, over = WorldMap.ceiling(x, z)
	if under and over and depth < under + 6 and depth > over - 6 then
		return
	end
	local stationId = WorldMap.stationAt(point)
	if stationId and (point - WorldMap.stationPosition(stationId)).Magnitude < 75 then
		return
	end

	local region = WorldMap.regionAt(point)
	local night = WorldService.isNight(depth)
	local boost = if anomaly and (anomaly.position - point).Magnitude < ANOMALY_RADIUS then ANOMALY_BOOST else 1
	local pick = Util.weighted(CreatureService.rarityWeights(region.rare, boost), random)
	-- If nothing of that rarity fits here, step down rather than spawning nothing.
	for rarity = pick.order, 1, -1 do
		local options = CreatureService.candidates(region.id, rarity, depth, floor, night)
		if #options > 0 then
			local species = options[random:NextInteger(1, #options)]
			if species.size > 20 and floor < species.size then
				return
			end
			CreatureService.spawn(species.id, point, random:NextNumber() < Economy.VariantChance * boost ^ 0.5)
			return
		end
	end
end

local function pack(creature: Creature): { any }
	local flee = creature.flee
	return { creature.id, creature.species, creature.home, creature.seed, creature.variant, flee and flee.at, flee and flee.dir }
end

local function sync()
	local now = CreatureService.now()
	local positions = {}
	for id, creature in creatures do
		positions[id] = CreatureMotion.position(creature, now)
	end
	-- Population around each player
	local total = Util.count(creatures)
	for _, player in Players:GetPlayers() do
		local root = PresenceService.root(player)
		if root and DataService.get(player) then
			local near = 0
			for _, position in positions do
				if (position - root.Position).Magnitude < COUNT_RADIUS then
					near += 1
				end
			end
			for _ = 1, math.min(5, TARGET_NEAR - near) do
				if total >= WORLD_CAP then
					break
				end
				trySpawnNear(root.Position)
				total += 1
			end
		end
	end
	-- Retire creatures nobody is near, or that are old and out of sight.
	for id, creature in creatures do
		local position = positions[id]
		if position then
			local nearest = math.huge
			for _, player in Players:GetPlayers() do
				local root = PresenceService.root(player)
				if root then
					nearest = math.min(nearest, (position - root.Position).Magnitude)
				end
			end
			if nearest > FORGET_RADIUS or (nearest > 130 and os.clock() - creature.born > creature.life) then
				creatures[id] = nil
			end
		end
	end
	-- Replicate the differences.
	for _, player in Players:GetPlayers() do
		local root = PresenceService.root(player)
		local set = known[player]
		if root and set and DataService.get(player) then
			local added, removed = {}, {}
			for id, creature in creatures do
				if not set[id] then
					local position = positions[id] or creature.home
					if (position - root.Position).Magnitude < SEND_RADIUS then
						set[id] = true
						table.insert(added, pack(creature))
					end
				end
			end
			for id in set do
				local creature = creatures[id]
				if not creature or (positions[id] and (positions[id] - root.Position).Magnitude > FORGET_RADIUS) then
					set[id] = nil
					table.insert(removed, id)
				end
			end
			if #added > 0 or #removed > 0 then
				Net.event("Creatures"):FireClient(player, added, removed)
			end
		end
	end
end

function CreatureService.startle(creature: Creature, from: Vector3)
	local now = CreatureService.now()
	if creature.flee and now - creature.flee.at < CreatureMotion.FleeTime then
		return
	end
	local away = CreatureMotion.position(creature, now) - from
	local direction = if away.Magnitude > 0.5 then away.Unit else Vector3.xAxis
	creature.flee = { at = now, dir = Vector3.new(direction.X, direction.Y * 0.25, direction.Z).Unit }
	local update = { pack(creature) }
	for player, set in known do
		if set[creature.id] then
			Net.event("Creatures"):FireClient(player, update, {})
		end
	end
end

-- Animals bolt from divers who sprint at them, unless the diver uses an observation light.
local function startleStep()
	for _, player in Players:GetPlayers() do
		local presence = PresenceService.get(player)
		local root = PresenceService.root(player)
		if presence and root and presence.sprinting and player:GetAttribute("Light") ~= "observe" then
			for id in known[player] or {} do
				local creature = creatures[id]
				if creature and not creature.flee then
					local species = Species.ById[creature.species]
					if species.size < 12 and (CreatureService.position(creature) - root.Position).Magnitude < 15 + species.size then
						CreatureService.startle(creature, root.Position)
					end
				end
			end
		end
	end
	for _, creature in creatures do
		if creature.flee and CreatureService.now() - creature.flee.at > CreatureMotion.FleeTime + 1 then
			creature.flee = nil
		end
	end
end

local function anomalyLoop()
	while true do
		task.wait(ANOMALY_INTERVAL - ANOMALY_LENGTH)
		local region = Regions[random:NextInteger(1, #Regions)]
		local angle, distance = random:NextNumber(0, math.pi * 2), region.radius * random:NextNumber(0.3, 0.7)
		local x, z = region.x + math.cos(angle) * distance, region.z + math.sin(angle) * distance
		local position = Vector3.new(x, -WorldMap.floorDepth(x, z) + 35, z)
		anomaly = { position = position, untilTime = os.clock() + ANOMALY_LENGTH }
		workspace:SetAttribute("Anomaly", position)
		for _, player in Players:GetPlayers() do
			local profile = DataService.get(player)
			if profile then
				local _, features = Stats.equipped(profile, "scanner")
				if features.anomaly then
					Net.event("Notify"):FireClient(player, "Environmental anomaly detected in the " .. region.name .. ". Rare species are gathering.", "anomaly")
				end
			end
		end
		task.wait(ANOMALY_LENGTH)
		anomaly = nil
		workspace:SetAttribute("Anomaly", nil)
	end
end

function CreatureService.start()
	local function join(player: Player)
		known[player] = {}
	end
	Players.PlayerAdded:Connect(join)
	for _, player in Players:GetPlayers() do
		join(player)
	end
	Players.PlayerRemoving:Connect(function(player)
		known[player] = nil
	end)
	task.spawn(function()
		while true do
			task.wait(1)
			local ok, message = pcall(sync)
			if not ok then
				warn("[ABYSSAL] Creature sync failed: " .. tostring(message))
			end
		end
	end)
	task.spawn(function()
		while true do
			task.wait(0.4)
			startleStep()
		end
	end)
	task.spawn(anomalyLoop)
end

return CreatureService
