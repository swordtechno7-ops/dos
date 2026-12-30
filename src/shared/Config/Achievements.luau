--!strict
-- Unlocked when profile.stats[stat] >= goal.
local function A(id: string, name: string, desc: string, stat: string, goal: number, credits: number, cosmetic: string?)
	return { id = id, name = name, desc = desc, stat = stat, goal = goal, credits = credits, cosmetic = cosmetic }
end

return {
	A("first_contact", "First Contact", "Register your first species", "species", 1, 50),
	A("species_10", "Field Notes", "Register 10 species", "species", 10, 250),
	A("species_30", "Naturalist", "Register 30 species", "species", 30, 1500, "title_naturalist"),
	A("species_75", "Taxonomist", "Register 75 species", "species", 75, 9000),
	A("species_150", "Living Library", "Register 150 species", "species", 150, 60000, "skin_suit_library"),
	A("species_240", "Everything That Swims", "Register all 240 species", "species", 240, 1000000, "title_everything"),
	A("scans_100", "Steady Hands", "Complete 100 scans", "scans", 100, 800),
	A("scans_1000", "Ten Thousand Pings", "Complete 1,000 scans", "scans", 1000, 15000),
	A("photos_50", "Shutterbug", "Take 50 rated photographs", "photos", 50, 700),
	A("photos_500", "Exhibition Ready", "Take 500 rated photographs", "photos", 500, 14000, "skin_camera_gallery"),
	A("perfect_1", "One Good Frame", "Take a photograph of 95%+ quality", "perfectPhotos", 1, 1000),
	A("perfect_50", "Master of Light", "Take 50 photographs of 95%+ quality", "perfectPhotos", 50, 30000),
	A("variant_1", "A Trick of the Light", "Scan a prismatic variant", "variants", 1, 500),
	A("variant_10", "Spectrum", "Scan 10 prismatic variants", "variants", 10, 12000),
	A("variant_50", "Prism Keeper", "Scan 50 prismatic variants", "variants", 50, 150000),
	A("mastered_10", "Specialist", "Master 10 species", "mastered", 10, 3000),
	A("mastered_60", "Authority", "Master 60 species", "mastered", 60, 60000),
	A("rare_10", "Good Eye", "Scan 10 Rare or rarer creatures", "rares", 10, 1200),
	A("exotic_5", "Against the Odds", "Scan 5 Exotic or rarer creatures", "exotics", 5, 8000),
	A("legend_1", "Legend Confirmed", "Scan a Legendary creature", "legendaries", 1, 10000, "title_witness"),
	A("myth_1", "It Was Real", "Scan a Mythical creature", "mythicals", 1, 50000, "fx_aurora"),
	A("depth_300", "Below the Light", "Reach 300 m", "maxDepth", 300, 400),
	A("depth_1000", "Kilometre Club", "Reach 1,000 m", "maxDepth", 1000, 8000),
	A("depth_2200", "Nothing Below", "Reach 2,200 m", "maxDepth", 2200, 100000, "title_bottom"),
	A("landmarks_10", "Pathfinder", "Find 10 landmarks", "landmarks", 10, 2500),
	A("landmarks_40", "Every Corner", "Find all 40 landmarks", "landmarks", 40, 200000, "decor_globe"),
	A("relics_5", "Collector", "Recover 5 relics", "relics", 5, 4000),
	A("relics_17", "Curator", "Recover every relic", "relics", 17, 150000, "decor_relic"),
	A("minerals_100", "Rock Hound", "Recover 100 minerals", "minerals", 100, 5000),
	A("contracts_10", "Reliable", "Complete 10 contracts", "contracts", 10, 2000),
	A("contracts_100", "Institution Favourite", "Complete 100 contracts", "contracts", 100, 60000),
	A("earned_100k", "Funded", "Earn 100,000 Credits in total", "earned", 100000, 5000),
	A("earned_5m", "Endowment", "Earn 5,000,000 Credits in total", "earned", 5000000, 150000),
	A("cells_100", "Cartographer", "Chart 100 map sectors", "cells", 100, 12000),
}
