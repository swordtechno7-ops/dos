--!strict
--!native
-- The shape of the ocean as pure functions of position, so the server (terrain, validation) and
-- every client (decor, creature motion, map) agree without sending any data.
-- Coordinates are studs. The surface is Y = 0, so depth = -Y.
local Shared = script.Parent.Parent
local Regions = require(Shared.Config.Regions)
local Util = require(Shared.Util)

local WorldMap = {}

WorldMap.Radius = 2700
WorldMap.SwimLimit = 2620
WorldMap.StationRadius = 44 -- dry interior radius
WorldMap.StationHeight = 30
WorldMap.StationZone = 95 -- shopping, docking and recharging range
WorldMap.CellSize = 300 -- chart cells

local SEED = 41.7
local noise = math.noise
local byId: { [string]: Regions.Region } = {}
for _, region in Regions do
	byId[region.id] = region
end
WorldMap.RegionById = byId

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

-- Seabed depth (positive number) at a column.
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
	local pad = Util.smoothstep(70, 150, math.sqrt(stationDistance))
	depth = stationDepth + (depth - stationDepth) * pad
	-- Continental ridge around the edge of the map.
	local edge = Util.smoothstep(WorldMap.Radius - 260, WorldMap.Radius, math.sqrt(x * x + z * z))
	depth = depth + (18 - depth) * edge
	return math.max(depth, 16)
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
	local region = byId[regionId]
	return Vector3.new(region.x, -region.floor + 2, region.z)
end

-- Station whose zone contains the point, plus whether the point is inside the dry dome.
function WorldMap.stationAt(position: Vector3): (string?, boolean)
	for _, region in Regions do
		local offset = position - WorldMap.stationPosition(region.id)
		if math.abs(offset.X) < 100 and math.abs(offset.Z) < 100 and offset.Y > -20 then
			local flat = math.sqrt(offset.X * offset.X + offset.Z * offset.Z)
			if flat < WorldMap.StationZone and offset.Y < 75 then
				-- The dome is a hemisphere, so the dry volume narrows with height.
				local radius = WorldMap.StationRadius
				local dry = offset.Y > -6 and flat * flat + math.max(offset.Y, 0) ^ 2 * 1.6 < radius * radius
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
