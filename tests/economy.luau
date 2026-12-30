-- lune run tests/economy [divers]
-- Estimates pacing by playing many simulated careers with the game's own prices, spawn odds and formulas.
-- The behaviour of the simulated diver (ASSUME) is a guess: replace it with playtest data when you have it.
local process = require("@lune/process")
local Harness = require("./harness")
local Random = Harness.Random
local world = Harness.new()
local function config(name)
	return world.shared("Config", name)
end
local Economy, Rarity, Regions, Species = config("Economy"), config("Rarity"), config("Regions"), config("Species")
local Equipment, Submarines, Missions, Ranks = config("Equipment"), config("Submarines"), config("Missions"), config("Ranks")
local Valuation, Stats, MissionLogic = world.shared("Logic", "Valuation"), world.shared("Logic", "Stats"), world.shared("Logic", "MissionLogic")

local ASSUME = {
	swim = 22, -- seconds between finding one animal and the next
	photoShare = 0.45, -- share of scanned animals also photographed
	photoSeconds = 7,
	dive = 720, -- seconds between trips to a terminal
	trip = 100, -- seconds to return, sell, shop and go back out
	contractMinutes = 14, -- average time per finished contract, worked on alongside other scanning
	photoSkill = 0.8, -- share of the camera's quality a normal player achieves
}
local GOALS = { -- bought in this order once affordable and allowed by rank
	"suit_advanced", "scanner_advanced", "light_advanced", "camera_advanced", "sub_starter", "tool_nav", "tool_sonar", "scanner_pro", "suit_deep", "camera_pro",
	"light_pro", "sub_research", "tool_drone", "scanner_experimental", "suit_experimental", "camera_research", "sub_deep", "sub_expedition",
}
local DEPTH_ITEMS = { "suit_basic", "suit_advanced", "suit_deep", "suit_experimental", "sub_starter", "sub_research", "sub_deep", "sub_expedition" }
local HOURS = 300

local function item(id)
	return Equipment.ById[id] or Submarines.ById[id]
end

local function career(seed)
	local random = Random.new(seed)
	local profile = { credits = Economy.StartingCredits, xp = 0, species = {}, owned = { scanner_basic = true, camera_basic = true, suit_basic = true, light_basic = true }, regions = { coral = true } }
	local clock, sinceSale, sinceContract, hold = 0, 0, 0, {}
	local log = { regions = { coral = 0 }, ranks = { 0 }, items = {}, hourly = {}, registered = {} }
	local count, dives = 0, 0
	local function earn(credits, xp)
		profile.credits += credits
		log.earned = (log.earned or 0) + credits
		local before = Stats.rank(profile.xp)
		profile.xp += xp
		for rank = before + 1, Stats.rank(profile.xp) do
			log.ranks[rank] = clock
			profile.credits += Ranks[rank].credits
		end
	end
	local function best(category)
		local found
		for _, entry in Equipment.List do
			if entry.category == category and profile.owned[entry.id] and (not found or entry.tier > found.tier) then
				found = entry
			end
		end
		return found.stats
	end
	local function maxDepth()
		local depth = 0
		for _, id in DEPTH_ITEMS do
			if profile.owned[id] then
				depth = math.max(depth, item(id).stats.depth)
			end
		end
		return depth
	end
	local scanner, camera = best("scanner"), best("camera")
	local region, frontier = Regions[1], Regions[1]
	while clock < HOURS * 3600 do
		-- One encounter, using the server's spawn weights.
		local weights = {}
		for order, info in Rarity do
			table.insert(weights, { order = order, weight = info.weight * (if order >= 3 then region.rare elseif order == 2 then math.sqrt(region.rare) else 1) })
		end
		local total, roll = 0, 0
		for _, entry in weights do
			total += entry.weight
		end
		roll = random:NextNumber(0, total)
		local order = 1
		for _, entry in weights do
			roll -= entry.weight
			if roll <= 0 then
				order = entry.order
				break
			end
		end
		local pool = {}
		for _, species in Species.ByRegion[region.id] do
			if species.rarity == order then
				table.insert(pool, species)
			end
		end
		local species = pool[random:NextInteger(1, #pool)]
		local spent = ASSUME.swim + Rarity[order].scanTime / scanner.speed
		local entry = profile.species[species.id]
		local first = entry == nil
		if first then
			entry = { scans = 0, photos = 0, sold = 0 }
			profile.species[species.id] = entry
			count += 1
		end
		entry.scans += 1
		local xp, credits = Rarity[order].xp, 0
		if first then
			xp *= Economy.FirstDiscoveryXpMultiplier
			credits = species.discoveryValue
		end
		table.insert(hold, { "scan", species, math.min(1, scanner.accuracy + 0.05) })
		if random:NextNumber() < ASSUME.photoShare then
			spent += ASSUME.photoSeconds
			local quality = camera.quality * ASSUME.photoSkill + 0.1
			table.insert(hold, { "photo", species, quality })
			if entry.photos == 0 then
				credits += species.photoValue * quality
			end
			entry.photos += 1
			xp += Rarity[order].xp * Economy.PhotoXpMultiplier * (0.5 + quality)
		end
		clock += spent
		sinceSale += spent
		sinceContract += spent
		earn(credits, xp)
		if first then
			local registered = 0
			for _, other in Species.ByRegion[region.id] do
				registered += if profile.species[other.id] then 1 else 0
			end
			local stage = table.find(Economy.SurveyMilestones, registered)
			if stage then
				earn(Economy.SurveyCredits * stage * region.order ^ 2, Economy.SurveyXp * stage * region.order ^ 1.5)
			end
		end
		if sinceContract > ASSUME.contractMinutes * 60 then
			sinceContract = 0
			local contract = MissionLogic.contract(Missions.Contracts[random:NextInteger(1, #Missions.Contracts)], region, random)
			earn(contract.credits, contract.xp)
		end
		if sinceSale > ASSUME.dive then
			sinceSale = 0
			clock += ASSUME.trip
			local value = 0
			for _, unit in hold do
				local species = unit[2]
				local mine = profile.species[species.id]
				value += Valuation.unit(unit[1], species.id, unit[3]) * Valuation.repeatFactor(mine.sold)
				mine.sold += 1
			end
			hold = {}
			earn(value * Valuation.placeMultiplier(region.order), 0)
			for _, id in GOALS do
				local goal = item(id)
				if not profile.owned[id] then
					if Stats.rank(profile.xp) >= goal.rank and frontier.order >= goal.station and profile.credits >= goal.price then
						profile.credits -= goal.price
						profile.owned[id] = true
						log.items[id] = clock
					elseif Stats.rank(profile.xp) >= goal.rank and frontier.order >= goal.station then
						break -- saving for this one
					end
				end
			end
			scanner, camera = best("scanner"), best("camera")
			-- Move on when the next region is open: calibrated by discoveries or by paying, and survivable.
			local function registered(where)
				local found = 0
				for _, other in Species.ByRegion[where.id] do
					found += if profile.species[other.id] then 1 else 0
				end
				return found
			end
			local following = Regions[frontier.order + 1]
			if following and registered(frontier) >= following.calibration.species and maxDepth() >= following.top + 60 and maxDepth() >= following.floor * 0.75 then
				frontier = following
				log.regions[frontier.id] = clock
				log.registered[frontier.id] = count
			end
			-- Work the newest region, but spend every third dive in the one with most left to find.
			region = frontier
			dives += 1
			if dives % 3 == 0 or registered(frontier) == 30 then
				for order = 1, frontier.order do
					if registered(Regions[order]) < registered(region) then
						region = Regions[order]
					end
				end
			end
		end
		local hour = math.floor(clock / 3600)
		if hour % 10 == 0 and not log.hourly[hour] then
			log.hourly[hour] = count
		end
	end
	log.count = count
	return log
end

local divers = tonumber(process.args[1]) or 12
local logs = {}
for seed = 1, divers do
	table.insert(logs, career(seed))
end
local function median(pick)
	local values = {}
	for _, log in logs do
		table.insert(values, pick(log) or math.huge)
	end
	table.sort(values)
	return values[math.ceil(#values / 2)]
end
local function hours(value)
	return if value == math.huge then "   never" else string.format("%7.1fh", value / 3600)
end
print(string.format("Median of %d simulated divers over %d hours\n", divers, HOURS))
for _, region in Regions do
	print(string.format("%-26s %s   species so far %s", region.name, hours(median(function(log) return log.regions[region.id] end)), tostring(median(function(log) return log.registered[region.id] or 0 end))))
end
print("")
for rank, info in Ranks do
	print(string.format("%-26s %s", info.name, hours(median(function(log) return log.ranks[rank] end))))
end
print("")
for _, id in GOALS do
	print(string.format("%-26s %s   %d Credits", item(id).name, hours(median(function(log) return log.items[id] end)), item(id).price))
end
print("")
for hour = 10, HOURS - 10, 40 do
	print(string.format("Species after %3d hours     %d", hour, median(function(log) return log.hourly[hour] end)))
end
