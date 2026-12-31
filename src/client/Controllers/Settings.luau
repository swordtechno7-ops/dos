--!strict
-- Graphics detail and volume, stored with the player's save. On automatic, detail follows the frame rate.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Signal = require(Shared.Signal)
local ClientState = require(script.Parent.ClientState)
local Input = require(script.Parent.Input)

local WINDOW = 4 -- seconds per frame rate reading
local SLOW, FAST = 42, 56 -- frames per second

local Settings = {}
Settings.Changed = Signal.new()
Settings.choice = 0 -- 0 automatic, 1 low, 2 medium, 3 high
Settings.detail = 2 -- what is in use: 1 low, 2 medium, 3 high
Settings.volume = 1 -- effects and ambience
Settings.music = 0.7

local frames, clock, settle, streak = 0, 0, 12, 0
local best = 3 -- the highest level that has not proved too slow

function Settings.set(key: string, value: number)
	(Settings :: any)[key] = value
	if key == "choice" then
		best, streak, settle = 3, 0, 4
		Settings.detail = if value == 0 then 2 else value
	end
	Settings.Changed:fire()
	task.spawn(function()
		Net.call("SaveSettings", Settings.choice, Settings.volume, Settings.music)
	end)
end

function Settings.update(dt: number)
	if Settings.choice ~= 0 then
		return
	elseif settle > 0 then
		settle -= dt -- loading and rebuilding are always slow; do not judge them
		return
	end
	frames += 1
	clock += dt
	if clock < WINDOW then
		return
	end
	local rate = frames / clock
	frames, clock = 0, 0
	local level = Settings.detail
	if rate < SLOW and level > 1 then
		best = level - 1
		level = best
	elseif rate > FAST and level < math.min(best, if Input.Touch then 2 else 3) then
		streak += 1
		if streak >= 3 then
			level += 1
		end
	else
		streak = 0
	end
	if level ~= Settings.detail then
		Settings.detail, streak, settle = level, 0, 5
		Settings.Changed:fire()
	end
end

function Settings.start()
	local saved = ClientState.profile.settings
	Settings.choice = saved.detail
	Settings.detail = if saved.detail == 0 then (if Input.Touch then 1 else 2) else saved.detail
	Settings.volume, Settings.music = saved.volume, saved.music
	Settings.Changed:fire()
end

return Settings
