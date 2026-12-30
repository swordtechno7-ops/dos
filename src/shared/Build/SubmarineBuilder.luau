--!strict
-- Builds each submarine from parts. The model faces -Z. Used by the server for real vehicles and by the
-- client for dealership previews.
local Shared = script.Parent.Parent
local Cosmetics = require(Shared.Config.Cosmetics)
local Submarines = require(Shared.Config.Submarines)
local Make = require(script.Parent.Make)

local SubmarineBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi

function SubmarineBuilder.build(subId: string, skinId: string?, themeId: string?): Model
	local sub = Submarines.ById[subId]
	local skin = skinId and Cosmetics.ById[skinId]
	local theme = themeId and Cosmetics.ById[themeId]
	local main = Make.color(skin and skin.color or sub.color)
	local accent = Make.color(skin and skin.accent or "22303C")
	local cabin = Make.color(theme and theme.color or "BFE9FF")
	local leather = Make.color(theme and theme.accent or "2A3440")
	local hullMaterial = if skin and skin.material and skin.material ~= M.Neon then skin.material else M.SmoothPlastic
	local neonTrim = skin ~= nil and skin.material == M.Neon

	local model = Instance.new("Model")
	model.Name = sub.name
	local L = sub.length
	local W = L * (if subId == "sub_scout" then 0.36 elseif subId == "sub_expedition" then 0.34 else 0.46)
	local H = W * 0.95

	local function add(shape: string, size: Vector3, cf: CFrame, tint: Color3, material: Enum.Material?, alpha: number?, collide: boolean?): BasePart
		local built = Make.part({ shape = shape, size = size, cf = cf, color = tint, material = material, transparency = alpha, collide = collide, parent = model })
		built.Massless = true
		return built
	end

	-- Collision core: one box that everything is welded to.
	local root = add("block", V(W * 0.7, H * 0.6, L * 0.8), N(), main, nil, 1, true)
	root.Name = "Hull"
	root.Massless = false
	root.CanQuery = true
	root.CustomPhysicalProperties = PhysicalProperties.new(1, 0.3, 0, 1, 1)
	model.PrimaryPart = root

	-- Pressure hull, open cockpit bubble at the bow.
	add("ball", V(W, H, L * 0.72), N(0, 0, L * 0.12), main, hullMaterial)
	add("ball", V(W * 0.72, H * 0.72, L * 0.36), N(0, 0, L * 0.4), main, hullMaterial)
	local bubble = if subId == "sub_deep" then W * 1.02 else W * 0.92
	add("ball", V(bubble, bubble, bubble), N(0, H * 0.06, -L * 0.24), Make.color("BFEFFF"), M.Glass, 0.72)
	add("cylinder", V(L * 0.05, bubble * 0.98, bubble * 0.98), N(0, H * 0.06, -L * 0.1) * A(0, PI / 2, 0), accent, if neonTrim then M.Neon else M.Metal)
	add("ball", V(W * 0.7, H * 0.24, L * 0.4), N(0, -H * 0.36, -L * 0.18), accent)

	-- Skids, fins, conning tower and propulsion.
	for _, side in { -1, 1 } do
		add("cylinder", V(L * 0.7, W * 0.1, W * 0.1), N(side * W * 0.42, -H * 0.55, 0) * A(0, PI / 2, 0), accent, M.Metal)
		for _, z in { -0.2, 0.2 } do
			add("block", V(W * 0.05, H * 0.24, W * 0.06), N(side * W * 0.38, -H * 0.43, z * L) * A(0, 0, side * 0.3), accent, M.Metal)
		end
		add("ball", V(W * 0.5, H * 0.06, L * 0.18), N(side * W * 0.55, 0, L * 0.3), accent, if neonTrim then M.Neon else nil)
		add("cylinder", V(L * 0.2, W * 0.24, W * 0.24), N(side * W * 0.56, -H * 0.02, L * 0.16) * A(0, PI / 2, 0), accent, M.Metal)
		add("block", V(W * 0.02, H * 0.09, L * 0.44), N(side * W * 0.485, H * 0.02, L * 0.1), accent, if neonTrim then M.Neon else nil)
	end
	add("ball", V(W * 0.42, H * 0.4, L * 0.28), N(0, H * 0.52, L * 0.1), main, hullMaterial)
	add("cylinder", V(H * 0.5, W * 0.05, W * 0.05), N(W * 0.08, H * 0.85, L * 0.14) * A(0, 0, PI / 2), accent, M.Metal)
	add("wedge", V(W * 0.06, H * 0.5, L * 0.18), N(0, H * 0.36, L * 0.48) * A(0, PI, 0), accent)
	add("wedge", V(W * 0.06, H * 0.5, L * 0.18), N(0, -H * 0.36, L * 0.48) * A(0, PI, PI), accent)
	add("cylinder", V(L * 0.05, W * 0.5, W * 0.5), N(0, 0, L * 0.58) * A(0, PI / 2, 0), accent, M.Metal, 0.3)
	for i = 0, 2 do
		local blade = add("block", V(W * 0.08, W * 0.46, 0.1), N(0, 0, L * 0.6) * A(0, 0, i * PI / 3), Make.color("C9A24A"), M.Metal)
		blade.Name = "Blade"
	end

	-- Class details.
	if subId == "sub_research" or subId == "sub_expedition" then
		for _, side in { -1, 1 } do
			add("block", V(W * 0.07, W * 0.07, L * 0.2), N(side * W * 0.26, -H * 0.34, -L * 0.48) * A(0.25, 0, 0), Make.color("E0A82E"), M.Metal)
			add("ball", V(W * 0.12, W * 0.12, W * 0.12), N(side * W * 0.26, -H * 0.38, -L * 0.58), accent)
		end
		add("cylinder", V(H * 0.08, W * 0.34, W * 0.34), N(0, H * 0.75, -L * 0.02) * A(0, 0, PI / 2), Make.color("DDE6EC"))
	end
	if subId == "sub_deep" then
		for i = 0, 5 do
			local angle = i / 6 * PI * 2
			add("cylinder", V(L * 0.52, W * 0.06, W * 0.06), N(math.cos(angle) * W * 0.5, math.sin(angle) * H * 0.5, L * 0.12) * A(0, PI / 2, 0), Make.color("8FA3BF"), M.Metal)
		end
	end
	if subId == "sub_expedition" then
		for i = 0, 4 do
			for _, side in { -1, 1 } do
				add("cylinder", V(0.3, W * 0.16, W * 0.16), N(side * W * 0.475, H * 0.12, L * (-0.05 + i * 0.08)), Make.color("FFE7A8"), M.Neon)
			end
		end
	end

	-- Headlights. Beams are configured by the server from submarine statistics.
	for _, side in { -1, 1 } do
		add("cylinder", V(L * 0.05, W * 0.18, W * 0.18), N(side * W * 0.32, -H * 0.3, -L * 0.42) * A(0, PI / 2, 0), accent, M.Metal)
		local lens = add("cylinder", V(L * 0.012, W * 0.14, W * 0.14), N(side * W * 0.32, -H * 0.3, -L * 0.45) * A(0, PI / 2, 0), Make.color("FFFBE6"), M.Neon)
		lens.Name = "Lens"
	end
	local interior = Instance.new("PointLight")
	interior.Name = "Cabin"
	interior.Color = cabin
	interior.Range = W * 1.4
	interior.Brightness = 0.9
	interior.Parent = root

	-- Seats: driver first, then passengers in rows behind.
	for index = 1, sub.stats.seats do
		local seat: Seat | VehicleSeat
		if index == 1 then
			seat = Instance.new("VehicleSeat")
			seat.Name = "Driver"
		else
			seat = Instance.new("Seat")
			seat.Name = "Passenger" .. index
		end
		local row, column = index // 2, index % 2
		local x = if index == 1 then 0 else (column - 0.5) * W * 0.34
		seat.Size = V(2, 0.5, 2)
		seat.CFrame = N(x, -H * 0.2, -L * 0.24 + row * 3.4)
		seat.Color = leather
		seat.Material = M.Leather
		seat.CanCollide = false
		seat.CanTouch = false -- boarding goes through the server, never by touch
		seat.Massless = true
		seat.Anchored = true
		seat.Parent = model
	end

	for _, child in model:GetChildren() do
		if child:IsA("BasePart") and child ~= root then
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = root
			weld.Part1 = child
			weld.Parent = child
		end
	end
	return model
end

return SubmarineBuilder
