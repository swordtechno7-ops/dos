--!strict
-- Purchasable equipment. `station` is the minimum station tier that stocks the item and `rank` the
-- minimum exploration rank. `upgrades` lists the tracks from Upgrades.luau that apply.
export type Item = {
	id: string,
	category: string,
	tier: number,
	name: string,
	desc: string,
	price: number,
	rank: number,
	station: number,
	stats: { [string]: number },
	features: { [string]: boolean },
	upgrades: { string },
	perks: { string },
}

local Equipment = {}

Equipment.Categories = {
	{ id = "scanner", name = "Scanners" },
	{ id = "camera", name = "Cameras" },
	{ id = "suit", name = "Diving Suits" },
	{ id = "light", name = "Flashlights" },
	{ id = "tool", name = "Exploration Tools" },
}

local SCANNER, CAMERA = { "range", "speed", "accuracy" }, { "zoom", "quality", "focus" }
local SUIT, LIGHT = { "swim", "depth", "oxygen" }, { "brightness", "efficiency" }

Equipment.List = {
	-- Scanners
	{ id = "scanner_basic", category = "scanner", tier = 1, name = "Basic Scanner", price = 0, rank = 1, station = 1,
		desc = "Identifies nearby creatures at short range.",
		stats = { range = 32, speed = 1, accuracy = 0.55, detect = 0 }, features = {}, upgrades = SCANNER,
		perks = { "Identifies nearby creatures" } },
	{ id = "scanner_advanced", category = "scanner", tier = 2, name = "Advanced Scanner", price = 1400, rank = 1, station = 1,
		desc = "Longer reach, faster passes and a species readout before you commit to a scan.",
		stats = { range = 46, speed = 1.4, accuracy = 0.68, detect = 0 }, features = { info = true }, upgrades = SCANNER,
		perks = { "Shows rarity and habitat before scanning" } },
	{ id = "scanner_pro", category = "scanner", tier = 3, name = "Professional Scanner", price = 30000, rank = 3, station = 2,
		desc = "Continuously sweeps for rare and undocumented species around you.",
		stats = { range = 64, speed = 1.9, accuracy = 0.8, detect = 150 }, features = { info = true, undiscovered = true }, upgrades = SCANNER,
		perks = { "Marks rare species", "Marks undiscovered creatures", "Detailed research readout" } },
	{ id = "scanner_experimental", category = "scanner", tier = 4, name = "Experimental Scanner", price = 260000, rank = 5, station = 5,
		desc = "Reads biological signals other scanners reject as noise.",
		stats = { range = 88, speed = 2.5, accuracy = 0.9, detect = 230 },
		features = { info = true, undiscovered = true, hidden = true, anomaly = true }, upgrades = SCANNER,
		perks = { "Reveals hidden species", "Reveals environmental anomalies", "Everything the Professional Scanner does" } },

	-- Cameras
	{ id = "camera_basic", category = "camera", tier = 1, name = "Basic Camera", price = 0, rank = 1, station = 1,
		desc = "Standard underwater photography.",
		stats = { zoom = 1.6, quality = 0.5, focus = 1.6, range = 70, rareBonus = 0 }, features = {}, upgrades = CAMERA,
		perks = { "Standard photographs" } },
	{ id = "camera_advanced", category = "camera", tier = 2, name = "Advanced Camera", price = 1800, rank = 1, station = 1,
		desc = "Better glass, better sensor, quicker focus.",
		stats = { zoom = 2.6, quality = 0.65, focus = 1.1, range = 100, rareBonus = 0.05 }, features = {}, upgrades = CAMERA,
		perks = { "Improved zoom and focus" } },
	{ id = "camera_pro", category = "camera", tier = 3, name = "Professional Camera", price = 36000, rank = 3, station = 2,
		desc = "Long-distance photography for animals that will not let you close.",
		stats = { zoom = 4, quality = 0.8, focus = 0.8, range = 150, rareBonus = 0.15 }, features = {}, upgrades = CAMERA,
		perks = { "Rare species photographs are worth 15% more" } },
	{ id = "camera_research", category = "camera", tier = 4, name = "Research Camera", price = 290000, rank = 5, station = 4,
		desc = "Analyses every frame and extracts usable research data from it.",
		stats = { zoom = 5, quality = 0.9, focus = 0.5, range = 190, rareBonus = 0.2 }, features = { analysis = true }, upgrades = CAMERA,
		perks = { "Good photographs also yield research data", "Rare species photographs are worth 20% more" } },

	-- Diving suits
	{ id = "suit_basic", category = "suit", tier = 1, name = "Basic Diving Suit", price = 0, rank = 1, station = 1,
		desc = "Suitable for shallow regions only.",
		stats = { depth = 170, swim = 21, oxygen = 130 }, features = {}, upgrades = SUIT,
		perks = { "Rated for the Coral Gardens" } },
	{ id = "suit_advanced", category = "suit", tier = 2, name = "Advanced Diving Suit", price = 2600, rank = 1, station = 1,
		desc = "Reinforced seals and longer fins.",
		stats = { depth = 500, swim = 26, oxygen = 210 }, features = {}, upgrades = SUIT,
		perks = { "Rated for the Blue Expanse and Sunken Forest" } },
	{ id = "suit_deep", category = "suit", tier = 3, name = "Deep-Sea Suit", price = 45000, rank = 3, station = 2,
		desc = "Rigid joints, heated lining and a closed breathing loop.",
		stats = { depth = 1000, swim = 30, oxygen = 330 }, features = {}, upgrades = SUIT,
		perks = { "Rated for the Crystal Caverns and Lost City" } },
	{ id = "suit_experimental", category = "suit", tier = 4, name = "Experimental Diving Suit", price = 360000, rank = 5, station = 5,
		desc = "Built for places people are not supposed to stand.",
		stats = { depth = 1850, swim = 35, oxygen = 500 }, features = {}, upgrades = SUIT,
		perks = { "Rated for the Ember Vents and Abyssal Trench" } },

	-- Flashlights
	{ id = "light_basic", category = "light", tier = 1, name = "Basic Flashlight", price = 0, rank = 1, station = 1,
		desc = "Standard illumination.",
		stats = { brightness = 2, reach = 38, angle = 50, efficiency = 1 }, features = {}, upgrades = LIGHT,
		perks = { "One beam mode" } },
	{ id = "light_advanced", category = "light", tier = 2, name = "Advanced Flashlight", price = 900, rank = 1, station = 1,
		desc = "A wider beam that carries further through silt.",
		stats = { brightness = 3.4, reach = 48, angle = 72, efficiency = 1 }, features = {}, upgrades = LIGHT,
		perks = { "Wide beam" } },
	{ id = "light_pro", category = "light", tier = 3, name = "Professional Flashlight", price = 16000, rank = 3, station = 2,
		desc = "Adjustable optics: flood for travel, focus for distance.",
		stats = { brightness = 5, reach = 60, angle = 84, efficiency = 1.2 }, features = { focus = true }, upgrades = LIGHT,
		perks = { "Flood and Focus modes" } },
	{ id = "light_special", category = "light", tier = 4, name = "Specialized Light", price = 90000, rank = 4, station = 4,
		desc = "Four light modes for caves and for watching animals without disturbing them.",
		stats = { brightness = 6, reach = 60, angle = 95, efficiency = 1.5 }, features = { focus = true, observe = true, uv = true }, upgrades = LIGHT,
		perks = { "Observation mode does not startle wildlife", "Ultraviolet mode reveals nearby hidden species" } },

	-- Exploration tools
	{ id = "tool_kit", category = "tool", tier = 1, name = "Specimen Collection Kit", price = 350, rank = 1, station = 1,
		desc = "Takes a small non-lethal tissue sample from a documented creature.",
		stats = { quality = 0.6 }, features = { sample = true }, upgrades = { "quality" },
		perks = { "Collect samples from scanned species", "The animal is always released" } },
	{ id = "tool_geo", category = "tool", tier = 1, name = "Geological Scanner", price = 1200, rank = 1, station = 1,
		desc = "Highlights mineral deposits and lets you extract the valuable ones.",
		stats = { range = 90 }, features = { geo = true }, upgrades = { "range" },
		perks = { "Highlights mineral deposits", "Required for precious minerals", "+1 yield per deposit" } },
	{ id = "tool_nav", category = "tool", tier = 1, name = "Navigation Device", price = 1600, rank = 1, station = 1,
		desc = "Tracks the nearest station, the way out and your custom waypoint.",
		stats = {}, features = { nav = true }, upgrades = {},
		perks = { "Bearing and distance to the nearest station", "Points to undiscovered landmarks nearby" } },
	{ id = "tool_sonar", category = "tool", tier = 2, name = "Sonar Detector", price = 5200, rank = 2, station = 2,
		desc = "Sends a ping that marks creatures, minerals, relics and landmarks.",
		stats = { range = 240, cooldown = 14 }, features = { sonar = true }, upgrades = { "range" },
		perks = { "Active ping reveals nearby contacts" } },
	{ id = "tool_tripod", category = "tool", tier = 2, name = "Camera Tripod", price = 3400, rank = 2, station = 1,
		desc = "Deploy it, stay beside it, and every photograph gets steadier.",
		stats = { bonus = 0.12, radius = 16, duration = 180 }, features = { tripod = true }, upgrades = {},
		perks = { "+12% photograph quality near the tripod" } },
	{ id = "tool_drone", category = "tool", tier = 3, name = "Exploration Drone", price = 40000, rank = 3, station = 3,
		desc = "Surveys the surrounding water and reports undocumented species.",
		stats = { range = 300, duration = 45, cooldown = 120 }, features = { drone = true }, upgrades = { "range" },
		perks = { "Tracks every contact in a wide radius for 45 seconds", "Maps surrounding chart cells" } },
	{ id = "tool_station", category = "tool", tier = 3, name = "Portable Research Station", price = 60000, rank = 3, station = 3,
		desc = "Sell research and refill oxygen anywhere, for a transmission fee.",
		stats = { radius = 22, duration = 90, cooldown = 300 }, features = { portable = true }, upgrades = {},
		perks = { "Sell research away from a station (15% fee)", "Refills oxygen nearby" } },
} :: { Item }

Equipment.ById = {} :: { [string]: Item }
for _, item in Equipment.List do
	Equipment.ById[item.id] = item
end

Equipment.Starter = { "scanner_basic", "camera_basic", "suit_basic", "light_basic" }

return Equipment
