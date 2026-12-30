--!strict
-- Small display models for shop and inventory previews.
local Shared = script.Parent.Parent
local Equipment = require(Shared.Config.Equipment)
local Make = require(script.Parent.Make)

local ItemBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi

local TIER = { "8FA3B3", "4DC3FF", "B07CFF", "FFB53D" }

type Add = (shape: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?, alpha: number?) -> ()

local DARK, STEEL, LIGHT = Make.color("232A33"), Make.color("5E6B78"), Make.color("DCE6EE")

local builders: { [string]: (Add, Color3, number) -> () } = {}

function builders.scanner(add, tint, tier)
	add("block", V(2, 3.2, 0.8), N(0, 0.4, 0), DARK)
	add("block", V(1.6, 1.8, 0.1), N(0, 0.8, 0.42), tint, M.Neon)
	add("block", V(0.8, 1.6, 0.7), N(0, -1.9, 0) * A(-0.2, 0, 0), STEEL)
	add("cylinder", V(0.7, 1.3, 1.3), N(0, 2.2, 0) * A(0, 0, PI / 2), STEEL, M.Metal)
	for i = 1, tier do
		add("cylinder", V(1.2, 0.14, 0.14), N(-0.9 + i * 0.36, 3, 0) * A(0, 0, PI / 2), tint, M.Metal)
	end
end

function builders.camera(add, tint, tier)
	add("block", V(3.4, 2.2, 1.5), N(0, 0, 0), DARK)
	add("cylinder", V(0.8 + tier * 0.35, 1.7, 1.7), N(0, 0, 0.9 + tier * 0.17) * A(0, PI / 2, 0), STEEL, M.Metal)
	add("cylinder", V(0.1, 1.35, 1.35), N(0, 0, 1.32 + tier * 0.35) * A(0, PI / 2, 0), tint, M.Glass)
	add("block", V(1.2, 0.6, 1), N(0, 1.4, 0), STEEL)
	add("block", V(0.5, 1.6, 1.6), N(1.9, 0, 0), tint)
	add("ball", V(0.4, 0.4, 0.4), N(1.1, 1.2, 0.2), Make.color("FF4D4D"), M.Neon)
end

function builders.suit(add, tint, tier)
	add("ball", V(1.9, 1.9, 1.9), N(0, 2.5, 0), Make.color("CFF4FF"), M.Glass, 0.35)
	add("cylinder", V(0.3, 1.8, 1.8), N(0, 1.6, 0) * A(0, 0, PI / 2), STEEL, M.Metal)
	add("block", V(2.1, 2.3, 1.1), N(0, 0.4, 0), tint)
	add("block", V(1.3, 1, 0.2), N(0, 0.6, 0.6), DARK)
	for _, side in { -1, 1 } do
		add("block", V(0.8, 2.2, 0.9), N(side * 1.5, 0.4, 0) * A(0, 0, side * 0.12), tint)
		add("block", V(0.95, 2.2, 1), N(side * 0.52, -1.9, 0), tint:Lerp(DARK, 0.25))
		add("cylinder", V(2, 0.7, 0.7), N(side * 0.4, 0.5, -0.9) * A(0, 0, PI / 2), LIGHT, M.Metal)
		if tier >= 3 then
			add("ball", V(1, 1, 1), N(side * 1.4, 1.5, 0), if tier == 4 then Make.color("7DF9FF") else STEEL, if tier == 4 then M.Neon else M.Metal)
		end
	end
end

function builders.light(add, tint, tier)
	local turn = A(0, 0.7, 0) * A(0.15, 0, 0)
	add("cylinder", V(3, 0.9, 0.9), turn * N(0, 0, -0.8) * A(0, PI / 2, 0), DARK)
	add("cylinder", V(1.1, 1.3 + tier * 0.15, 1.3 + tier * 0.15), turn * N(0, 0, 1.1) * A(0, PI / 2, 0), STEEL, M.Metal)
	add("cylinder", V(0.1, 1.1 + tier * 0.15, 1.1 + tier * 0.15), turn * N(0, 0, 1.7) * A(0, PI / 2, 0), Make.color("FFF8DC"), M.Neon)
	for i = 1, tier do
		add("cylinder", V(0.16, 1, 1), turn * N(0, 0, -2.1 + i * 0.4) * A(0, PI / 2, 0), tint, M.Neon)
	end
end

local tools: { [string]: (Add) -> () } = {
	tool_kit = function(add)
		add("block", V(3.4, 2, 2), N(0, -0.4, 0), Make.color("E8553A"))
		add("block", V(3.5, 0.3, 2.1), N(0, 0.6, 0), LIGHT)
		for i = -1, 1 do
			add("cylinder", V(1.6, 0.5, 0.5), N(i * 0.8, 1.2, 0) * A(0, 0, PI / 2), Make.color("9BF6C8"), M.Glass, 0.2)
		end
	end,
	tool_geo = function(add)
		add("cylinder", V(3.4, 0.4, 0.4), N(0, 0, 0) * A(0, 0, PI / 2), STEEL, M.Metal)
		add("cylinder", V(0.4, 2.4, 2.4), N(0, -1.8, 0) * A(0, 0, PI / 2), Make.color("F2B632"))
		add("block", V(1.4, 1.1, 0.6), N(0, 1.6, 0), DARK)
		add("block", V(1, 0.7, 0.1), N(0, 1.6, 0.35), Make.color("F2B632"), M.Neon)
	end,
	tool_nav = function(add)
		add("cylinder", V(0.6, 3.2, 3.2), N() * A(0, PI / 2, 0), DARK)
		add("cylinder", V(0.1, 2.7, 2.7), N(0, 0, 0.32) * A(0, PI / 2, 0), Make.color("12324A"), M.Glass)
		add("wedge", V(0.12, 0.5, 1.1), N(0, 0.55, 0.42) * A(-PI / 2, 0, 0), Make.color("FF4D4D"), M.Neon)
		add("block", V(0.18, 1, 0.1), N(0, -0.5, 0.42), LIGHT, M.Neon)
	end,
	tool_sonar = function(add)
		add("ball", V(1.6, 1.6, 1.6), N(0, 0, 0), Make.color("2EE6A6"), M.Neon)
		for i = 1, 3 do
			add("cylinder", V(0.08, 1.4 + i * 0.95, 1.4 + i * 0.95), N(0, -0.2, 0) * A(0, 0, PI / 2), Make.color("2EE6A6"), M.Glass, 0.4 + i * 0.12)
		end
		add("cylinder", V(1.2, 0.8, 0.8), N(0, -1.3, 0) * A(0, 0, PI / 2), DARK, M.Metal)
	end,
	tool_tripod = function(add)
		for i = 0, 2 do
			local angle = i / 3 * PI * 2 + 0.5
			add("block", V(0.22, 3.6, 0.22), N(math.cos(angle) * 0.75, -0.9, math.sin(angle) * 0.75) * A(math.sin(angle) * -0.42, 0, math.cos(angle) * 0.42), STEEL, M.Metal)
		end
		add("block", V(1.6, 1, 0.9), N(0, 1.4, 0), DARK)
		add("cylinder", V(0.7, 0.7, 0.7), N(0, 1.4, 0.7) * A(0, PI / 2, 0), Make.color("9FE7FF"), M.Glass)
	end,
	tool_drone = function(add)
		add("ball", V(2.6, 1.3, 2.6), N(0, 0, 0), Make.color("F2B632"))
		add("ball", V(0.8, 0.8, 0.8), N(0, -0.1, 1.1), Make.color("BFEFFF"), M.Neon)
		for i = 0, 3 do
			local angle = i / 4 * PI * 2 + PI / 4
			add("cylinder", V(0.4, 1.4, 1.4), N(math.cos(angle) * 1.7, 0.2, math.sin(angle) * 1.7) * A(0, 0, PI / 2), DARK)
		end
	end,
	tool_station = function(add)
		add("cylinder", V(0.5, 3.6, 3.6), N(0, -1.6, 0) * A(0, 0, PI / 2), DARK, M.Metal)
		add("block", V(1.8, 2.6, 1.4), N(0, 0, 0), LIGHT)
		add("block", V(1.4, 1, 0.1), N(0, 0.6, 0.72), Make.color("5FD38D"), M.Neon)
		add("cylinder", V(1.4, 0.1, 0.1), N(0.6, 2, 0) * A(0, 0, PI / 2), STEEL, M.Metal)
	end,
}

function ItemBuilder.build(itemId: string): Model
	local item = Equipment.ById[itemId]
	local model = Instance.new("Model")
	model.Name = item.name
	local function add(shape: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?, alpha: number?)
		Make.part({ shape = shape, size = size, cf = CFrame.Angles(0, math.pi, 0) * cf, color = color, material = material, transparency = alpha, parent = model })
	end
	if item.category == "tool" then
		tools[itemId](add)
	else
		builders[item.category](add, Make.color(TIER[item.tier]), item.tier)
	end
	return model
end

return ItemBuilder
