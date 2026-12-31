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
Settings.volume = 1 -- effects and ambience
Settings.music = 0.7

function Settings.set(key: string, value: number)
	(Settings :: any)[key] = value
	Settings.Changed:fire()
	task.spawn(function()
		Net.call("SaveSettings", Settings.detail, Settings.volume, Settings.music)
	end)
end

function Settings.start()
	local saved = ClientState.profile.settings
	-- Phones and tablets never start above medium detail.
	Settings.detail = if Input.Touch then math.min(saved.detail, 2) else saved.detail
	Settings.volume, Settings.music = saved.volume, saved.music
	Settings.Changed:fire()
end

return Settings
