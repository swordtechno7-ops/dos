--!strict
-- Pure mission rules: objective matching, progress and contract generation.
local Shared = script.Parent.Parent
local Landmarks = require(Shared.Config.Landmarks)
local Missions = require(Shared.Config.Missions)
local Regions = require(Shared.Config.Regions)
local Relics = require(Shared.Config.Relics)
local Species = require(Shared.Config.Species)
local Util = require(Shared.Util)

local MissionLogic = {}

function MissionLogic.matches(objective: any, event: string, info: any): boolean
	if objective.event ~= event then
		return false
	end
	if objective.region and objective.region ~= info.region then
		return false
	end
	if objective.minRarity and (info.rarity or 0) < objective.minRarity then
		return false
	end
	if objective.minQuality and (info.quality or 0) < objective.minQuality then
		return false
	end
	if objective.time and objective.time ~= info.time then
		return false
	end
	return true
end

-- New progress value. `best` objectives keep the highest amount instead of summing.
function MissionLogic.advance(objective: any, have: number, amount: number): number
	if objective.best then
		return math.min(objective.need, math.max(have, amount))
	end
	return math.min(objective.need, have + amount)
end

-- Typical value of one catch in a region: used to price contracts.
function MissionLogic.regionValue(order: number): number
	return 26 + order * 11 + order * order * 5
end

function MissionLogic.contract(template: any, region: any, rank: number, random: Random): any
	local need = random:NextInteger(template.need[1], template.need[2])
	local value = MissionLogic.regionValue(region.order)
	local rarityBoost = if template.minRarity then 1 + (template.minRarity - 1) * 0.1 else 1
	local credits = math.floor(need * template.pay * value * rarityBoost * random:NextNumber(0.9, 1.15) / 10 + 0.5) * 10
	return {
		template = template.id,
		title = template.title,
		text = if template.regional then string.format(template.text, need, region.name) else string.format(template.text, need),
		event = template.event,
		need = need,
		have = 0,
		region = if template.regional then region.id else nil,
		minRarity = template.minRarity,
		minQuality = template.minQuality,
		credits = credits,
		xp = math.floor(credits * 0.35 + 20),
	}
end

-- Builds contract offers limited to regions the player may enter and their rank tier.
function MissionLogic.offers(profile: any, rank: number, count: number, random: Random): { any }
	local regions = {}
	for _, region in Regions do
		if profile.regions[region.id] and region.order <= rank + 1 then
			-- Favour the deepest regions the player has reached.
			table.insert(regions, { region = region, weight = region.order * region.order })
		end
	end
	-- Do not offer discovery or charting work to someone who has almost nothing left to find.
	local unregistered = 0
	for _, species in Species.List do
		local entry = profile.species[species.id]
		if profile.regions[species.region] and not (entry and entry.scans > 0) then
			unregistered += 1
		end
	end
	local templates = {}
	for _, template in Missions.Contracts do
		if (template.event ~= "discover" or unregistered >= 8) and (template.event ~= "map" or profile.stats.cells < 180) then
			table.insert(templates, template)
		end
	end
	local offers = {}
	for _ = 1, count do
		if #templates == 0 then
			break
		end
		local template = table.remove(templates, random:NextInteger(1, #templates))
		local pick = Util.weighted(regions, random)
		table.insert(offers, MissionLogic.contract(template, pick.region, rank, random))
	end
	return offers
end

-- How much of a one-time objective the player had already done before accepting it.
function MissionLogic.existing(objective: any, profile: any): number
	local count = 0
	if objective.event == "discover" then
		for id, entry in profile.species do
			local species = Species.ById[id]
			if species and entry.scans > 0 and MissionLogic.matches(objective, "discover", { region = species.region, rarity = species.rarity, time = species.time, quality = entry.best }) then
				count += 1
			end
		end
	elseif objective.event == "landmark" then
		for id in profile.landmarks do
			local landmark = Landmarks.ById[id]
			if landmark and MissionLogic.matches(objective, "landmark", landmark) then
				count += 1
			end
		end
	elseif objective.event == "relic" then
		for id in profile.relics do
			local relic = Relics.ById[id]
			if relic and MissionLogic.matches(objective, "relic", relic) then
				count += 1
			end
		end
	end
	return count
end

return MissionLogic
