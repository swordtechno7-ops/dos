--!strict
--!native
-- Creature movement is a deterministic function of its record and the server clock. The server uses it
-- to validate scans and photos; clients use it to draw. Nothing is sent while a creature moves.
local Shared = script.Parent.Parent
local Species = require(Shared.Config.Species)
local WorldMap = require(script.Parent.WorldMap)

export type Record = {
	id: number,
	species: string,
	home: Vector3,
	seed: number,
	flee: { at: number, dir: Vector3 }?,
	variant: boolean?, -- prismatic colour form
}

local CreatureMotion = {}

CreatureMotion.FleeTime = 14

-- Speed and wander radius by body type: { angular speed, horizontal radius, vertical radius }
local STYLE: { [string]: { number } } = {
	fish = { 0.22, 14, 3 }, slender = { 0.34, 24, 4 }, disc = { 0.2, 11, 3 }, puffer = { 0.15, 9, 3 },
	lionfish = { 0.1, 8, 2 }, shark = { 0.17, 34, 6 }, hammerhead = { 0.16, 38, 7 }, marlin = { 0.3, 46, 7 },
	dolphin = { 0.3, 34, 8 }, ray = { 0.13, 26, 5 }, eel = { 0.16, 10, 1 }, ribbon = { 0.1, 16, 9 },
	gulper = { 0.1, 14, 6 }, angler = { 0.08, 10, 3 }, seahorse = { 0.08, 4, 2 }, jelly = { 0.06, 8, 7 },
	comb = { 0.07, 9, 6 }, siphon = { 0.04, 12, 5 }, squid = { 0.22, 18, 6 }, octopus = { 0.12, 9, 3 },
	nautilus = { 0.08, 9, 5 }, turtle = { 0.12, 28, 6 }, mola = { 0.07, 18, 6 }, whale = { 0.055, 70, 10 },
	serpent = { 0.07, 60, 12 }, stag = { 0.06, 26, 0 }, crab = { 0.09, 7, 0 }, lobster = { 0.07, 6, 0 },
	shrimp = { 0.14, 5, 1 }, star = { 0.01, 3, 0 }, urchin = { 0.008, 2, 0 }, slug = { 0.015, 3, 0 }, worm = { 0, 0, 0 },
}

function CreatureMotion.onFloor(species: Species.Species): boolean
	return species.band == "B"
end

-- Distance from a creature's origin to the seabed when it rests on it.
function CreatureMotion.restHeight(species: Species.Species): number
	local body = species.body
	if body == "star" or body == "slug" then
		return species.size * 0.12
	elseif body == "worm" then
		return 0
	elseif body == "stag" then
		return species.size * 0.55
	elseif body == "crab" or body == "lobster" or body == "shrimp" then
		return species.size * 0.3
	end
	return species.size * 0.3 + 0.6
end

function CreatureMotion.position(record: Record, now: number): Vector3
	local species = Species.ById[record.species]
	local style = STYLE[species.body]
	local seed = record.seed
	-- Vary pace per individual, and let small animals of a type move a little quicker.
	local t = now * style[1] * (0.8 + (seed % 1) * 0.4) + seed * 7
	local radius = style[2]
	local home = record.home
	local x = home.X + (math.cos(t) * 0.75 + math.cos(t * 0.37 + seed) * 0.35) * radius
	local z = home.Z + (math.sin(t * 0.83 + seed) * 0.75 + math.sin(t * 0.29) * 0.35) * radius
	local y = home.Y + math.sin(t * 0.61 + seed * 3) * style[3]

	local flee = record.flee
	if flee then
		-- Dart away, then ease back over FleeTime seconds.
		local age = now - flee.at
		if age > 0 and age < CreatureMotion.FleeTime then
			local out = math.min(age / 1.2, 1)
			local back = 1 - math.clamp((age - 6) / (CreatureMotion.FleeTime - 6), 0, 1)
			local push = flee.dir * (out * out * (3 - 2 * out)) * (back * back * (3 - 2 * back)) * 55
			x += push.X
			y += push.Y
			z += push.Z
		end
	end

	local ground = -WorldMap.floorDepth(x, z)
	if CreatureMotion.onFloor(species) then
		y = ground + CreatureMotion.restHeight(species) + style[3] * 0.5 * (1 + math.sin(t))
	else
		y = math.clamp(y, math.min(ground + species.size * 0.4 + 3, -3), -3)
	end
	return Vector3.new(x, y, z)
end

-- Position and facing.
function CreatureMotion.cframe(record: Record, now: number): CFrame
	local here = CreatureMotion.position(record, now)
	local ahead = CreatureMotion.position(record, now + 0.35)
	local direction = ahead - here
	local species = Species.ById[record.species]
	if CreatureMotion.onFloor(species) then
		direction = Vector3.new(direction.X, 0, direction.Z)
	end
	if direction.Magnitude < 0.02 then
		return CFrame.new(here) * CFrame.Angles(0, record.seed, 0)
	end
	return CFrame.lookAt(here, here + direction)
end

return CreatureMotion
