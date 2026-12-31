--!strict
-- The Tip Jar: a glass jar of gold coins. `level` 1-4 sets how full it is. Base at Y = 0, about 5 tall.
local Make = require(script.Parent.Make)

local TipJarBuilder = {}
local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local UP = A(0, 0, math.pi / 2)

function TipJarBuilder.build(level: number): Model
	local model = Instance.new("Model")
	model.Name = "TipJar"
	local function add(shape: string, size: Vector3, cf: CFrame, color: string, material: Enum.Material?, alpha: number?): BasePart
		return Make.part({ shape = shape, size = size, cf = cf, color = Make.color(color), material = material, transparency = alpha, parent = model })
	end
	model.PrimaryPart = add("block", V(1.6, 0.2, 1.6), N(0, 0.1, 0), "8A5A34", M.Wood) -- upright, so the jar can be pivoted
	add("cylinder", V(0.3, 3.7, 3.7), N(0, 0.15, 0) * UP, "8A5A34", M.Wood)
	local rows = 1 + level * 2
	for row = 0, rows - 1 do
		for i = 0, 4 do
			local angle = i / 5 * math.pi * 2 + row * 0.7
			add("cylinder", V(0.26, 1.3, 1.3), N(math.cos(angle) * 0.82, 0.5 + row * 0.33, math.sin(angle) * 0.82) * A(math.sin(i * 3 + row) * 0.25, 0, 0) * UP, if (i + row) % 3 == 0 then "E0A82E" else "FFD166", M.Metal)
		end
	end
	add("cylinder", V(4, 3.5, 3.5), N(0, 2.3, 0) * UP, "BFE9F5", M.Glass, 0.72)
	add("cylinder", V(0.4, 3, 3), N(0, 4.45, 0) * UP, "DFF4FA", M.Glass, 0.5)
	add("cylinder", V(0.3, 3.3, 3.3), N(0, 4.7, 0) * UP, "D9A441", M.Metal)
	if level >= 3 then
		-- Coins too good for the jar.
		for i = 0, level do
			add("cylinder", V(0.26, 1.3, 1.3), N(2.5 + (i % 2) * 0.5, 0.15 + i * 0.27, -0.6 + (i % 3) * 0.2) * UP, "FFD166", M.Metal)
		end
	end
	return model
end

return TipJarBuilder
