--!strict
-- Photo mode: first person, zoom, focus and an honest quality reading (same formula as the server).
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local CreatureMotion = require(Shared.Logic.CreatureMotion)
local Equipment = require(Shared.Config.Equipment)
local Net = require(Shared.Net)
local PhotoScore = require(Shared.Logic.PhotoScore)
local Signal = require(Shared.Signal)
local ClientState = require(script.Parent.ClientState)
local Creatures = require(script.Parent.Creatures)
local Movement = require(script.Parent.Movement)
local Popups = require(script.Parent.Parent.UI.Popups)
local Sound = require(script.Parent.Sound)

local PhotoCamera = {}
PhotoCamera.active = false
PhotoCamera.zoom = 1
PhotoCamera.quality = nil :: number? -- predicted quality of the best subject in frame
PhotoCamera.subject = nil :: Creatures.Entry?
PhotoCamera.Toggled = Signal.new()
PhotoCamera.Shutter = Signal.new()

local focusFrom = 0
local elapsed = 0
local busy = false

function PhotoCamera.focus(): number
	local stats = ClientState.equipped("camera")
	return math.clamp((os.clock() - focusFrom) / stats.focus, 0, 1)
end

local function beginFocus()
	focusFrom = os.clock()
	task.spawn(function()
		Net.call("Focus", true)
	end)
end

local function setActive(on: boolean)
	if PhotoCamera.active == on then
		return
	end
	PhotoCamera.active = on
	Creatures.farView = on
	local player = Players.LocalPlayer
	local humanoid = ClientState.humanoid()
	PhotoCamera.zoom = 1
	if on then
		player.CameraMode = Enum.CameraMode.LockFirstPerson
		local craft = Movement.submarine
		if craft and craft.PrimaryPart and humanoid then
			-- Shoot from the nose of the submarine rather than from inside the cabin.
			humanoid.CameraOffset = Vector3.new(0, 0, -craft.PrimaryPart.Size.Z * 0.62)
		end
		beginFocus()
	else
		player.CameraMode = Enum.CameraMode.Classic
		workspace.CurrentCamera.FieldOfView = PhotoScore.BaseFov
		if humanoid then
			humanoid.CameraOffset = Vector3.zero
		end
		task.spawn(function()
			Net.call("Focus", false)
		end)
	end
	PhotoCamera.Toggled:fire(on)
end

function PhotoCamera.toggle()
	setActive(not PhotoCamera.active)
end

function PhotoCamera.close()
	setActive(false)
end

function PhotoCamera.adjustZoom(steps: number)
	local stats = ClientState.equipped("camera")
	PhotoCamera.zoom = math.clamp(PhotoCamera.zoom * 1.15 ^ steps, 1, stats.zoom)
end

function PhotoCamera.shoot()
	if not PhotoCamera.active or busy then
		return
	end
	busy = true
	Sound.play("shutter")
	PhotoCamera.Shutter:fire()
	local camera = workspace.CurrentCamera
	local ok, result = Net.call("TakePhoto", camera.CFrame, camera.FieldOfView)
	if not ok then
		Popups.toast(result)
	elseif result.duplicate then
		Popups.toast(string.format("Already photographed this individual (%d%%). Find another one.", result.quality * 100))
	end
	beginFocus()
	busy = false
end

local function tripodBonus(position: Vector3): number
	local deployed = workspace:FindFirstChild("Deployed")
	local stats = Equipment.ById.tool_tripod.stats
	for _, model in if deployed then deployed:GetChildren() else {} do
		if model.Name == "Tripod" and ((model :: Model):GetPivot().Position - position).Magnitude < stats.radius then
			return stats.bonus
		end
	end
	return 0
end

function PhotoCamera.update(dt: number)
	if not PhotoCamera.active then
		return
	end
	local camera = workspace.CurrentCamera
	local goal = PhotoScore.fov(PhotoCamera.zoom)
	camera.FieldOfView += (goal - camera.FieldOfView) * math.clamp(dt * 12, 0, 1)
	elapsed += dt
	if elapsed < 0.1 then
		return
	end
	elapsed = 0
	local stats = ClientState.equipped("camera")
	local root = ClientState.root()
	local bonus = if root then tripodBonus(root.Position) else 0
	local now, focus = Creatures.now(), PhotoCamera.focus()
	local best: Creatures.Entry?, bestQuality, bestValue = nil, nil :: number?, 0
	for _, entry in Creatures.entries do
		if entry.built then
			local quality = PhotoScore.rate(camera.CFrame, camera.FieldOfView, CreatureMotion.cframe(entry.record, now), entry.species.size, stats, focus, bonus)
			if quality then
				local value = quality * (1 + entry.species.rarity * 0.15)
				if value > bestValue then
					best, bestQuality, bestValue = entry, quality, value
				end
			end
		end
	end
	PhotoCamera.subject, PhotoCamera.quality = best, bestQuality
end

function PhotoCamera.start()
	UserInputService.InputBegan:Connect(function(input: InputObject, processed: boolean)
		if processed or not PhotoCamera.active then
			return
		end
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.KeyCode == Enum.KeyCode.ButtonR1 then
			PhotoCamera.shoot()
		end
	end)
	UserInputService.InputChanged:Connect(function(input: InputObject)
		if PhotoCamera.active and input.UserInputType == Enum.UserInputType.MouseWheel then
			PhotoCamera.adjustZoom(input.Position.Z)
		end
	end)
	-- Boarding or leaving a submarine, and blacking out, all end photo mode.
	Players.LocalPlayer.CharacterAdded:Connect(PhotoCamera.close)
	Players.LocalPlayer:GetAttributeChangedSignal("InSub"):Connect(PhotoCamera.close)
end

return PhotoCamera
