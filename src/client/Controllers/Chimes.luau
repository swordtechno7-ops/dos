--!strict
-- A small live orchestra that plays the score's themes on a chime that ships with Roblox, so there is
-- music in every place before the recorded tracks are uploaded. Tunes are in Config/Score.luau.
local SoundService = game:GetService("SoundService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Score = require(Shared.Config.Score)

local Chimes = {}
Chimes.place = nil :: string?
Chimes.played = 0 -- notes so far

local VOICES = 20
local pool: { Sound } = {}
local cursor = 0
local bus: SoundGroup? = nil
local level = 0
local current: Score.Theme? = nil
local nextStep, step = 0, 0

local function note(semitones: number, volume: number)
	local group = bus
	if not group or volume <= 0 then
		return
	end
	cursor = cursor % VOICES + 1
	local sound = pool[cursor]
	if not sound then
		sound = Instance.new("Sound")
		sound.Name = "AbyssalChime"
		sound.SoundId = Score.Instrument
		sound.SoundGroup = group
		sound.Parent = SoundService
		pool[cursor] = sound
	end
	sound.PlaybackSpeed = 2 ^ (semitones / 12)
	sound.Volume = volume
	sound.TimePosition = 0
	sound:Play()
	Chimes.played += 1
end

function Chimes.set(place: string?)
	Chimes.place = place
end

-- One step is an eighth note.
function Chimes.update(dt: number)
	local wanted = if Chimes.place then Score.Themes[Chimes.place] else nil
	if wanted ~= current then
		-- Fade out, then begin the next theme from its first bar.
		level = math.max(0, level - dt / 1.5)
		if level == 0 or not current then
			current, step, nextStep = wanted, 0, os.clock() + 0.4
		end
	elseif current then
		level = math.min(1, level + dt / 3)
	end
	local group, theme = bus, current
	if group then
		group.Volume = level
	end
	local now = os.clock()
	if not theme or now < nextStep then
		return
	end
	nextStep = math.max(nextStep + 30 / theme.bpm, now)
	local bar = step // 8
	local beat = step % 8
	local chord = theme.chords[bar // theme.hold % #theme.chords + 1]
	if beat == 0 then
		note(chord[1] - 24, 0.5)
		if bar % theme.hold == 0 then
			for index = 2, #chord do
				note(chord[index] - 12, 0.16)
			end
		end
	end
	local pick = theme.pattern[step % #theme.pattern + 1]
	if pick > 0 then
		note(chord[(pick - 1) % #chord + 1] + 12 * ((pick - 1) // #chord), 0.15 + 0.05 * (step % 2))
	end
	-- The tune rests for its first pass so the accompaniment can settle.
	local tune = theme.tune
	local at = step - theme.rest * 8
	if at >= 0 then
		local sung = tune[at % #tune + 1]
		if sung ~= Score.Rest then
			note(sung, 0.42)
		end
	end
	step += 1
end

function Chimes.start(parent: SoundGroup)
	local group = Instance.new("SoundGroup")
	group.Name = "AbyssalChimes"
	group.Volume = 0
	local reverb = Instance.new("ReverbSoundEffect")
	reverb.DecayTime, reverb.Density, reverb.Diffusion, reverb.WetLevel, reverb.DryLevel = 6, 1, 1, -4, -5
	reverb.Parent = group
	local echo = Instance.new("EchoSoundEffect")
	echo.Delay, echo.Feedback, echo.WetLevel, echo.DryLevel = 0.42, 0.35, -14, 0
	echo.Parent = group
	local soft = Instance.new("EqualizerSoundEffect")
	soft.HighGain, soft.MidGain, soft.LowGain = -14, -3, 4
	soft.Parent = group
	group.Parent = parent
	bus = group
end

return Chimes
