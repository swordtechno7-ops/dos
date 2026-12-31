--!strict
-- Default save. New keys are added to old saves automatically; for renames or removals, bump
-- Version and add a function to Migrations.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)

local ProfileTemplate = {}

ProfileTemplate.Version = 2

ProfileTemplate.Default = {
	version = 2,
	credits = Economy.StartingCredits,
	xp = 0,
	species = {}, -- [speciesId] = { scans, photos, samples, sold, best, bestPhoto, first, variant, mastered }
	cargo = {}, -- ["kind:id"] = { kind, id, n, q (summed quality), lock }
	owned = { scanner_basic = true, camera_basic = true, suit_basic = true, light_basic = true },
	equipped = {
		scanner = "scanner_basic",
		camera = "camera_basic",
		suit = "suit_basic",
		light = "light_basic",
		tools = { "", "", "" },
	},
	upgrades = {}, -- [itemId] = { [track] = level }
	storageLevel = 0,
	subs = {},
	activeSub = "",
	regions = { coral = true }, -- calibrations
	stations = { harbour = true, coral = true }, -- visited, usable for transit
	lastStation = "harbour",
	landmarks = {},
	relics = {},
	cells = {},
	contracts = { offers = {}, active = {}, refreshAt = 0 },
	expedition = { id = "", stage = 1, have = 0 },
	expeditionsDone = {},
	surveys = {}, -- [regionId] = milestones already paid
	daily = { day = 0, streak = 0 },
	settings = { detail = 0, volume = 1, music = 0.7 },
	achievements = {},
	cosmetics = { owned = {}, equipped = {} },
	loadouts = {},
	passes = {}, -- last known ownership; always re-checked with Roblox on join
	receipts = {}, -- processed Developer Product purchase IDs, newest last
	tips = { count = 0, robux = 0 },
	stats = {
		scans = 0, photos = 0, perfectPhotos = 0, samples = 0, species = 0, rares = 0, exotics = 0,
		legendaries = 0, mythicals = 0, maxDepth = 0, landmarks = 0, relics = 0, minerals = 0,
		contracts = 0, expeditions = 0, earned = 0, spent = 0, cells = 0, playtime = 0, rescues = 0,
		variants = 0, mastered = 0, deals = 0, bargained = 0, events = 0, teamFinds = 0,
	},
}

-- Migrations[n] upgrades a version n save to n + 1.
ProfileTemplate.Migrations = {
	-- Detail became automatic by default.
	[1] = function(data)
		if data.settings then
			data.settings.detail = 0
		end
	end,
} :: { [number]: (any) -> () }

return ProfileTemplate
