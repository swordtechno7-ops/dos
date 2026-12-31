--!strict
-- Trading Hall characters, built from parts. Feet at Y = 0, facing -Z.
local Shared = script.Parent.Parent
local Buyers = require(Shared.Config.Buyers)
local Make = require(script.Parent.Make)

local BuyerBuilder = {}
local V, N, A = Vector3.new, CFrame.new, CFrame.Angles
local PI = math.pi

function BuyerBuilder.build(buyerId: string): Model
	local buyer = Buyers.ById[buyerId]
	local model = Instance.new("Model")
	model.Name = buyer.name
	local coat, trousers, skin, hair = Make.color(buyer.coat), Make.color(buyer.trousers), Make.color(buyer.skin), Make.color(buyer.hair)
	local accent = Make.color(buyer.color)
	local function add(shape: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?): BasePart
		return Make.part({ shape = shape, size = size, cf = cf, color = color, material = material, parent = model })
	end
	local fabric = Enum.Material.Fabric
	for _, side in { -1, 1 } do
		add("block", V(0.95, 2.2, 1), N(side * 0.52, 1.1, 0), trousers, fabric)
		add("block", V(1, 0.5, 1.4), N(side * 0.52, 0.25, -0.2), Make.color("1C1A1A"))
		add("block", V(0.8, 2.1, 0.9), N(side * 1.45, 3.35, -0.1) * A(0.25, 0, side * 0.1), coat, fabric)
		add("ball", V(0.75, 0.75, 0.75), N(side * 1.52, 2.25, -0.45), skin)
		add("block", V(0.55, 2, 0.1), N(side * 0.5, 3.3, -0.58), coat:Lerp(Color3.new(), 0.25), fabric) -- lapels
	end
	local torso = add("block", V(2.1, 2.4, 1.1), N(0, 3.35, 0), coat, fabric)
	add("block", V(0.5, 2, 0.08), N(0, 3.35, -0.56), Make.color("F2EFE6"), fabric)
	add("block", V(0.22, 1.3, 0.06), N(0, 3.6, -0.62), accent, fabric)
	add("cylinder", V(0.4, 0.8, 0.8), N(0, 4.7, 0) * A(0, 0, PI / 2), skin)
	add("ball", V(1.6, 1.75, 1.6), N(0, 5.6, 0), skin)
	for _, side in { -1, 1 } do
		add("ball", V(0.26, 0.32, 0.14), N(side * 0.32, 5.7, -0.76), Make.color("17181C"))
		add("ball", V(0.09, 0.09, 0.09), N(side * 0.32 + 0.05, 5.77, -0.83), Color3.new(1, 1, 1))
		add("block", V(0.36, 0.09, 0.1), N(side * 0.33, 5.98, -0.74) * A(0, 0, side * 0.12), hair)
	end
	add("ball", V(0.24, 0.24, 0.3), N(0, 5.48, -0.82), skin:Lerp(Color3.new(0.6, 0.2, 0.1), 0.15))
	add("block", V(0.5, 0.08, 0.1), N(0, 5.18, -0.72), Make.color("7A2F2F"))
	add("ball", V(1.72, 1.3, 1.7), N(0, 6.0, 0.14), hair)

	local hat = buyer.hat
	if hat == "cap" then
		add("cylinder", V(0.5, 1.7, 1.7), N(0, 6.45, 0) * A(0, 0, PI / 2), accent, fabric)
		add("block", V(1.3, 0.14, 0.9), N(0, 6.25, -1), accent, fabric)
	elseif hat == "captain" then
		add("cylinder", V(0.5, 1.9, 1.9), N(0, 6.75, 0) * A(0, 0, PI / 2), Color3.new(1, 1, 1), fabric)
		add("cylinder", V(0.4, 1.72, 1.72), N(0, 6.4, 0) * A(0, 0, PI / 2), Make.color("1A2430"), fabric)
		add("block", V(1.3, 0.12, 0.7), N(0, 6.24, -0.95), Make.color("101010"))
		add("ball", V(0.35, 0.35, 0.2), N(0, 6.6, -0.9), Make.color("F2B632"), Enum.Material.Metal)
		add("ball", V(1.3, 1, 0.8), N(0, 5.0, -0.42), hair) -- beard
	elseif hat == "wide" then
		add("cylinder", V(0.12, 3.6, 3.6), N(0, 6.4, 0) * A(0, 0, PI / 2 + 0.08), coat, fabric)
		add("ball", V(1.7, 1.1, 1.7), N(0, 6.55, 0), coat, fabric)
		add("ball", V(1.95, 2.2, 1), N(0, 5.2, 0.55), hair)
	elseif hat == "bun" then
		add("ball", V(0.9, 0.9, 0.9), N(0, 6.7, 0.5), hair)
	elseif hat == "beard" then
		add("ball", V(1.35, 1.3, 0.9), N(0, 4.9, -0.4), hair)
	end
	if hat == "glasses" or hat == "beard" then
		for _, side in { -1, 1 } do
			add("cylinder", V(0.06, 0.5, 0.5), N(side * 0.32, 5.7, -0.88) * A(0, PI / 2, 0), Make.color("D9E8F0"), Enum.Material.Glass).Transparency = 0.45
		end
		add("block", V(1.2, 0.06, 0.06), N(0, 5.72, -0.9), Make.color("1C1A1A"))
	end
	model.PrimaryPart = torso
	return model
end

return BuyerBuilder
