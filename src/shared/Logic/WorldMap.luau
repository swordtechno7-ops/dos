--!strict
--!native
-- The shape of the ocean as pure functions of position, so the server (terrain, validation) and
-- every client (decor, creature motion, map) agree without sending any data.
-- Coordinates are studs. The surface is Y = 0, so depth = -Y.
local Shared = script.Parent.Parent
local Landmarks = require(Shared.Config.Landmarks)
local Regions = require(Shared.Config.Regions)
local Util = require(Shared.Util)

local WorldMap = {}

WorldMap.Radius = 2700
WorldMap.SwimLimit = 2620
WorldMap.StationRadius = 44 -- dry interior radius
WorldMap.StationHeight = 30
WorldMap.StationZone = 95 -- shopping, docking and recharging range
WorldMap.CellSize = 300 -- chart cells

-- Haven Harbour: the island where everyone starts. `ground` is its height above the sea.
WorldMap.Harbour = { x = 430, z = -70, ground = 8, zone = 300, hillX = -108, hillZ = -80 }

local SEED = 41.7
local noise = math.noise
local byId: { [string]: Regions.Region } = {}
for _, region in Regions do
	byId[region.id] = region
end
WorldMap.RegionById = byId

export type Place = { id: string, name: string, order: number, accent: string }
-- Everywhere with terminals: one station per region, plus the harbour.
WorldMap.StationById = { harbour = { id = "harbour", name = "Haven Harbour", order = 1, accent = "FFC27A" } } :: { [string]: Place }
for _, region in Regions do
	WorldMap.StationById[region.id] = { id = region.id, name = region.station, order = region.order, accent = region.accent }
end

local function fbm(x: number, z: number, scale: number, seed: number): number
	return noise(x / scale, z / scale, seed) + noise(x / scale * 2.1, z / scale * 2.1, seed + 9) * 0.45 + noise(x / scale * 5, z / scale * 5, seed + 21) * 0.14
end

-- Horizontal region, ignoring depth.
function WorldMap.columnRegion(x: number, z: number): (Regions.Region, number)
	local best, bestDistance = Regions[1], math.huge
	for _, region in Regions do
		local dx, dz = x - region.x, z - region.z
		local distance = math.sqrt(dx * dx + dz * dz) / region.radius
		if distance < bestDistance then
			best, bestDistance = region, distance
		end
	end
	return best, bestDistance
end

-- Region at a point: shallow water above a deep region belongs to the Blue Expanse.
function WorldMap.regionAt(position: Vector3): Regions.Region
	local region = WorldMap.columnRegion(position.X, position.Z)
	if -position.Y < region.top then
		return byId.expanse
	end
	return region
end

-- Raises the seabed into the harbour island: level ground, a beach, then a slope down to the reef.
local function island(x: number, z: number, depth: number): number
	local harbour = WorldMap.Harbour
	local dx, dz = x - harbour.x, z - harbour.z
	local distance = math.sqrt(dx * dx + dz * dz)
	if distance > 330 then
		return depth
	end
	local coast = distance + noise(x / 55, z / 55, SEED + 80) * 16
	local height = harbour.ground - 14 * Util.smoothstep(150, 196, coast)
	local hx, hz = dx - harbour.hillX, dz - harbour.hillZ
	height += 22 * (1 - Util.smoothstep(16, 50, math.sqrt(hx * hx + hz * hz)))
	return -(height + (-depth - height) * Util.smoothstep(190, 305, coast))
end

-- Seabed depth at a column. Positive under water, negative where the island rises above it.
type Site = { x: number, z: number, depth: number }
local sites: { Site } = {}

function WorldMap.floorDepth(x: number, z: number): number
	local total, depth, amp = 0, 0, 0
	local stationDepth, stationDistance = 0, math.huge
	for _, region in Regions do
		local dx, dz = x - region.x, z - region.z
		local squared = dx * dx + dz * dz
		local d2 = squared / (region.radius * region.radius)
		local weight = 1 / ((d2 + 0.02) * (d2 + 0.02))
		total += weight
		depth += weight * region.floor
		amp += weight * region.amp
		if squared < stationDistance then
			stationDistance = squared
			stationDepth = region.floor
		end
	end
	depth /= total
	amp /= total
	depth += math.clamp(fbm(x, z, 210, SEED), -1.2, 1.2) * amp
	-- Flat pad under each station.
	local pad = Util.smoothstep(100, 180, math.sqrt(stationDistance))
	depth = stationDepth + (depth - stationDepth) * pad
	-- Level ground under the structures divers can enter.
	for _, site in sites do
		local dx, dz = x - site.x, z - site.z
		local squared = dx * dx + dz * dz
		if squared < 150 * 150 then
			depth = site.depth + (depth - site.depth) * Util.smoothstep(80, 150, math.sqrt(squared))
		end
	end
	-- Continental ridge around the edge of the map.
	local edge = Util.smoothstep(WorldMap.Radius - 260, WorldMap.Radius, math.sqrt(x * x + z * z))
	depth = depth + (18 - depth) * edge
	return island(x, z, math.max(depth, 16))
end

do
	local found: { Site } = {}
	for _, entry in Landmarks.List do
		if Landmarks.Sites[entry.build] then
			local region = byId[entry.region]
			local x, z = region.x + entry.x, region.z + entry.z
			table.insert(found, { x = x, z = z, depth = WorldMap.floorDepth(x, z) })
		end
	end
	sites = found
end

-- True where client scenery would grow through a structure.
function WorldMap.inSite(x: number, z: number): boolean
	for _, site in sites do
		if (x - site.x) ^ 2 + (z - site.z) ^ 2 < Landmarks.SiteRadius ^ 2 then
			return true
		end
	end
	return false
end

-- Cavern roof: returns the depth of its underside and its top, or nil where there is an opening.
function WorldMap.ceiling(x: number, z: number): (number?, number?)
	local region = byId.caverns
	local dx, dz = x - region.x, z - region.z
	local distance = math.sqrt(dx * dx + dz * dz)
	if distance > region.radius * 0.8 or distance < 120 then
		return nil, nil
	end
	if noise(x / 130, z / 130, SEED + 50) > 0.2 then
		return nil, nil
	end
	local underside = region.floor - 105 + noise(x / 60, z / 60, SEED + 60) * 22
	return underside, underside - 26
end

function WorldMap.stationPosition(regionId: string): Vector3
	if regionId == "harbour" then
		return Vector3.new(WorldMap.Harbour.x, WorldMap.Harbour.ground + 1, WorldMap.Harbour.z)
	end
	-- Decks stand clear of the seabed, because smooth terrain swells above its nominal height.
	local region = byId[regionId]
	return Vector3.new(region.x, -region.floor + 7, region.z)
end

-- Whether a diver near the harbour should be on their feet. Entering and leaving the water use
-- different heights so that standing in the shallows does not flicker between the two.
function WorldMap.afoot(position: Vector3, walking: boolean): boolean
	local harbour = WorldMap.Harbour
	local dx, dz = position.X - harbour.x, position.Z - harbour.z
	if dx * dx + dz * dz > harbour.zone * harbour.zone then
		return false
	elseif walking then
		return position.Y > -1.6
	end
	return position.Y > 1.5 or (position.Y > -3 and WorldMap.floorDepth(position.X, position.Z) < 3)
end

-- Station whose zone contains the point, plus whether the point is inside the dry dome.
function WorldMap.stationAt(position: Vector3): (string?, boolean)
	local harbour = WorldMap.Harbour
	local hx, hz = position.X - harbour.x, position.Z - harbour.z
	if hx * hx + hz * hz < harbour.zone * harbour.zone and position.Y > -45 then
		return "harbour", position.Y > -1.7
	end
	for _, region in Regions do
		local offset = position - WorldMap.stationPosition(region.id)
		if math.abs(offset.X) < 100 and math.abs(offset.Z) < 100 and offset.Y > -20 then
			local flat = math.sqrt(offset.X * offset.X + offset.Z * offset.Z)
			if flat < WorldMap.StationZone and offset.Y < 75 then
				-- The dome is a hemisphere, so the dry volume narrows with height.
				local radius = WorldMap.StationRadius
				local dry = offset.Y > -2 and flat * flat + math.max(offset.Y, 0) ^ 2 * 1.6 < radius * radius
				return region.id, dry
			end
		end
	end
	return nil, false
end

function WorldMap.cellKey(position: Vector3): string
	return string.format("%d_%d", math.floor(position.X / WorldMap.CellSize), math.floor(position.Z / WorldMap.CellSize))
end

function WorldMap.insideWorld(position: Vector3): boolean
	return position.X * position.X + position.Z * position.Z < WorldMap.SwimLimit * WorldMap.SwimLimit
end

return WorldMap
