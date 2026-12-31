--!strict
-- Decides what should be heard from where the diver is and what is happening to them.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Audio = require(Shared.Config.Audio)
local WorldMap = require(Shared.Logic.WorldMap)
local Chimes = require(script.Parent.Chimes)
local ClientState = require(script.Parent.ClientState)
local Input = require(script.Parent.Input)
local Movement = require(script.Parent.Movement)
local Scanner = require(script.Parent.Scanner)
local Sound = require(script.Parent.Sound)

local Soundscape = {}
Soundscape.place = nil :: string? -- a region id, "station" or "harbour"

local music: Sound.Channel
local danger: Sound.Channel
local bed: Sound.Channel
local personal: Sound.Channel -- breathing or engine
local scan: Sound.Channel

local candidate: string? = nil
local waited = 0
local nextCall = 0
local nextBeep = 0
local lastMode = "walk"
local random = Random.new()

function Soundscape.placeAt(position: Vector3): string
	local station, dry = WorldMap.stationAt(position)
	if station == "harbour" and dry then
		return "harbour"
	end
	return if dry then "station" else WorldMap.regionAt(position).id
end

local function bedFor(place: string, depth: number): string
	if place == "harbour" then
		return "bed_shore"
	elseif place == "station" or place == "vents" then
		return "bed_" .. place
	end
	return if depth > 420 then "bed_deep" else "bed_shallow"
end

local function followPlace(dt: number, position: Vector3)
	local here = Soundscape.placeAt(position)
	if here ~= candidate then
		candidate, waited = here, 0
	end
	waited += dt
	local kind = if here == "station" or here == "harbour" or Soundscape.place == "station" or Soundscape.place == "harbour" then "station" else "region"
	-- Wait a moment before following, so swimming along a border does not flip the music back and forth.
	if here ~= Soundscape.place and (Soundscape.place == nil or waited >= Audio.Settle[kind]) then
		Soundscape.place = here
		Sound.set(music, "music_" .. here, Audio.Fade[kind])
		Chimes.set(if Sound.has("music_" .. here) then nil else here)
		nextCall = os.clock() + random:NextNumber(Audio.CallEvery[1] * 0.5, Audio.CallEvery[2] * 0.5)
	end
	Sound.set(bed, bedFor(Soundscape.place or here, -position.Y))
end

function Soundscape.update(dt: number)
	local root = ClientState.root()
	if root then
		local position = root.Position
		followPlace(dt, position)

		local mode, now = Movement.mode, os.clock()
		local oxygen = ClientState.attribute("Oxygen", 100) / math.max(ClientState.attribute("OxygenMax", 100), 1)
		local exposed = mode == "swim"
		local tooDeep = exposed and -position.Y > ClientState.attribute("DepthLimit", math.huge)
		local low = exposed and oxygen < 0.25
		Sound.set(danger, if low or tooDeep then "music_danger" else nil)
		if low and now > nextBeep then
			nextBeep = now + (if oxygen < 0.1 then 2.5 else 6)
			Sound.play("oxygen")
		end

		if mode ~= lastMode then
			if mode == "swim" and lastMode == "walk" then
				Sound.play("splash")
			elseif mode == "walk" and lastMode == "swim" then
				Sound.play("surface")
			elseif mode == "drive" or mode == "ride" then
				Sound.play("launch")
			end
			lastMode = mode
		end
		if mode == "swim" then
			Sound.set(personal, "breathing")
			Sound.speed(personal, if low then 1.45 elseif Input.sprinting() then 1.25 else 1)
		elseif mode == "drive" or mode == "ride" then
			local craft = Movement.submarine
			local hull = craft and craft.PrimaryPart
			Sound.set(personal, "engine")
			Sound.speed(personal, 0.7 + math.clamp((if hull then hull.AssemblyLinearVelocity.Magnitude else 0) / 60, 0, 1) * 0.7)
		else
			Sound.set(personal, nil)
		end

		local calls = if Soundscape.place then Audio.Calls[Soundscape.place] else nil
		if calls and now > nextCall then
			nextCall = now + random:NextNumber(Audio.CallEvery[1], Audio.CallEvery[2])
			Sound.play(calls[random:NextInteger(1, #calls)], random:NextNumber(0.85, 1.1), random:NextNumber(0.6, 1))
		end
	end
	Sound.set(scan, if Scanner.active then "scanning" else nil)
	Chimes.update(dt)
	Sound.update(dt)
end

function Soundscape.start()
	Chimes.start(Sound.group("Music"))
	music = Sound.channel("Music", Audio.Fade.region)
	danger = Sound.channel("Music", 1.5)
	bed = Sound.channel("Ambience", 4)
	personal = Sound.channel("Ambience", 0.8)
	scan = Sound.channel("Effects", 0.15)
end

return Soundscape
