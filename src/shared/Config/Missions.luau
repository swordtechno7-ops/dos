--!strict
-- Contracts are generated from templates; expeditions are hand-written multi-stage missions.
-- Objective: { event, need, [filters], [sum] }. See Logic/MissionLogic for matching rules.
local Missions = {}

-- `need` is {min, max}. `pay` is credits per objective unit, scaled by the region's typical value.
Missions.Contracts = {
	{ id = "survey", title = "Population Survey", event = "scan", need = { 8, 14 }, pay = 1.0, regional = true, text = "Scan %d creatures in the %s" },
	{ id = "photo", title = "Field Guide Plates", event = "photo", need = { 5, 9 }, pay = 1.4, regional = true, minQuality = 0.5, text = "Take %d photographs of 50%%+ quality in the %s" },
	{ id = "uncommon", title = "Uncommon Interest", event = "scan", need = { 4, 7 }, pay = 2.4, regional = true, minRarity = 2, text = "Scan %d Uncommon or rarer creatures in the %s" },
	{ id = "rare", title = "Rare Sightings", event = "scan", need = { 1, 3 }, pay = 9, regional = true, minRarity = 3, text = "Scan %d Rare or rarer creatures in the %s" },
	{ id = "gallery", title = "Exhibition Prints", event = "photo", need = { 2, 4 }, pay = 6, regional = true, minQuality = 0.7, minRarity = 2, text = "Take %d photographs of 70%%+ quality of Uncommon or rarer species in the %s" },
	{ id = "geology", title = "Core Samples", event = "mineral", need = { 5, 9 }, pay = 1.6, regional = true, text = "Recover %d mineral samples from the %s" },
	{ id = "discover", title = "New to Science", event = "discover", need = { 2, 4 }, pay = 5, regional = false, text = "Register %d new species" },
	{ id = "chart", title = "Chart Correction", event = "map", need = { 4, 8 }, pay = 2, regional = false, text = "Chart %d new map sectors" },
}

-- Reward keys: credits, xp, item (equipment id), sub, region (free calibration), cosmetic.
Missions.Expeditions = {
	{ id = "first_light", name = "First Light", rank = 1, region = "coral",
		desc = "Learn the reef: scan it, photograph it, sell what you learned.",
		stages = {
			{ text = "Scan 3 creatures", event = "scan", need = 3 },
			{ text = "Take 2 photographs", event = "photo", need = 2 },
			{ text = "Sell research at a station", event = "sell", need = 1 },
		}, reward = { credits = 200, xp = 60, item = "tool_kit" } },
	{ id = "reef_census", name = "Reef Census", rank = 1, region = "coral",
		desc = "A complete picture of the Coral Gardens. The suit you need for deeper water comes with it.",
		stages = {
			{ text = "Register 10 species", event = "discover", need = 10 },
			{ text = "Find 3 landmarks in the Coral Gardens", event = "landmark", need = 3, region = "coral" },
			{ text = "Scan 2 Rare or rarer creatures", event = "scan", need = 2, minRarity = 3 },
		}, reward = { credits = 600, xp = 250, item = "suit_advanced", region = "expanse" } },
	{ id = "blue_line", name = "The Blue Line", rank = 2, region = "expanse",
		desc = "Follow the open-water migrations out to the seamount.",
		stages = {
			{ text = "Scan 10 creatures in the Blue Expanse", event = "scan", need = 10, region = "expanse" },
			{ text = "Photograph 3 Uncommon or rarer species at 50%+ quality", event = "photo", need = 3, minRarity = 2, minQuality = 0.5 },
			{ text = "Find 2 landmarks in the Blue Expanse", event = "landmark", need = 2, region = "expanse" },
		}, reward = { credits = 2200, xp = 700, item = "scanner_advanced", region = "forest" } },
	{ id = "canopy_watch", name = "Canopy Watch", rank = 2, region = "forest",
		desc = "Spend a night with the animals of the drowned wood.",
		stages = {
			{ text = "Scan 12 creatures in the Sunken Forest", event = "scan", need = 12, region = "forest" },
			{ text = "Scan 3 nocturnal species", event = "scan", need = 3, time = "night" },
			{ text = "Recover a relic from the forest", event = "relic", need = 1, region = "forest" },
		}, reward = { credits = 5000, xp = 1500, item = "light_pro" } },
	{ id = "into_the_dark", name = "Into the Dark", rank = 3, region = "caverns",
		desc = "Establish a safe route through the galleries.",
		stages = {
			{ text = "Reach a depth of 600 m", event = "depth", need = 600, best = true },
			{ text = "Find 3 landmarks in the Crystal Caverns", event = "landmark", need = 3, region = "caverns" },
			{ text = "Recover 10 minerals from the caverns", event = "mineral", need = 10, region = "caverns" },
		}, reward = { credits = 12000, xp = 3200, item = "suit_deep", region = "caverns" } },
	{ id = "builders_question", name = "The Builders' Question", rank = 4, region = "city",
		desc = "Document the city and the animals that now run it.",
		stages = {
			{ text = "Register 12 species in the Lost City", event = "discover", need = 12, region = "city" },
			{ text = "Recover 2 relics from the Lost City", event = "relic", need = 2, region = "city" },
			{ text = "Take 5 photographs at 75%+ quality in the Lost City", event = "photo", need = 5, region = "city", minQuality = 0.75 },
		}, reward = { credits = 35000, xp = 8000, item = "scanner_pro", cosmetic = "title_archaeologist" } },
	{ id = "heat_shield", name = "Heat Shield", rank = 5, region = "vents",
		desc = "Survive the vents long enough to explain them.",
		stages = {
			{ text = "Scan 20 creatures in the Ember Vents", event = "scan", need = 20, region = "vents" },
			{ text = "Recover 12 minerals from the Ember Vents", event = "mineral", need = 12, region = "vents" },
			{ text = "Scan 3 Very Rare or rarer creatures", event = "scan", need = 3, minRarity = 4 },
		}, reward = { credits = 85000, xp = 20000, item = "suit_experimental" } },
	{ id = "last_descent", name = "The Last Descent", rank = 6, region = "trench",
		desc = "Go down the wall and come back with evidence.",
		stages = {
			{ text = "Reach a depth of 1,650 m", event = "depth", need = 1650, best = true },
			{ text = "Register 15 species in the Abyssal Trench", event = "discover", need = 15, region = "trench" },
			{ text = "Photograph an Exotic or rarer creature", event = "photo", need = 1, minRarity = 5 },
		}, reward = { credits = 200000, xp = 50000, item = "scanner_experimental", region = "hadal" } },
	{ id = "behind_the_veil", name = "Behind the Veil", rank = 7, region = "hadal",
		desc = "Finish the map.",
		stages = {
			{ text = "Find every landmark in the Hadal Veil", event = "landmark", need = 5, region = "hadal" },
			{ text = "Register 20 species in the Hadal Veil", event = "discover", need = 20, region = "hadal" },
			{ text = "Scan a Legendary or rarer creature", event = "scan", need = 1, minRarity = 6 },
		}, reward = { credits = 500000, xp = 120000, cosmetic = "skin_sub_veil" } },
	{ id = "impossible_catalogue", name = "The Impossible Catalogue", rank = 8, region = "hadal",
		desc = "Three creatures that should not exist, properly documented.",
		stages = {
			{ text = "Scan 3 Mythical creatures", event = "scan", need = 3, minRarity = 7 },
			{ text = "Photograph a Mythical creature at 80%+ quality", event = "photo", need = 1, minRarity = 7, minQuality = 0.8 },
		}, reward = { credits = 1500000, xp = 300000, cosmetic = "title_impossible" } },
}

Missions.ExpeditionById = {} :: { [string]: any }
for _, expedition in Missions.Expeditions do
	Missions.ExpeditionById[expedition.id] = expedition
end

return Missions
