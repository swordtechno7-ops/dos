--!strict
-- Swimming and submarine piloting. The water is not Roblox terrain water: outside a station dome the
-- character is driven by constraints, inside it the normal humanoid takes over.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local WorldMap = require(Shared.Logic.WorldMap)
local ClientState = require(script.Parent.ClientState)
local Input = require(script.Parent.Input)

local SPRINT = 1.35
-- Body pitch while swimming, in degrees: how far the diver leans from upright towards prone.
-- If your avatar's swim animation already lies flat, set MOVE_PITCH to 0.
local MOVE_PITCH, IDLE_PITCH = 72, 8
local ANIMATIONS: { [string]: string } = { move = "rbxassetid://507784897", idle = "rbxassetid://507785072" }

local Movement = {}
Movement.mode = "walk" -- walk, swim, drive, ride
Movement.submarine = nil :: Model?

type Rig = {
	root: BasePart,
	humanoid: Humanoid,
	drive: LinearVelocity,
	turn: AlignOrientation,
	tracks: { [string]: AnimationTrack },
}
local rig: Rig? = nil
local velocity = Vector3.zero
local heading = CFrame.new()

local function setTrack(name: string?)
	local current = rig
	if current then
		for key, track in current.tracks do
			if key == name and not track.IsPlaying then
				track:Play(0.3)
			elseif key ~= name and track.IsPlaying then
				track:Stop(0.3)
			end
		end
	end
end

local function attach(character: Model)
	local root = character:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
	if not root or not humanoid then
		return
	end
	local anchor = Instance.new("Attachment")
	anchor.Name = "AbyssalSwim"
	anchor.Parent = root
	local drive = Instance.new("LinearVelocity")
	drive.Attachment0, drive.MaxForce = anchor, 1e6
	drive.RelativeTo = Enum.ActuatorRelativeTo.World
	drive.Enabled = false
	drive.Parent = root
	local turn = Instance.new("AlignOrientation")
	turn.Mode = Enum.OrientationAlignmentMode.OneAttachment
	turn.Attachment0, turn.MaxTorque, turn.Responsiveness = anchor, 1e6, 18
	turn.Enabled = false
	turn.Parent = root
	local tracks: { [string]: AnimationTrack } = {}
	local animator = humanoid:WaitForChild("Animator", 5) :: Animator?
	if animator and humanoid.RigType == Enum.HumanoidRigType.R15 then
		for name, id in ANIMATIONS do
			local animation = Instance.new("Animation")
			animation.AnimationId = id
			local track = animator:LoadAnimation(animation)
			track.Priority = Enum.AnimationPriority.Movement
			track.Looped = true
			tracks[name] = track
		end
	end
	rig = { root = root, humanoid = humanoid, drive = drive, turn = turn, tracks = tracks }
	Movement.mode = "walk"
end

local function setMode(mode: string)
	local current = rig
	if not current or Movement.mode == mode then
		return
	end
	local previous = Movement.mode
	Movement.mode = mode
	local swimming = mode == "swim"
	current.drive.Enabled = swimming
	current.turn.Enabled = swimming
	current.humanoid.PlatformStand = swimming
	if swimming then
		velocity = current.root.AssemblyLinearVelocity
		heading = current.root.CFrame.Rotation
	else
		setTrack(nil)
		if mode == "walk" and previous == "swim" then
			current.humanoid:ChangeState(Enum.HumanoidStateType.GettingUp)
		end
	end
	-- Space steers upwards in a submarine, so it must not eject the pilot.
	current.humanoid:SetStateEnabled(Enum.HumanoidStateType.Jumping, mode == "walk")

	local player = Players.LocalPlayer
	local aboard = mode == "drive" or mode == "ride"
	local craft = Movement.submarine
	if aboard and craft and craft.PrimaryPart then
		local length = craft.PrimaryPart.Size.Z / 0.8
		player.CameraMaxZoomDistance = length * 2.6 + 10
		player.CameraMinZoomDistance = length * 1.1
	else
		player.CameraMinZoomDistance = 0.5
		player.CameraMaxZoomDistance = 45
	end
end

-- Keeps the diver below the surface and inside the world.
local function contain(position: Vector3, wish: Vector3, ceiling: number): Vector3
	if position.Y > ceiling - 2 and wish.Y > 0 then
		wish = Vector3.new(wish.X, math.max(0, (ceiling - position.Y) * 2), wish.Z)
	end
	if position.Y > ceiling then
		wish = Vector3.new(wish.X, math.min(wish.Y, (ceiling - position.Y) * 4), wish.Z)
	end
	if not WorldMap.insideWorld(position) then
		local inward = Vector3.new(-position.X, 0, -position.Z).Unit
		wish += inward * 45
	end
	return wish
end

local function cameraAxes(): (Vector3, Vector3)
	local frame = workspace.CurrentCamera.CFrame
	return frame.LookVector, frame.RightVector
end

local function swim(current: Rig, dt: number)
	local input = Input.move()
	local look, right = cameraAxes()
	local wish = look * input.Z + right * input.X + Vector3.yAxis * input.Y
	if wish.Magnitude > 1 then
		wish = wish.Unit
	end
	local suit = ClientState.equipped("suit")
	local speed = suit.swim * (if Input.sprinting() then SPRINT else 1)
	wish = contain(current.root.Position, wish * speed, -1.2)
	velocity = velocity:Lerp(wish, math.clamp(dt * 4.5, 0, 1))
	current.drive.VectorVelocity = velocity
	local moving = velocity.Magnitude > 3
	setTrack(if moving then "move" else "idle")

	-- Face where we are going, or where the camera looks when hovering.
	local facing = if moving then velocity.Unit else look
	local flat = Vector3.new(facing.X, 0, facing.Z)
	if flat.Magnitude > 0.05 then
		local yaw = CFrame.lookAt(Vector3.zero, flat)
		local climb = math.asin(math.clamp(facing.Y, -1, 1))
		local pitch = if moving then climb - math.rad(MOVE_PITCH) else -math.rad(IDLE_PITCH)
		heading = heading:Lerp(yaw * CFrame.Angles(pitch, 0, 0), math.clamp(dt * 7, 0, 1))
	end
	current.turn.CFrame = heading
end

local steering = CFrame.new()
local function drive(craft: Model, dt: number)
	local hull = craft.PrimaryPart
	local motor = hull and hull:FindFirstChild("Drive") :: LinearVelocity?
	local steer = hull and hull:FindFirstChild("Steer") :: AlignOrientation?
	if not hull or not motor or not steer then
		return
	end
	local input = Input.move()
	local look = cameraAxes()
	local speed = craft:GetAttribute("speed") :: number
	local agility = craft:GetAttribute("turn") :: number
	if (craft:GetAttribute("Battery") :: number) <= 0 then
		speed *= 0.25
	end
	-- The hull follows the camera while under power; at rest you can look around freely.
	if math.abs(input.Z) > 0.05 then
		local flat = Vector3.new(look.X, 0, look.Z)
		if flat.Magnitude > 0.05 then
			local climb = math.clamp(math.asin(math.clamp(look.Y, -1, 1)), -0.6, 0.6)
			local roll = math.clamp(-steering.RightVector:Dot(flat.Unit) * 0.35, -0.35, 0.35)
			local goal = CFrame.lookAt(Vector3.zero, flat) * CFrame.Angles(climb, 0, roll)
			steering = steering:Lerp(goal, math.clamp(dt * agility, 0, 1))
		end
	else
		local flat = steering.LookVector * Vector3.new(1, 0, 1)
		if flat.Magnitude > 0.05 then
			steering = steering:Lerp(CFrame.lookAt(Vector3.zero, flat), math.clamp(dt * 1.5, 0, 1))
		end
	end
	steer.CFrame = steering
	local power = if input.Z < 0 then input.Z * 0.45 else input.Z
	local wish = steering.LookVector * power * speed + steering.RightVector * input.X * speed * 0.35 + Vector3.yAxis * input.Y * speed * 0.55
	if wish.Magnitude > speed then
		wish = wish.Unit * speed
	end
	velocity = velocity:Lerp(contain(hull.Position, wish, -hull.Size.Y), math.clamp(dt * 1.7, 0, 1))
	motor.VectorVelocity = velocity
end

local function currentSubmarine(humanoid: Humanoid): (Model?, boolean)
	local seat = humanoid.SeatPart
	if seat and seat.Parent and seat.Parent:GetAttribute("SubId") then
		return seat.Parent :: Model, seat.Name == "Driver"
	end
	return nil, false
end

function Movement.update(dt: number)
	local current = rig
	if not current or not current.root.Parent or current.humanoid.Health <= 0 then
		return
	end
	local craft, driving = currentSubmarine(current.humanoid)
	if craft ~= Movement.submarine then
		Movement.submarine = craft
		if craft then
			velocity = Vector3.zero
			steering = craft:GetPivot().Rotation
		end
	end
	if craft then
		setMode(if driving then "drive" else "ride")
		if driving then
			drive(craft, dt)
		end
	elseif ClientState.attribute("Boarding", nil) then
		setMode("walk") -- let the seat take hold
	else
		local place, dry = WorldMap.stationAt(current.root.Position)
		if place == "harbour" then
			dry = WorldMap.afoot(current.root.Position, Movement.mode == "walk")
		end
		setMode(if dry then "walk" else "swim")
		if Movement.mode == "swim" then
			swim(current, dt)
		end
	end
end

function Movement.start()
	local player = Players.LocalPlayer
	player.CharacterAdded:Connect(attach)
	if player.Character then
		task.spawn(attach, player.Character)
	end
	Input.Action:connect(function(action: string)
		if action == "LeaveSub" and Movement.submarine then
			Net.call("LeaveSubmarine")
		end
	end)
end

return Movement
