--!strict
-- Plays effects and crossfades loops. Which loop plays where is decided in Soundscape.
local ContentProvider = game:GetService("ContentProvider")
local SoundService = game:GetService("SoundService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Audio = require(Shared.Config.Audio)
local AudioIds = require(Shared.Config.AudioIds)

local Sound = {}
Sound.volume = 1 -- effects and ambience
Sound.music = 0.7
Sound.ids = AudioIds

-- Fanfares lower the music for this many seconds.
local STINGERS: { [string]: number } = { discovery = 2, rare = 3.5, legendary = 7, prismatic = 3, rank_up = 4, expedition = 5, achievement = 2, relic = 5, landmark = 5 }

type Voice = { sound: Sound, level: number, full: number }
export type Channel = { current: string?, fade: number, voices: { [string]: Voice }, group: string }

local groups: { [string]: SoundGroup } = {}
local effects: { [string]: Sound } = {}
local channels: { Channel } = {}
local duck, duckUntil = 1, 0

function Sound.group(name: string): SoundGroup
	local existing = groups[name]
	if not existing then
		existing = Instance.new("SoundGroup")
		existing.Name = "Abyssal" .. name
		existing.Parent = SoundService
		groups[name] = existing
	end
	return existing
end

local function uploaded(name: string): string?
	local id = Sound.ids[name]
	return if id and id > 0 then "rbxassetid://" .. id else nil
end

function Sound.has(name: string): boolean
	return uploaded(name) ~= nil
end

local function make(name: string, id: string, bus: string): Sound
	local sound = Instance.new("Sound")
	sound.Name = "Abyssal_" .. name
	sound.SoundId = id
	sound.SoundGroup = Sound.group(bus)
	sound.Parent = SoundService
	return sound
end

function Sound.play(name: string, pitch: number?, volume: number?)
	local info = Audio.Effects[name]
	if not info or Sound.volume <= 0 then
		return
	end
	local sound = effects[name]
	if not sound then
		local id = uploaded(name)
		if not id and not info[2] then
			return
		end
		sound = make(name, id or "rbxasset://sounds/" .. info[2], "Effects")
		sound:SetAttribute("Speed", if id then 1 else info[3] or 1)
		effects[name] = sound
	end
	sound.Volume = info[1] * (volume or 1)
	sound.PlaybackSpeed = (sound:GetAttribute("Speed") :: number) * (pitch or 1)
	sound.TimePosition = 0
	sound:Play()
	if STINGERS[name] then
		duckUntil = math.max(duckUntil, os.clock() + STINGERS[name])
	end
end

-- A channel holds loops of which at most one is wanted; changing it crossfades.
function Sound.channel(bus: string, fade: number): Channel
	local channel: Channel = { current = nil, fade = fade, voices = {}, group = bus }
	table.insert(channels, channel)
	return channel
end

function Sound.set(channel: Channel, name: string?, fade: number?)
	if channel.current == name then
		return
	end
	channel.current = name
	channel.fade = fade or channel.fade
	if name and not channel.voices[name] then
		local id = uploaded(name)
		if id then
			local sound = make(name, id, channel.group)
			sound.Looped, sound.Volume = true, 0
			channel.voices[name] = { sound = sound, level = 0, full = Audio.Loops[name] }
		end
	end
end

function Sound.update(dt: number)
	duck += ((if os.clock() < duckUntil then 0.35 else 1) - duck) * math.clamp(dt * 3, 0, 1)
	Sound.group("Music").Volume = Sound.music * duck
	Sound.group("Effects").Volume = Sound.volume
	Sound.group("Ambience").Volume = Sound.volume
	for _, channel in channels do
		for name, voice in channel.voices do
			local goal = if name == channel.current then 1 else 0
			if voice.level ~= goal then
				local step = dt / math.max(channel.fade, 0.05)
				voice.level = if goal == 1 then math.min(1, voice.level + step) else math.max(0, voice.level - step)
				-- Equal-power curve, so the middle of a crossfade is not quieter.
				voice.sound.Volume = voice.full * math.sin(voice.level * math.pi / 2)
			end
			-- Silent loops are paused rather than stopped: coming back continues the piece.
			local audible = voice.level > 0
			if voice.sound.Playing ~= audible then
				voice.sound.Playing = audible
			end
		end
	end
end

-- Playback speed of the loop a channel is playing.
function Sound.speed(channel: Channel, speed: number)
	local voice = if channel.current then channel.voices[channel.current] else nil
	if voice then
		voice.sound.PlaybackSpeed = speed
	end
end

function Sound.start()
	local list = {}
	for name in Audio.Effects do
		local id = uploaded(name)
		if id then
			local sound = Instance.new("Sound")
			sound.SoundId = id
			table.insert(list, sound)
		end
	end
	task.spawn(function()
		pcall(function()
			ContentProvider:PreloadAsync(list)
		end)
	end)
end

return Sound
