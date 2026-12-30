--!strict
-- Cosmetics owned, earnable and sold for Credits. Robux-only items link to the separate Robux shop.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Cosmetics = require(Abyssal.Config.Cosmetics)
local Ranks = require(Abyssal.Config.Ranks)
local Stats = require(Abyssal.Logic.Stats)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local CosmeticPreview = require(script.Parent.Parent.CosmeticPreview)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local tabs = {}
for _, slot in Cosmetics.Slots do
	table.insert(tabs, { id = slot.id, label = slot.name })
end

local function caption(cosmetic: any): (string, Color3?)
	local profile = ClientState.profile
	if profile.cosmetics.equipped[cosmetic.slot] == cosmetic.id then
		return "Equipped", Theme.Good
	elseif Stats.ownsCosmetic(profile, cosmetic.id) then
		return "Owned", Theme.Good
	end
	local source = cosmetic.source
	if source.credits then
		return Util.comma(source.credits) .. " Cr", Theme.Credits
	elseif source.rank then
		return Ranks[source.rank].name, nil
	elseif source.pass or source.product then
		return "Robux shop", Color3.fromHex("C9A6FF")
	end
	return "Earned in game", nil
end

return {
	title = "Wardrobe",
	subtitle = "Cosmetics never change your statistics",
	watch = { "cosmetics", "credits", "passes" },
	build = function(body: Frame, theme: Theme.Theme)
		return Catalog.new(body, theme, {
			tabs = tabs,
			items = function(tab)
				local list: { Catalog.Item } = {}
				for _, cosmetic in Cosmetics.List do
					if cosmetic.slot == tab then
						local text, color = caption(cosmetic)
						table.insert(list, { id = cosmetic.id, title = cosmetic.name, caption = text, captionColor = color, preview = CosmeticPreview.model(cosmetic), angle = CosmeticPreview.angle(cosmetic) })
					end
				end
				return list
			end,
			detail = function(id)
				local profile = ClientState.profile
				local cosmetic = Cosmetics.ById[id]
				local source = cosmetic.source
				local owned = Stats.ownsCosmetic(profile, id)
				local equipped = profile.cosmetics.equipped[cosmetic.slot] == id
				local action, note = nil, nil
				if owned and cosmetic.slot == "emote" then
					action = { text = "Play emote", onClick = function()
						MenuHost.close()
						Shared.request("Emote", id)
					end }
				elseif owned then
					action = { text = if equipped then "Take off" else "Equip", style = if equipped then "quiet" else "primary", onClick = function()
						Shared.request("EquipCosmetic", cosmetic.slot, if equipped then "" else id)
					end }
				elseif source.credits then
					local ranked = Stats.rank(profile.xp) >= (source.rank or 1)
					note = if ranked then nil else "Requires rank: " .. Ranks[source.rank].name
					action = { text = "Buy for " .. Util.comma(source.credits) .. " Credits", disabled = not ranked or profile.credits < source.credits, onClick = function()
						Shared.request("BuyCosmetic", id)
					end }
				elseif source.pass or source.product then
					action = { text = "View in Robux shop", style = "gold", onClick = function()
						MenuHost.open("Robux", if source.pass then "passes" else "cosmetics")
					end }
				else
					note = if source.rank then "Unlocked at rank: " .. Ranks[source.rank].name else "Unlocked by " .. source.reward
				end
				return { title = cosmetic.name, subtitle = (caption(cosmetic)), text = cosmetic.desc, preview = CosmeticPreview.model(cosmetic), angle = CosmeticPreview.angle(cosmetic), note = note, actions = if action then { action } else nil }
			end,
		})
	end,
}
