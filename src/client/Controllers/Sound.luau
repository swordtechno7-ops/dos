--!strict
-- Uses sounds that ship with the Roblox client, so nothing has to be uploaded. Replace any entry with an
-- rbxassetid:// string to use your own audio; set Ambient to loop music or an underwater bed.
local SoundService = game:GetService("SoundService")

local Sound = {}

local LIBRARY = {
	click = { "rbxasset://sounds/clickfast.wav", 0.35, 1 },
	open = { "rbxasset://sounds/switch.wav", 0.25, 1.2 },
	error = { "rbxasset://sounds/clickfast.wav", 0.5, 0.55 },
	scan = { "rbxasset://sounds/electronicpingshort.wav", 0.3, 1.3 },
	success = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 0.9 },
	discovery = { "rbxasset://sounds/electronicpingshort.wav", 0.6, 0.7 },
	rare = { "rbxasset://sounds/victory.wav", 0.6, 1 },
	shutter = { "rbxasset://sounds/flashbulb.wav", 0.6, 1.1 },
	sonar = { "rbxasset://sounds/electronicpingshort.wav", 0.8, 0.45 },
	sell = { "rbxasset://sounds/snap.wav", 0.5, 1.2 },
	splash = { "rbxasset://sounds/impact_water.mp3", 0.5, 1 },
} :: { [string]: { any } }

Sound.Ambient = "" -- e.g. "rbxassetid://123456789"

Sound.volume = 1

local playing: { [string]: Sound } = {}

function Sound.play(name: string)
	local entry = LIBRARY[name]
	if not entry or Sound.volume <= 0 then
		return
	end
	local sound = playing[name]
	if not sound then
		sound = Instance.new("Sound")
		sound.Name = "Abyssal_" .. name
		sound.SoundId, sound.Volume, sound.PlaybackSpeed = entry[1], entry[2], entry[3]
		sound.Parent = SoundService
		playing[name] = sound
	end
	sound.Volume = entry[2] * Sound.volume
	sound.TimePosition = 0
	sound:Play()
end

function Sound.start()
	if Sound.Ambient ~= "" then
		local ambient = Instance.new("Sound")
		ambient.SoundId, ambient.Volume, ambient.Looped = Sound.Ambient, 0.35, true
		ambient.Parent = SoundService
		ambient:Play()
	end
end

return Sound
