--!strict
-- The only screen that sells anything for Robux. Its colours are used nowhere else in the game.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Cosmetics = require(Abyssal.Config.Cosmetics)
local Monetization = require(Abyssal.Config.Monetization)
local Shop = require(Abyssal.Logic.Shop)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local CosmeticPreview = require(script.Parent.Parent.CosmeticPreview)
local Purchase = require(script.Parent.Parent.Purchase)
local Theme = require(script.Parent.Parent.Theme)

local function find(list: { any }, key: string): any
	for _, entry in list do
		if entry.key == key then
			return entry
		end
	end
	return nil
end

return {
	title = "Robux Shop",
	subtitle = "Optional extras bought with Robux. No region, creature or tool requires a purchase",
	premium = true,
	watch = { "passes", "cosmetics" },
	build = function(body: Frame, theme: Theme.Theme, parameter: any)
		return Catalog.new(body, theme, {
			tabs = { { id = "passes", label = "Gamepasses" }, { id = "credits", label = "Credits" }, { id = "cosmetics", label = "Premium Cosmetics" } },
			cardSize = UDim2.fromOffset(228, 158),
			header = function(tab)
				return if tab == "passes" then "Permanent. Buy once." elseif tab == "credits" then "Delivered as soon as Roblox confirms the purchase." else "Permanent, and purely visual."
			end,
			items = function(tab)
				local profile = ClientState.profile
				local list: { Catalog.Item } = {}
				if tab == "passes" then
					for _, pass in Monetization.Passes do
						local owned = profile.passes[pass.key] == true
						table.insert(list, { id = pass.key, title = pass.name, caption = if owned then "Owned" else Purchase.price(pass.key, true), captionColor = if owned then Theme.Good else theme.accent, badge = "PASS", badgeColor = Color3.fromHex(pass.color), preview = CosmeticPreview.pass(pass.key) })
					end
				elseif tab == "credits" then
					for index, pack in Monetization.Credits do
						table.insert(list, { id = pack.key, title = Util.comma(pack.credits) .. " Credits", caption = Purchase.price(pack.key), captionColor = theme.accent, badge = pack.name, preview = CosmeticPreview.credits(index) })
					end
				else
					for _, cosmetic in Cosmetics.List do
						if cosmetic.source.product then
							local owned = profile.cosmetics.owned[cosmetic.id] == true
							table.insert(list, { id = cosmetic.id, title = cosmetic.name, caption = if owned then "Owned" else Purchase.price(cosmetic.id), captionColor = if owned then Theme.Good else theme.accent, preview = CosmeticPreview.model(cosmetic), angle = CosmeticPreview.angle(cosmetic) })
						end
					end
				end
				return list
			end,
			detail = function(id, tab)
				local profile = ClientState.profile
				if tab == "passes" then
					local pass = find(Monetization.Passes, id)
					local owned = profile.passes[id] == true
					return {
						title = pass.name, subtitle = "Gamepass, permanent", color = Color3.fromHex(pass.color), text = pass.desc, preview = CosmeticPreview.pass(id), perks = pass.perks,
						actions = { { text = if owned then "Owned" else Purchase.price(pass.key, true), style = "gold", disabled = owned or Shop.id(id) == 0, onClick = function()
							Purchase.prompt(id, true)
						end } },
					}
				elseif tab == "credits" then
					local pack = find(Monetization.Credits, id)
					local index = table.find(Monetization.Credits, pack) or 1
					return {
						title = Util.comma(pack.credits) .. " Credits", subtitle = pack.name, preview = CosmeticPreview.credits(index),
						text = "Adds " .. Util.comma(pack.credits) .. " Credits to your balance. Credits can also be earned by scanning, photographing, selling research and completing contracts.",
						stats = { { "Current balance", Util.comma(profile.credits) }, { "After purchase", Util.comma(profile.credits + pack.credits) } },
						actions = { { text = Purchase.price(pack.key), style = "gold", disabled = Shop.id(id) == 0, onClick = function()
							Purchase.prompt(id)
						end } },
					}
				end
				local cosmetic = Cosmetics.ById[id]
				local owned = profile.cosmetics.owned[id] == true
				return {
					title = cosmetic.name, subtitle = "Cosmetic only", text = cosmetic.desc, preview = CosmeticPreview.model(cosmetic), angle = CosmeticPreview.angle(cosmetic),
					actions = { { text = if owned then "Owned" else Purchase.price(id), style = "gold", disabled = owned or Shop.id(id) == 0, onClick = function()
						Purchase.prompt(id)
					end } },
				}
			end,
		}, parameter)
	end,
}
