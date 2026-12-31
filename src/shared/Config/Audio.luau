--!strict
-- Mix levels, music choice and ambience. The asset ids live in AudioIds.luau.
local Audio = {}

-- One-shot effects: volume, plus the sound that ships with Roblox and is used until an id is filled in.
Audio.Effects = {
	click = { 0.30, "clickfast.wav" }, open = { 0.32, "switch.wav" }, close = { 0.25 }, error = { 0.40, "clickfast.wav", 0.55 },
	scan = { 0.35, "electronicpingshort.wav", 1.3 }, success = { 0.40, "electronicpingshort.wav", 0.9 },
	discovery = { 0.55, "electronicpingshort.wav", 0.7 }, rare = { 0.65, "victory.wav" }, legendary = { 0.85, "victory.wav" }, prismatic = { 0.60, "victory.wav", 1.2 },
	rank_up = { 0.70, "victory.wav" }, expedition = { 0.65, "victory.wav" }, achievement = { 0.50, "electronicpingshort.wav", 0.7 },
	relic = { 0.60, "victory.wav" }, landmark = { 0.65, "electronicpingshort.wav", 0.6 },
	sell = { 0.45, "snap.wav", 1.2 }, purchase = { 0.45, "snap.wav" }, equip = { 0.45, "switch.wav" }, shutter = { 0.55, "flashbulb.wav", 1.1 },
	sonar = { 0.60, "electronicpingshort.wav", 0.45 }, tool = { 0.45, "electronicpingshort.wav", 0.9 }, light = { 0.35, "clickfast.wav" },
	sample = { 0.45, "snap.wav" }, mineral = { 0.50, "snap.wav", 0.8 }, splash = { 0.55, "impact_water.mp3" }, surface = { 0.40, "impact_water.mp3", 1.3 },
	oxygen = { 0.40, "electronicpingshort.wav", 1.6 }, launch = { 0.55, "impact_water.mp3", 0.6 },
	offer_up = { 0.45, "electronicpingshort.wav", 1.2 }, offer_down = { 0.40, "electronicpingshort.wav", 0.6 }, call_gull = { 0.22 },
	call_whale = { 0.30 }, call_whale_high = { 0.26 }, call_deep = { 0.34 }, call_crystal = { 0.20 }, call_creak = { 0.24 },
} :: { [string]: { any } }

-- Looping sounds and their full volume.
Audio.Loops = {
	music_coral = 0.42, music_expanse = 0.42, music_forest = 0.42, music_caverns = 0.40, music_city = 0.42,
	music_vents = 0.40, music_trench = 0.45, music_hadal = 0.45, music_station = 0.32, music_harbour = 0.38, music_danger = 0.50,
	bed_shallow = 0.45, bed_deep = 0.60, bed_vents = 0.60, bed_station = 0.30, bed_shore = 0.32,
	breathing = 0.22, engine = 0.24, scanning = 0.16,
} :: { [string]: number }

-- Seconds the diver must stay somewhere new before the music follows, and how long the crossfade takes.
Audio.Settle = { region = 2.5, station = 0.6 } :: { [string]: number }
Audio.Fade = { region = 5, station = 2.5 } :: { [string]: number }

-- Distant sounds heard at random in each region.
Audio.Calls = {
	harbour = { "call_gull" }, coral = { "call_whale_high" }, expanse = { "call_whale", "call_whale_high" }, forest = { "call_creak" }, caverns = { "call_crystal" },
	city = { "call_creak", "call_deep" }, vents = { "call_deep" }, trench = { "call_deep", "call_whale" }, hadal = { "call_deep", "call_crystal" },
} :: { [string]: { string } }
Audio.CallEvery = { 28, 75 }

return Audio
