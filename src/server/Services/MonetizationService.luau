--!strict
-- Robux purchases.
--  * Passes: ownership is always asked of Roblox; the saved copy is only a fallback for outages.
--  * Developer Products: ProcessReceipt is the only place that grants anything. The purchase ID and the
--    goods are written in the same save, and PurchaseGranted is returned only after that save is
--    confirmed, so a retry can never pay out twice and a crash can never lose a purchase.
--  * Product IDs are found by asking Roblox for this experience's products and matching their names.
local HttpService = game:GetService("HttpService")
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Cosmetics = require(Shared.Config.Cosmetics)
local Monetization = require(Shared.Config.Monetization)
local Net = require(Shared.Net)
local Shop = require(Shared.Logic.Shop)
local Util = require(Shared.Util)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

local RECEIPT_HISTORY = 300

local MonetizationService = {}

-- Hands over the goods. Returns the message for the buyer and an optional one for the whole server.
type Grant = (player: Player, profile: any, receipt: any) -> (string, string?)
local grants: { [string]: Grant } = {} -- by key
local keyByProduct: { [number]: string } = {} -- every known product ID
local passByKey: { [string]: any } = {}

for _, pack in Monetization.Credits do
	grants[pack.key] = function(player: Player, _profile: any, _receipt: any): (string, string?)
		CurrencyService.add(player, pack.credits, true)
		return Util.comma(pack.credits) .. " Credits added. Thank you!", nil
	end
end
for _, cosmetic in Cosmetics.List do
	if cosmetic.source.product then
		grants[cosmetic.id] = function(player: Player, profile: any, _receipt: any): (string, string?)
			if profile.cosmetics.owned[cosmetic.id] then
				CurrencyService.add(player, Monetization.DuplicateCosmeticCredits, true)
				return "You already owned " .. cosmetic.name .. ", so you received Credits instead.", nil
			end
			profile.cosmetics.owned[cosmetic.id] = true
			profile.cosmetics.equipped[cosmetic.slot] = cosmetic.id
			DataService.mark(player, "cosmetics")
			InventoryService.CosmeticsChanged:fire(player, cosmetic.slot)
			return cosmetic.name .. " unlocked. Thank you!", nil
		end
	end
end
for _, tip in Monetization.Tips do
	grants[tip.key] = function(player: Player, profile: any, receipt: any): (string, string?)
		local first = profile.tips.count == 0
		profile.tips.count += 1
		profile.tips.robux += tonumber(receipt.CurrencySpent) or tip.robux
		DataService.mark(player, "tips")
		if first then
			ProgressService.grantCosmetic(player, Monetization.TipTitle)
			if not profile.cosmetics.equipped.title then
				profile.cosmetics.equipped.title = Monetization.TipTitle
				DataService.mark(player, "cosmetics")
				InventoryService.CosmeticsChanged:fire(player, "title")
			end
		end
		return if first then "Thank you! The Patron title is now in your wardrobe." else "Thank you for another tip!", player.DisplayName .. " left a " .. tip.name .. " in the Tip Jar. Thank you!"
	end
end
for _, pass in Monetization.Passes do
	passByKey[pass.key] = pass
end

local function learnIds()
	for _, product in Monetization.Products do
		local id = Shop.id(product.key)
		if id ~= 0 then
			keyByProduct[id] = product.key
		end
	end
end

-- Matches this experience's Developer Products to the shop by name. An ID typed into ShopIds wins, but
-- receipts for a product with a matching name are honoured either way.
local function detect(): boolean
	local ok, problem = pcall(function()
		local keyByName: { [string]: string } = {}
		for _, product in Monetization.Products do
			keyByName[Shop.normalize(product.name)] = product.key
		end
		local pages = MarketplaceService:GetDeveloperProductsAsync()
		while true do
			for _, entry: any in pages:GetCurrentPage() do
				local id, name = tonumber(entry.ProductId), entry.Name or entry.DisplayName or entry.displayName
				local key = if id and type(name) == "string" then keyByName[Shop.normalize(name)] else nil
				if id and key then
					keyByProduct[id] = key
					if Shop.id(key) == 0 then
						Shop.holder():SetAttribute(key, id)
					end
				end
			end
			if pages.IsFinished then
				break
			end
			pages:AdvanceToNextPageAsync()
		end
	end)
	if not ok and RunService:IsStudio() then
		warn("[ABYSSAL] Could not read this experience's Developer Products: " .. tostring(problem))
	end
	return ok
end

-- Studio only: says in the output what is still missing.
local function report()
	local missing = {}
	for _, list in { Monetization.Passes :: { any }, Monetization.Products :: { any } } do
		for _, entry in list do
			if Shop.id(entry.key) == 0 then
				table.insert(missing, entry.name)
			end
		end
	end
	local total = #Monetization.Passes + #Monetization.Products
	print(string.format("[ABYSSAL] Robux shop: %d of %d items are on sale.", total - #missing, total))
	if #missing > 0 then
		print("[ABYSSAL] Not connected yet: " .. table.concat(missing, ", "))
	end
end

local function grantFor(productId: number): Grant?
	if not keyByProduct[productId] then
		detect() -- created after this server started, or the first lookup has not finished
	end
	local key = keyByProduct[productId]
	return if key then grants[key] else nil
end

local simulations = 0

local function processReceipt(receipt: any): Enum.ProductPurchaseDecision
	local notYet = Enum.ProductPurchaseDecision.NotProcessedYet
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	local profile = player and DataService.wait(player, 20)
	if not player or not profile then
		return notYet -- Roblox will call again when they rejoin
	end
	local grant = grantFor(receipt.ProductId)
	if not grant then
		warn("[ABYSSAL] Product " .. tostring(receipt.ProductId) .. " matches nothing in Config/Monetization, so it was not granted.")
		return notYet
	end
	if DataService.get(player) ~= profile then
		return notYet -- left while the product was being looked up
	end
	local message: string?, announcement: string? = nil, nil
	if not table.find(profile.receipts, receipt.PurchaseId) then
		-- No yielding between these two lines: the goods and the receipt always travel together.
		message, announcement = grant(player, profile, receipt)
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
	if announcement then
		Net.event("Announce"):FireAllClients(announcement, "FFC94D")
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
MonetizationService.processReceipt = processReceipt

-- Studio only: "buys" an item without Roblox. Passes last until the player leaves.
function MonetizationService.simulate(player: Player, key: string)
	if not RunService:IsStudio() then
		return
	end
	if passByKey[key] then
		MonetizationService.setPass(player, key, true)
		ProgressService.notify(player, passByKey[key].name .. " unlocked (Studio test).", "robux")
	elseif grants[key] then
		simulations += 1
		keyByProduct[-simulations] = key
		processReceipt({ PlayerId = player.UserId, ProductId = -simulations, PurchaseId = "studio-" .. HttpService:GenerateGUID(false) })
	else
		ProgressService.notify(player, "Unknown item. Use a name from ShopIds, such as credits_500, vip or tip_small.", "error")
	end
end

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

MonetizationService.setPass = setPass

local function checkPasses(player: Player)
	for _, pass in Monetization.Passes do
		local id = Shop.id(pass.key)
		if id == 0 then
			setPass(player, pass.key, false) -- not for sale, so only a Studio test can have set it
		else
			local ok, owned = pcall(function()
				return MarketplaceService:UserOwnsGamePassAsync(player.UserId, id)
			end)
			if ok then
				setPass(player, pass.key, owned)
			end
		end
	end
end

function MonetizationService.start()
	learnIds()
	MarketplaceService.ProcessReceipt = processReceipt
	task.spawn(function()
		for attempt = 1, 6 do
			if detect() then
				break
			end
			task.wait(5 * attempt)
		end
		if RunService:IsStudio() then
			report()
		end
	end)

	-- `purchased` comes from Roblox on the server here, not from the client.
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, purchased)
		for _, pass in Monetization.Passes do
			if purchased and passId == Shop.id(pass.key) then
				setPass(player, pass.key, true)
				ProgressService.notify(player, pass.name .. " unlocked. Thank you!", "robux")
			end
		end
	end)
	DataService.Loaded:connect(checkPasses)

	Requests.bind("PromptPass", function(player, profile, key)
		local pass = passByKey[key]
		if not pass then
			return false, "Unknown pass."
		end
		if Shop.id(key) == 0 then
			return false, "This item is not on sale yet."
		end
		if profile.passes[key] then
			return false, "You already own this."
		end
		MarketplaceService:PromptGamePassPurchase(player, Shop.id(key))
		return true
	end)

	Requests.bind("PromptProduct", function(player, profile, key)
		if not grants[key] then
			return false, "Unknown product."
		end
		if profile.cosmetics.owned[key] then
			return false, "You already own this."
		end
		local productId = Shop.id(key)
		if productId == 0 then
			return false, "This item is not on sale yet."
		end
		MarketplaceService:PromptProductPurchase(player, productId)
		return true
	end)
end

return MonetizationService
