--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local CreatureBuilder = require(Abyssal.Build.CreatureBuilder)
local Economy = require(Abyssal.Config.Economy)
local Rarity = require(Abyssal.Config.Rarity)
local Regions = require(Abyssal.Config.Regions)
local Species = require(Abyssal.Config.Species)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local Theme = require(script.Parent.Parent.Theme)

local tabs = {}
for _, region in Regions do
	table.insert(tabs, { id = region.id, label = region.name })
end

local function entryFor(id: string): any
	local entry = ClientState.profile.species[id]
	return entry and entry.scans > 0 and entry or nil
end

return {
	title = "Species Database",
	subtitle = "Everything you have documented",
	watch = { "species" },
	build = function(body: Frame, theme: Theme.Theme)
		local region = ClientState.attribute("Region", "coral")
		return Catalog.new(body, theme, {
			tabs = tabs,
			items = function(tab)
				local list: { Catalog.Item } = {}
				for _, species in Species.ByRegion[tab] do
					local known = entryFor(species.id) ~= nil
					local rarity = Rarity[species.rarity]
					table.insert(list, {
						id = species.id,
						title = if known then species.name else "Undiscovered",
						caption = rarity.name,
						badge = if known and entryFor(species.id).mastered then "Mastered" elseif known and entryFor(species.id).variant then "Prismatic" else nil,
						captionColor = Color3.fromHex(rarity.color),
						silhouette = not known,
						preview = function()
							return CreatureBuilder.build(species.id).model
						end,
					})
				end
				return list
			end,
			header = function(tab)
				local count, total = 0, 0
				for _, species in Species.ByRegion[tab] do
					total += 1
					count += if entryFor(species.id) then 1 else 0
				end
				return string.format("%d of %d registered here, %d of %d overall", count, total, ClientState.profile.stats.species, #Species.List)
			end,
			detail = function(id)
				local species = Species.ById[id]
				local rarity = Rarity[species.rarity]
				local entry = entryFor(id)
				local model = function()
					return CreatureBuilder.build(id).model
				end
				local depth = string.format("%s to %s m", Util.comma(species.depth[1]), Util.comma(species.depth[2]))
				if not entry then
					return {
						title = "Undiscovered species",
						subtitle = rarity.name,
						color = Color3.fromHex(rarity.color),
						text = "Scan this animal to register it. The first scan pays a large discovery bonus.",
						preview = model,
						silhouette = true,
						stats = { { "Habitat", species.habitat }, { "Preferred depth", depth }, { "First discovery", Util.comma(species.discoveryValue) .. " Cr" } },
					}
				end
				return {
					title = species.name,
					subtitle = species.latin .. "  /  " .. rarity.name,
					color = Color3.fromHex(rarity.color),
					text = species.desc,
					preview = model,
					stats = {
						{ "Habitat", species.habitat },
						{ "Preferred depth", depth },
						{ "Length", string.format("%.1f m", species.size) },
						{ "Research value", Util.comma(species.researchValue) .. " Cr" },
						{ "Photograph value", Util.comma(species.photoValue) .. " Cr" },
						{ "Discovery value", Util.comma(species.discoveryValue) .. " Cr" },
						{ "Times scanned", entry.scans },
						{ "Best scan", string.format("%d%%", entry.best * 100) },
						{ "Mastery", if entry.mastered then "Complete" else string.format("%d / %d scans", entry.scans, Economy.MasteryScans[species.rarity]), if entry.mastered then Theme.Good else nil },
						{ "Prismatic variant", if entry.variant then "Documented" else "Not seen yet", if entry.variant then Color3.fromHex("FFB3F5") else nil },
						{ "Best photograph", if entry.bestPhoto > 0 then string.format("%d%%", entry.bestPhoto * 100) else "None yet" },
					},
					perks = { species.spawnText },
				}
			end,
		}, region)
	end,
}
