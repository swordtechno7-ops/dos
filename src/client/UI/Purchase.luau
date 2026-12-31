--!strict
-- Prices and purchase prompts for everything sold for Robux.
local MarketplaceService = game:GetService("MarketplaceService")
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Shop = require(Abyssal.Logic.Shop)
local Net = require(Abyssal.Net)
local Util = require(Abyssal.Util)
local MenuHost = require(script.Parent.MenuHost)
local Popups = require(script.Parent.Popups)

local Purchase = {}
local prices: { [string]: number } = {}

-- Live price from Roblox (which may be regional); requested once per item.
function Purchase.price(key: string, pass: boolean?): string
	local id = Shop.id(key)
	if id == 0 then
		return "Coming soon"
	end
	if prices[key] == nil then
		prices[key] = -1
		task.spawn(function()
			local ok, info = pcall(function(): any
				return MarketplaceService:GetProductInfoAsync(id, if pass then Enum.InfoType.GamePass else Enum.InfoType.Product)
			end)
			local robux = if ok and info then tonumber((info :: any).PriceInRobux) else nil
			if ok and info and (info :: any).IsForSale == false then
				prices[key] = -2
				MenuHost.refresh()
			elseif robux then
				prices[key] = robux
				MenuHost.refresh()
			elseif not ok then
				prices[key] = nil -- ask again the next time the shop is drawn
			end
		end)
	end
	local known = prices[key]
	if known == -2 then
		return "Not on sale"
	end
	return if known and known >= 0 then Util.comma(known) .. " Robux" else "View price"
end

-- Asks the server to open Roblox's own purchase window.
function Purchase.prompt(key: string, pass: boolean?)
	task.spawn(function()
		local ok, message = Net.call(if pass then "PromptPass" else "PromptProduct", key)
		if not ok then
			Popups.result(false, message)
		end
	end)
end

return Purchase
