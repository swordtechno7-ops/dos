--!strict
-- Research stations: a pressurised glass dome over a round deck with seven terminals.
local Shared = script.Parent.Parent
local Regions = require(Shared.Config.Regions)
local WorldMap = require(Shared.Logic.WorldMap)
local Make = require(script.Parent.Make)

local StationBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi

-- `menu` is the client screen each terminal opens.
StationBuilder.Terminals = {
	{ menu = "Shop", label = "EQUIPMENT SHOP", color = "4DC3FF" },
	{ menu = "Sell", label = "RESEARCH EXCHANGE", color = "5FD38D" },
	{ menu = "Database", label = "SPECIES DATABASE", color = "9D8CFF" },
	{ menu = "Submarines", label = "SUBMARINE DEALERSHIP", color = "F2B632" },
	{ menu = "Upgrades", label = "UPGRADE STATION", color = "FF8A65" },
	{ menu = "Missions", label = "EXPEDITION BOARD", color = "FF6FB5" },
	{ menu = "Profile", label = "PLAYER STATISTICS", color = "B8C7D3" },
}

function StationBuilder.sign(face: BasePart, text: string, sub: string, tint: Color3)
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.LightInfluence = 0
	gui.Parent = face
	local title = Instance.new("TextLabel")
	title.Size = UDim2.fromScale(1, 0.62)
	title.BackgroundTransparency = 1
	title.Font = Enum.Font.GothamBold
	title.TextScaled = true
	title.TextColor3 = tint
	title.Text = text
	title.Parent = gui
	local caption = title:Clone()
	caption.Size = UDim2.fromScale(1, 0.3)
	caption.Position = UDim2.fromScale(0, 0.64)
	caption.Font = Enum.Font.Gotham
	caption.TextColor3 = Color3.fromRGB(210, 225, 235)
	caption.Text = sub
	caption.Parent = gui
end

-- A desk with a screen above it. `at` is a world position; its -Z side faces the customer.
function StationBuilder.terminal(model: Model, at: CFrame, terminal: any, caption: string): ProximityPrompt
	local steel, dark, tint = Make.color("C7D2DA"), Make.color("26323D"), Make.color(terminal.color)
	local function add(shape: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material, alpha: number?, collide: boolean?): BasePart
		return Make.part({ shape = shape, size = size, cf = at * cf, color = color, material = material, transparency = alpha, collide = collide, parent = model })
	end
	add("block", V(9, 1, 5), N(0, 0.5, 0), dark, M.Metal, 0, true)
	local desk = add("block", V(7.6, 3.4, 2.4), N(0, 2.4, 0.6), steel, M.Metal, 0, true)
	add("wedge", V(7.6, 1, 2.4), N(0, 4.6, 0.6), dark, M.Metal, 0, true)
	add("block", V(7, 0.12, 1.6), N(0, 4.75, 0.35) * A(-0.39, 0, 0), tint, M.Neon, 0.2)
	for _, side in { -1, 1 } do
		add("block", V(0.4, 9, 0.4), N(side * 4.6, 5, 1.6), steel, M.Metal)
	end
	local screen = add("block", V(8.8, 3.6, 0.3), N(0, 8, 1.6), Make.color("0B1620"), M.Glass, 0.15)
	StationBuilder.sign(screen, terminal.label, caption, tint)
	add("block", V(8.8, 0.2, 0.34), N(0, 6.1, 1.58), tint, M.Neon)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ObjectText = terminal.label:sub(1, 1) .. terminal.label:sub(2):lower()
	prompt.ActionText = "Open"
	prompt.MaxActivationDistance = 13
	prompt.RequiresLineOfSight = false
	prompt:SetAttribute("Menu", terminal.menu)
	prompt.Parent = desk
	return prompt
end

function StationBuilder.build(regionId: string, parent: Instance): (Model, SpawnLocation, { ProximityPrompt })
	local region = WorldMap.RegionById[regionId]
	local base = CFrame.new(WorldMap.stationPosition(regionId))
	local radius = WorldMap.StationRadius
	local accent = Make.color(region.accent)
	local steel, dark = Make.color("C7D2DA"), Make.color("26323D")
	local model = Instance.new("Model")
	model.Name = region.station
	-- Stream the station in as one unit, so nobody arrives on half a deck.
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic

	local function add(shape: string, size: Vector3, cf: CFrame, tint: Color3, material: Enum.Material?, alpha: number?, collide: boolean?): BasePart
		return Make.part({ shape = shape, size = size, cf = base * cf, color = tint, material = material, transparency = alpha, collide = collide, parent = model })
	end

	-- Deck: the top surface is at Y = 0 relative to the station position.
	add("cylinder", V(3, radius * 2 + 10, radius * 2 + 10), N(0, -1.5, 0) * A(0, 0, PI / 2), dark, M.DiamondPlate, 0, true)
	add("cylinder", V(3.1, radius * 1.5, radius * 1.5), N(0, -1.5, 0) * A(0, 0, PI / 2), steel, M.Metal, 0, true)
	add("cylinder", V(3.14, 26, 26), N(0, -1.5, 0) * A(0, 0, PI / 2), dark, M.Metal, 0, true)
	add("cylinder", V(3.16, 14, 14), N(0, -1.5, 0) * A(0, 0, PI / 2), accent, M.Neon, 0.35, true)
	add("cylinder", V(0.8, radius * 2 + 12, radius * 2 + 12), N(0, -2.6, 0) * A(0, 0, PI / 2), accent, M.Neon)

	-- Solid footing down to the seabed, so sand never shows through the deck.
	add("cylinder", V(9, radius * 2 - 6, radius * 2 - 6), N(0, -7.4, 0) * A(0, 0, PI / 2), Make.color("1B252E"), M.Concrete, 0, true)
	for i = 0, 11 do
		local angle = i / 12 * PI * 2
		add("cylinder", V(12, 3, 3), N(math.sin(angle) * (radius + 1), -8.8, math.cos(angle) * (radius + 1)) * A(0, 0, PI / 2), steel, M.Metal, 0, true)
	end

	-- Dome: the membrane is intentionally walk- and swim-through.
	local dome = radius * 2 + 1
	add("ball", V(dome, dome * 0.8, dome), N(0, -1, 0), Make.color("BFEFFF"), M.Glass, 0.84)
	local ribs = 8
	for i = 0, ribs - 1 do
		local turn = A(0, i / ribs * PI, 0)
		local previous: Vector3? = nil
		for step = 0, 10 do
			local angle = step / 10 * PI
			local point = (base * turn * N(math.cos(angle) * dome / 2, math.sin(angle) * dome * 0.4 - 1, 0)).Position
			if previous then
				Make.beam(previous, point, 0.7, { color = steel, material = M.Metal, parent = model })
			end
			previous = point
		end
	end
	local crown = add("cylinder", V(2, 12, 12), N(0, dome * 0.4 - 1, 0) * A(0, 0, PI / 2), accent, M.Neon)
	local glow = Instance.new("PointLight")
	glow.Color, glow.Range, glow.Brightness = Make.color("EAF6FF"), 60, 1.6
	glow.Parent = crown
	for i = 0, 3 do
		local angle = i / 4 * PI * 2 + 0.4
		local fixture = add("cylinder", V(0.6, 3, 3), N(math.cos(angle) * 22, 17, math.sin(angle) * 22) * A(0, 0, PI / 2), Make.color("F4FBFF"), M.Neon)
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = Make.color("EAF6FF"), 38, 1.1
		light.Parent = fixture
	end

	-- Terminals around the deck, facing the centre.
	local prompts: { ProximityPrompt } = {}
	for index, terminal in StationBuilder.Terminals do
		local angle = (index - 1) / #StationBuilder.Terminals * PI * 2
		local at = A(0, angle, 0) * N(0, 0, 31)
		table.insert(prompts, StationBuilder.terminal(model, base * at, terminal, region.station))
	end

	-- Display plinths for docked players' decorations.
	for i = 0, 5 do
		local angle = i / 6 * PI * 2 + 0.26
		local plinth = add("cylinder", V(2.4, 4.4, 4.4), N(math.sin(angle) * 17, 1.2, math.cos(angle) * 17) * A(0, 0, PI / 2), dark, M.Marble, 0, true)
		plinth.Name = "Plinth" .. (i + 1)
	end

	-- Submarine dock outside the dome, with a marked approach.
	local dock = N(0, 0, -(radius + 26))
	add("block", V(26, 2, 40), dock * N(0, -1, 0), dark, M.DiamondPlate, 0, true)
	add("block", V(22, 9, 36), dock * N(0, -6.4, 0), Make.color("1B252E"), M.Concrete, 0, true)
	for _, side in { -1, 1 } do
		add("block", V(1, 0.4, 40), dock * N(side * 12.5, 0.2, 0), accent, M.Neon)
		local post = add("cylinder", V(16, 1, 1), dock * N(side * 12.5, 8, -19) * A(0, 0, PI / 2), steel, M.Metal, 0, true)
		local beacon = add("ball", V(2.4, 2.4, 2.4), dock * N(side * 12.5, 17, -19), accent, M.Neon)
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = accent, 50, 2
		light.Parent = beacon
		post.Name = "DockPost"
	end
	local board = add("block", V(30, 5, 0.6), N(0, 21, -(radius + 3)), Make.color("0B1620"), M.Metal)
	StationBuilder.sign(board, region.station:upper(), string.format("%s   |   %d m   |   Tier %d", region.name, region.floor, region.order), accent)
	local back = add("block", V(30, 5, 0.6), N(0, 21, -(radius + 2.3)) * A(0, PI, 0), Make.color("0B1620"), M.Metal)
	StationBuilder.sign(back, "MIND YOUR OXYGEN", "Swim out through the membrane in any direction", accent)

	-- Tall beacon so the station can be found through murky water.
	add("cylinder", V(60, 0.8, 0.8), N(0, dome * 0.4 + 28, 0) * A(0, 0, PI / 2), accent, M.Neon, 0.4)

	local spawnPoint = Instance.new("SpawnLocation")
	spawnPoint.Name = "Spawn"
	spawnPoint.Anchored = true
	spawnPoint.Neutral = false -- only used through Player.RespawnLocation
	spawnPoint.CanCollide = false
	spawnPoint.CanTouch = false
	spawnPoint.CanQuery = false
	spawnPoint.Transparency = 1
	spawnPoint.Duration = 0
	spawnPoint.Size = V(12, 0.2, 12)
	spawnPoint.CFrame = base * N(0, 0.4, 0)
	spawnPoint.Parent = model

	model.Parent = parent
	return model, spawnPoint, prompts
end

function StationBuilder.all(parent: Instance): { [string]: any }
	local built = {}
	for _, region in Regions do
		local model, spawnPoint, prompts = StationBuilder.build(region.id, parent)
		built[region.id] = { model = model, spawn = spawnPoint, prompts = prompts }
	end
	return built
end

return StationBuilder
