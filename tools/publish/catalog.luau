-- lune run tools/publish/catalog
-- Writes publish/shop.json, the list setup.py creates on Roblox, from src/shared/Config.
-- Run it after changing a name, price or description in Monetization.luau or Cosmetics.luau.
local fs = require("@lune/fs")
local Harness = require("../../tests/harness")

local world = Harness.new()
local Monetization = world.shared("Config", "Monetization")
local lines = {}
local function add(entry, kind)
	table.insert(lines, string.format('  {"key": "%s", "kind": "%s", "name": "%s", "robux": %d, "desc": "%s"}', entry.key, kind, entry.name, entry.robux, entry.desc))
end
for _, pass in Monetization.Passes do
	add(pass, "pass")
end
for _, product in Monetization.Products do
	add(product, product.kind)
end
fs.writeFile("publish/shop.json", "[\n" .. table.concat(lines, ",\n") .. "\n]\n")
print(#lines .. " items written to publish/shop.json")
