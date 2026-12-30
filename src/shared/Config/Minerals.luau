--!strict
-- `precious` deposits need the Geological Scanner. `regions` maps region order range.
local Minerals = {}

Minerals.List = {
	{ id = "calcite", name = "Calcite Nodule", value = 18, weight = 100, color = "E9E1C9", regions = { 1, 3 }, precious = false, desc = "Pale carbonate built up in warm, still water." },
	{ id = "coquina", name = "Coquina Stone", value = 26, weight = 70, color = "D9B08C", regions = { 1, 2 }, precious = false, desc = "Cemented shell fragments, each a tiny record of the reef." },
	{ id = "seaglass", name = "Volcanic Sea Glass", value = 60, weight = 25, color = "57C7A5", regions = { 1, 3 }, precious = true, desc = "Quenched lava tumbled smooth by the current." },
	{ id = "manganese", name = "Manganese Nodule", value = 55, weight = 90, color = "3B3F46", regions = { 2, 5 }, precious = false, desc = "Grows a few millimetres every million years." },
	{ id = "amberwood", name = "Drowned Amber", value = 120, weight = 40, color = "E08A2B", regions = { 3, 3 }, precious = true, desc = "Resin from the forest, hardened after it sank." },
	{ id = "amethyst", name = "Abyssal Amethyst", value = 170, weight = 60, color = "9B6BFF", regions = { 4, 4 }, precious = false, desc = "Hangs in curtains from the cavern roof." },
	{ id = "prismatine", name = "Prismatine", value = 420, weight = 18, color = "7DF0FF", regions = { 4, 5 }, precious = true, desc = "Splits a flashlight beam into six colours." },
	{ id = "orichalc", name = "Orichalc Ore", value = 520, weight = 40, color = "E6A84B", regions = { 5, 5 }, precious = true, desc = "The builders of the city lined every doorway with it." },
	{ id = "sulphide", name = "Black Sulphide", value = 300, weight = 80, color = "4B4538", regions = { 6, 7 }, precious = false, desc = "Metal-rich crust broken from a dead chimney." },
	{ id = "emberstone", name = "Emberstone", value = 780, weight = 26, color = "FF6A2B", regions = { 6, 6 }, precious = true, desc = "Still warm. Nobody has established why." },
	{ id = "voidslate", name = "Void Slate", value = 640, weight = 60, color = "2A3260", regions = { 7, 8 }, precious = false, desc = "Absorbs nearly all light that touches it." },
	{ id = "trenchdiamond", name = "Trench Diamond", value = 1700, weight = 14, color = "DDF3FF", regions = { 7, 8 }, precious = true, desc = "Pressed out of the wall by the weight of the ocean." },
	{ id = "veilcrystal", name = "Veil Crystal", value = 2600, weight = 12, color = "E27BFF", regions = { 8, 8 }, precious = true, desc = "Hums at a frequency that instruments record and people do not hear." },
}

Minerals.ById = {} :: { [string]: any }
for _, mineral in Minerals.List do
	Minerals.ById[mineral.id] = mineral
end

function Minerals.forRegion(order: number): { any }
	local result = {}
	for _, mineral in Minerals.List do
		if order >= mineral.regions[1] and order <= mineral.regions[2] then
			table.insert(result, mineral)
		end
	end
	return result
end

return Minerals
