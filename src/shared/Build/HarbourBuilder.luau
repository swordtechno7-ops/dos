--!strict
-- Haven Harbour: the island town where every session starts. Positions are relative to the centre of
-- the plaza; the paving is Y = 0. North (-Z) is the Trading Hall, south (+Z) is the pier.
local Shared = script.Parent.Parent
local Buyers = require(Shared.Config.Buyers)
local Species = require(Shared.Config.Species)
local WorldMap = require(Shared.Logic.WorldMap)
local BuyerBuilder = require(script.Parent.BuyerBuilder)
local CreatureBuilder = require(script.Parent.CreatureBuilder)
local Make = require(script.Parent.Make)
local StationBuilder = require(script.Parent.StationBuilder)
local TipJarBuilder = require(script.Parent.TipJarBuilder)

local HarbourBuilder = {}
local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi
local FLAT = A(0, 0, PI / 2) -- turns a cylinder's axis upright

export type Ladder = { prompt: ProximityPrompt, top: CFrame }

local WOOD, DARKWOOD, STONE, PALE, CREAM = Make.color("9A6B42"), Make.color("5E3F28"), Make.color("B9B2A3"), Make.color("DDD6C6"), Make.color("F3EAD7")
local CAPTION = "Haven Harbour"

local function terminal(menu: string): any
	for _, entry in StationBuilder.Terminals do
		if entry.menu == menu then
			return entry
		end
	end
	error("No terminal " .. menu)
end

function HarbourBuilder.build(parent: Instance): any
	local centre = WorldMap.stationPosition("harbour")
	local base = N(centre)
	local random = Random.new(77)
	local town = Instance.new("Model")
	town.Name = "Haven Harbour"
	town.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	local scenery = Instance.new("Model")
	scenery.Name = "HarbourScenery"
	local target: Instance = town

	local function add(shape: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?, alpha: number?, collide: boolean?): BasePart
		return Make.part({ shape = shape, size = size, cf = base * cf, color = color, material = material, transparency = alpha, collide = collide ~= false, parent = target })
	end
	local function lamp(part: BasePart, range: number, brightness: number, color: string?)
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = Make.color(color or "FFE2B0"), range, brightness
		light.Parent = part
	end
	local function ground(x: number, z: number): number
		return -WorldMap.floorDepth(centre.X + x, centre.Z + z) - centre.Y
	end
	local prompts: { ProximityPrompt } = {}
	local function desk(menu: string, at: CFrame)
		table.insert(prompts, StationBuilder.terminal(town, base * at, terminal(menu), CAPTION))
	end

	-- Plaza: paving, inlaid compass and paths.
	add("cylinder", V(4, 124, 124), N(0, -2, 0) * FLAT, STONE, M.Cobblestone)
	add("cylinder", V(4.06, 96, 96), N(0, -2, 0) * FLAT, PALE, M.Limestone)
	add("cylinder", V(4.1, 50, 50), N(0, -2, 0) * FLAT, STONE, M.Slate)
	for i = 0, 7 do
		local long = i % 2 == 0
		add("block", V(if long then 3 else 1.6, 4.14, if long then 21 else 14), A(0, i / 8 * PI * 2, 0) * N(0, -2, if long then 34 else 31), Make.color(if long then "35718C" else "C99A4B"), M.Marble)
	end
	add("block", V(20, 4, 92), N(0, -2.02, 104), STONE, M.Cobblestone)
	add("block", V(60, 4, 12), N(0, -2.02, -56), PALE, M.Limestone)

	-- Fountain with a leaping whale.
	add("cylinder", V(2, 26, 26), N(0, 1, 0) * FLAT, PALE, M.Marble)
	add("cylinder", V(0.3, 23, 23), N(0, 2.05, 0) * FLAT, Make.color("6FD3E8"), M.Glass, 0.25, false)
	add("cylinder", V(6, 5, 5), N(0, 3, 0) * FLAT, STONE, M.Slate)
	local whale, bronze = N(0, 11, 0) * A(0.75, 0.5, 0), Make.color("3E7C86")
	add("ball", V(6, 6, 15), whale, bronze, M.Metal)
	add("ball", V(4.6, 2.4, 10), whale * N(0, -1.7, -1.4), Make.color("A7D3CF"), M.Metal)
	add("ball", V(2.6, 2.4, 7), whale * N(0, 0.4, 8.6) * A(-0.35, 0, 0), bronze, M.Metal)
	for _, side in { -1, 1 } do
		add("ball", V(5, 0.7, 2.4), whale * N(side * 2.2, 1.7, 12) * A(-0.3, side * 0.5, 0), bronze, M.Metal)
		add("ball", V(5.4, 0.6, 2.2), whale * N(side * 4, -1, -2.6) * A(0, side * 0.6, side * -0.5), bronze, M.Metal)
		add("ball", V(0.5, 0.5, 0.5), whale * N(side * 2.5, 0.2, -5), Make.color("10181C"), M.Glass)
	end

	-- A gabled building, open at the front (-Z). Returns nothing; furniture is placed by the caller.
	local function house(at: CFrame, w: number, d: number, h: number, rise: number, wall: Color3, roof: Color3, title: string?, accent: string?)
		local half = w / 2
		add("block", V(w, 4, d), at * N(0, -1.7, 0), WOOD, M.WoodPlanks)
		add("block", V(w, h, 1), at * N(0, h / 2, d / 2 - 0.5), wall, M.WoodPlanks)
		for _, side in { -1, 1 } do
			add("block", V(1, h, d), at * N(side * (half - 0.5), h / 2, 0), wall, M.WoodPlanks)
			add("block", V(1.6, h, 1.6), at * N(side * (half - 0.8), h / 2, -d / 2), DARKWOOD, M.Wood)
			-- Roof slope and the triangular gable ends.
			local pitch = math.atan2(rise, half)
			add("block", V(math.sqrt(half * half + rise * rise) + 3, 0.9, d + 5), at * N(side * (half / 2 + 1), h + rise / 2 - 0.4, 0) * A(0, 0, -side * pitch), roof, M.WoodPlanks)
			for _, z in { -d / 2 + 0.3, d / 2 - 0.5 } do
				add("wedge", V(0.8, rise, half), at * N(side * half / 2, h + rise / 2, z) * A(0, -side * PI / 2, 0), wall, M.WoodPlanks)
			end
		end
		add("block", V(w, 1.2, 1.2), at * N(0, h - 0.3, -d / 2), DARKWOOD, M.Wood)
		if title then
			local board = add("block", V(math.min(w * 0.72, 46), math.min(w * 0.12, 6.4), 0.6), at * N(0, h + rise * 0.3, -d / 2 - 1), Make.color("14242F"), M.Wood)
			StationBuilder.sign(board, title, CAPTION, Make.color(accent or "FFC27A"))
		end
	end

	-- Trading Hall.
	local hall = N(0, 0, -90) * A(0, PI, 0)
	house(hall, 100, 62, 18, 22, CREAM, Make.color("2F6E86"), "TRADING HALL", "FFC94D")
	for _, x in { -30, -11, 11, 30 } do
		add("cylinder", V(18, 2.4, 2.4), hall * N(x, 9, -31) * FLAT, DARKWOOD, M.Wood)
	end
	for _, x in { -22, 22 } do
		for _, z in { -14, 12 } do
			add("cylinder", V(26, 1.8, 1.8), hall * N(x, 13, z) * FLAT, DARKWOOD, M.Wood)
		end
		add("block", V(1.4, 1.4, 60), hall * N(x, 26, 0), DARKWOOD, M.Wood, 0, false)
	end
	for _, z in { -16, 4, 22 } do
		local bulb = add("ball", V(2.6, 2.6, 2.6), hall * N(0, 24, z), Make.color("FFE7BE"), M.Neon, 0, false)
		add("cylinder", V(14, 0.2, 0.2), hall * N(0, 32, z) * FLAT, DARKWOOD, M.Metal, 0, false)
		lamp(bulb, 60, 1.5)
	end
	add("block", V(14, 0.3, 52), hall * N(0, 0.35, -3), Make.color("8A2F3C"), M.Fabric, 0, false)
	-- Two show tanks in the middle aisle.
	local shown = {}
	for _, species in Species.ByRegion.coral do
		if species.size <= 3.2 and #shown < 4 then
			table.insert(shown, species.id)
		end
	end
	for index, z in { -9, 9 } do
		local tank = hall * N(0, 0, z)
		add("block", V(13, 3, 7), tank * N(0, 1.6, 0), DARKWOOD, M.Wood)
		add("block", V(12.4, 7, 6.4), tank * N(0, 6.6, 0), Make.color("7FD8EE"), M.Glass, 0.72)
		add("block", V(12, 0.6, 6), tank * N(0, 3.4, 0), Make.color("E2CF9E"), M.Sand, 0, false)
		add("block", V(13, 0.6, 7), tank * N(0, 10.3, 0), DARKWOOD, M.Wood)
		for i = 0, 1 do
			local id = shown[index * 2 - 1 + i]
			if id then
				local fish = CreatureBuilder.build(id)
				local pose = base * tank * N(i * 5 - 2.5, 6.4 + i, 0) * A(0, i * 2.4 + 1, 0)
				for _, joint in fish.rig do
					joint.part.CFrame = CreatureBuilder.pose(joint, pose, 0)
					joint.part.Anchored = true
				end
				fish.model.Parent = town
			end
		end
	end
	-- Buyers behind their counters.
	local people = Instance.new("Folder")
	people.Name = "Buyers"
	people.Parent = town
	local buyers: { [string]: Vector3 } = {}
	local spots = { N(-24, 0, 24), N(24, 0, 24), N(-41, 0, 5) * A(0, -PI / 2, 0), N(41, 0, 5) * A(0, PI / 2, 0), N(-41, 0, -17) * A(0, -PI / 2, 0), N(41, 0, -17) * A(0, PI / 2, 0) }
	for index, buyer in Buyers.List do
		local stall, tint = hall * spots[index], Make.color(buyer.color)
		add("block", V(13, 3.2, 2.6), stall * N(0, 1.6, -3), DARKWOOD, M.Wood)
		local counter = add("block", V(14, 0.5, 3.4), stall * N(0, 3.4, -3), WOOD, M.WoodPlanks)
		add("block", V(14, 0.9, 0.3), stall * N(0, 2.8, -4.8), tint, M.Fabric, 0, false)
		for i = -2, 2 do
			add("block", V(2.8, 0.3, 5), stall * N(i * 2.8, 11.2, -3) * A(-0.22, 0, 0), if i % 2 == 0 then tint else CREAM, M.Fabric, 0, false)
		end
		for _, side in { -1, 1 } do
			add("block", V(0.5, 11, 0.5), stall * N(side * 6.8, 5.5, -1), DARKWOOD, M.Wood)
			add("block", V(2.4, 2.4, 2.4), stall * N(side * 5.2, 1.5, 3) * A(0, random:NextNumber(-0.4, 0.4), 0), WOOD, M.WoodPlanks)
		end
		add("ball", V(1.3, 1, 1.3), stall * N(-4.6, 4.1, -3), tint, M.Marble, 0, false)
		add("cylinder", V(0.2, 1.8, 1.8), stall * N(4.4, 4.4, -3) * FLAT, Make.color("D9A441"), M.Metal, 0, false)
		add("cylinder", V(1, 0.3, 0.3), stall * N(4.4, 3.9, -3) * FLAT, Make.color("D9A441"), M.Metal, 0, false)
		local board = add("block", V(11, 2.6, 0.4), stall * N(0, 9, -0.6), Make.color("14242F"), M.Wood, 0, false)
		StationBuilder.sign(board, buyer.name, buyer.title, tint)
		local person = BuyerBuilder.build(buyer.id)
		person.Name = buyer.id
		person:PivotTo(base * stall * N(0, 3.6, 0.6))
		person.Parent = people
		local prompt = Instance.new("ProximityPrompt")
		prompt.ObjectText = buyer.name
		prompt.ActionText = "Negotiate"
		prompt.MaxActivationDistance = 14
		prompt.RequiresLineOfSight = false
		prompt:SetAttribute("Menu", "Trade")
		prompt:SetAttribute("Parameter", buyer.id)
		prompt.Parent = counter
		table.insert(prompts, prompt)
		buyers[buyer.id] = counter.Position
	end
	desk("Sell", N(-20, 0, -52) * A(0, PI, 0))
	desk("Profile", N(20, 0, -52) * A(0, PI, 0))

	-- Tip Jar, beside the way in from the pier.
	local jarAt = N(-28, 0, 50)
	add("cylinder", V(3.2, 5.4, 5.4), jarAt * N(0, 1.6, 0) * FLAT, DARKWOOD, M.Wood)
	add("cylinder", V(0.4, 6.2, 6.2), jarAt * N(0, 3.4, 0) * FLAT, Make.color("D9A441"), M.Metal)
	local jar = TipJarBuilder.build(3)
	jar:PivotTo(base * jarAt * N(0, 3.75, 0))
	jar.Parent = town
	local tipPrompt = Instance.new("ProximityPrompt")
	tipPrompt.ObjectText, tipPrompt.ActionText = "Tip Jar", "Look"
	tipPrompt.MaxActivationDistance = 11
	tipPrompt.RequiresLineOfSight = false
	tipPrompt:SetAttribute("Menu", "TipJar")
	tipPrompt.Parent = jar.PrimaryPart
	table.insert(prompts, tipPrompt)

	-- Shops around the plaza, open towards the centre.
	for _, shop in {
		{ 62, "Shop", "EQUIPMENT", "4DC3FF", "E9F2F5", "2C6A8F" }, { 100, "Upgrades", "WORKSHOP", "FF8A65", "F5E3D5", "A6492F" },
		{ -62, "Missions", "EXPEDITIONS", "FF6FB5", "F7E6EE", "8E3E66" }, { -100, "Database", "SPECIES MUSEUM", "9D8CFF", "ECE8F8", "574A96" },
		{ 27, "Submarines", "SUBMARINES", "F2B632", "F6EED6", "B0801F" },
	} :: { { any } } do
		local at = A(0, math.rad(shop[1]), 0) * N(0, 0, 86)
		house(at, 30, 22, 13, 9, Make.color(shop[5]), Make.color(shop[6]), shop[3], shop[4])
		desk(shop[2], at * N(0, 0.3, 3))
		local bulb = add("ball", V(1.6, 1.6, 1.6), at * N(0, 12, -2), Make.color("FFE7BE"), M.Neon, 0, false)
		lamp(bulb, 34, 1.2)
		for _, side in { -1, 1 } do
			add("block", V(5, 5, 2), at * N(side * 10.5, 2.8, 8.5), DARKWOOD, M.Wood)
			for shelf = 0, 1 do
				add("block", V(1.6, 1.3, 1.3), at * N(side * 10.5 + shelf * 2 - 1, 6, 8.5), Make.color(shop[4]):Lerp(CREAM, shelf * 0.5), M.SmoothPlastic, 0, false)
			end
			add("cylinder", V(1.6, 3, 3), at * N(side * 13, 0.8, -13.5) * FLAT, STONE, M.Concrete)
			add("ball", V(3.4, 2.8, 3.4), at * N(side * 13, 2.6, -13.5), Make.color("5FA05A"), M.LeafyGrass, 0, false)
		end
	end

	-- Plinths for visitors' decorations.
	for i = 0, 5 do
		local angle = i / 6 * PI * 2 + PI / 6
		add("cylinder", V(2.4, 4.4, 4.4), N(math.sin(angle) * 40, 1.2, math.cos(angle) * 40) * FLAT, PALE, M.Marble).Name = "Plinth" .. (i + 1)
	end

	-- Pier, with ladders out of the water.
	local ladders: { Ladder } = {}
	local function deck(at: CFrame, w: number, l: number)
		add("block", V(w, 1.4, l), at * N(0, -0.7, 0), WOOD, M.WoodPlanks)
		for z = -l / 2 + 4, l / 2 - 2, 16 do
			for _, side in { -1, 1 } do
				add("cylinder", V(34, 2, 2), at * N(side * (w / 2 - 0.6), -14, z) * FLAT, DARKWOOD, M.Wood)
			end
		end
	end
	deck(N(0, 0, 196), 22, 104)
	deck(N(-31, 0, 212) * A(0, PI / 2, 0), 12, 42)
	deck(N(31, 0, 212) * A(0, PI / 2, 0), 12, 42)
	for _, spot in { { 11.6, 180, 1 }, { -11.6, 180, -1 }, { 11.6, 238, 1 }, { -11.6, 238, -1 }, { 52.4, 212, 1 }, { -52.4, 212, -1 } } do
		local x, z, side = spot[1], spot[2], spot[3]
		for _, rail in { -1.2, 1.2 } do
			add("block", V(0.3, 17, 0.3), N(x, -6, z + rail), Make.color("D8DEE2"), M.Metal, 0, false)
		end
		local step
		for rung = 0, 6 do
			step = add("block", V(0.3, 0.3, 2.4), N(x, -12.5 + rung * 2, z), Make.color("D8DEE2"), M.Metal, 0, false)
			if rung == 1 then
				local prompt = Instance.new("ProximityPrompt")
				prompt.ObjectText, prompt.ActionText = "Ladder", "Climb up"
				prompt.MaxActivationDistance = 13
				prompt.RequiresLineOfSight = false
				prompt.Parent = step
				table.insert(ladders, { prompt = prompt, top = base * N(x - side * 5, 4, z) })
			end
		end
	end
	local arch = add("block", V(24, 4.6, 0.8), N(0, 15, 148), Make.color("14242F"), M.Wood)
	StationBuilder.sign(arch, "DIVE PIER", "Jump in anywhere. Ladders on both sides.", Make.color("35D0E6"))
	local welcome = add("block", V(24, 4.6, 0.8), N(0, 15, 148.9) * A(0, PI, 0), Make.color("14242F"), M.Wood)
	StationBuilder.sign(welcome, "HAVEN HARBOUR", "Shops, museum and Trading Hall ahead", Make.color("FFC27A"))
	for _, side in { -1, 1 } do
		add("cylinder", V(18, 1.6, 1.6), N(side * 11, 8, 148.4) * FLAT, DARKWOOD, M.Wood)
	end
	-- Submarine berth beyond the pier head.
	for _, side in { -1, 1 } do
		add("cylinder", V(44, 1.6, 1.6), N(side * 15, -12, 262) * FLAT, Make.color("F2B632"), M.Metal)
		lamp(add("ball", V(2.4, 2.4, 2.4), N(side * 15, 11, 262), Make.color("F2B632"), M.Neon, 0, false), 30, 1.5, "F2B632")
	end

	local spawnPoint = Instance.new("SpawnLocation")
	spawnPoint.Name = "Spawn"
	spawnPoint.Anchored, spawnPoint.Neutral = true, false
	spawnPoint.CanCollide, spawnPoint.CanTouch, spawnPoint.CanQuery = false, false, false
	spawnPoint.Transparency, spawnPoint.Duration = 1, 0
	spawnPoint.Size = V(24, 0.2, 12)
	spawnPoint.CFrame = base * N(0, 0.4, 33)
	spawnPoint.Parent = town

	-- Everything below is scenery and may stream in piece by piece.
	target = scenery
	local hillX, hillZ = WorldMap.Harbour.hillX, WorldMap.Harbour.hillZ
	local light = N(hillX, ground(hillX, hillZ), hillZ)
	add("cylinder", V(5, 24, 24), light * N(0, -0.5, 0) * FLAT, STONE, M.Slate)
	for i = 0, 6 do
		add("cylinder", V(9, 15 - i * 1.1, 15 - i * 1.1), light * N(0, 6 + i * 9, 0) * FLAT, if i % 2 == 0 then CREAM else Make.color("C8473C"), M.Concrete)
	end
	add("cylinder", V(1.2, 14, 14), light * N(0, 65, 0) * FLAT, Make.color("26323D"), M.Metal)
	add("cylinder", V(6, 7, 7), light * N(0, 68.5, 0) * FLAT, Make.color("BFEFFF"), M.Glass, 0.5)
	lamp(add("ball", V(4, 4, 4), light * N(0, 68.5, 0), Make.color("FFF2C4"), M.Neon, 0, false), 60, 3)
	for i = 0, 3 do
		add("cylinder", V(1.3, 9 - i * 2.2, 9 - i * 2.2), light * N(0, 72 + i * 1.3, 0) * FLAT, Make.color("C8473C"), M.Metal)
	end
	for i = 0, 1 do
		local beam = add("block", V(4, 3, 150), light * N(0, 68.5, 0) * A(0, i * PI, 0) * N(0, 0, -78), Make.color("FFF2C4"), M.Neon, 0.9, false)
		beam.Name, beam.CastShadow = "Beam", false
	end

	local function palm(x: number, z: number)
		local height, lean, turn = random:NextNumber(15, 24), random:NextNumber(0.1, 0.32), random:NextNumber(0, PI * 2)
		local from = N(x, ground(x, z) - 1.5, z) * A(0, turn, 0)
		local last = from.Position
		for i = 1, 3 do
			local t = i / 3
			local at = (from * N(math.sin(t * 1.4) * height * lean, height * t, 0)).Position
			Make.beam((base * N(last)).Position, (base * N(at)).Position, 1.9 - i * 0.3, { shape = "cylinder", color = WOOD, material = M.Wood, collide = i == 1, parent = scenery })
			last = at
		end
		for i = 0, 6 do
			local frond = N(last) * A(0, i / 7 * PI * 2 + turn, 0)
			local tint = Make.color(if i % 2 == 0 then "5DAE52" else "4A9646")
			add("block", V(2.2, 0.25, 6), frond * A(0.25, 0, 0) * N(0, 0.2, -3), tint, M.LeafyGrass, 0, false)
			add("wedge", V(2.2, 0.25, 6), frond * A(-0.35, 0, 0) * N(0, 1.6, -8), tint, M.LeafyGrass, 0, false)
		end
	end
	-- Keeps scenery off paths, buildings and the hill.
	local function free(x: number, z: number): boolean
		local radius = math.sqrt(x * x + z * z)
		local angle = math.deg(math.atan2(x, z))
		if radius < 104 or (math.abs(x) < 24 and z > 0) or (math.abs(x) < 62 and z < 0) or (x - hillX) ^ 2 + (z - hillZ) ^ 2 < 26 ^ 2 then
			return false
		end
		return not (radius < 112 and (math.abs(angle) > 48 and math.abs(angle) < 114 or (angle > 12 and angle < 42)))
	end
	local planted = 0
	for _ = 1, 400 do
		local angle, radius = random:NextNumber(0, PI * 2), random:NextNumber(104, 158)
		local x, z = math.sin(angle) * radius, math.cos(angle) * radius
		if planted < 26 and free(x, z) then
			palm(x, z)
			planted += 1
		elseif free(x, z) and random:NextNumber() < 0.16 then
			local size = random:NextNumber(2, 5)
			if random:NextNumber() < 0.5 then
				add("ball", V(size * 1.5, size, size * 1.3), N(x, ground(x, z), z) * A(0, angle * 3, 0), STONE, M.Rock)
			else
				add("ball", V(size * 1.4, size, size * 1.4), N(x, ground(x, z) + size * 0.2, z), Make.color("5C9C50"), M.LeafyGrass, 0, false)
			end
		end
	end

	-- Lamp posts, benches and market barrows on the plaza edge and along the pier.
	local function post(x: number, z: number)
		add("cylinder", V(12, 0.7, 0.7), N(x, 6, z) * FLAT, Make.color("26323D"), M.Metal)
		lamp(add("ball", V(1.8, 1.8, 1.8), N(x, 12.6, z), Make.color("FFE7BE"), M.Neon, 0, false), 34, 1.3)
	end
	for _, degrees in { 14, 45, 80, 118, -14, -45, -80, -118 } do
		local angle = math.rad(degrees)
		post(math.sin(angle) * 56, math.cos(angle) * 56)
	end
	for _, z in { 100, 164, 196, 244 } do
		post(-10.4, z)
		post(10.4, z)
	end
	for i = 0, 5 do
		local at = A(0, i / 6 * PI * 2 + 0.26, 0) * N(0, 0, 49)
		add("block", V(8, 0.5, 2.2), at * N(0, 1.7, 0), WOOD, M.WoodPlanks)
		add("block", V(8, 2, 0.4), at * N(0, 3, 1) * A(0.12, 0, 0), WOOD, M.WoodPlanks)
		for _, side in { -1, 1 } do
			add("block", V(0.5, 1.6, 2), at * N(side * 3.4, 0.8, 0), Make.color("26323D"), M.Metal)
		end
	end
	local goods = { "E0683C", "F2CF7C", "7FE0A0", "4DC3FF" }
	for i, place in { { -27, 70, 0.3 }, { -40, 62, 0.75 }, { 17, 128, -PI / 2 }, { -17, 128, PI / 2 } } do
		local at = N(place[1], 0, place[2]) * A(0, place[3], 0)
		add("block", V(9, 0.5, 4.4), at * N(0, 3, 0), WOOD, M.WoodPlanks)
		for _, side in { -1, 1 } do
			add("cylinder", V(0.6, 3.6, 3.6), at * N(side * 4.8, 1.8, 0), DARKWOOD, M.Wood)
			add("block", V(0.4, 8, 0.4), at * N(side * 4.2, 6, 1.8), DARKWOOD, M.Wood)
			add("block", V(4.6, 0.3, 6), at * N(side * 2.3, 10, 0) * A(-0.2, 0, 0), if side == 1 then Make.color(goods[i]) else CREAM, M.Fabric, 0, false)
		end
		for item = -2, 2 do
			add("ball", V(1.3, 1.1, 1.3), at * N(item * 1.6, 3.7, (item % 2) * 1.2 - 0.6), Make.color(goods[(i + item) % 4 + 1]), M.SmoothPlastic, 0, false)
		end
	end
	for _, place in { { -8, 226 }, { 8, 226 }, { 42, 215 }, { -42, 209 }, { 8, 172 } } do
		add("block", V(3, 3, 3), N(place[1], 1.5, place[2]) * A(0, random:NextNumber(0, 1), 0), WOOD, M.WoodPlanks)
		add("cylinder", V(3.4, 2.4, 2.4), N(place[1] * 0.75, 1.7, place[2] + 3) * FLAT, DARKWOOD, M.Wood)
	end
	-- Moored boats.
	for index, place in { { 27, 196, 0.1 }, { -28, 198, -0.15 }, { 40, 228, 1.7 }, { -40, 229, 1.45 } } do
		local boat, paint = N(place[1], -8.6, place[2]) * A(0, place[3], 0), Make.color(({ "C8473C", "2F6E86", "F2B632", "5B8F5A" })[index])
		add("block", V(5.4, 0.5, 11), boat * N(0, -0.9, 0), WOOD, M.WoodPlanks)
		for _, side in { -1, 1 } do
			add("block", V(0.5, 2.2, 11), boat * N(side * 2.8, 0, 0) * A(0, 0, -side * 0.16), paint, M.WoodPlanks)
			add("block", V(0.5, 2.2, 4.4), boat * N(side * 1.5, 0, -7) * A(0, side * 0.72, 0), paint, M.WoodPlanks)
		end
		add("block", V(5.4, 2.2, 0.5), boat * N(0, 0, 5.4), paint, M.WoodPlanks)
		add("block", V(5.2, 0.3, 1.4), boat * N(0, 0.5, 1), WOOD, M.WoodPlanks)
	end
	-- Bunting between the plaza lamps.
	local colors = { "E0683C", "F2CF7C", "5FD38D", "4DC3FF", "FF6FB5" }
	for _, pair in { { 14, 45 }, { 45, 80 }, { -14, -45 }, { -45, -80 }, { 14, -14 } } do
		local from = V(math.sin(math.rad(pair[1])) * 56, 14.6, math.cos(math.rad(pair[1])) * 56)
		local to = V(math.sin(math.rad(pair[2])) * 56, 14.6, math.cos(math.rad(pair[2])) * 56)
		for i = 1, 9 do
			local t = i / 10
			local at = from:Lerp(to, t) - V(0, math.sin(t * PI) * 2.4, 0)
			add("wedge", V(0.15, 1.5, 1), N(at) * CFrame.lookAt(Vector3.zero, to - from).Rotation, Make.color(colors[i % 5 + 1]), M.Fabric, 0, false)
		end
	end

	town.Parent = parent
	scenery.Parent = parent
	return { model = town, spawn = spawnPoint, prompts = prompts, ladders = ladders, buyers = buyers }
end

return HarbourBuilder
