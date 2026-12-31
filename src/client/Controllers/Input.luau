--!strict
-- Movement input from keyboard, gamepad or touch, plus key bindings for actions.
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Signal = require(Shared.Signal)

local Input = {}
Input.Touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
Input.Action = Signal.new() -- (actionName)
Input.rise = 0 -- set by the touch buttons
Input.sprintToggle = false

-- Change controls here. Labels are what the HUD shows.
Input.Bindings = {
	{ action = "Scan", key = Enum.KeyCode.F, pad = Enum.KeyCode.ButtonX, label = "F" },
	{ action = "Camera", key = Enum.KeyCode.Q, pad = Enum.KeyCode.ButtonY, label = "Q" },
	{ action = "Light", key = Enum.KeyCode.L, pad = Enum.KeyCode.DPadUp, label = "L" },
	{ action = "Sample", key = Enum.KeyCode.G, pad = Enum.KeyCode.DPadRight, label = "G" },
	{ action = "Tool1", key = Enum.KeyCode.One, pad = Enum.KeyCode.DPadLeft, label = "1" },
	{ action = "Tool2", key = Enum.KeyCode.Two, pad = Enum.KeyCode.DPadDown, label = "2" },
	{ action = "Tool3", key = Enum.KeyCode.Three, pad = nil, label = "3" },
	{ action = "LeaveSub", key = Enum.KeyCode.X, pad = Enum.KeyCode.ButtonB, label = "X" },
	{ action = "Map", key = Enum.KeyCode.M, pad = Enum.KeyCode.ButtonSelect, label = "M" },
	{ action = "Inventory", key = Enum.KeyCode.V, pad = nil, label = "V" },
	{ action = "Database", key = Enum.KeyCode.J, pad = nil, label = "J" },
	{ action = "Missions", key = Enum.KeyCode.N, pad = nil, label = "N" },
	{ action = "Submarines", key = Enum.KeyCode.U, pad = nil, label = "U" },
	{ action = "Shop", key = Enum.KeyCode.B, pad = nil, label = "B" },
	{ action = "Sell", key = Enum.KeyCode.K, pad = nil, label = "K" },
	{ action = "Guide", key = Enum.KeyCode.H, pad = nil, label = "H" },
	{ action = "Team", key = Enum.KeyCode.T, pad = Enum.KeyCode.ButtonL1, label = "T" },
	{ action = "Ping", key = Enum.KeyCode.R, pad = Enum.KeyCode.ButtonR1, label = "R" },
	{ action = "Profile", key = Enum.KeyCode.P, pad = nil, label = "P" },
} :: { { action: string, key: Enum.KeyCode, pad: Enum.KeyCode?, label: string } }

function Input.label(action: string): string
	for _, binding in Input.Bindings do
		if binding.action == action then
			return binding.label
		end
	end
	return ""
end

local controls: any = nil

local function held(key: Enum.KeyCode): boolean
	return UserInputService:IsKeyDown(key)
end
local function padHeld(key: Enum.KeyCode): boolean
	return UserInputService:IsGamepadButtonDown(Enum.UserInputType.Gamepad1, key)
end

-- X = right, Y = up, Z = forward, each -1..1 and relative to the camera.
function Input.move(): Vector3
	if UserInputService:GetFocusedTextBox() then
		return Vector3.zero
	end
	local flat = if controls then controls:GetMoveVector() else Vector3.zero
	local rise = Input.rise
	if held(Enum.KeyCode.Space) or padHeld(Enum.KeyCode.ButtonA) then
		rise += 1
	end
	if held(Enum.KeyCode.C) or held(Enum.KeyCode.LeftControl) or padHeld(Enum.KeyCode.ButtonL2) then
		rise -= 1
	end
	return Vector3.new(flat.X, math.clamp(rise, -1, 1), -flat.Z)
end

function Input.sprinting(): boolean
	return Input.sprintToggle or held(Enum.KeyCode.LeftShift) or padHeld(Enum.KeyCode.ButtonR2)
end

function Input.start()
	task.spawn(function()
		local scripts = Players.LocalPlayer:WaitForChild("PlayerScripts")
		local module = scripts:WaitForChild("PlayerModule", 30)
		if module then
			controls = (require :: any)(module):GetControls()
		end
	end)
	UserInputService.InputBegan:Connect(function(input: InputObject, processed: boolean)
		if processed then
			return
		end
		for _, binding in Input.Bindings do
			if input.KeyCode == binding.key or (binding.pad and input.KeyCode == binding.pad) then
				Input.Action:fire(binding.action)
				return
			end
		end
	end)
end

return Input
