--!strict
-- Preview models for cosmetics, shared by the wardrobe and the Robux shop.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local GearBuilder = require(Abyssal.Build.GearBuilder)
local ItemBuilder = require(Abyssal.Build.ItemBuilder)
local Make = require(Abyssal.Build.Make)
local SubmarineBuilder = require(Abyssal.Build.SubmarineBuilder)

local CosmeticPreview = {}

function CosmeticPreview.angle(cosmetic: any): Vector3?
	return if cosmetic.slot == "suitSkin" or cosmetic.slot == "cameraSkin" then Vector3.new(-0.7, 0.4, -1) else nil
end

local function recolour(model: Model, main: Color3, accent: Color3, material: Enum.Material?)
	-- Largest parts take the main colour, the rest the accent.
	local parts = {}
	for _, part in model:GetChildren() do
		if part:IsA("BasePart") then
			table.insert(parts, part)
		end
	end
	table.sort(parts, function(a: any, b: any): boolean
		return a.Size.Magnitude > b.Size.Magnitude
	end)
	for index, part in parts do
		part.Color = if index <= math.ceil(#parts * 0.55) then main else accent
		if material and index <= 3 then
			part.Material = material
		end
	end
end

function CosmeticPreview.model(cosmetic: any): (() -> Model)?
	local slot = cosmetic.slot
	if slot == "title" then
		return nil
	end
	return function()
		local tint = Make.color(cosmetic.color or "FFFFFF")
		if slot == "subSkin" then
			return SubmarineBuilder.build("sub_scout", cosmetic.id)
		elseif slot == "subTheme" then
			return SubmarineBuilder.build("sub_starter", nil, cosmetic.id)
		elseif slot == "emote" then
			local model = ItemBuilder.build("suit_basic")
			for i = 0, 7 do
				local angle = i / 8 * math.pi * 2
				Make.part({ shape = "ball", size = Vector3.one * 0.35, cf = CFrame.new(math.cos(angle) * 2.6, math.sin(angle) * 2.6, 0), color = tint, material = Enum.Material.Neon, parent = model })
			end
			return model
		elseif slot == "suitSkin" or slot == "cameraSkin" then
			local model = ItemBuilder.build(if slot == "suitSkin" then "suit_advanced" else "camera_pro")
			recolour(model, tint, Make.color(cosmetic.accent or "FFFFFF"), cosmetic.material)
			return model
		elseif slot == "decor" then
			return GearBuilder.decoration(cosmetic, CFrame.new())
		end
		local model = Instance.new("Model")
		if slot == "lightFx" then
			for i = 0, 11 do
				local size = 0.9 - i * 0.06
				Make.part({ shape = "ball", size = Vector3.one * size, cf = CFrame.new(math.sin(i * 0.9) * (0.3 + i * 0.08), math.cos(i * 1.1) * 0.5, i * 0.6), color = tint, material = Enum.Material.Neon, transparency = i * 0.06, parent = model })
			end
		elseif cosmetic.kind == "antenna" then
			Make.part({ size = Vector3.new(0.15, 4, 0.15), cf = CFrame.new(), color = Make.color("5E6B78"), parent = model })
			Make.part({ shape = "ball", size = Vector3.one * 0.7, cf = CFrame.new(0, 2.2, 0), color = tint, material = Enum.Material.Neon, parent = model })
		elseif cosmetic.kind == "crown" then
			for i = 0, 8 do
				local angle = i / 9 * math.pi * 2
				Make.part({ shape = "ball", size = Vector3.new(0.5, 1.8 + (i % 2) * 0.6, 0.5), cf = CFrame.new(math.cos(angle) * 1.6, 0, math.sin(angle) * 1.6), color = tint, parent = model })
			end
		else
			Make.part({ size = Vector3.new(0.12, 0.12, 3), cf = CFrame.Angles(0.35, 0, 0), color = Make.color("5E6B78"), parent = model })
			Make.part({ shape = "ball", size = Vector3.one * 0.9, cf = CFrame.new(0, 0.2, -1.8), color = tint, material = Enum.Material.Neon, parent = model })
		end
		return model
	end
end

-- One picture per gamepass: something the pass actually gives.
function CosmeticPreview.pass(key: string): () -> Model
	return function()
		if key == "vip" then
			return SubmarineBuilder.build("sub_starter", "skin_sub_vip")
		elseif key == "explorer" then
			return SubmarineBuilder.build("sub_scout", "skin_sub_explorer")
		elseif key == "loadouts" then
			return ItemBuilder.build("suit_deep")
		elseif key == "customization" then
			return SubmarineBuilder.build("sub_research", "skin_sub_chrome")
		end
		local model = Instance.new("Model")
		for index, at in { Vector3.new(-1.1, 0, 0), Vector3.new(1.1, 0, 0), Vector3.new(0, 2, 0) } do
			Make.part({ size = Vector3.new(2, 1.9, 2), cf = CFrame.new(at), color = Make.color("4FA3D1"), parent = model })
			Make.part({ size = Vector3.new(2.06, 0.3, 2.06), cf = CFrame.new(at), color = Make.color("E9EEF2"), parent = model })
			Make.part({ size = Vector3.new(0.5, 0.5, 2.12), cf = CFrame.new(at), color = Make.color(if index == 3 then "5FD38D" else "F2B632"), material = Enum.Material.Neon, parent = model })
		end
		return model
	end
end

-- Taller stacks of coins for larger packs.
function CosmeticPreview.credits(size: number): () -> Model
	return function()
		local model = Instance.new("Model")
		for stack = 0, size - 1 do
			local angle = stack * 2.4
			local radius = if stack == 0 then 0 else 1.5
			for level = 0, size + 1 - stack do
				Make.part({ shape = "cylinder", size = Vector3.new(0.3, 1.5, 1.5), cf = CFrame.new(math.cos(angle) * radius, level * 0.34, math.sin(angle) * radius) * CFrame.Angles(0, 0, math.pi / 2), color = Make.color(if level % 2 == 0 then "FFD166" else "E0A82E"), material = Enum.Material.Metal, parent = model })
			end
		end
		return model
	end
end

return CosmeticPreview
