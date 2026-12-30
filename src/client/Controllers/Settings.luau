--!strict
-- Graphics detail and volume, stored with the player's save.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Signal = require(Shared.Signal)
local ClientState = require(script.Parent.ClientState)
local Input = require(script.Parent.Input)

local Settings = {}
Settings.Changed = Signal.new()
Settings.detail = 3 -- 1 low, 2 medium, 3 high
Settings.volume = 1

function Settings.set(detail: number, volume: number)
	Settings.detail, Settings.volume = detail, volume
	Settings.Changed:fire()
	task.spawn(function()
		Net.call("SaveSettings", detail, volume)
	end)
end

function Settings.start()
	local saved = ClientState.profile.settings
	-- Phones and tablets never start above medium detail.
	Settings.detail = if Input.Touch then math.min(saved.detail, 2) else saved.detail
	Settings.volume = saved.volume
	Settings.Changed:fire()
end

return Settings
