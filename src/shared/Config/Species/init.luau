--!strict
-- Collates every regional species file into one validated, read-only database.
-- To add a species, add one S(...) line to a regional file: IDs are derived from the name, so never
-- rename a species after release or players will lose their record of it.
local Config = script.Parent
local Economy = require(Config.Economy)
local Rarity = require(Config.Rarity)
local Regions = require(Config.Regions)
local Util = require(Config.Parent.Util)

export type Species = {
	id: string,
	index: number,
	name: string,
	latin: string,
	body: string,
	rarity: number,
	size: number,
	colors: { string },
	band: string,
	habitat: string,
	desc: string,
	region: string,
	depth: { number },
	time: string,
	hidden: boolean,
	glow: boolean,
	researchValue: number,
	discoveryValue: number,
	photoValue: number,
	sampleValue: number,
	spawnText: string,
}

local Species = {}
Species.List = {} :: { Species }
Species.ById = {} :: { [string]: Species }
Species.ByRegion = {} :: { [string]: { Species } }

local SOURCES = {
	coral = require(script.coral),
	expanse = require(script.expanse),
	forest = require(script.forest),
	caverns = require(script.caverns),
	city = require(script.city),
	vents = require(script.vents),
	trench = require(script.trench),
	hadal = require(script.hadal),
}

-- Depth bands as fractions of the region's water column.
local BANDS = {
	S = { 0.05, 0.5 }, -- shallow
	M = { 0.25, 0.85 }, -- mid-water
	D = { 0.6, 0.97 }, -- deep
	B = { 1, 1 }, -- seabed
}

local function round(value: number): number
	return math.max(1, math.floor(value + 0.5))
end

for _, region in Regions do
	local list: { Species } = {}
	Species.ByRegion[region.id] = list
	local function add(name: string, latin: string, body: string, rarity: number, size: number, c1: string, c2: string, c3: string, band: string, habitat: string, desc: string, options: any?)
		local opts = options or {}
		local id = Util.slug(name)
		assert(not Species.ById[id], "Duplicate species " .. name)
		local range = Rarity[rarity].value
		-- Position inside the rarity's value range: mostly region depth, partly per-species variety.
		local t = math.clamp((region.order - 1) / 7 * 0.7 + Util.hash01(id) * 0.3, 0, 1)
		local value = range[1] + (range[2] - range[1]) * t
		local span = (BANDS :: any)[band]
		local depth
		if band == "B" then
			depth = { round(region.floor - region.amp), round(region.floor + region.amp) }
		else
			local column = region.floor - region.top
			depth = { round(region.top + column * span[1]), round(region.top + column * span[2]) }
		end
		local time = if opts.night then "night" elseif opts.day then "day" else "any"
		local spawnText = if time == "night" then "Active at night" elseif time == "day" then "Active by day" else "Active at all hours"
		if opts.hidden then
			spawnText ..= "; invisible without an Experimental Scanner or ultraviolet light"
		end
		local entry: Species = {
			id = id,
			index = #Species.List + 1,
			name = name,
			latin = latin,
			body = body,
			rarity = rarity,
			size = size,
			colors = { c1, c2, c3 },
			band = band,
			habitat = habitat,
			desc = desc,
			region = region.id,
			depth = depth,
			time = time,
			hidden = opts.hidden == true,
			glow = opts.glow == true,
			researchValue = round(value),
			discoveryValue = round(value * Economy.DiscoveryMultiplier),
			photoValue = round(value * Economy.PhotoMultiplier),
			sampleValue = round(value * Economy.SampleMultiplier),
			spawnText = spawnText,
		}
		table.insert(Species.List, entry)
		table.insert(list, entry)
		Species.ById[id] = entry
	end
	SOURCES[region.id](add)
end

return Species
