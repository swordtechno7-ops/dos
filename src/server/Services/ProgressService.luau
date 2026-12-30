--!strict
-- XP, ranks, statistics, achievements and the reward popups that go with them.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Achievements = require(Shared.Config.Achievements)
local Net = require(Shared.Net)
local Ranks = require(Shared.Config.Ranks)
local Signal = require(Shared.Signal)
local Stats = require(Shared.Logic.Stats)
local Bus = require(script.Parent.Bus)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)

local ProgressService = {}
ProgressService.RankChanged = Signal.new() -- (player, rank)

function ProgressService.rank(player: Player): number
	local profile = DataService.get(player)
	return if profile then Stats.rank(profile.xp) else 1
end

function ProgressService.grantCosmetic(player: Player, cosmeticId: string)
	local profile = DataService.get(player)
	if profile and not profile.cosmetics.owned[cosmeticId] then
		profile.cosmetics.owned[cosmeticId] = true
		DataService.mark(player, "cosmetics")
	end
end

function ProgressService.addXp(player: Player, amount: number)
	local profile = DataService.get(player)
	if not profile or amount <= 0 then
		return
	end
	local before = Stats.rank(profile.xp)
	profile.xp += math.floor(amount + 0.5)
	DataService.mark(player, "xp")
	local after = Stats.rank(profile.xp)
	for rank = before + 1, after do
		local info = Ranks[rank]
		CurrencyService.add(player, info.credits)
		Net.event("Reward"):FireClient(player, { type = "rank", rank = rank, credits = info.credits })
	end
	if after > before then
		ProgressService.RankChanged:fire(player, after)
	end
end

-- Pays credits and XP together and tells the client why.
function ProgressService.reward(player: Player, info: { type: string, credits: number?, xp: number?, [string]: any })
	if info.credits and info.credits > 0 then
		CurrencyService.add(player, info.credits)
	end
	Net.event("Reward"):FireClient(player, info)
	ProgressService.addXp(player, info.xp or 0)
	ProgressService.checkAchievements(player)
end

function ProgressService.stat(player: Player, key: string, amount: number, mode: string?)
	local profile = DataService.get(player)
	if not profile then
		return
	end
	local stats = profile.stats
	local value = if mode == "max" then math.max(stats[key], amount) elseif mode == "set" then amount else stats[key] + amount
	if value ~= stats[key] then
		stats[key] = value
		DataService.mark(player, "stats")
		ProgressService.checkAchievements(player)
	end
end

function ProgressService.checkAchievements(player: Player)
	local profile = DataService.get(player)
	if not profile then
		return
	end
	for _, achievement in Achievements do
		if not profile.achievements[achievement.id] and profile.stats[achievement.stat] >= achievement.goal then
			profile.achievements[achievement.id] = os.time()
			DataService.mark(player, "achievements")
			if achievement.cosmetic then
				ProgressService.grantCosmetic(player, achievement.cosmetic)
			end
			CurrencyService.add(player, achievement.credits)
			Net.event("Reward"):FireClient(player, { type = "achievement", id = achievement.id, credits = achievement.credits })
		end
	end
end

function ProgressService.notify(player: Player, text: string, style: string?)
	Net.event("Notify"):FireClient(player, text, style or "info")
end

function ProgressService.start()
	Bus.Fired:connect(function(event: string, player: Player, info: any, amount: number)
		if event == "scan" then
			ProgressService.stat(player, "scans", amount)
			if info.rarity >= 3 then
				ProgressService.stat(player, "rares", 1)
			end
			if info.rarity >= 5 then
				ProgressService.stat(player, "exotics", 1)
			end
			if info.rarity == 6 then
				ProgressService.stat(player, "legendaries", 1)
			elseif info.rarity == 7 then
				ProgressService.stat(player, "mythicals", 1)
			end
		elseif event == "discover" then
			ProgressService.stat(player, "species", 1)
		elseif event == "photo" then
			ProgressService.stat(player, "photos", 1)
			if info.quality >= 0.95 then
				ProgressService.stat(player, "perfectPhotos", 1)
			end
		elseif event == "sample" then
			ProgressService.stat(player, "samples", 1)
		elseif event == "mineral" then
			ProgressService.stat(player, "minerals", amount)
		elseif event == "relic" then
			ProgressService.stat(player, "relics", 1)
		elseif event == "landmark" then
			ProgressService.stat(player, "landmarks", 1)
		elseif event == "map" then
			ProgressService.stat(player, "cells", amount)
		elseif event == "depth" then
			ProgressService.stat(player, "maxDepth", math.floor(amount), "max")
		end
	end)
	DataService.Loaded:connect(function(player: Player)
		ProgressService.checkAchievements(player)
	end)
end

return ProgressService
