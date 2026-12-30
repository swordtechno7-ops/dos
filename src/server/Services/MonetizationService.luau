--!strict
-- Robux purchases.
--  * Passes: ownership is always asked of Roblox; the saved copy is only a fallback for outages.
--  * Developer Products: ProcessReceipt is the only place that grants anything. The purchase ID and the
--    goods are written in the same save, and PurchaseGranted is returned only after that save is
--    confirmed, so a retry can never pay out twice and a crash can never lose a purchase.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Cosmetics = require(Shared.Config.Cosmetics)
local Monetization = require(Shared.Config.Monetization)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

local RECEIPT_HISTORY = 300

local MonetizationService = {}

type Grant = (player: Player, profile: any) -> string
local grants: { [number]: Grant } = {}
local passByKey: { [string]: any } = {}
local passById: { [number]: any } = {}

for _, pack in Monetization.Credits do
	if pack.id ~= 0 then
		grants[pack.id] = function(player)
			CurrencyService.add(player, pack.credits, true)
			return pack.credits .. " Credits added. Thank you!"
		end
	end
end
for cosmeticId, productId in Monetization.CosmeticProducts do
	if productId ~= 0 then
		grants[productId] = function(player, profile)
			local cosmetic = Cosmetics.ById[cosmeticId]
			if profile.cosmetics.owned[cosmeticId] then
				CurrencyService.add(player, Monetization.DuplicateCosmeticCredits, true)
				return "You already owned " .. cosmetic.name .. ", so you received Credits instead."
			end
			profile.cosmetics.owned[cosmeticId] = true
			profile.cosmetics.equipped[cosmetic.slot] = cosmeticId
			DataService.mark(player, "cosmetics")
			InventoryService.CosmeticsChanged:fire(player, cosmetic.slot)
			return cosmetic.name .. " unlocked. Thank you!"
		end
	end
end
for _, pass in Monetization.Passes do
	passByKey[pass.key] = pass
	if pass.id ~= 0 then
		passById[pass.id] = pass
	end
end

local function processReceipt(receipt: any): Enum.ProductPurchaseDecision
	local notYet = Enum.ProductPurchaseDecision.NotProcessedYet
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	local profile = player and DataService.wait(player, 20)
	if not player or not profile then
		return notYet -- Roblox will call again when they rejoin
	end
	local grant = grants[receipt.ProductId]
	if not grant then
		warn("[ABYSSAL] No handler for product " .. tostring(receipt.ProductId) .. ". Add it to Config/Monetization.")
		return notYet
	end
	local message: string? = nil
	if not table.find(profile.receipts, receipt.PurchaseId) then
		-- No yielding between these two lines: the goods and the receipt always travel together.
		message = grant(player, profile)
		table.insert(profile.receipts, receipt.PurchaseId)
		while #profile.receipts > RECEIPT_HISTORY do
			table.remove(profile.receipts, 1)
		end
	end
	if not DataService.saveNow(player) then
		return notYet -- already applied in memory; the retry will find the receipt and only re-save
	end
	if message then
		ProgressService.notify(player, message, "robux")
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
MonetizationService.processReceipt = processReceipt

local function setPass(player: Player, key: string, owned: boolean)
	local profile = DataService.get(player)
	if not profile or (profile.passes[key] == true) == owned then
		return
	end
	profile.passes[key] = if owned then true else nil
	-- Take off anything the player no longer has a right to wear.
	for slot, cosmeticId in table.clone(profile.cosmetics.equipped) do
		local cosmetic = Cosmetics.ById[cosmeticId]
		if not owned and cosmetic and cosmetic.source.pass == key then
			profile.cosmetics.equipped[slot] = nil
		end
	end
	DataService.mark(player, "passes", "cosmetics")
	InventoryService.CosmeticsChanged:fire(player, "title")
end

local function checkPasses(player: Player)
	for _, pass in Monetization.Passes do
		if pass.id ~= 0 then
			local ok, owned = pcall(function()
				return MarketplaceService:UserOwnsGamePassAsync(player.UserId, pass.id)
			end)
			if ok then
				setPass(player, pass.key, owned)
			end
		end
	end
end

function MonetizationService.start()
	MarketplaceService.ProcessReceipt = processReceipt

	-- `purchased` comes from Roblox on the server here, not from the client.
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, purchased)
		local pass = passById[passId]
		if purchased and pass then
			setPass(player, pass.key, true)
			ProgressService.notify(player, pass.name .. " unlocked. Thank you!", "robux")
		end
	end)
	DataService.Loaded:connect(checkPasses)

	Requests.bind("PromptPass", function(player, profile, key)
		local pass = passByKey[key]
		if not pass then
			return false, "Unknown pass."
		end
		if pass.id == 0 then
			return false, "This item is not on sale yet."
		end
		if profile.passes[key] then
			return false, "You already own this."
		end
		MarketplaceService:PromptGamePassPurchase(player, pass.id)
		return true
	end)

	Requests.bind("PromptProduct", function(player, profile, key)
		local productId = Monetization.CosmeticProducts[key]
		if productId and profile.cosmetics.owned[key] then
			return false, "You already own this."
		end
		for _, pack in Monetization.Credits do
			if pack.key == key then
				productId = pack.id
			end
		end
		if not productId or productId == 0 then
			return false, "This item is not on sale yet."
		end
		MarketplaceService:PromptProductPurchase(player, productId)
		return true
	end)
end

return MonetizationService
