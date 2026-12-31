--!strict
-- Large structures divers can swim inside. Each builds around a CFrame whose origin is the middle of its
-- lowest floor, and returns hiding places: the first holds the site's relic, the rest hold salvage.
local Make = require(script.Parent.Make)

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi
local color = Make.color

local SiteBuilder = {}

type Box = (Vector3, CFrame, Color3, Enum.Material, boolean?) -> BasePart

local function boxes(origin: CFrame, parent: Instance): Box
	return function(size: Vector3, offset: CFrame, tint: Color3, material: Enum.Material, soft: boolean?): BasePart
		return Make.part({ size = size, cf = origin * offset, color = tint, material = material, collide = not soft, parent = parent })
	end
end

local function shape(origin: CFrame, parent: Instance, kind: string, size: Vector3, offset: CFrame, tint: Color3, material: Enum.Material, soft: boolean?): BasePart
	return Make.part({ shape = kind, size = size, cf = origin * offset, color = tint, material = material, collide = not soft, parent = parent })
end

local function lamp(origin: CFrame, parent: Instance, offset: CFrame, tint: string, range: number)
	local orb = shape(origin, parent, "ball", V(1.6, 1.6, 1.6), offset, color(tint), M.Neon, true)
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color(tint), range, 1.8
	light.Parent = orb
end

-- A wall across the X axis with one doorway, `door` = { centre, width, height }.
local function doorway(box: Box, width: number, height: number, thick: number, at: CFrame, door: { number }, tint: Color3, material: Enum.Material)
	local left, right = door[1] - door[2] / 2 + width / 2, width / 2 - door[1] - door[2] / 2
	if left > 0 then
		box(V(left, height, thick), at * N(-width / 2 + left / 2, height / 2, 0), tint, material)
	end
	if right > 0 then
		box(V(right, height, thick), at * N(width / 2 - right / 2, height / 2, 0), tint, material)
	end
	if height > door[3] then
		box(V(door[2], height - door[3], thick), at * N(door[1], (height + door[3]) / 2, 0), tint, material)
	end
end

-- Two holds, an engine room, crew quarters and a bridge.
function SiteBuilder.freighter(origin: CFrame, parent: Instance): { CFrame }
	local box = boxes(origin, parent)
	local hull, belly, deck, pale, rust = color("2F4858"), color("7A3B2E"), color("6E5B45"), color("B9B4A2"), color("8A5A3C")
	local metal, planks = M.CorrodedMetal, M.WoodPlanks
	box(V(30, 7, 116), N(0, -3.5, -4), belly, metal)
	-- Sides. The starboard cargo door stands open.
	box(V(1.5, 18, 116), N(-15, 9, -4), hull, metal)
	box(V(1.5, 18, 66), N(15, 9, -29), hull, metal)
	box(V(1.5, 18, 34), N(15, 9, 37), hull, metal)
	box(V(1.5, 6, 16), N(15, 15, 12), hull, metal)
	box(V(1, 12, 16), N(22, -0.6, 12) * A(0, 0, PI / 2 - 0.12), rust, metal)
	box(V(30, 18, 1.5), N(0, 9, 54), hull, metal)
	for _, side in { -1, 1 } do
		box(V(1.5, 18, 27), N(side * 7.6, 9, -73.5) * A(0, side * 0.6, 0), hull, metal)
	end
	box(V(17, 1, 20), N(0, 18.5, -70), deck, planks)
	box(V(14, 6, 18), N(0, -3, -69), belly, metal)
	doorway(box, 28.5, 18, 1, N(0, 0, -14), { -7, 9, 10 }, rust, metal)
	doorway(box, 28.5, 18, 1, N(0, 0, 22), { 7, 9, 10 }, rust, metal)
	-- Main deck, with an open hatch over the forward hold and a stairwell aft.
	box(V(6, 1, 28), N(-12, 18.5, -38), deck, planks)
	box(V(6, 1, 28), N(12, 18.5, -38), deck, planks)
	box(V(30, 1, 10), N(0, 18.5, -57), deck, planks)
	box(V(30, 1, 64), N(0, 18.5, 8), deck, planks)
	box(V(19, 1, 14), N(-5.5, 18.5, 47), deck, planks)
	box(V(18, 1, 29), N(24, 9.5, -40) * A(0, 0, 1.25), rust, metal)
	for _, side in { -1, 1 } do
		box(V(0.5, 3, 78), N(side * 14.7, 20.5, -23), pale, M.Metal)
	end
	-- Cargo.
	for index, crate in { { -8, 4, -46, 0, "C0563F" }, { 7, 4, -40, 0.3, "3F7F8C" }, { -6, 4, -26, -0.2, "C9A227" }, { -7, 12, -45, 0.15, "4F7A4A" }, { -8, 3.5, 6, 0.5, "8C5A9E" } } do
		box(V(8, 8, if index == 5 then 9 else 15), N(crate[1] :: number, crate[2] :: number, crate[3] :: number) * A(0, crate[4] :: number, 0), color(crate[5] :: string), M.DiamondPlate)
	end
	-- Engines.
	for _, side in { -1, 1 } do
		shape(origin, parent, "cylinder", V(20, 7, 7), N(side * 8, 4, 38) * A(0, PI / 2, 0), color("4A4F52"), M.Metal)
		for index = 0, 2 do
			box(V(4, 3, 3), N(side * 8, 8.5, 32 + index * 6), rust, metal)
		end
	end
	-- Crew quarters.
	doorway(box, 26, 12, 1, N(0, 19, 24), { 0, 9, 9 }, pale, M.Metal)
	for _, side in { -1, 1 } do
		box(V(1, 12, 30), N(side * 12.5, 25, 39), pale, M.Metal)
		for index = 0, 1 do
			box(V(4, 1, 8), N(-10, 21 + index * 4, 34), deck, planks)
		end
	end
	box(V(26, 12, 1), N(0, 25, 53.5), pale, M.Metal)
	box(V(6, 2.4, 4), N(5, 20.2, 31), deck, planks)
	-- Bridge deck with a climb-through at the back left.
	box(V(26, 1, 17), N(0, 31.5, 32.5), pale, M.Metal)
	box(V(16, 1, 13), N(5, 31.5, 47.5), pale, M.Metal)
	for _, side in { -1, 1 } do
		box(V(1, 3, 30), N(side * 12.5, 33.5, 39), pale, M.Metal)
		for index = 0, 3 do
			box(V(1, 5, 1), N(side * 12.5, 37.5, 25 + index * 9.4), pale, M.Metal)
		end
	end
	box(V(26, 3, 1), N(0, 33.5, 24), pale, M.Metal)
	box(V(28, 1, 32), N(0, 40.5, 39), hull, metal)
	box(V(12, 3.4, 2.4), N(0, 33.7, 27.5), color("394B52"), M.Metal)
	shape(origin, parent, "cylinder", V(0.5, 4, 4), N(0, 36, 30) * A(0, PI / 2, 0), deck, M.Wood, true)
	shape(origin, parent, "cylinder", V(16, 8, 8), N(0, 49.5, 45) * A(0, 0, PI / 2 + 0.08), color("C0563F"), metal)
	shape(origin, parent, "cylinder", V(34, 1.2, 1.2), N(0, 34, -18) * A(0, 0, PI / 2 + 0.2), rust, M.Metal)
	lamp(origin, parent, N(0, 15, -52), "9FE7FF", 38)
	lamp(origin, parent, N(0, 16, 4), "FFD9A0", 34)
	lamp(origin, parent, N(0, 15, 48), "FF8A5C", 34)
	lamp(origin, parent, N(0, 38, 34), "9FE7FF", 38)
	return { N(6, 33, 45), N(10, 0.6, -52), N(-10, 0.6, 14), N(0, 0.6, 50), N(9, 19.4, 49) }
end

-- A walled temple: an outer corridor runs all the way round a closed inner chamber.
function SiteBuilder.sanctum(origin: CFrame, parent: Instance): { CFrame }
	local box = boxes(origin, parent)
	local stone, dark, gold = color("A79F87"), color("6F6A5A"), color("D6B25E")
	local marble = M.Marble
	for step = 0, 3 do
		box(V(84 - step * 4, 2, 128 - step * 4), N(0, -7 + step * 2, 0), if step % 2 == 0 then stone else dark, marble)
	end
	-- Porch.
	for index = 0, 5 do
		local x = -27.5 + index * 11
		shape(origin, parent, "cylinder", V(26, 4.4, 4.4), N(x, 13, -56) * A(0, 0, PI / 2), stone, marble)
		box(V(6, 1.6, 6), N(x, 0.8, -56), dark, marble)
	end
	-- Outer walls, corridor and inner chamber.
	doorway(box, 64, 26, 3, N(0, 0, -46), { 0, 14, 18 }, stone, marble)
	box(V(64, 26, 3), N(0, 13, 54), stone, marble)
	for _, side in { -1, 1 } do
		box(V(3, 26, 100), N(side * 32, 13, 4), stone, marble)
		-- Chamber side walls, each with a doorway near the back.
		doorway(box, 56, 22, 2.4, N(side * 15, 0, 10) * A(0, PI / 2, 0), { -14, 9, 11 }, dark, marble)
	end
	box(V(32, 22, 2.4), N(0, 11, -18), dark, marble)
	box(V(32, 22, 2.4), N(0, 11, 38), dark, marble)
	-- Roof, open above the chamber so light falls on the plinth.
	box(V(68, 3, 36), N(0, 27.5, -44), stone, marble)
	box(V(68, 3, 32), N(0, 27.5, 41), stone, marble)
	for _, side in { -1, 1 } do
		box(V(25, 3, 51), N(side * 21.5, 27.5, -0.5), stone, marble)
		shape(origin, parent, "wedge", V(18, 11, 34), N(0, 34.5, -53) * A(0, side * -PI / 2, 0) * N(0, 0, -17), stone, marble)
	end
	shape(origin, parent, "cylinder", V(1.4, 12, 12), N(0, 32.5, -62.6) * A(0, PI / 2, 0), gold, M.Metal, true)
	-- Four statues in each corridor.
	for index = 0, 3 do
		for _, side in { -1, 1 } do
			local at = N(side * 28.4, 0, -30 + index * 22) * A(0, side * PI / 2, 0)
			box(V(5, 3, 5), at * N(0, 1.5, 0), stone, marble)
			box(V(3.4, 8, 2.6), at * N(0, 7, 0), dark, M.Slate)
			shape(origin, parent, "ball", V(2.8, 3.4, 2.8), at * N(0, 12.4, 0), dark, M.Slate)
		end
	end
	-- The empty plinth.
	for step = 0, 2 do
		shape(origin, parent, "cylinder", V(1, 18 - step * 5, 18 - step * 5), N(0, 0.5 + step, 8) * A(0, 0, PI / 2), if step == 1 then gold else stone, marble)
	end
	for _, spot in { { -9, -12 }, { 9, -12 }, { -9, 32 }, { 9, 32 } } do
		shape(origin, parent, "cylinder", V(20, 2.6, 2.6), N(spot[1], 10, spot[2]) * A(0, 0, PI / 2), gold, M.Metal)
	end
	lamp(origin, parent, N(0, 20, -38), "F2CF7C", 44)
	lamp(origin, parent, N(0, 16, 8), "7DE2D1", 40)
	lamp(origin, parent, N(-23, 16, 46), "F2CF7C", 40)
	lamp(origin, parent, N(23, 16, 46), "F2CF7C", 40)
	return { N(0, 3.6, 8), N(-23, 0.6, -40), N(23, 0.6, 48), N(-11, 0.6, 34), N(26, 0.6, 14) }
end

-- An eight-sided submarine hull in four compartments, torn open amidships.
function SiteBuilder.submarine(origin: CFrame, parent: Instance): { CFrame }
	local lifted = origin * N(0, 9, 0) * A(0, 0, 0.06)
	local box = boxes(lifted, parent)
	local plate, dark, glow = color("3E4A57"), color("222A33"), "6C7BFF"
	local metal = M.DiamondPlate
	local across = 2 * 13 * math.tan(PI / 8) + 0.9
	for section = 0, 4 do
		for side = 0, 7 do
			-- The breach, and the hatch under the tower.
			local open = (section == 1 and (side == 0 or side == 1)) or (section == 3 and side == 2)
			if not open then
				local angle = side * PI / 4
				box(V(1.2, across, 20), N(math.cos(angle) * 13, math.sin(angle) * 13, section * 20 - 40) * A(0, 0, angle), if (section + side) % 3 == 0 then dark else plate, metal)
			end
		end
	end
	box(V(19, 1, 100), N(0, -8, 0), dark, M.Metal)
	for index = -1, 2 do
		local z = index * 20 - 10
		box(V(8, 13, 1), N(-8.4, -1.2, z), plate, M.Metal)
		box(V(8, 13, 1), N(8.4, -1.2, z), plate, M.Metal)
		box(V(9, 6, 1), N(0, 7.8, z), plate, M.Metal)
	end
	shape(lifted, parent, "ball", V(26, 26, 14), N(0, 0, -50), plate, M.Metal, true)
	box(V(17, 17, 1), N(0, 0, -43), dark, M.Metal)
	for index = 0, 2 do
		shape(lifted, parent, "cylinder", V(6, 25 - index * 6, 25 - index * 6), N(0, 0, 53 + index * 6) * A(0, PI / 2, 0), dark, M.Metal)
	end
	for index = 0, 3 do
		box(V(1.2, 18, 9), N(0, 0, 64) * A(0, 0, index * PI / 2) * N(0, 12, 0), plate, metal)
	end
	-- Conning tower, open at the bottom.
	for _, side in { -1, 1 } do
		box(V(1, 12, 18), N(side * 5, 19, 20), plate, metal)
		box(V(10, 12, 1), N(0, 19, 20 + side * 9), plate, metal)
	end
	shape(lifted, parent, "cylinder", V(14, 0.9, 0.9), N(2, 30, 16) * A(0, 0, PI / 2), dark, M.Metal)
	-- Control room, bunks and something that is still switched on.
	for _, side in { -1, 1 } do
		box(V(3, 4, 12), N(side * 8, -5.5, 20), dark, M.Metal)
		box(V(0.4, 2, 10), N(side * 6.6, -2.4, 20) * A(0, 0, side * 0.3), color(glow), M.Neon, true)
		box(V(4, 0.8, 9), N(side * 8, -3, -36), plate, M.Fabric)
	end
	shape(lifted, parent, "cylinder", V(9, 6, 6), N(0, -3, 41) * A(0, 0, PI / 2), dark, M.Metal)
	shape(lifted, parent, "ball", V(4.4, 4.4, 4.4), N(0, 3, 41), color("B9C2FF"), M.Neon, true)
	lamp(lifted, parent, N(0, 8.5, 20), glow, 32)
	lamp(lifted, parent, N(0, 8.5, -34), "9FE7FF", 30)
	lamp(lifted, parent, N(0, 6, 41), glow, 34)
	local spots = { N(0, -7, 47), N(4, -7, -38), N(-6, -7, -22), N(-6, -7, 30) }
	local toSite = origin:ToObjectSpace(lifted)
	for index, spot in spots do
		spots[index] = N((toSite * spot).Position)
	end
	return spots
end

return SiteBuilder
