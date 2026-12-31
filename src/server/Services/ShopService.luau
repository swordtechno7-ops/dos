--!strict
-- Everything bought or sold for Credits at a station: equipment, upgrades, storage, calibrations,
-- cosmetics and research.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Cosmetics = require(Shared.Config.Cosmetics)
local Economy = require(Shared.Config.Economy)
local Equipment = require(Shared.Config.Equipment)
local Ranks = require(Shared.Config.Ranks)
local Stats = require(Shared.Logic.Stats)
local Upgrades = require(Shared.Config.Upgrades)
local Valuation = require(Shared.Logic.Valuation)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local DiscoveryService = require(script.Parent.DiscoveryService)
local InventoryService = require(script.Parent.InventoryService)
local PresenceService = require(script.Parent.PresenceService)
local Requests = require(script.Parent.Requests)
local SubmarineService = require(script.Parent.SubmarineService)
local ToolService = require(script.Parent.ToolService)

local ShopService = {}
local NOT_ENOUGH = "Not enough Credits."

-- Where the player can sell right now: found?, station tier (nil for portable or on-board terminals).
function ShopService.marketplace(player: Player): (boolean, number?)
	local stationId, tier = PresenceService.station(player)
	if stationId then
		return true, tier
	end
	local root = PresenceService.root(player)
	local craft = SubmarineService.current(player)
	if (craft and craft.id == "sub_expedition") or (root and ToolService.nearPortable(root.Position)) then
		return true, nil
	end
	return false, nil
end

-- Removes sold goods from the hold and records the sale. The caller pays.
function ShopService.take(player: Player, profile: any, key: string, count: number)
	local stack = profile.cargo[key]
	local entry = profile.species[stack.id]
	if entry and stack.kind ~= "mineral" then
		entry.sold += count
		DataService.mark(player, "species")
	end
	InventoryService.removeCargo(player, key, count)
end

local function sellStack(player: Player, profile: any, key: string, count: number, multiplier: number): number
	local stack = profile.cargo[key]
	local entry = profile.species[stack.id]
	local sold = if entry then entry.sold else 0
	local value = Valuation.stack(stack, count, sold, multiplier)
	ShopService.take(player, profile, key, count)
	CurrencyService.add(player, value)
	return value
end

local function requireStation(player: Player): (boolean, any)
	local stationId, tier = PresenceService.station(player)
	if not stationId then
		return false, "Visit a research station to do that."
	end
	return true, tier
end

function ShopService.start()
	Requests.bind("SellStack", function(player, profile, key, count)
		local open, tier = ShopService.marketplace(player)
		if not open then
			return false, "Visit a research station to sell."
		end
		local stack = profile.cargo[key]
		if not stack or count % 1 ~= 0 or count < 1 or count > stack.n then
			return false, "You do not have that many."
		end
		local value = sellStack(player, profile, key, count, Valuation.placeMultiplier(tier))
		Bus.fire("sell", player, { value = value })
		return true, { credits = value, count = count }
	end)

	Requests.bind("SellAll", function(player, profile, kind)
		local open, tier = ShopService.marketplace(player)
		if not open then
			return false, "Visit a research station to sell."
		end
		local multiplier = Valuation.placeMultiplier(tier)
		local total, count = 0, 0
		for key, stack in table.clone(profile.cargo) do
			if not stack.lock and (kind == nil or stack.kind == kind) then
				count += stack.n
				total += sellStack(player, profile, key, stack.n, multiplier)
			end
		end
		if count == 0 then
			return false, "Nothing to sell."
		end
		Bus.fire("sell", player, { value = total })
		return true, { credits = total, count = count }
	end)

	Requests.bind("BuyEquipment", function(player, profile, itemId)
		local item = Equipment.ById[itemId]
		if not item then
			return false, "Unknown item."
		end
		if profile.owned[itemId] then
			return false, "You already own this."
		end
		local here, tier = requireStation(player)
		if not here then
			return false, tier
		end
		if tier < item.station then
			return false, "Stocked at tier " .. item.station .. " stations and deeper."
		end
		if Stats.rank(profile.xp) < item.rank then
			return false, "Requires the rank " .. Ranks[item.rank].name .. "."
		end
		if not CurrencyService.spend(player, item.price) then
			return false, NOT_ENOUGH
		end
		InventoryService.grantItem(player, itemId)
		return true, item.name .. " purchased."
	end)

	Requests.bind("BuyUpgrade", function(player, profile, itemId, trackId)
		local item, tracks = Stats.lookup(itemId)
		if not item or not table.find(tracks, trackId) then
			return false, "Unknown upgrade."
		end
		if not profile.owned[itemId] and not profile.subs[itemId] then
			return false, "You do not own that."
		end
		local here, message = requireStation(player)
		if not here then
			return false, message
		end
		local track = Upgrades.Tracks[trackId]
		local level = Stats.level(profile, itemId, trackId)
		if level >= track.levels then
			return false, "Already at maximum level."
		end
		if not CurrencyService.spend(player, Stats.upgradeCost(itemId, level)) then
			return false, NOT_ENOUGH
		end
		profile.upgrades[itemId] = profile.upgrades[itemId] or {}
		profile.upgrades[itemId][trackId] = level + 1
		DataService.mark(player, "upgrades")
		InventoryService.EquipmentChanged:fire(player)
		SubmarineService.refresh(player)
		return true, track.name .. " upgraded to level " .. (level + 1) .. "."
	end)

	Requests.bind("BuyStorage", function(player, profile)
		local here, message = requireStation(player)
		if not here then
			return false, message
		end
		if profile.storageLevel >= Economy.StorageMaxLevel then
			return false, "Storage is already at maximum."
		end
		if not CurrencyService.spend(player, Stats.storageCost(profile.storageLevel)) then
			return false, NOT_ENOUGH
		end
		profile.storageLevel += 1
		DataService.mark(player, "storageLevel")
		return true, "Storage expanded by " .. Economy.StoragePerLevel .. " units."
	end)

	-- The paid alternative to earning a region through species registration.
	Requests.bind("BuyCalibration", function(player, profile, regionId)
		local region = WorldMap.RegionById[regionId]
		if not region or not region.calibration then
			return false, "Unknown region."
		end
		if profile.regions[regionId] then
			return false, "Already calibrated."
		end
		local here, message = requireStation(player)
		if not here then
			return false, message
		end
		for _, other in WorldMap.RegionById do
			if other.order == region.order - 1 and not profile.regions[other.id] then
				return false, "Calibrate the " .. other.name .. " first."
			end
		end
		if not CurrencyService.spend(player, region.calibration.cost) then
			return false, NOT_ENOUGH
		end
		DiscoveryService.calibrate(player, regionId)
		return true, "Equipment calibrated for the " .. region.name .. "."
	end)

	Requests.bind("BuyCosmetic", function(player, profile, cosmeticId)
		local cosmetic = Cosmetics.ById[cosmeticId]
		local source = cosmetic and cosmetic.source
		if not source or not source.credits then
			return false, "That is not sold for Credits."
		end
		if profile.cosmetics.owned[cosmeticId] then
			return false, "You already own this."
		end
		if Stats.rank(profile.xp) < (source.rank or 1) then
			return false, "Requires the rank " .. Ranks[source.rank].name .. "."
		end
		if not CurrencyService.spend(player, source.credits) then
			return false, NOT_ENOUGH
		end
		profile.cosmetics.owned[cosmeticId] = true
		profile.cosmetics.equipped[cosmetic.slot] = cosmeticId
		DataService.mark(player, "cosmetics")
		InventoryService.CosmeticsChanged:fire(player, cosmetic.slot)
		return true, cosmetic.name .. " purchased and equipped."
	end)
end

return ShopService
