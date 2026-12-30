--!strict
-- Diving gear worn by characters, accessories, wake effects and station decorations.
local Shared = script.Parent.Parent
local Cosmetics = require(Shared.Config.Cosmetics)
local Make = require(script.Parent.Make)

local GearBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local M = Enum.Material
local PI = math.pi

local SUITS = {
	suit_basic = { color = "2F6DB5", accent = "FFD23F" },
	suit_advanced = { color = "1E8E7E", accent = "F4F4F4" },
	suit_deep = { color = "D98E2B", accent = "2B2B2B" },
	suit_experimental = { color = "2A2D3E", accent = "7DF9FF" },
} :: { [string]: { color: string, accent: string } }

local CAMERAS = { camera_basic = "3A3F47", camera_advanced = "2B3A55", camera_pro = "1B1B1F", camera_research = "E9EEF2" } :: { [string]: string }

local function attach(folder: Instance, limb: BasePart, shape: string, size: Vector3, offset: CFrame, tint: Color3, material: Enum.Material?, alpha: number?): BasePart
	local part = Make.part({ shape = shape, size = size, cf = limb.CFrame * offset, color = tint, material = material, transparency = alpha, anchored = false, parent = folder })
	part.Massless = true
	local weld = Instance.new("WeldConstraint")
	weld.Part0, weld.Part1 = limb, part
	weld.Parent = part
	return part
end

local function trail(parent: Instance, tint: Color3, kind: string)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	emitter.Color = ColorSequence.new(tint)
	emitter.LightEmission = 0.8
	emitter.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.45), NumberSequenceKeypoint.new(1, 0) })
	emitter.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.2), NumberSequenceKeypoint.new(1, 1) })
	emitter.Lifetime = NumberRange.new(1.4, 2.6)
	emitter.Rate = 18
	emitter.Speed = NumberRange.new(0.4, 1.4)
	emitter.SpreadAngle = Vector2.new(180, 180)
	if kind == "fx_bubbles" then
		emitter.Acceleration = V(0, 5, 0)
		emitter.LightEmission = 0.3
	end
	emitter.Parent = parent
end

-- `options`: suit, skin, accessory, camera, cameraSkin, effect (cosmetic or equipment ids)
function GearBuilder.apply(character: Model, options: any)
	local existing = character:FindFirstChild("DivingGear")
	if existing then
		existing:Destroy()
	end
	local head = character:FindFirstChild("Head") :: BasePart?
	local torso = (character:FindFirstChild("UpperTorso") or character:FindFirstChild("Torso")) :: BasePart?
	local hand = (character:FindFirstChild("RightHand") or character:FindFirstChild("Right Arm")) :: BasePart?
	if not head or not torso then
		return
	end
	local gear = Instance.new("Folder")
	gear.Name = "DivingGear"

	local base = SUITS[options.suit] or SUITS.suit_basic
	local skin = options.skin and Cosmetics.ById[options.skin]
	local main = Make.color(skin and skin.color or base.color)
	local accent = Make.color(skin and skin.accent or base.accent)
	local glow = skin ~= nil and skin.material == M.Neon

	-- Suit colour replaces clothing so the tier and skin are readable at a distance.
	for _, child in character:GetChildren() do
		if child:IsA("Shirt") or child:IsA("Pants") or child:IsA("ShirtGraphic") then
			child:Destroy()
		elseif child:IsA("BodyColors") then
			child.TorsoColor3, child.LeftArmColor3, child.RightArmColor3 = main, main, main
			child.LeftLegColor3, child.RightLegColor3 = main, main
		elseif child:IsA("BasePart") and child.Name ~= "Head" and child.Name ~= "HumanoidRootPart" then
			child.Color = main
		end
	end

	-- Helmet, collar, chest rig and twin tanks.
	local scale = head.Size.Y / 1.2
	attach(gear, head, "ball", V(2.5, 2.5, 2.5) * scale, N(0, 0.05, 0), Make.color("CFF4FF"), M.Glass, 0.72)
	attach(gear, torso, "cylinder", V(0.35, 2.1, 2.1), N(0, torso.Size.Y / 2 + 0.05, 0) * A(0, 0, PI / 2), accent, if glow then M.Neon else M.Metal)
	attach(gear, torso, "block", V(torso.Size.X * 0.7, torso.Size.Y * 0.5, 0.2), N(0, 0.05, -torso.Size.Z / 2 - 0.08), accent, if glow then M.Neon else M.SmoothPlastic)
	for _, side in { -1, 1 } do
		attach(gear, torso, "cylinder", V(1.9, 0.75, 0.75), N(side * 0.42, 0, torso.Size.Z / 2 + 0.4) * A(0, 0, PI / 2), main:Lerp(Color3.new(1, 1, 1), 0.25), M.Metal)
		attach(gear, torso, "ball", V(0.75, 0.75, 0.75), N(side * 0.42, 0.95, torso.Size.Z / 2 + 0.4), accent)
		local foot = (character:FindFirstChild(if side == -1 then "LeftFoot" else "RightFoot")) :: BasePart?
		if foot then
			attach(gear, foot, "block", V(1.05, 0.14, 2.3), N(0, -0.1, -1), accent, M.SmoothPlastic)
		end
	end
	if options.suit == "suit_deep" or options.suit == "suit_experimental" then
		for _, side in { -1, 1 } do
			attach(gear, torso, "ball", V(1, 1, 1), N(side * (torso.Size.X / 2 + 0.3), torso.Size.Y / 2 - 0.2, 0), accent, if options.suit == "suit_experimental" then M.Neon else M.Metal)
		end
	end

	if hand then
		local cameraSkin = options.cameraSkin and Cosmetics.ById[options.cameraSkin]
		local body = Make.color(cameraSkin and cameraSkin.color or CAMERAS[options.camera] or "3A3F47")
		local ring = Make.color(cameraSkin and cameraSkin.accent or "9FE7FF")
		local at = N(0, -0.35, -0.35)
		attach(gear, hand, "block", V(1, 0.7, 0.5), at, body, if cameraSkin then cameraSkin.material else nil)
		attach(gear, hand, "cylinder", V(0.5, 0.55, 0.55), at * N(0, 0, -0.4) * A(0, PI / 2, 0), ring, M.Glass)
	end

	local accessory = options.accessory and Cosmetics.ById[options.accessory]
	if accessory then
		local tint = Make.color(accessory.color or "FFFFFF")
		if accessory.kind == "antenna" then
			attach(gear, torso, "cylinder", V(2.6, 0.08, 0.08), N(0.7, 1.6, 0.8) * A(0, 0, PI / 2), Make.color("20242A"), M.Metal)
			attach(gear, torso, "ball", V(0.3, 0.3, 0.3), N(0.7, 2.9, 0.8), tint, M.Neon)
		elseif accessory.kind == "crown" then
			for i = 0, 6 do
				local angle = i / 7 * PI * 2
				attach(gear, head, "ball", V(0.28, 1 + (i % 2) * 0.4, 0.28), N(math.cos(angle) * 0.95 * scale, 1.25 * scale, math.sin(angle) * 0.95 * scale) * A(math.sin(angle) * 0.4, 0, -math.cos(angle) * 0.4), tint)
			end
		elseif accessory.kind == "lure" then
			attach(gear, head, "cylinder", V(1.9, 0.07, 0.07), N(0, 1.6 * scale, -0.8) * A(0, PI / 2, 0) * A(0, 0, 0.35), Make.color("20242A"))
			local bulb = attach(gear, head, "ball", V(0.4, 0.4, 0.4), N(0, 1.9 * scale, -1.75), tint, M.Neon)
			local light = Instance.new("PointLight")
			light.Color, light.Range, light.Brightness = tint, 9, 1
			light.Parent = bulb
		end
	end

	local effect = options.effect and Cosmetics.ById[options.effect]
	if effect then
		local point = Instance.new("Attachment")
		point.Name = "WakeEffect"
		local holder = attach(gear, torso, "block", V(0.2, 0.2, 0.2), N(0, 0, 0.8), main, nil, 1)
		point.Parent = holder
		trail(point, Make.color(effect.color or "FFFFFF"), effect.id)
	end
	gear.Parent = character
end

-- Short burst of particles around a character, used by premium emotes.
function GearBuilder.burst(character: Model, tint: Color3, duration: number)
	local root = character:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local point = Instance.new("Attachment")
	point.Parent = root
	trail(point, tint, "burst")
	local emitter = point:FindFirstChildOfClass("ParticleEmitter") :: ParticleEmitter
	emitter.Rate = 60
	emitter.Speed = NumberRange.new(2, 5)
	task.delay(duration, function()
		emitter.Enabled = false
		task.wait(3)
		point:Destroy()
	end)
end

function GearBuilder.decoration(cosmetic: any, at: CFrame): Model
	local model = Instance.new("Model")
	model.Name = cosmetic.name
	local tint = Make.color(cosmetic.color or "FFFFFF")
	local function add(shape: string, size: Vector3, offset: CFrame, color: Color3, material: Enum.Material?, alpha: number?): BasePart
		return Make.part({ shape = shape, size = size, cf = at * offset, color = color, material = material, transparency = alpha, parent = model })
	end
	if cosmetic.kind == "globe" then
		add("ball", V(3, 3, 3), N(0, 2.2, 0), tint, M.Glass, 0.15)
		add("cylinder", V(0.15, 3.8, 3.8), N(0, 2.2, 0) * A(0.4, 0, PI / 2), Make.color("D4A24C"), M.Metal)
		add("ball", V(1.7, 1.2, 1.6), N(0.7, 2.7, 0.5), Make.color("6BAA54"))
	elseif cosmetic.kind == "case" then
		add("block", V(3, 3, 3), N(0, 1.6, 0), Make.color("DDF6FF"), M.Glass, 0.75)
		add("block", V(1, 1, 1), N(0, 1.4, 0) * A(0.6, 0.7, 0), tint, M.Metal)
	elseif cosmetic.kind == "plant" then
		add("cylinder", V(1.2, 2.2, 2.2), N(0, 0.6, 0) * A(0, 0, PI / 2), Make.color("8A5A36"))
		for i = 0, 6 do
			add("ball", V(0.5, 4, 0.15), N(math.cos(i * 0.9) * 0.5, 2.8, math.sin(i * 0.9) * 0.5) * A(math.sin(i) * 0.35, i, math.cos(i) * 0.35), tint)
		end
	elseif cosmetic.kind == "anchor" then
		add("block", V(0.5, 3.6, 0.5), N(0, 2.2, 0), tint, M.Metal)
		add("block", V(2, 0.4, 0.4), N(0, 3.5, 0), tint, M.Metal)
		for _, side in { -1, 1 } do
			add("block", V(0.45, 1.8, 0.45), N(side * 0.75, 0.75, 0) * A(0, 0, side * 0.9), tint, M.Metal)
		end
	else
		add("cylinder", V(4.6, 2.4, 2.4), N(0, 2.4, 0) * A(0, 0, PI / 2), Make.color("CFF4FF"), M.Glass, 0.7)
		add("ball", V(1.4, 1, 1.4), N(0, 3.2, 0), tint, M.Neon)
		for i = 0, 3 do
			add("block", V(0.1, 1.6, 0.1), N(math.cos(i * 1.57) * 0.4, 2.2, math.sin(i * 1.57) * 0.4), tint, M.Neon, 0.3)
		end
	end
	return model
end

return GearBuilder
