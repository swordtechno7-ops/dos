--!strict
-- Themes for the live chimes. Numbers are semitones above the instrument's own pitch. `chords` start
-- with their bass note, each lasts `hold` bars, `pattern` picks chord notes in eighths (0 = silence),
-- and `tune` is the melody in eighths. The chime waits `rest` bars before the tune enters.
local R = -99

export type Theme = { bpm: number, hold: number, chords: { { number } }, pattern: { number }, tune: { number }, rest: number }

return {
	Rest = R,
	Instrument = "rbxasset://sounds/electronicpingshort.wav",
	Themes = {
		harbour = { -- a bright shanty in major
			bpm = 104, hold = 1, rest = 4,
			chords = { { 0, 4, 7, 12 }, { 5, 9, 12, 17 }, { -3, 0, 4, 9 }, { 7, 11, 14, 19 }, { 0, 4, 7, 12 }, { 5, 9, 12, 17 }, { 7, 11, 14, 17 }, { 0, 4, 7, 12 } },
			pattern = { 1, 3, 2, 3, 4, 3, 2, 3 },
			tune = { 12, R, 16, 19, R, 16, 12, R, 17, R, 21, 17, R, 16, 14, R, 12, R, 9, 12, R, 16, 12, R, 14, R, R, 11, 14, 19, R, R, 16, R, 19, 24, R, 19, 16, R, 21, R, 17, 21, R, 19, 17, R, 19, 17, 14, R, 11, R, 14, R, 12, R, R, R, R, R, R, R },
		},
		station = {
			bpm = 76, hold = 2, rest = 4, chords = { { 0, 4, 7, 11 }, { -3, 0, 4, 7 }, { 5, 9, 12, 16 }, { 7, 11, 14, 17 } }, pattern = { 0, 2, 0, 3, 0, 4, 3, 0 },
			tune = { 16, R, R, 14, 11, R, 7, R, 9, R, R, R, R, R, R, R, 12, R, R, 11, 9, R, 7, R, 14, R, R, R, 11, R, R, R },
		},
		coral = {
			bpm = 88, hold = 2, rest = 4, chords = { { 0, 4, 7, 11 }, { 2, 6, 9, 14 }, { -3, 0, 7, 11 }, { -5, 2, 4, 7 } }, pattern = { 1, 3, 2, 4, 3, 5, 4, 2 },
			tune = { 16, R, R, 14, 12, R, 19, R, R, R, R, R, 18, R, 16, 14, R, 21, R, R, R, R, R, R, 23, R, 21, R, 19, R, 16, R, 14, R, 12, R, R, R, R, R, 14, R, 16, R, R, R, R, R },
		},
		expanse = {
			bpm = 60, hold = 2, rest = 4, chords = { { 0, 5, 7, 14 }, { -3, 4, 7, 11 }, { 5, 9, 12, 19 }, { 7, 12, 14, 17 } }, pattern = { 1, 0, 3, 0, 4, 0, 5, 0 },
			tune = { 7, R, R, R, 12, R, R, R, 14, R, R, R, 16, R, R, R, R, R, R, R, 14, R, 12, R, 9, R, R, R, R, R, R, R, 7, R, R, R, 14, R, R, R, 12, R, R, R, R, R, R, R },
		},
		forest = {
			bpm = 72, hold = 2, rest = 4, chords = { { 0, 3, 7, 10 }, { 5, 9, 12, 15 }, { -4, 3, 7, 12 }, { -5, 2, 5, 10 } }, pattern = { 1, 0, 3, 0, 0, 4, 0, 2 },
			tune = { 15, R, R, 14, 12, R, R, 7, R, R, R, R, 10, 12, R, R, 14, R, R, 15, R, R, 14, R, 12, R, R, R, R, R, R, R },
		},
		caverns = {
			bpm = 58, hold = 2, rest = 2, chords = { { 0, 7, 11, 16 }, { -4, 3, 8, 14 }, { -7, 4, 8, 11 }, { 1, 5, 8, 15 } }, pattern = { 5, 0, 0, 7, 0, 0, 6, 0, 0, 8, 0, 0 },
			tune = { 23, R, R, R, R, R, 28, R, R, R, R, R, 26, R, R, R, 20, R, R, R, R, R, R, R, 24, R, R, R, R, R, R, R },
		},
		city = {
			bpm = 64, hold = 2, rest = 4, chords = { { 0, 7, 12, 15 }, { 1, 5, 8, 13 }, { -2, 5, 10, 14 }, { 0, 7, 12, 16 } }, pattern = { 1, 0, 2, 3, 0, 4, 0, 3 },
			tune = { 12, R, 13, R, 16, R, R, R, 17, R, 16, 13, 12, R, R, R, 10, R, 12, R, 13, R, R, R, 12, R, R, R, R, R, R, R },
		},
		vents = {
			bpm = 112, hold = 2, rest = 4, chords = { { 0, 3, 7 }, { -4, 0, 3 }, { -2, 2, 5 }, { -5, -1, 2 } }, pattern = { 1, 1, 2, 1, 3, 1, 2, 3 },
			tune = { 12, R, R, 15, R, R, 14, R, 12, R, R, 7, R, R, R, R, 15, R, R, 19, R, R, 17, R, 14, R, R, R, 11, R, R, R },
		},
		trench = {
			bpm = 48, hold = 2, rest = 2, chords = { { -5, 2, 3, 10 }, { -8, -1, 7, 8 }, { -7, 0, 5, 8 }, { -10, -3, 2, 9 } }, pattern = { 0, 0, 3, 0, 0, 0, 0, 4 },
			tune = { 14, R, R, R, R, R, 15, R, 10, R, R, R, R, R, R, R, 12, R, R, R, R, R, 8, R, 7, R, R, R, R, R, R, R },
		},
		hadal = {
			bpm = 44, hold = 2, rest = 2, chords = { { -6, 0, 4, 8 }, { -8, -2, 2, 6 }, { -7, -1, 5, 9 }, { -4, 2, 6, 10 } }, pattern = { 5, 0, 0, 0, 7, 0, 0, 0, 0, 6 },
			tune = { 20, R, R, R, R, 18, R, R, R, R, 14, R, R, R, R, R, 16, R, R, R, R, 22, R, R, R, R, R, R, R, R, R, R },
		},
	} :: { [string]: Theme },
}
