--!strict
-- Every diver's flashlight and scan beam, drawn locally from replicated attributes.
local Players = game:GetService("Players")
local Creatures = require(script.Parent.Creatures)

local COLORS = { flood = Color3.fromHex("FFF6E0"), focus = Color3.fromHex("FFFFFF"), observe = Color3.fromHex("FF5A4D"), uv = Color3.fromHex("9A5CFF") } :: { [string]: Color3 }

type Lamp = { part: BasePart, light: SpotLight, near: PointLight, beam: Beam, tip: Attachment }

local Lamps = {}
local lamps: { [Player]: Lamp } = {}
local folder: Folder

local function create(): Lamp
	local part = Instance.new("Part")
	part.Size, part.Transparency = Vector3.one * 0.2, 1
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
	local light = Instance.new("SpotLight")
	light.Face, light.Enabled, light.Shadows = Enum.NormalId.Front, false, false
	light.Parent = part
	local near = Instance.new("PointLight")
	near.Range, near.Brightness, near.Enabled = 14, 0.7, false
	near.Parent = part
	local from = Instance.new("Attachment")
	from.Position = Vector3.new(0.6, -1, -1)
	from.Parent = part
	local tip = Instance.new("Attachment")
	tip.Parent = part
	local beam = Instance.new("Beam")
	beam.Attachment0, beam.Attachment1 = from, tip
	beam.Width0, beam.Width1 = 0.1, 1.6
	beam.Color = ColorSequence.new(Color3.fromHex("54F0FF"))
	beam.Transparency = NumberSequence.new(0.35, 0.75)
	beam.LightEmission, beam.LightInfluence, beam.FaceCamera, beam.Enabled = 1, 0, true, false
	beam.Parent = part
	part.Parent = folder
	return { part = part, light = light, near = near, beam = beam, tip = tip }
end

function Lamps.update()
	local camera = workspace.CurrentCamera.CFrame
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local lamp = lamps[player]
		if not root then
			continue
		end
		if not lamp then
			lamp = create()
			lamps[player] = lamp
		end
		local mine = player == Players.LocalPlayer
		-- Your own light follows your view; other divers' lights follow their body.
		lamp.part.CFrame = if mine then CFrame.new(root.Position + Vector3.new(0, 1.5, 0)) * camera.Rotation else root.CFrame * CFrame.new(0, 1.5, -1)
		local mode = (player:GetAttribute("Light") or "off") :: string
		local on = mode ~= "off" and not player:GetAttribute("InSub")
		lamp.light.Enabled, lamp.near.Enabled = on, on
		if on then
			local brightness = (player:GetAttribute("LightBrightness") or 2) :: number
			local reach = (player:GetAttribute("LightReach") or 38) :: number
			local angle = (player:GetAttribute("LightAngle") or 50) :: number
			lamp.light.Color, lamp.near.Color = COLORS[mode], COLORS[mode]
			lamp.light.Range = math.min(60, if mode == "focus" then reach * 1.4 else reach)
			lamp.light.Angle = if mode == "focus" then angle * 0.45 else angle
			lamp.light.Brightness = brightness * (if mode == "focus" then 1.9 elseif mode == "observe" then 0.7 else 1)
		end
		local targetId = player:GetAttribute("ScanTarget") :: number?
		local entry = targetId and Creatures.entries[targetId]
		lamp.beam.Enabled = entry ~= nil
		if entry then
			lamp.tip.WorldPosition = entry.position
			lamp.beam.Width1 = math.clamp(entry.species.size, 1, 14)
		end
	end
end

function Lamps.start()
	folder = Instance.new("Folder")
	folder.Name = "AbyssalLamps"
	folder.Parent = workspace
	Players.PlayerRemoving:Connect(function(player)
		local lamp = lamps[player]
		if lamp then
			lamp.part:Destroy()
			lamps[player] = nil
		end
	end)
end

return Lamps
