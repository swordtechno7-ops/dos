--!strict
-- Works out where an objective can be completed. Returns nil when there is nowhere special to go,
-- such as "scan 3 creatures", or a region objective once the diver is in that region.
-- Text may contain {Shop} and other binding names; UI/Hints turns them into the player's controls.
local Shared = script.Parent.Parent
local Landmarks = require(Shared.Config.Landmarks)
local Regions = require(Shared.Config.Regions)
local Relics = require(Shared.Config.Relics)
local WorldMap = require(Shared.Logic.WorldMap)

export type Here = { position: Vector3, region: string, station: string? }
export type Guide = {
	text: string,
	label: string?, -- short name for the marker
	position: Vector3?,
}

local ObjectiveGuide = {}

-- Events that happen anywhere inside a region. They need directions only when the objective names one.
local ANYWHERE = { scan = true, photo = true, discover = true, sample = true, mineral = true } :: { [string]: boolean }

local function seabed(x: number, z: number, above: number): Vector3
	return Vector3.new(x, above - WorldMap.floorDepth(x, z), z)
end

local function locked(region: any): Guide
	return { text = "First unlock the " .. region.name .. ": {Shop}, then Region Access." }
end

-- Directions to a place in another region: transit when it is available from here, otherwise swim.
local function toward(region: any, profile: any, here: Here, text: string, label: string, position: Vector3): Guide
	if WorldMap.columnRegion(here.position.X, here.position.Z).id ~= region.id and here.station and here.station ~= region.id and profile.stations[region.id] then
		return { text = "Open the map ({Map}) and take the transit pod to " .. region.station .. ".", label = label, position = position }
	end
	return { text = text, label = label, position = position }
end

local function nearest(options: { { any } }, from: Vector3): { any }?
	local best: { any }?, bestDistance = nil, math.huge
	for _, option in options do
		local distance = (option[1] - from).Magnitude
		if distance < bestDistance then
			best, bestDistance = option, distance
		end
	end
	return best
end

local function sell(profile: any, here: Here): Guide?
	if next(profile.cargo) == nil then
		return nil -- finds come first
	elseif here.station then
		return { text = "You can sell right here: {Sell}." }
	end
	local options = { { WorldMap.stationPosition("harbour"), "Haven Harbour" } }
	for _, region in Regions do
		if profile.regions[region.id] then
			table.insert(options, { WorldMap.stationPosition(region.id) + Vector3.new(0, 10, 0), region.station })
		end
	end
	local place = nearest(options, here.position) :: { any }
	return { text = "Sell at " .. place[2] .. ".", label = place[2], position = place[1] }
end

local function landmark(objective: any, profile: any, here: Here): Guide?
	local region = WorldMap.RegionById[objective.region or here.region]
	if not profile.regions[region.id] then
		return locked(region)
	end
	local options = {}
	for _, entry in Landmarks.List do
		if entry.region == region.id and not profile.landmarks[entry.id] then
			table.insert(options, { seabed(region.x + entry.x, region.z + entry.z, 14) })
		end
	end
	local place = nearest(options, here.position)
	return if place then toward(region, profile, here, "Swim to the unexplored place in the " .. region.name .. ".", "Unexplored place", place[1]) else nil
end

local function relic(objective: any, profile: any, here: Here): Guide?
	local region = WorldMap.RegionById[objective.region or here.region]
	if not profile.regions[region.id] then
		return locked(region)
	end
	local options = {}
	for _, entry in Relics.List do
		if entry.region == region.id and not profile.relics[entry.id] then
			-- Relics hidden in a structure are the diver's to find: only the building is given away.
			local site = if entry.site then Landmarks.ById[entry.site] else nil
			local x, z = region.x + (site or entry).x, region.z + (site or entry).z
			table.insert(options, { seabed(x, z, if site then 14 else 3), if site then "Search inside " .. site.name .. " for the relic." else "Pick up the relic in the " .. region.name .. "." })
		end
	end
	local place = nearest(options, here.position)
	return if place then toward(region, profile, here, place[2], "Relic", place[1]) else nil
end

-- A spot with open water down to `need` metres, as close to the station as possible.
local spots: { [string]: Vector3 | false } = {}
local function deepSpot(region: any, need: number): Vector3?
	local key = region.id .. need
	if spots[key] == nil then
		spots[key] = false
		for ring = 0.15, 0.85, 0.05 do
			for step = 0, 23 do
				local angle = step / 24 * math.pi * 2
				local x, z = region.x + math.cos(angle) * ring * region.radius, region.z + math.sin(angle) * ring * region.radius
				if not spots[key] and WorldMap.floorDepth(x, z) > need + 8 and WorldMap.columnRegion(x, z) == region and not WorldMap.ceiling(x, z) and not WorldMap.inSite(x, z) then
					spots[key] = Vector3.new(x, -need, z)
				end
			end
		end
	end
	return spots[key] or nil
end

local function depth(objective: any, profile: any, here: Here): Guide?
	local closed: any = nil
	for _, region in Regions do
		local spot = if region.top <= objective.need then deepSpot(region, objective.need) else nil
		if spot then
			if profile.regions[region.id] then
				return toward(region, profile, here, string.format("Dive to %d m in the %s. Check your depth limit.", objective.need, region.name), "Dive here", spot)
			end
			closed = closed or region
		end
	end
	return if closed then locked(closed) else nil
end

local function chart(profile: any, here: Here): Guide?
	local size = WorldMap.CellSize
	local reach = math.ceil(WorldMap.Radius / size)
	local best: Vector3?, bestDistance = nil, math.huge
	for cx = -reach, reach - 1 do
		for cz = -reach, reach - 1 do
			local x, z = (cx + 0.5) * size, (cz + 0.5) * size
			local distance = (x - here.position.X) ^ 2 + (z - here.position.Z) ^ 2
			if distance < bestDistance and not profile.cells[cx .. "_" .. cz] and WorldMap.insideWorld(Vector3.new(x, 0, z)) and profile.regions[WorldMap.columnRegion(x, z).id] then
				local floor = WorldMap.floorDepth(x, z)
				if floor > 12 then
					best, bestDistance = Vector3.new(x, math.clamp(here.position.Y, 8 - floor, -4), z), distance
				end
			end
		end
	end
	return if best then { text = "Swim through the nearest uncharted sector.", label = "Uncharted sector", position = best } else nil
end

function ObjectiveGuide.find(objective: any, profile: any, here: Here): Guide?
	local event = objective.event
	if event == "sell" then
		return sell(profile, here)
	elseif event == "landmark" then
		return landmark(objective, profile, here)
	elseif event == "relic" then
		return relic(objective, profile, here)
	elseif event == "depth" then
		return depth(objective, profile, here)
	elseif event == "map" then
		return chart(profile, here)
	elseif not ANYWHERE[event] or not objective.region or here.region == objective.region then
		return nil
	end
	local region = WorldMap.RegionById[objective.region]
	if not profile.regions[region.id] then
		return locked(region)
	elseif WorldMap.columnRegion(here.position.X, here.position.Z) == region then
		return { text = string.format("Dive below %d m to enter the %s.", region.top, region.name) }
	end
	return toward(region, profile, here, "Go to the " .. region.name .. ".", region.name, WorldMap.stationPosition(region.id) + Vector3.new(0, 45, 0))
end

return ObjectiveGuide
