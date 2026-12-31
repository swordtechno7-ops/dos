--!strict
-- Collectibles. Each can be recovered once per player. Offsets are from the region centre.
local Relics = {}

-- `site` puts the relic inside that landmark instead of on the seabed.
local function R(region: string, id: string, name: string, set: string, value: number, color: string, x: number, z: number, desc: string, site: string?)
	return { site = site, region = region, id = id, name = name, set = set, value = value, color = color, x = x, z = z, desc = desc }
end

Relics.List = {
	R("coral", "gullwing_log", "Gullwing Logbook", "Lost Voyages", 200, "8B5E34", 135, -245, "The final entry reads: one more dive."),
	R("coral", "brass_sextant", "Brass Sextant", "Lost Voyages", 260, "D4A24C", -330, 210, "Calibrated for a star that is not in the catalogue."),
	R("expanse", "halcyon_bell", "Bell of the Halcyon", "Lost Voyages", 520, "C9A227", -215, 215, "Rings in strong currents.", "freighter"),
	R("expanse", "message_bottle", "Sealed Bottle", "Lost Voyages", 480, "6FBFA8", 340, -180, "The letter inside is addressed to a research diver."),
	R("forest", "carved_owl", "Carved Owl", "Drowned Village", 900, "8A5A36", -225, 95, "Whittled from wood that has not grown for ten thousand years."),
	R("forest", "bark_map", "Bark Map", "Drowned Village", 980, "A47148", 300, 180, "Shows the forest with a river running through it."),
	R("caverns", "tuning_fork", "Crystal Tuning Fork", "Drowned Village", 1700, "BDB2FF", -245, 145, "Matches the Singing Spire exactly."),
	R("caverns", "miners_lamp", "Miner's Lamp", "Drowned Village", 1600, "FFD166", 145, -225, "It was still lit."),
	R("city", "bronze_mask", "Bronze Mask", "Builders", 3200, "B08D57", 205, -95, "Made for a face with wider-set eyes.", "grand_temple"),
	R("city", "eighth_statue", "The Ninth Statuette", "Builders", 3600, "7DE2D1", -215, 185, "It would fit the empty plinth."),
	R("city", "star_dial", "Star Dial", "Builders", 3900, "F2CF7C", 35, -285, "Still turning, very slowly."),
	R("vents", "ceramic_key", "Ceramic Key", "Builders", 5200, "FF8243", 225, -165, "Fits no lock in the city. There are other places to try."),
	R("vents", "bathysphere_tape", "Recording Tape", "Last Expedition", 5400, "4A4A4A", 15, 335, "Forty minutes of breathing, then a second person joins in."),
	R("trench", "sub_plate", "Unlisted Hull Plate", "Last Expedition", 9000, "9FB3C8", 165, -235, "The manufacturing date is next year.", "deep_wreck"),
	R("trench", "choir_recording", "Choir Recording", "Last Expedition", 9800, "4361EE", -175, -185, "Blank when played. The recorder disagrees."),
	R("hadal", "veil_lens", "Veil Lens", "Last Expedition", 15000, "E27BFF", 205, 145, "Everything looks further away through it, including the past."),
	R("hadal", "your_logbook", "Your Logbook", "Last Expedition", 20000, "FFFFFF", 15, 325, "It is your handwriting. You have not written this part yet."),
}

Relics.ById = {} :: { [string]: any }
for _, relic in Relics.List do
	Relics.ById[relic.id] = relic
end

return Relics
