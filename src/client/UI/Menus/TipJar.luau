--!strict
-- Voluntary tips to the developer. Kept apart from the Robux shop because nothing is being sold.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local TipJarBuilder = require(Abyssal.Build.TipJarBuilder)
local Monetization = require(Abyssal.Config.Monetization)
local Shop = require(Abyssal.Logic.Shop)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local Purchase = require(script.Parent.Parent.Purchase)
local Theme = require(script.Parent.Parent.Theme)

return {
	title = "Tip Jar",
	subtitle = "Enjoying ABYSSAL? A tip supports its development. It is never needed to play",
	premium = true,
	watch = { "tips" },
	build = function(body: Frame, theme: Theme.Theme)
		return Catalog.new(body, theme, {
			tabs = { { id = "tips", label = "Tips" } },
			cardSize = UDim2.fromOffset(308, 226),
			header = function()
				local tips = ClientState.profile.tips
				return if tips.count == 0 then "Any tip gives you the Patron title. Nothing else changes." else "You have tipped " .. Util.comma(tips.robux) .. " Robux. Thank you!"
			end,
			items = function()
				local list: { Catalog.Item } = {}
				for index, tip in Monetization.Tips do
					table.insert(list, { id = tip.key, title = tip.name, caption = Purchase.price(tip.key), captionColor = theme.accent, preview = function()
						return TipJarBuilder.build(index)
					end })
				end
				return list
			end,
			detail = function(id)
				for index, tip in Monetization.Tips do
					if tip.key == id then
						return {
							title = tip.name, subtitle = "Thank-you, no gameplay advantage", text = tip.desc, preview = function()
								return TipJarBuilder.build(index)
							end,
							perks = { "Patron title, with your first tip", "A thank-you to you in front of the whole server" },
							stats = { { "Your tips so far", Util.comma(ClientState.profile.tips.count) } },
							actions = { { text = Purchase.price(id), style = "gold", disabled = Shop.id(id) == 0, onClick = function()
								Purchase.prompt(id)
							end } },
						} :: Catalog.Detail
					end
				end
				return nil
			end,
		})
	end,
}
