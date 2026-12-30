--!strict
-- Cargo, owned equipment, equipped slots, loadouts and cosmetics.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Cosmetics = require(Shared.Config.Cosmetics)
local Economy = require(Shared.Config.Economy)
local Equipment = require(Shared.Config.Equipment)
local Signal = require(Shared.Signal)
local Stats = require(Shared.Logic.Stats)
local Util = require(Shared.Util)
local Bus = require(script.Parent.Bus)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local Requests = require(script.Parent.Requests)

local InventoryService = {}
InventoryService.EquipmentChanged = Signal.new() -- (player)
InventoryService.CosmeticsChanged = Signal.new() -- (player, slot)

local function physical(kind: string): boolean
	return kind == "sample" or kind == "mineral"
end

-- Adds units to cargo; returns how many fitted.
function InventoryService.addCargo(player: Player, kind: string, id: string, quality: number, count: number): number
	local profile = DataService.get(player)
	if not profile then
		return 0
	end
	if physical(kind) then
		count = math.min(count, Stats.capacity(profile) - Stats.load(profile))
	end
	if count <= 0 then
		return 0
	end
	local key = kind .. ":" .. id
	local stack = profile.cargo[key]
	if not stack then
		stack = { kind = kind, id = id, n = 0, q = 0, lock = false }
		profile.cargo[key] = stack
	end
	stack.n += count
	stack.q += math.clamp(quality, 0, 1) * count
	DataService.mark(player, "cargo")
	return count
end

function InventoryService.removeCargo(player: Player, key: string, count: number)
	local profile = DataService.get(player)
	local stack = profile and profile.cargo[key]
	if not stack then
		return
	end
	local average = stack.q / stack.n
	stack.n -= count
	stack.q = average * stack.n
	if stack.n <= 0 then
		profile.cargo[key] = nil
	end
	DataService.mark(player, "cargo")
end

-- Part of the physical cargo is lost in a rescue. Digital records are always safe.
function InventoryService.rescueLoss(player: Player): number
	local profile = DataService.get(player)
	if not profile then
		return 0
	end
	local lost = 0
	for key, stack in table.clone(profile.cargo) do
		if physical(stack.kind) then
			local amount = math.floor(stack.n * Economy.RescueCargoLoss)
			if amount > 0 then
				InventoryService.removeCargo(player, key, amount)
				lost += amount
			end
		end
	end
	return lost
end

-- Gives equipment. Duplicates (from expedition rewards) convert to Credits.
function InventoryService.grantItem(player: Player, itemId: string): (boolean, number)
	local profile = DataService.get(player)
	local item = Equipment.ById[itemId]
	if not profile or not item then
		return false, 0
	end
	if profile.owned[itemId] then
		local refund = math.max(100, math.floor(item.price * 0.4))
		CurrencyService.add(player, refund)
		return false, refund
	end
	profile.owned[itemId] = true
	DataService.mark(player, "owned")
	-- Equip straight away when it is an improvement or there is a free tool slot.
	if item.category == "tool" then
		local free = table.find(profile.equipped.tools, "")
		if free then
			profile.equipped.tools[free] = itemId
		end
	elseif item.tier > Equipment.ById[profile.equipped[item.category]].tier then
		profile.equipped[item.category] = itemId
	end
	DataService.mark(player, "equipped")
	Bus.fire("item", player, { id = itemId })
	InventoryService.EquipmentChanged:fire(player)
	return true, 0
end

local function sanitizeEquipped(profile: any)
	for _, category in Equipment.Categories do
		if category.id ~= "tool" then
			local itemId = profile.equipped[category.id]
			if not Equipment.ById[itemId] or not profile.owned[itemId] then
				profile.equipped[category.id] = category.id .. "_basic"
			end
		end
	end
	for slot = 1, Economy.ToolSlots do
		local itemId = profile.equipped.tools[slot] or ""
		profile.equipped.tools[slot] = if itemId ~= "" and Equipment.ById[itemId] and profile.owned[itemId] then itemId else ""
	end
end
InventoryService.sanitizeEquipped = sanitizeEquipped

function InventoryService.start()
	Requests.bind("Equip", function(player, profile, itemId)
		local item = Equipment.ById[itemId]
		if not item or item.category == "tool" or not profile.owned[itemId] then
			return false, "You do not own that."
		end
		profile.equipped[item.category] = itemId
		DataService.mark(player, "equipped")
		InventoryService.EquipmentChanged:fire(player)
		return true, item.name .. " equipped."
	end)

	-- An empty id clears the slot; equipping a tool that is already in another slot moves it.
	Requests.bind("EquipTool", function(player, profile, itemId, slot)
		if slot % 1 ~= 0 or slot < 1 or slot > Economy.ToolSlots then
			return false, "Invalid slot."
		end
		if itemId ~= "" then
			local item = Equipment.ById[itemId]
			if not item or item.category ~= "tool" or not profile.owned[itemId] then
				return false, "You do not own that."
			end
			local current = table.find(profile.equipped.tools, itemId)
			if current then
				profile.equipped.tools[current] = profile.equipped.tools[slot]
			end
		end
		profile.equipped.tools[slot] = itemId
		DataService.mark(player, "equipped")
		InventoryService.EquipmentChanged:fire(player)
		return true, "Tool slots updated."
	end)

	Requests.bind("SetFavourite", function(player, profile, key, locked)
		local stack = profile.cargo[key]
		if not stack then
			return false, "That is no longer in your hold."
		end
		stack.lock = locked
		DataService.mark(player, "cargo")
		return true, if locked then "Kept out of Sell All." else "Included in Sell All."
	end)

	Requests.bind("SaveLoadout", function(player, profile, slot, name)
		if slot % 1 ~= 0 or slot < 1 or slot > Stats.maxLoadouts(profile) then
			return false, "That loadout slot is locked."
		end
		-- Names are only ever shown to their owner, but keep them short and printable.
		local clean = name:gsub("[^%w%s%-]", ""):sub(1, 20)
		profile.loadouts["slot" .. slot] = { name = if clean == "" then "Loadout " .. slot else clean, equipped = Util.deepCopy(profile.equipped) }
		DataService.mark(player, "loadouts")
		return true, "Loadout saved."
	end)

	Requests.bind("ApplyLoadout", function(player, profile, slot)
		if slot > Stats.maxLoadouts(profile) then
			return false, "That loadout slot is locked."
		end
		local loadout = profile.loadouts["slot" .. slot]
		if not loadout then
			return false, "That loadout is empty."
		end
		profile.equipped = Util.deepCopy(loadout.equipped)
		sanitizeEquipped(profile)
		DataService.mark(player, "equipped")
		InventoryService.EquipmentChanged:fire(player)
		return true, loadout.name .. " equipped."
	end)

	Requests.bind("EquipCosmetic", function(player, profile, slot, cosmeticId)
		if cosmeticId == "" then
			profile.cosmetics.equipped[slot] = nil
		else
			local cosmetic = Cosmetics.ById[cosmeticId]
			if not cosmetic or cosmetic.slot ~= slot or not Stats.ownsCosmetic(profile, cosmeticId) then
				return false, "You do not own that."
			end
			profile.cosmetics.equipped[slot] = cosmeticId
		end
		DataService.mark(player, "cosmetics")
		InventoryService.CosmeticsChanged:fire(player, slot)
		return true, "Appearance updated."
	end)

	DataService.Loaded:connect(function(_player: Player, profile: any)
		sanitizeEquipped(profile)
	end)
end

return InventoryService
