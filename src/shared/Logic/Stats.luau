--!strict
-- Turns a player's saved profile into effective statistics. Shared so the client shows exactly what
-- the server enforces.
local Shared = script.Parent.Parent
local Config = Shared.Config
local Cosmetics = require(Config.Cosmetics)
local Economy = require(Config.Economy)
local Equipment = require(Config.Equipment)
local Ranks = require(Config.Ranks)
local Submarines = require(Config.Submarines)
local Upgrades = require(Config.Upgrades)

local Stats = {}

function Stats.applyTrack(trackId: string, base: number, level: number): number
	local track = Upgrades.Tracks[trackId]
	local value = base
	if track.invert then
		value = base / (1 + track.mult * level)
	else
		value = base * (1 + track.mult * level) + track.add * level
	end
	if track.max then
		value = math.min(value, track.max)
	end
	return value
end

function Stats.level(profile: any, itemId: string, trackId: string): number
	local levels = profile.upgrades[itemId]
	return levels and levels[trackId] or 0
end

-- Item definition, its upgrade tracks and price for equipment or submarines.
function Stats.lookup(itemId: string): (any, { string })
	local item = Equipment.ById[itemId]
	if item then
		return item, item.upgrades
	end
	return Submarines.ById[itemId], Upgrades.Submarine
end

function Stats.item(profile: any, itemId: string): { [string]: number }
	local item, tracks = Stats.lookup(itemId)
	local result = table.clone(item.stats)
	for _, trackId in tracks do
		local track = Upgrades.Tracks[trackId]
		result[track.stat] = Stats.applyTrack(trackId, item.stats[track.stat], Stats.level(profile, itemId, trackId))
	end
	return result
end

function Stats.equipped(profile: any, category: string): ({ [string]: number }, { [string]: boolean }, string)
	local itemId = profile.equipped[category]
	return Stats.item(profile, itemId), Equipment.ById[itemId].features, itemId
end

function Stats.hasTool(profile: any, toolId: string): boolean
	return table.find(profile.equipped.tools, toolId) ~= nil
end

function Stats.upgradeCost(itemId: string, trackId: string, level: number): number
	local item = Stats.lookup(itemId)
	local base = math.max(Upgrades.MinBase, item.price * Upgrades.PriceShare)
	return math.floor(base * Upgrades.Growth ^ level / 10 + 0.5) * 10
end

function Stats.storageCost(level: number): number
	return math.floor(Economy.StorageBaseCost * Economy.StorageCostGrowth ^ level / 10 + 0.5) * 10
end

function Stats.capacity(profile: any): number
	local total = Economy.BaseStorage + profile.storageLevel * Economy.StoragePerLevel
	if profile.passes.storage then
		total += Economy.ExtraStoragePass
	end
	if profile.activeSub ~= "" and profile.subs[profile.activeSub] then
		total += math.floor(Stats.item(profile, profile.activeSub).storage)
	end
	return total
end

-- Physical units carried. Scans and photographs are digital.
function Stats.load(profile: any): number
	local total = 0
	for _, stack in profile.cargo do
		if stack.kind == "sample" or stack.kind == "mineral" then
			total += stack.n
		end
	end
	return total
end

function Stats.rank(xp: number): number
	local rank = 1
	for index, info in Ranks do
		if xp >= info.xp then
			rank = index
		end
	end
	return rank
end

-- Free, rank and pass cosmetics are derived, so only bought or awarded ones need saving.
function Stats.ownsCosmetic(profile: any, cosmeticId: string): boolean
	local cosmetic = Cosmetics.ById[cosmeticId]
	if not cosmetic then
		return false
	end
	local source = cosmetic.source
	if profile.cosmetics.owned[cosmeticId] or source.free then
		return true
	elseif source.pass then
		return profile.passes[source.pass] == true
	elseif source.rank and not source.credits then
		return Stats.rank(profile.xp) >= source.rank
	end
	return false
end

function Stats.maxLoadouts(profile: any): number
	return if profile.passes.loadouts then Economy.PassLoadouts else Economy.BaseLoadouts
end

return Stats
