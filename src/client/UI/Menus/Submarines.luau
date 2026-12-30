--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Stats = require(Abyssal.Logic.Stats)
local SubmarineBuilder = require(Abyssal.Build.SubmarineBuilder)
local Submarines = require(Abyssal.Config.Submarines)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local function model(id: string): () -> Model
	return function()
		local skins = ClientState.profile.cosmetics.equipped
		return SubmarineBuilder.build(id, skins.subSkin, skins.subTheme)
	end
end

return {
	title = "Submarine Dealership",
	subtitle = "Launch your craft here, or from open water",
	watch = { "credits", "subs", "activeSub", "upgrades", "cosmetics" },
	build = function(body: Frame, theme: Theme.Theme)
		return Catalog.new(body, theme, {
			tabs = { { id = "all", label = "Submarines" } },
			cardSize = UDim2.fromOffset(200, 176),
			items = function()
				local profile = ClientState.profile
				local list: { Catalog.Item } = {}
				for _, sub in Submarines.List do
					local owned = profile.subs[sub.id] == true
					table.insert(list, {
						id = sub.id,
						title = sub.name,
						caption = if owned then (if profile.activeSub == sub.id then "Active" else "Owned") else Util.comma(sub.price) .. " Cr",
						captionColor = if owned then Theme.Good elseif profile.credits >= sub.price then Theme.Credits else theme.muted,
						badge = Util.comma(sub.stats.depth) .. " m",
						preview = model(sub.id),
					})
				end
				return list
			end,
			header = function()
				return "Submarines protect you from pressure and refill your oxygen."
			end,
			detail = function(id)
				local profile = ClientState.profile
				local sub = Submarines.ById[id]
				local owned = profile.subs[id] == true
				local actions = {}
				local note = nil
				if owned then
					table.insert(actions, { text = "Launch", onClick = function()
						Shared.request("SpawnSubmarine", id)
						MenuHost.close()
					end })
					table.insert(actions, { text = "Upgrade", style = "quiet", onClick = function()
						MenuHost.open("Upgrades", { tab = "sub", item = id })
					end })
					if ClientState.attribute("SubActive", nil) then
						table.insert(actions, { text = "Store active submarine", style = "quiet", onClick = function()
							Shared.request("StoreSubmarine")
						end })
					end
				else
					note = Shared.blocked(sub)
					table.insert(actions, { text = "Buy for " .. Util.comma(sub.price) .. " Credits", disabled = note ~= nil, onClick = function()
						Shared.request("BuySubmarine", id)
					end })
				end
				return {
					title = sub.name,
					subtitle = "Class " .. sub.tier,
					text = sub.desc,
					preview = model(id),
					stats = Shared.subRows(Stats.item(profile, id)),
					perks = sub.perks,
					note = note,
					actions = actions,
				}
			end,
		})
	end,
}
