--!strict
-- Discoverable locations. `x`/`z` are offsets from the region centre; `build` names a function in
-- Build/PropBuilder.
local Landmarks = {}
Landmarks.Radius = 65 -- how close a diver must get to log the location
-- Builds in Build/SiteBuilder that divers can enter. Each stands on level ground, clear of scenery.
Landmarks.Sites = { freighter = true, sanctum = true, submarine = true } :: { [string]: boolean }
Landmarks.SiteRadius = 84

local function L(region: string, id: string, name: string, build: string, x: number, z: number, desc: string)
	return { region = region, id = id, name = name, build = build, x = x, z = z, desc = desc }
end

Landmarks.List = {
	L("coral", "old_anchor", "The Old Anchor", "anchor", 190, 120, "An anchor taller than a house. No ship of that size was ever reported lost here."),
	L("coral", "clownfish_arch", "Sunbeam Arch", "arch", -210, 90, "A limestone arch that frames the noon sun."),
	L("coral", "gullwing", "Wreck of the Gullwing", "wreck", 120, -260, "A survey boat that sank a day's work short of finishing the first reef map."),
	L("coral", "giant_clam", "Grandmother Clam", "clam", -150, -240, "Alive, and by its rings about four hundred years old."),
	L("coral", "blue_hole", "The Lookout Stones", "monoliths", 40, 370, "Stones set in a line that points out to deeper water."),
	L("expanse", "seamount", "Warden's Seamount", "spire", 240, 60, "Hammerheads circle it. Always anticlockwise."),
	L("expanse", "freighter", "MV Halcyon", "freighter", -230, 190, "Upright on the plain with its cargo doors open. Swim in."),
	L("expanse", "whale_fall", "The Whale Fall", "skeleton", 80, -290, "One death that has fed a whole community for decades."),
	L("expanse", "buoy_line", "Broken Buoy Line", "buoys", -260, -140, "Sensors cut loose from below."),
	L("expanse", "twin_rocks", "The Twins", "monoliths", 60, 330, "Two identical pillars forty metres apart."),
	L("forest", "elder_tree", "The Elder Tree", "tree", 150, 200, "Forty people could not link arms around it."),
	L("forest", "ranger_cabin", "Ranger's Cabin", "ruin", -240, 80, "The kettle is still on the stove."),
	L("forest", "root_gate", "Root Gate", "arch", 220, -170, "Roots grown into a doorway, or trained into one."),
	L("forest", "ring_grove", "The Ring Grove", "monoliths", -120, -260, "Nothing grows inside the ring."),
	L("forest", "log_jam", "Cathedral of Logs", "tree", -60, 310, "Fallen trunks leaning together over open floor."),
	L("caverns", "great_geode", "The Great Geode", "geode", 200, 150, "Big enough to park a submarine in. People have."),
	L("caverns", "singing_spire", "Singing Spire", "crystalspire", -230, 130, "Tap it and the note takes nine minutes to fade."),
	L("caverns", "miners_camp", "Miners' Camp", "ruin", 130, -240, "Tools laid out neatly. No sign of the miners."),
	L("caverns", "mirror_wall", "Mirror Wall", "crystalspire", -160, -230, "Your reflection is a little late."),
	L("caverns", "stone_bridge", "Stone Bridge", "arch", -20, 330, "Spans a gap nobody has found the bottom of."),
	L("city", "north_gate", "The North Gate", "gate", 60, 300, "The doors open inwards. The bolts are on the outside."),
	L("city", "grand_temple", "The Grand Temple", "sanctum", 190, -110, "Eight statues in the corridors, and one empty plinth behind the inner wall."),
	L("city", "colossus", "The Fallen Colossus", "statue", -210, -150, "It fell facing the trench."),
	L("city", "archive", "The Archive", "temple", -230, 170, "Most of the shelves have been reorganised recently."),
	L("city", "observatory", "The Observatory", "gate", 20, -300, "Built to look at the sky, a kilometre underwater."),
	L("vents", "forge_chimney", "Forge Chimney", "chimney", 170, 160, "The tallest active chimney in the region."),
	L("vents", "glass_river", "River of Glass", "monoliths", -220, 100, "Lava that froze as it crossed the floor."),
	L("vents", "black_garden", "The Black Garden", "chimney", 210, -180, "Hundreds of small chimneys in neat rows."),
	L("vents", "caldera_rim", "Caldera Rim", "spire", -130, -260, "The compass does not work here."),
	L("vents", "lost_bathysphere", "Bathysphere No. 4", "bathysphere", 0, 320, "Hatch open. Logs end mid-sentence."),
	L("trench", "last_ledge", "The Last Ledge", "monoliths", 180, 170, "Below this point the older charts are blank."),
	L("trench", "bone_field", "The Bone Field", "skeleton", -230, 130, "No two skeletons are the same species."),
	L("trench", "deep_wreck", "The Unlisted Wreck", "submarine", 150, -250, "A submarine of a design nobody has built."),
	L("trench", "sleeper", "The Sleeper", "statue", -190, -200, "Carved from the wall in one piece. Its eyes are closed."),
	L("trench", "signal_tower", "Signal Tower", "spire", 10, 330, "It transmits every eleven hours."),
	L("hadal", "brine_lake", "The Brine Lake", "pool", 190, 130, "A lake with a shore and waves, under two kilometres of sea."),
	L("hadal", "black_pillars", "The Black Pillars", "monoliths", -220, 120, "Their spacing is exact to the millimetre."),
	L("hadal", "inverted_temple", "The Inverted Temple", "temple", 140, -250, "The stairs lead down to the roof."),
	L("hadal", "veil_gate", "The Veil Gate", "gate", -160, -240, "It is the same gate as the one in the city."),
	L("hadal", "the_bottom", "The Bottom", "pool", 0, 340, "You made it. Something has been here before you."),
}

Landmarks.ById = {} :: { [string]: any }
for _, landmark in Landmarks.List do
	Landmarks.ById[landmark.id] = landmark
end

return Landmarks
