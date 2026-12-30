--!strict
-- Scanning, photography and tissue samples. The client only says what it wants to do; ranges, timing,
-- framing and rewards are all worked out here from the server's own copy of every position.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local CreatureMotion = require(Shared.Logic.CreatureMotion)
local Economy = require(Shared.Config.Economy)
local Net = require(Shared.Net)
local PhotoScore = require(Shared.Logic.PhotoScore)
local Rarity = require(Shared.Config.Rarity)
local Regions = require(Shared.Config.Regions)
local Species = require(Shared.Config.Species)
local Stats = require(Shared.Logic.Stats)
local Bus = require(script.Parent.Bus)
local CreatureService = require(script.Parent.CreatureService)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)
local SubmarineService = require(script.Parent.SubmarineService)
local ToolService = require(script.Parent.ToolService)

local RANGE_SLACK = 1.12 -- tolerance for latency
local PHOTO_COOLDOWN = 0.7
local SAMPLE_RANGE = 17

local DiscoveryService = {}
local scans: { [Player]: { token: number, creature: number } } = {}
local focusStart: { [Player]: number } = {}
local lastPhoto: { [Player]: number } = {}
local random = Random.new()

local function record(profile: any, speciesId: string): any
	local entry = profile.species[speciesId]
	if not entry then
		entry = { scans = 0, photos = 0, samples = 0, sold = 0, best = 0, bestPhoto = 0, first = 0 }
		profile.species[speciesId] = entry
	end
	return entry
end

function DiscoveryService.canSee(player: Player, profile: any, species: Species.Species): boolean
	if not species.hidden then
		return true
	end
	local _, features = Stats.equipped(profile, "scanner")
	return features.hidden == true or player:GetAttribute("Light") == "uv"
end

local function scanRange(player: Player, profile: any): number
	local range = Stats.equipped(profile, "scanner").range
	local craft = SubmarineService.current(player)
	return if craft then range * (1 + craft.stats.scan) + craft.root.Size.Z * 0.5 else range
end

-- Unlocks the next region once enough species of the previous one are registered.
local function updateCalibrations(player: Player, profile: any)
	for index = 2, #Regions do
		local region, previous = Regions[index], Regions[index - 1]
		local calibration = region.calibration
		if calibration and not profile.regions[region.id] and profile.regions[previous.id] then
			local count = 0
			for _, species in Species.ByRegion[previous.id] do
				local entry = profile.species[species.id]
				if entry and entry.scans > 0 then
					count += 1
				end
			end
			if count >= calibration.species then
				DiscoveryService.calibrate(player, region.id)
			end
		end
	end
end

function DiscoveryService.calibrate(player: Player, regionId: string)
	local profile = DataService.get(player)
	if profile and not profile.regions[regionId] then
		profile.regions[regionId] = true
		DataService.mark(player, "regions")
		ProgressService.reward(player, { type = "region", id = regionId })
	end
end

-- Registers a completed scan and pays for it.
function DiscoveryService.completeScan(player: Player, profile: any, species: Species.Species, quality: number, variant: boolean?): any
	local rarity = Rarity[species.rarity]
	local entry = record(profile, species.id)
	local first = entry.scans == 0
	entry.scans += 1
	entry.best = math.max(entry.best, quality)
	if first then
		entry.first = os.time()
	end
	DataService.mark(player, "species")
	InventoryService.addCargo(player, "scan", species.id, quality, 1)

	local info = { id = species.id, region = species.region, rarity = species.rarity, quality = quality, time = species.time }
	local xp = rarity.xp
	local credits = 0
	if first then
		credits = species.discoveryValue
		xp *= Economy.FirstDiscoveryXpMultiplier
	end
	if variant then
		credits += species.discoveryValue * Economy.VariantDiscoveryFactor
		xp *= Economy.VariantXpMultiplier
		entry.variant = true
	end
	xp = PresenceService.teamXp(player, xp)
	Bus.fire("scan", player, info)
	if variant then
		Bus.fire("variant", player, info)
	end
	if first then
		Bus.fire("discover", player, info)
		updateCalibrations(player, profile)
	end
	ProgressService.reward(player, { type = if first then "discovery" else "scan", id = species.id, credits = credits, xp = xp, quality = quality, variant = variant })
	if variant and species.rarity >= 5 then
		Net.event("Announce"):FireAllClients(string.format("%s has found a prismatic %s", player.DisplayName, species.name), "FFB3F5")
	end
	if first and species.rarity >= 6 then
		Net.event("Announce"):FireAllClients(string.format("%s has documented a %s species: %s", player.DisplayName, rarity.name, species.name), rarity.color)
	end
	return { first = first, credits = credits, xp = xp, quality = quality }
end

local function runScan(player: Player, profile: any, creature: CreatureService.Creature, token: number, duration: number)
	local species = Species.ById[creature.species]
	local startTime = os.clock()
	local function finish(status: string, info: any)
		scans[player] = nil
		player:SetAttribute("ScanTarget", nil)
		Net.event("Scan"):FireClient(player, status, info)
	end
	local closest = math.huge
	while true do
		task.wait(0.15)
		local scan = scans[player]
		if not scan or scan.token ~= token then
			return -- cancelled or replaced
		end
		local root = PresenceService.root(player)
		if not root or CreatureService.get(creature.id) ~= creature or DataService.get(player) ~= profile then
			finish("failed", "Signal lost.")
			return
		end
		local range = scanRange(player, profile)
		local distance = (CreatureService.position(creature) - root.Position).Magnitude - species.size * 0.5
		closest = math.min(closest, distance)
		if distance > range * RANGE_SLACK then
			finish("failed", "Target moved out of range.")
			return
		end
		if os.clock() - startTime >= duration then
			local accuracy = Stats.equipped(profile, "scanner").accuracy
			local closeness = 1 - math.clamp(closest / range, 0, 1)
			local quality = math.clamp(accuracy + random:NextNumber(-0.08, 0.1) + closeness * 0.1, 0.1, 1)
			creature.scanned[player.UserId] = true
			local result = DiscoveryService.completeScan(player, profile, species, quality, creature.variant)
			result.creature = creature.id
			result.species = species.id
			finish("complete", result)
			return
		end
	end
end

local function occluded(from: Vector3, to: Vector3): boolean
	local parameters = RaycastParams.new()
	parameters.FilterType = Enum.RaycastFilterType.Include
	parameters.FilterDescendantsInstances = { workspace.Terrain }
	local hit = workspace:Raycast(from, to - from, parameters)
	return hit ~= nil and (hit.Position - from).Magnitude < (to - from).Magnitude - 4
end

local function photograph(player: Player, profile: any, camera: CFrame, fov: number): (boolean, any)
	local root = PresenceService.root(player)
	if not root then
		return false, "You cannot take photographs right now."
	end
	local now = os.clock()
	if now - (lastPhoto[player] or -math.huge) < PHOTO_COOLDOWN then
		return false, "The camera is still writing."
	end
	local stats, features = Stats.equipped(profile, "camera")
	local craft = SubmarineService.current(player)
	-- The camera must be where the diver is, and no more zoomed in than the lens allows.
	local reach = if craft then craft.root.Size.Magnitude + 6 else 12
	if (camera.Position - root.Position).Magnitude > reach then
		return false, "Hold still and try again."
	end
	fov = math.clamp(fov, PhotoScore.fov(stats.zoom) - 0.5, PhotoScore.BaseFov)
	lastPhoto[player] = now

	local started = focusStart[player]
	local focus = if started then math.clamp((now - started) / stats.focus, 0, 1) else 0
	focusStart[player] = nil
	local bonus = ToolService.tripodBonus(root.Position)

	local best: CreatureService.Creature?, bestQuality, bestValue = nil, 0, 0
	local serverNow = CreatureService.now()
	for id, creature in CreatureService.all() do
		if CreatureService.isKnown(player, id) then
			local species = Species.ById[creature.species]
			if DiscoveryService.canSee(player, profile, species) then
				local pose = CreatureMotion.cframe(creature, serverNow)
				local quality = PhotoScore.rate(camera, fov, pose, species.size, stats, focus, bonus)
				-- Prefer the best photograph, weighted towards rarer subjects in the same frame.
				if quality and quality * (1 + species.rarity * 0.15) > bestValue and not occluded(camera.Position, pose.Position) then
					best, bestQuality, bestValue = creature, quality, quality * (1 + species.rarity * 0.15)
				end
			end
		end
	end
	if not best then
		return false, "No creature in frame."
	end

	local species = Species.ById[best.species]
	local entry = record(profile, species.id)
	local previous = best.photographed[player.UserId]
	entry.bestPhoto = math.max(entry.bestPhoto, bestQuality)
	DataService.mark(player, "species")
	if previous then
		return true, { species = species.id, quality = bestQuality, duplicate = true }
	end
	best.photographed[player.UserId] = bestQuality
	local first = entry.photos == 0
	entry.photos += 1

	local rarity = Rarity[species.rarity]
	InventoryService.addCargo(player, "photo", species.id, bestQuality, 1)
	if features.analysis and bestQuality >= 0.6 then
		InventoryService.addCargo(player, "scan", species.id, bestQuality * 0.6, 1)
	end
	local credits = 0
	if first then
		credits = math.floor(species.photoValue * Economy.FirstPhotoMultiplier * bestQuality + 0.5)
	end
	if species.rarity >= 3 then
		credits += math.floor(species.photoValue * stats.rareBonus * bestQuality + 0.5)
	end
	if best.variant then
		credits += math.floor(species.photoValue * Economy.VariantDiscoveryFactor * bestQuality + 0.5)
	end
	local xp = PresenceService.teamXp(player, math.floor(rarity.xp * Economy.PhotoXpMultiplier * (0.5 + bestQuality) * (if first then 2 else 1) + 0.5))
	Bus.fire("photo", player, { id = species.id, region = species.region, rarity = species.rarity, quality = bestQuality, time = species.time })
	ProgressService.reward(player, { type = "photo", id = species.id, credits = credits, xp = xp, quality = bestQuality, first = first })
	return true, { species = species.id, quality = bestQuality, first = first, credits = credits, xp = xp }
end

local function sample(player: Player, profile: any, creatureId: number): (boolean, any)
	if not Stats.hasTool(profile, "tool_kit") then
		return false, "Equip a Specimen Collection Kit to take samples."
	end
	local creature = CreatureService.get(creatureId)
	local root = PresenceService.root(player)
	if not creature or not root then
		return false, "Out of reach."
	end
	local species = Species.ById[creature.species]
	if (CreatureService.position(creature) - root.Position).Magnitude > SAMPLE_RANGE + species.size * 0.5 then
		return false, "Get closer to take a sample."
	end
	local entry = profile.species[species.id]
	if not entry or entry.scans == 0 then
		return false, "Scan this species before sampling it."
	end
	if creature.sampled then
		return false, "This animal has already been sampled. Leave it to recover."
	end
	local quality = math.clamp(Stats.item(profile, "tool_kit").quality + random:NextNumber(0, 0.15), 0, 1)
	if InventoryService.addCargo(player, "sample", species.id, quality, 1) == 0 then
		return false, "Your hold is full."
	end
	creature.sampled = true
	entry.samples += 1
	DataService.mark(player, "species")
	CreatureService.startle(creature, root.Position)
	Bus.fire("sample", player, { id = species.id, region = species.region, rarity = species.rarity, quality = quality })
	ProgressService.reward(player, { type = "sample", id = species.id, xp = math.max(1, math.floor(Rarity[species.rarity].xp * Economy.SampleXpMultiplier)), quality = quality })
	return true, "Sample stored. The animal was released."
end

function DiscoveryService.start()
	local tokens = 0
	Requests.bind("StartScan", function(player, profile, creatureId)
		local creature = CreatureService.get(creatureId)
		local root = PresenceService.root(player)
		if not creature or not root or not CreatureService.isKnown(player, creatureId) then
			return false, "No target."
		end
		local species = Species.ById[creature.species]
		if not DiscoveryService.canSee(player, profile, species) then
			return false, "No target."
		end
		if creature.scanned[player.UserId] then
			return false, "You have already scanned this individual."
		end
		local range = scanRange(player, profile)
		if (CreatureService.position(creature) - root.Position).Magnitude - species.size * 0.5 > range * RANGE_SLACK then
			return false, "Out of range."
		end
		tokens += 1
		local duration = Rarity[species.rarity].scanTime / Stats.equipped(profile, "scanner").speed
		scans[player] = { token = tokens, creature = creatureId }
		player:SetAttribute("ScanTarget", creatureId)
		task.spawn(runScan, player, profile, creature, tokens, duration)
		return true, { duration = duration }
	end)

	Requests.bind("CancelScan", function(player)
		scans[player] = nil
		player:SetAttribute("ScanTarget", nil)
		return true
	end)

	Requests.bind("Focus", function(player, _profile, held)
		focusStart[player] = if held then os.clock() else nil
		return true
	end)
	Requests.bind("TakePhoto", photograph)
	Requests.bind("CollectSample", sample)

	-- Covers saves made before a region's requirement was changed in configuration.
	DataService.Loaded:connect(updateCalibrations)
	Players.PlayerRemoving:Connect(function(player)
		scans[player], focusStart[player], lastPhoto[player] = nil, nil, nil
	end)
end

return DiscoveryService
