--!strict
-- Scenery. `decor` props are generated on each client around the camera; `landmark` props are built once
-- by the server. Every function builds at a ground CFrame into a parent.
local Shared = script.Parent.Parent
local WorldMap = require(Shared.Logic.WorldMap)
local Landmarks = require(Shared.Config.Landmarks)
local Make = require(script.Parent.Make)
local SiteBuilder = require(script.Parent.SiteBuilder)

local PropBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi
local color, part = Make.color, Make.part

local function pick(random: Random, list: { any }): any
	return list[random:NextInteger(1, #list)]
end

-- Small scenery ---------------------------------------------------------------------------------

local decor: { [string]: (CFrame, Random, Instance) -> () } = {}

local CORALS = { "FF6F61", "FF9E7A", "F06CA8", "B06BE0", "FFC857", "5EC8C0", "F25F5C", "8ACB88" }

function decor.branchCoral(cf, random, parent)
	local tint = color(pick(random, CORALS))
	local height = random:NextNumber(3, 7)
	for _ = 1, random:NextInteger(4, 7) do
		local lean = A(random:NextNumber(-0.7, 0.7), random:NextNumber(0, 6), random:NextNumber(-0.7, 0.7))
		local length = height * random:NextNumber(0.6, 1)
		local width = random:NextNumber(0.35, 0.7)
		part({ shape = "cylinder", size = V(length, width, width), cf = cf * lean * N(0, length * 0.42, 0) * A(0, 0, PI / 2), color = tint, parent = parent })
		part({ shape = "ball", size = V(1, 1, 1) * width * 1.5, cf = cf * lean * N(0, length * 0.92, 0), color = tint:Lerp(Color3.new(1, 1, 1), 0.35), parent = parent })
	end
end

function decor.brainCoral(cf, random, parent)
	local size = random:NextNumber(3, 8)
	local tint = color(pick(random, CORALS))
	part({ shape = "ball", size = V(size, size * 0.7, size), cf = cf, color = tint, material = M.Pebble, collide = true, parent = parent })
	for i = 1, random:NextInteger(1, 3) do
		local lobe = size * random:NextNumber(0.35, 0.65)
		part({ shape = "ball", size = V(lobe, lobe * 0.7, lobe), cf = cf * A(0, i * 2.2, 0) * N(size * 0.5, 0, 0), color = tint:Lerp(Color3.new(1, 1, 1), 0.08 + i * 0.07), material = M.Pebble, parent = parent })
	end
end

function decor.fanCoral(cf, random, parent)
	local tint = color(pick(random, CORALS))
	local size = random:NextNumber(4, 9)
	local face = cf * A(0, random:NextNumber(0, 6), 0)
	part({ shape = "ball", size = V(size, size * 0.9, 0.3), cf = face * N(0, size * 0.5, 0), color = tint, transparency = 0.15, parent = parent })
	for i = -2, 2 do
		part({ size = V(0.2, size * 0.8, 0.42), cf = face * A(0, 0, i * 0.32) * N(0, size * 0.44, 0), color = tint:Lerp(Color3.new(0, 0, 0), 0.3), parent = parent })
	end
end

function decor.tableCoral(cf, random, parent)
	local tint = color(pick(random, CORALS))
	local size = random:NextNumber(5, 10)
	part({ shape = "cylinder", size = V(size * 0.35, 1, 1), cf = cf * N(0, size * 0.17, 0) * A(0, 0, PI / 2), color = tint, parent = parent })
	part({ shape = "cylinder", size = V(0.7, size, size), cf = cf * N(0, size * 0.36, 0) * A(0.08, 0, PI / 2), color = tint, material = M.Pebble, collide = true, parent = parent })
	-- A pale growing edge and a second, smaller shelf.
	part({ shape = "cylinder", size = V(0.4, size * 1.05, size * 1.05), cf = cf * N(0, size * 0.36, 0) * A(0.08, 0, PI / 2), color = tint:Lerp(Color3.new(1, 1, 1), 0.45), parent = parent })
	part({ shape = "cylinder", size = V(0.6, size * 0.6, size * 0.6), cf = cf * N(size * 0.22, size * 0.58, 0) * A(-0.1, 0, PI / 2), color = tint, material = M.Pebble, parent = parent })
	part({ shape = "cylinder", size = V(size * 0.24, 0.8, 0.8), cf = cf * N(size * 0.15, size * 0.46, 0) * A(0, 0, PI / 2), color = tint, parent = parent })
end

function decor.tubeSponge(cf, random, parent)
	local tint = color(pick(random, { "F4A300", "C44FBF", "4FA3D1", "E0D050" }))
	for i = 1, random:NextInteger(3, 6) do
		local height = random:NextNumber(2, 6)
		local at = cf * N(math.cos(i * 1.4) * 1.1, height / 2, math.sin(i * 1.4) * 1.1)
		part({ shape = "cylinder", size = V(height, 1.2, 1.2), cf = at * A(0, 0, PI / 2), color = tint, material = M.Pebble, parent = parent })
		part({ shape = "cylinder", size = V(0.1, 0.8, 0.8), cf = at * N(0, height / 2, 0) * A(0, 0, PI / 2), color = Color3.new(0.08, 0.05, 0.08), parent = parent })
	end
end

function decor.anemone(cf, random, parent)
	local tint = color(pick(random, { "FFB3C6", "C8FFB0", "FFE29A", "B8C0FF" }))
	for i = 0, 11 do
		local angle = i * 2.4
		local radius = 0.35 + i * 0.09
		part({ shape = "ball", size = V(0.35, 2, 0.35), cf = cf * N(math.cos(angle) * radius, 0.8, math.sin(angle) * radius) * A(math.sin(angle) * 0.4, 0, -math.cos(angle) * 0.4), color = tint, parent = parent })
	end
end

function decor.seagrass(cf, random, parent)
	for _ = 1, 7 do
		local height = random:NextNumber(2, 5)
		part({ size = V(0.35, height, 0.08), cf = cf * N(random:NextNumber(-2, 2), height / 2, random:NextNumber(-2, 2)) * A(random:NextNumber(-0.25, 0.25), random:NextNumber(0, 6), random:NextNumber(-0.25, 0.25)), color = color(pick(random, { "4F8F4A", "6BAA54", "3E7A4E" })), parent = parent })
	end
end

local function rock(cf: CFrame, random: Random, parent: Instance, tint: Color3, material: Enum.Material, low: number, high: number)
	for _ = 1, random:NextInteger(2, 4) do
		local size = V(random:NextNumber(low, high), random:NextNumber(low, high) * 0.75, random:NextNumber(low, high))
		part({ size = size, cf = cf * N(random:NextNumber(-low, low), size.Y * 0.2, random:NextNumber(-low, low)) * A(random:NextNumber(-0.5, 0.5), random:NextNumber(0, 6), random:NextNumber(-0.5, 0.5)), color = tint, material = material, collide = true, parent = parent })
	end
end

-- A rounded outcrop crusted with coral: a lot of reef for few parts.
function decor.reefMound(cf, random, parent)
	local width = random:NextNumber(11, 21)
	local stone = color("8F8470")
	part({ shape = "ball", size = V(width, width * 0.62, width * 0.8), cf = cf, color = stone, material = M.Limestone, collide = true, parent = parent })
	part({ shape = "ball", size = V(width * 0.7, width * 0.95, width * 0.6), cf = cf * N(width * 0.2, 0, width * 0.1), color = stone:Lerp(color("B9A98A"), 0.4), material = M.Limestone, collide = true, parent = parent })
	part({ shape = "ball", size = V(width * 1.6, 0.9, width * 1.35), cf = cf * N(0, 0.6, 0), color = color(pick(random, { "7FA65A", "C97B84", "B58BC2", "D9A35B" })), material = M.Grass, parent = parent })
	for i = 1, 5 do
		-- Corals sit on the surface of the first dome.
		local around, up = i * 1.26 + random:NextNumber(0, 0.5), random:NextNumber(0.35, 1.2)
		local out = V(math.cos(around) * math.cos(up) * width * 0.5, math.sin(up) * width * 0.31, math.sin(around) * math.cos(up) * width * 0.4)
		local tint, size = color(pick(random, CORALS)), width * random:NextNumber(0.16, 0.3)
		if i % 2 == 0 then
			part({ shape = "cylinder", size = V(0.6, size * 1.9, size * 1.9), cf = cf * N(out) * N(0, size * 0.35, 0) * A(random:NextNumber(-0.2, 0.2), 0, PI / 2), color = tint, material = M.Pebble, parent = parent })
		else
			part({ shape = "ball", size = V(size, size * 0.8, size) * 1.25, cf = cf * N(out), color = tint, material = M.Pebble, parent = parent })
		end
	end
	local tint = color(pick(random, CORALS))
	for i = 1, 5 do
		part({ shape = "ball", size = V(0.9, random:NextNumber(3, 5.5), 0.9), cf = cf * N(width * 0.2, width * 0.5, width * 0.1) * A(math.sin(i * 1.3) * 0.7, 0, math.cos(i * 1.3) * 0.7) * N(0, 1.6, 0), color = tint, parent = parent })
	end
end

function decor.reefRock(cf, random, parent)
	rock(cf, random, parent, color("9C927A"), M.Limestone, 3, 8)
end
function decor.slateRock(cf, random, parent)
	rock(cf, random, parent, color("5B6570"), M.Slate, 4, 14)
end
function decor.basaltRock(cf, random, parent)
	rock(cf, random, parent, color("2C2A2E"), M.Basalt, 4, 13)
end
function decor.veilRock(cf, random, parent)
	rock(cf, random, parent, color("2A2038"), M.Basalt, 4, 12)
end

-- Tall flat blades with alternating leaves, used for kelp in the open and forest regions.
function decor.kelp(cf, random, parent)
	local height = random:NextNumber(18, 46)
	local lean = cf * A(random:NextNumber(-0.1, 0.1), random:NextNumber(0, 6), random:NextNumber(-0.1, 0.1))
	local tint = color(pick(random, { "4C6B2F", "5F7A34", "3F5E3A" }))
	part({ shape = "cylinder", size = V(height, 0.35, 0.35), cf = lean * N(0, height / 2, 0) * A(0, 0, PI / 2), color = tint, parent = parent })
	for i = 1, math.floor(height / 5) do
		local side = if i % 2 == 0 then 1 else -1
		part({ shape = "ball", size = V(4.4, 1.1, 0.15), cf = lean * N(side * 1.9, i * 5 - 2, 0) * A(0, i, side * 0.5), color = tint:Lerp(color("A7C957"), 0.25), parent = parent })
	end
end

function decor.deadTree(cf, random, parent)
	local height = random:NextNumber(30, 75)
	local width = height * 0.07
	local tint = color(pick(random, { "4B3B2C", "3E3228", "57483A" }))
	local lean = cf * A(random:NextNumber(-0.12, 0.12), random:NextNumber(0, 6), random:NextNumber(-0.12, 0.12))
	part({ shape = "cylinder", size = V(height, width, width), cf = lean * N(0, height / 2 - 2, 0) * A(0, 0, PI / 2), color = tint, material = M.Wood, collide = true, parent = parent })
	for i = 0, 2 do
		local angle = i * 2.1
		Make.beam((lean * V(math.cos(angle) * width * 1.6, -1, math.sin(angle) * width * 1.6)), (lean * V(0, height * 0.12, 0)), width * 0.5, { shape = "cylinder", color = tint, material = M.Wood, parent = parent })
	end
	for i = 1, random:NextInteger(3, 5) do
		local y = height * random:NextNumber(0.4, 0.95)
		local angle = i * 2.4 + random:NextNumber(0, 1)
		local length = height * random:NextNumber(0.16, 0.32)
		local tip = lean * V(math.cos(angle) * length, y + length * 0.55, math.sin(angle) * length)
		Make.beam((lean * V(0, y, 0)), tip, width * 0.32, { shape = "cylinder", color = tint, material = M.Wood, parent = parent })
		-- Moss curtains and faint fungus on the branches.
		part({ shape = "ball", size = V(length * 0.5, length * 0.35, length * 0.5), cf = N(tip), color = color("4F7A4D"), material = M.LeafyGrass, transparency = 0.1, parent = parent })
		if i % 2 == 0 then
			part({ shape = "ball", size = V(1.4, 0.5, 1.4), cf = lean * N(math.cos(angle) * width * 0.5, y * 0.7, math.sin(angle) * width * 0.5), color = color("B9FBC0"), material = M.Neon, parent = parent })
		end
	end
end

function decor.fern(cf, random, parent)
	for i = 0, 6 do
		local angle = i / 7 * PI * 2
		part({ shape = "ball", size = V(0.5, 0.15, 3.6), cf = cf * A(0, angle, 0) * A(0.7, 0, 0) * N(0, 0, -1.7), color = color(pick(random, { "3F6B3C", "557F48" })), parent = parent })
	end
end

function decor.log(cf, random, parent)
	local length = random:NextNumber(12, 28)
	part({ shape = "cylinder", size = V(length, 3, 3), cf = cf * A(0, random:NextNumber(0, 6), 0) * N(0, 1, 0), color = color("463829"), material = M.Wood, collide = true, parent = parent })
end

local CRYSTALS = { "9B6BFF", "6FE7FF", "C9A7FF", "7D8CFF", "F09BFF" }
local function crystals(cf: CFrame, random: Random, parent: Instance, scale: number, glow: boolean)
	local tint = color(pick(random, CRYSTALS))
	for i = 1, random:NextInteger(4, 7) do
		local height = scale * random:NextNumber(0.5, 1.3)
		local width = height * 0.2
		local lean = cf * A(random:NextNumber(-0.6, 0.6), random:NextNumber(0, 6), random:NextNumber(-0.6, 0.6))
		part({ size = V(width, height, width), cf = lean * N(0, height * 0.4, 0), color = tint, material = if glow and i % 3 == 0 then M.Neon else M.Glass, transparency = if glow and i % 3 == 0 then 0 else 0.2, collide = i == 1, parent = parent })
		part({ shape = "wedge", size = V(width, width, width), cf = lean * N(0, height * 0.9 + width / 2, 0), color = tint, material = M.Glass, transparency = 0.2, parent = parent })
	end
	return tint
end

function decor.crystalCluster(cf, random, parent)
	crystals(cf, random, parent, random:NextNumber(4, 12), true)
end

function decor.stalagmite(cf, random, parent)
	local height = random:NextNumber(10, 34)
	for i = 0, 3 do
		local width = (4 - i) * height * 0.06
		part({ shape = "cylinder", size = V(height / 4 + 0.5, width, width), cf = cf * N(0, height / 4 * (i + 0.4), 0) * A(0, 0, PI / 2), color = color("4A4966"), material = M.Basalt, collide = i < 2, parent = parent })
	end
end

function decor.column(cf, random, parent)
	local height = random:NextNumber(8, 26)
	local stone = color(pick(random, { "A89F84", "948D78", "7F8A83" }))
	part({ size = V(6, 1.6, 6), cf = cf * N(0, 0.6, 0), color = stone, material = M.Marble, collide = true, parent = parent })
	part({ shape = "cylinder", size = V(height, 3.6, 3.6), cf = cf * N(0, height / 2 + 1, 0) * A(0, 0, PI / 2), color = stone, material = M.Marble, collide = true, parent = parent })
	if height > 18 then
		part({ size = V(5.6, 1.6, 5.6), cf = cf * N(0, height + 1.6, 0), color = stone, material = M.Marble, parent = parent })
	end
end

function decor.ruinWall(cf, random, parent)
	local stone = color(pick(random, { "8F8872", "76806F", "6C6F63" }))
	local face = cf * A(0, random:NextInteger(0, 3) * PI / 2, 0)
	for i = -1, 1 do
		local height = random:NextNumber(5, 20)
		part({ size = V(8, height, 3), cf = face * N(i * 8, height / 2 - 1, 0), color = stone, material = M.Brick, collide = true, parent = parent })
	end
end

function decor.lampPost(cf, random, parent)
	part({ shape = "cylinder", size = V(12, 0.7, 0.7), cf = cf * N(0, 6, 0) * A(0, 0, PI / 2), color = color("54503F"), material = M.Metal, parent = parent })
	local lamp = part({ shape = "ball", size = V(1.8, 1.8, 1.8), cf = cf * N(0, 12.4, 0), color = color("FFE3A0"), material = M.Neon, parent = parent })
	if random:NextNumber() > 0.4 then
		return -- the bulb glows by itself; only some posts light the street
	end
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color("F2CF7C"), 30, 1.6
	light.Parent = lamp
end

function decor.vent(cf, random, parent)
	local height = random:NextNumber(8, 26)
	for i = 0, 3 do
		local width = height * (0.42 - i * 0.075)
		part({ shape = "cylinder", size = V(height / 4 + 1, width, width), cf = cf * N(random:NextNumber(-0.4, 0.4), height / 4 * (i + 0.4), random:NextNumber(-0.4, 0.4)) * A(0, 0, PI / 2), color = color("2A2422"), material = M.Basalt, collide = true, parent = parent })
	end
	local mouth = part({ shape = "cylinder", size = V(0.6, height * 0.15, height * 0.15), cf = cf * N(0, height * 0.95 + 0.5, 0) * A(0, 0, PI / 2), color = color("FF6A2B"), material = M.Neon, parent = parent })
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color("FF6A2B"), 28, 1.6
	light.Parent = mouth
	local smoke = Instance.new("ParticleEmitter")
	smoke.Texture = "rbxasset://textures/particles/smoke_main.dds"
	smoke.Color = ColorSequence.new(color("2B2321"), color("120E0E"))
	smoke.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 2), NumberSequenceKeypoint.new(1, 11) })
	smoke.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.35), NumberSequenceKeypoint.new(1, 1) })
	smoke.Lifetime = NumberRange.new(4, 7)
	smoke.Speed = NumberRange.new(5, 9)
	smoke.Rate = 6
	smoke.EmissionDirection = Enum.NormalId.Right
	smoke.Parent = mouth
end

function decor.lavaCrack(cf, random, parent)
	local at = cf * A(0, random:NextNumber(0, 6), 0)
	for i = 0, 3 do
		part({ size = V(random:NextNumber(0.4, 1), 0.3, 6), cf = at * N(math.sin(i * 2) * 1.2, 0.1, i * 5 - 8) * A(0, math.cos(i * 2) * 0.5, 0), color = color("FF5A1F"), material = M.Neon, parent = parent })
	end
end

function decor.tubeworms(cf, random, parent)
	for i = 1, 8 do
		local height = random:NextNumber(2, 6)
		local at = cf * N(math.cos(i * 2.4) * i * 0.3, height / 2, math.sin(i * 2.4) * i * 0.3)
		part({ shape = "cylinder", size = V(height, 0.5, 0.5), cf = at * A(0, 0, PI / 2), color = color("E6DFD4"), parent = parent })
		part({ shape = "ball", size = V(0.8, 1.3, 0.8), cf = at * N(0, height / 2 + 0.3, 0), color = color("D62828"), parent = parent })
	end
end

function decor.glowStalk(cf, random, parent)
	local tint = color(pick(random, { "5B7BFF", "48CAE4", "7DF9FF" }))
	for i = 1, random:NextInteger(3, 6) do
		local height = random:NextNumber(3, 13)
		local at = cf * N(math.cos(i * 2.4) * 1.4, 0, math.sin(i * 2.4) * 1.4) * A(random:NextNumber(-0.2, 0.2), 0, random:NextNumber(-0.2, 0.2))
		part({ shape = "cylinder", size = V(height, 0.2, 0.2), cf = at * N(0, height / 2, 0) * A(0, 0, PI / 2), color = color("1B2236"), parent = parent })
		part({ shape = "ball", size = V(0.8, 0.8, 0.8), cf = at * N(0, height, 0), color = tint, material = M.Neon, parent = parent })
	end
end

function decor.bones(cf, random, parent)
	local at = cf * A(0, random:NextNumber(0, 6), 0)
	for i = 0, 4 do
		for _, side in { -1, 1 } do
			part({ size = V(0.5, 6 - math.abs(i - 2), 0.5), cf = at * N(side * 2.4, 2, i * 2.4) * A(0, 0, side * 0.45), color = color("CFC8B8"), parent = parent })
		end
	end
	part({ size = V(0.9, 0.9, 13), cf = at * N(0, 0.6, 5), color = color("CFC8B8"), parent = parent })
end

function decor.blackPillar(cf, random, parent)
	local height = random:NextNumber(20, 70)
	part({ size = V(5, height, 5), cf = CFrame.new(cf.Position) * N(0, height / 2 - 2, 0), color = color("08060C"), material = M.Glass, reflectance = 0.15, collide = true, parent = parent })
	part({ size = V(5.1, 0.3, 5.1), cf = CFrame.new(cf.Position) * N(0, height * 0.6, 0), color = color("E27BFF"), material = M.Neon, parent = parent })
end

function decor.saltSpire(cf, random, parent)
	crystals(cf, random, parent, random:NextNumber(4, 10), false)
	part({ shape = "ball", size = V(5, 1.4, 5), cf = cf, color = color("CFC5DE"), material = M.Salt, parent = parent })
end

-- Which props appear where, with relative weights, and how many per 64-stud cell.
PropBuilder.Themes = {
	coral = { density = 19, clump = 0.8, list = { { "reefMound", 7 }, { "branchCoral", 5 }, { "brainCoral", 4 }, { "fanCoral", 4 }, { "tableCoral", 3 }, { "tubeSponge", 3 }, { "anemone", 3 }, { "seagrass", 6 }, { "reefRock", 3 } } },
	expanse = { density = 6, clump = 0.6, list = { { "slateRock", 4 }, { "kelp", 4 }, { "tubeSponge", 1 }, { "bones", 0.4 }, { "seagrass", 2 } } },
	forest = { density = 10, clump = 0.3, list = { { "deadTree", 5 }, { "kelp", 3 }, { "fern", 5 }, { "log", 2 } } },
	caverns = { density = 11, clump = 0.55, list = { { "crystalCluster", 6 }, { "stalagmite", 4 }, { "basaltRock", 2 } } },
	city = { density = 9, clump = 0.2, list = { { "column", 4 }, { "ruinWall", 4 }, { "lampPost", 1.6 }, { "slateRock", 1 }, { "fanCoral", 1 } } },
	vents = { density = 10, clump = 0.6, list = { { "vent", 3 }, { "lavaCrack", 3 }, { "tubeworms", 4 }, { "basaltRock", 3 } } },
	trench = { density = 10, clump = 0.6, list = { { "glowStalk", 5 }, { "basaltRock", 4 }, { "bones", 1 } } },
	hadal = { density = 9, clump = 0.5, list = { { "saltSpire", 4 }, { "blackPillar", 1.4 }, { "glowStalk", 2 }, { "veilRock", 2 } } },
} :: { [string]: { density: number, clump: number, list: { any } } }

function PropBuilder.decor(kind: string, cf: CFrame, random: Random, parent: Instance)
	decor[kind](cf, random, parent)
end

-- Landmarks -------------------------------------------------------------------------------------

local landmark: { [string]: (CFrame, Random, Instance, any) -> () } = {}

local function lamp(at: CFrame, tint: string, range: number, parent: Instance)
	local orb = part({ shape = "ball", size = V(2, 2, 2), cf = at, color = color(tint), material = M.Neon, parent = parent })
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color(tint), range, 2
	light.Parent = orb
end

function landmark.anchor(cf, _random, parent)
	local at = cf * N(0, 14, 0) * A(0.25, 0, 0.35)
	local iron = { color = color("5A4636"), material = M.CorrodedMetal, collide = true, parent = parent }
	local function bar(size: Vector3, offset: CFrame)
		local options = table.clone(iron) :: any
		options.size, options.cf = size, at * offset
		part(options)
	end
	bar(V(3, 40, 3), N(0, 0, 0))
	bar(V(18, 2.4, 2.4), N(0, 14, 0))
	for _, side in { -1, 1 } do
		bar(V(3, 14, 3), N(side * 6, -17, 0) * A(0, 0, side * 0.95))
		bar(V(3, 9, 3), N(side * 13, -11, 0) * A(0, 0, side * 0.3))
		bar(V(2, 1.4, 6), N(side * 0, 22 + side * 2.4, 0))
	end
end

function landmark.arch(cf, random, parent, region)
	local stone = color(region.ground[1])
	for i = 0, 10 do
		local angle = i / 10 * PI
		local size = random:NextNumber(9, 13)
		part({ size = V(size, size, size + 2), cf = cf * N(math.cos(angle) * 28, math.sin(angle) * 32 - 2, 0) * A(random:NextNumber(-0.3, 0.3), random:NextNumber(0, 3), angle), color = stone:Lerp(Color3.new(0.5, 0.5, 0.5), random:NextNumber(0, 0.3)), material = region.materials[2], collide = true, parent = parent })
	end
end

function landmark.wreck(cf, random, parent)
	local at = cf * N(0, 9, 0) * A(0, random:NextNumber(0, 6), 0.22)
	local hull, deck = color("5C4A3D"), color("6E5B45")
	for i = -3, 3 do
		local width = 18 - math.abs(i) * 2.6
		local broken = i == 1
		if not broken then
			part({ size = V(width, 1.4, 12), cf = at * N(0, -7, i * 12), color = hull, material = M.CorrodedMetal, collide = true, parent = parent })
			for _, side in { -1, 1 } do
				part({ size = V(1.4, 15, 12), cf = at * N(side * width / 2, 0, i * 12) * A(0, 0, side * -0.18), color = hull, material = M.CorrodedMetal, collide = true, parent = parent })
			end
			if i % 2 == 0 then
				part({ size = V(width, 1, 11), cf = at * N(0, 6, i * 12), color = deck, material = M.WoodPlanks, collide = true, parent = parent })
			end
		end
	end
	part({ shape = "wedge", size = V(9, 14, 16), cf = at * N(0, 0, -50), color = hull, material = M.CorrodedMetal, collide = true, parent = parent })
	part({ size = V(10, 9, 12), cf = at * N(0, 11, 22), color = deck, material = M.CorrodedMetal, collide = true, parent = parent })
	part({ shape = "cylinder", size = V(30, 1.2, 1.2), cf = at * N(0, 20, -8) * A(0, 0, PI / 2 + 0.3), color = deck, material = M.Wood, collide = true, parent = parent })
	lamp(at * N(0, 13, 14), "9FE7FF", 40, parent)
end

function landmark.clam(cf, _random, parent)
	for _, side in { -1, 1 } do
		for i = -3, 3 do
			part({ shape = "ball", size = V(7, 5, 18), cf = cf * N(i * 4.4, 6 + side * 3.6, 2 - math.abs(i)) * A(side * -0.42, i * -0.13, 0), color = color("CBBFAE"), material = M.Limestone, collide = true, parent = parent })
		end
	end
	part({ shape = "ball", size = V(26, 4, 13), cf = cf * N(0, 6, 1), color = color("4F6DDE"), parent = parent })
	lamp(cf * N(0, 8.5, -2), "FFF4E0", 34, parent)
end

function landmark.monoliths(cf, _random, parent, region)
	for i = 0, 6 do
		local angle = i / 7 * PI * 2
		local height = 18 + (i * 7) % 16
		part({ size = V(6, height, 4), cf = cf * N(math.cos(angle) * 26, height / 2 - 2, math.sin(angle) * 26) * A(0.06, -angle, 0.05), color = color(region.ground[2]), material = region.materials[2], collide = true, parent = parent })
	end
	lamp(cf * N(0, 5, 0), region.accent, 50, parent)
end

function landmark.spire(cf, random, parent, region)
	for i = 0, 8 do
		local width = 44 - i * 4.6
		part({ size = V(width, 13, width), cf = cf * N(random:NextNumber(-3, 3), i * 11, random:NextNumber(-3, 3)) * A(random:NextNumber(-0.12, 0.12), i * 0.7, random:NextNumber(-0.12, 0.12)), color = color(region.ground[2]), material = region.materials[2], collide = true, parent = parent })
	end
	lamp(cf * N(0, 108, 0), region.accent, 60, parent)
end

function landmark.skeleton(cf, _random, parent)
	local bone = color("D8D0BE")
	for i = 0, 13 do
		local size = 15 * math.sin((i + 2) / 17 * PI)
		part({ size = V(3, 3, 5), cf = cf * N(0, 3, i * 5.4 - 34), color = bone, material = M.Limestone, collide = true, parent = parent })
		if i < 10 then
			for _, side in { -1, 1 } do
				part({ size = V(1.2, size, 1.2), cf = cf * N(side * size * 0.38, 3 + size * 0.42, i * 5.4 - 34) * A(0, 0, side * -0.5), color = bone, material = M.Limestone, collide = true, parent = parent })
			end
		end
	end
	part({ shape = "ball", size = V(13, 10, 22), cf = cf * N(0, 5, -50), color = bone, material = M.Limestone, collide = true, parent = parent })
	for _, side in { -1, 1 } do
		part({ shape = "ball", size = V(3, 3, 3), cf = cf * N(side * 5.4, 6, -53), color = Color3.new(0.05, 0.05, 0.06), parent = parent })
	end
	lamp(cf * N(0, 8, -6), "9BF6FF", 46, parent)
end

function landmark.buoys(cf, _random, parent)
	for i = -3, 3 do
		local height = 30 + (i * 13) % 26
		part({ shape = "cylinder", size = V(height, 0.4, 0.4), cf = cf * N(i * 14, height / 2, (i * 7) % 11) * A(0, 0, PI / 2 + 0.05 * i), color = color("333A40"), material = M.Metal, parent = parent })
		part({ shape = "ball", size = V(5, 5, 5), cf = cf * N(i * 14, height, (i * 7) % 11), color = color("E85D04"), collide = true, parent = parent })
		lamp(cf * N(i * 14, height + 3.4, (i * 7) % 11), if i % 2 == 0 then "FF4D4D" else "FFE066", 24, parent)
	end
end

function landmark.tree(cf, random, parent)
	for i = 0, 6 do
		local width = 22 - i * 2.4
		part({ shape = "cylinder", size = V(20, width, width), cf = cf * N(math.sin(i * 0.6) * 4, i * 18, math.cos(i * 0.5) * 3) * A(0, 0, PI / 2 + math.sin(i) * 0.06), color = color("4A3A2B"), material = M.Wood, collide = true, parent = parent })
	end
	for i = 0, 9 do
		local angle = i * 2.4
		local from = cf * V(0, 60 + i * 6, 0)
		local to = cf * V(math.cos(angle) * 40, 84 + i * 7, math.sin(angle) * 40)
		Make.beam(from, to, 4, { shape = "cylinder", color = color("4A3A2B"), material = M.Wood, parent = parent })
		part({ shape = "ball", size = V(26, 12, 26) * random:NextNumber(0.7, 1.1), cf = N(to), color = color("3F6B45"), material = M.LeafyGrass, transparency = 0.05, parent = parent })
		if i % 3 == 0 then
			lamp(N(to - V(0, 8, 0)), "B9FBC0", 38, parent)
		end
	end
	for i = 0, 5 do
		local angle = i / 6 * PI * 2
		Make.beam((cf * V(math.cos(angle) * 34, -3, math.sin(angle) * 34)), (cf * V(0, 14, 0)), 6, { shape = "cylinder", color = color("42342A"), material = M.Wood, collide = true, parent = parent })
	end
end

function landmark.ruin(cf, random, parent)
	local wood = color("5E4C3A")
	for _, wall in { { 0, -12, 26, 2 }, { -12, 0, 2, 26 }, { 12, 0, 2, 26 } } do
		part({ size = V(wall[3], random:NextNumber(10, 14), wall[4]), cf = cf * N(wall[1], 5, wall[2]), color = wood, material = M.WoodPlanks, collide = true, parent = parent })
	end
	part({ size = V(28, 1, 28), cf = cf * N(0, -0.4, 0), color = wood, material = M.WoodPlanks, collide = true, parent = parent })
	for _, side in { -1, 1 } do
		part({ size = V(17, 1, 30), cf = cf * N(side * 7.4, 15, 0) * A(0, 0, side * -0.5), color = color("46392C"), material = M.WoodPlanks, collide = true, parent = parent })
	end
	part({ size = V(7, 3, 4), cf = cf * N(-4, 1.6, -7), color = color("7A6248"), material = M.Wood, collide = true, parent = parent })
	lamp(cf * N(-4, 4, -7), "FFD166", 34, parent)
end

function landmark.geode(cf, random, parent)
	for i = 0, 11 do
		local angle = i / 12 * PI * 2
		part({ shape = "ball", size = V(20, 26, 20), cf = cf * N(math.cos(angle) * 30, 6, math.sin(angle) * 30), color = color("45465C"), material = M.Basalt, collide = true, parent = parent })
		crystals(cf * N(math.cos(angle) * 21, 2, math.sin(angle) * 21) * A(math.sin(angle) * -0.5, 0, math.cos(angle) * 0.5), random, parent, 12, true)
	end
	lamp(cf * N(0, 10, 0), "C9A7FF", 60, parent)
end

function landmark.crystalspire(cf, random, parent)
	for i = 0, 4 do
		crystals(cf * N(math.cos(i * 1.3) * 7, 0, math.sin(i * 1.3) * 7), random, parent, 24 + i * 7, true)
	end
	lamp(cf * N(0, 30, 0), "8FE9FF", 60, parent)
end

function landmark.gate(cf, _random, parent)
	local stone, trim = color("8B836C"), color("D6B25E")
	for _, side in { -1, 1 } do
		part({ size = V(16, 66, 16), cf = cf * N(side * 28, 31, 0), color = stone, material = M.Marble, collide = true, parent = parent })
		part({ size = V(18, 4, 18), cf = cf * N(side * 28, 66, 0), color = trim, material = M.Metal, collide = true, parent = parent })
		part({ size = V(19, 46, 3), cf = cf * N(side * 16, 21, side * 9) * A(0, side * 0.9, 0), color = color("4F6B62"), material = M.CorrodedMetal, collide = true, parent = parent })
		lamp(cf * N(side * 28, 71, 0), "F2CF7C", 50, parent)
	end
	part({ size = V(76, 12, 14), cf = cf * N(0, 56, 0), color = stone, material = M.Marble, collide = true, parent = parent })
	part({ shape = "cylinder", size = V(15, 18, 18), cf = cf * N(0, 62, 0) * A(0, PI / 2, 0), color = trim, material = M.Metal, parent = parent })
end

function landmark.temple(cf, _random, parent, region)
	local stone = color("9A927B")
	for i = 0, 7 do
		part({ size = V(76 - i * 4, 1.8, 58 - i * 4), cf = cf * N(0, i * 1.8 - 1, 0), color = stone, material = M.Marble, collide = true, parent = parent })
	end
	for i = 0, 3 do
		for _, side in { -1, 1 } do
			part({ shape = "cylinder", size = V(30, 5, 5), cf = cf * N(i * 12 - 18, 28, side * 11) * A(0, 0, PI / 2), color = stone, material = M.Marble, collide = true, parent = parent })
		end
	end
	part({ size = V(50, 3, 32), cf = cf * N(0, 44, 0), color = stone, material = M.Marble, collide = true, parent = parent })
	for _, side in { -1, 1 } do
		part({ shape = "wedge", size = V(50, 11, 16), cf = cf * N(0, 51, side * 8) * A(0, if side == 1 then PI else 0, 0), color = stone, material = M.Marble, collide = true, parent = parent })
	end
	part({ size = V(5, 5, 5), cf = cf * N(0, 16, 0), color = color("D6B25E"), material = M.Metal, collide = true, parent = parent })
	lamp(cf * N(0, 21, 0), region.accent, 60, parent)
end

function landmark.statue(cf, _random, parent, region)
	local at = cf * N(0, 8, 0) * A(-1.25, 0, 0.15)
	local stone = { color = color("7D7C6E"), material = M.Slate, collide = true, parent = parent }
	local function block(shape: string, size: Vector3, offset: CFrame)
		local options = table.clone(stone) :: any
		options.shape, options.size, options.cf = shape, size, at * offset
		part(options)
	end
	block("block", V(24, 34, 14), N(0, 0, 0))
	block("ball", V(15, 19, 16), N(0, 28, 0))
	for _, side in { -1, 1 } do
		block("block", V(8, 32, 9), N(side * 17, 2, -2) * A(0.3, 0, side * 0.12))
		block("block", V(10, 32, 11), N(side * 6.5, -32, 0))
	end
	lamp(at * N(0, 30, 10), region.accent, 46, parent)
end

function landmark.chimney(cf, random, parent)
	for i = 0, 4 do
		local at = cf * N(math.cos(i * 1.3) * i * 8, 0, math.sin(i * 1.3) * i * 8)
		for j = 0, 5 do
			local width = (if i == 0 then 18 else 9) - j * (if i == 0 then 2 else 1)
			local step = if i == 0 then 15 else 7
			part({ shape = "cylinder", size = V(step + 2, width, width), cf = at * N(random:NextNumber(-1, 1), j * step, random:NextNumber(-1, 1)) * A(0, 0, PI / 2), color = color("27211F"), material = M.Basalt, collide = true, parent = parent })
		end
		decor.vent(at * N(0, if i == 0 then 84 else 38, 0), random, parent)
	end
	lamp(cf * N(14, 4, 14), "FF6A2B", 60, parent)
end

function landmark.bathysphere(cf, _random, parent)
	part({ shape = "ball", size = V(16, 16, 16), cf = cf * N(0, 7, 0), color = color("9A6B3F"), material = M.CorrodedMetal, collide = true, parent = parent })
	for i = 0, 2 do
		local at = cf * N(0, 7, 0) * A(0, i * 1.1 - 1.1, 0)
		part({ shape = "cylinder", size = V(1.2, 5, 5), cf = at * N(0, 0, -7.8) * A(0, PI / 2, 0), color = color("4B3A28"), material = M.Metal, parent = parent })
		part({ shape = "cylinder", size = V(1.4, 3.6, 3.6), cf = at * N(0, 0, -7.9) * A(0, PI / 2, 0), color = color("FFD166"), material = M.Neon, transparency = 0.25, parent = parent })
	end
	part({ shape = "cylinder", size = V(40, 0.6, 0.6), cf = cf * N(12, 14, 6) * A(0, 0.5, 0.7), color = color("30302E"), material = M.Metal, parent = parent })
	lamp(cf * N(0, 17, 0), "FFD166", 40, parent)
end

function landmark.pool(cf, random, parent, region)
	part({ shape = "cylinder", size = V(1, 74, 74), cf = cf * N(0, 0.6, 0) * A(0, 0, PI / 2), color = color(region.accent), material = M.Glass, transparency = 0.35, parent = parent })
	part({ shape = "cylinder", size = V(0.6, 72, 72), cf = cf * N(0, 0, 0) * A(0, 0, PI / 2), color = color("140A1F"), parent = parent })
	for i = 0, 17 do
		local angle = i / 18 * PI * 2
		part({ shape = "ball", size = V(9, 4, 9) * random:NextNumber(0.7, 1.2), cf = cf * N(math.cos(angle) * 38, 0.5, math.sin(angle) * 38), color = color("BDB2CF"), material = M.Salt, collide = true, parent = parent })
	end
	lamp(cf * N(0, 6, 0), region.accent, 60, parent)
end

-- Also returns the hiding places inside a site, as world positions on its floors.
function PropBuilder.landmark(entry: any, parent: Instance): (Model, { Vector3 })
	local region = WorldMap.RegionById[entry.region]
	local x, z = region.x + entry.x, region.z + entry.z
	local model = Instance.new("Model")
	model.Name = entry.name
	local random = Random.new(math.floor(x * 31 + z))
	local ground = CFrame.new(x, -WorldMap.floorDepth(x, z), z)
	local at = ground * A(0, random:NextNumber(0, PI * 2), 0)
	local spots: { Vector3 } = {}
	if Landmarks.Sites[entry.build] then
		local origin = at * N(0, if entry.build == "sanctum" then 7 else 3, 0)
		for _, spot in (SiteBuilder :: any)[entry.build](origin, model) do
			table.insert(spots, (origin * spot).Position)
		end
	else
		landmark[entry.build](at, random, model, region)
	end
	model.Parent = parent
	return model, spots
end

function PropBuilder.crystalMineral(cf: CFrame, tint: Color3, precious: boolean, random: Random, parent: Instance)
	for i = 1, 4 do
		local height = random:NextNumber(1.6, 3.4)
		part({ size = V(0.9, height, 0.9), cf = cf * A(random:NextNumber(-0.5, 0.5), i * 1.6, random:NextNumber(-0.5, 0.5)) * N(0, height * 0.35, 0), color = tint, material = if precious then M.Neon else M.Slate, parent = parent })
	end
	part({ shape = "ball", size = V(4, 1.8, 4), cf = cf, color = color("4A4A4E"), material = M.Slate, collide = true, parent = parent })
end

return PropBuilder
