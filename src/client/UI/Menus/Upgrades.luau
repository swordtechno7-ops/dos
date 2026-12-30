--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Economy = require(Abyssal.Config.Economy)
local Equipment = require(Abyssal.Config.Equipment)
local ItemBuilder = require(Abyssal.Build.ItemBuilder)
local Stats = require(Abyssal.Logic.Stats)
local SubmarineBuilder = require(Abyssal.Build.SubmarineBuilder)
local Submarines = require(Abyssal.Config.Submarines)
local Upgrades = require(Abyssal.Config.Upgrades)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local function preview(id: string): () -> Model
	return function()
		return if Equipment.ById[id] then ItemBuilder.build(id) else SubmarineBuilder.build(id)
	end
end

local function progress(id: string): (number, number)
	local _, tracks = Stats.lookup(id)
	local have, total = 0, 0
	for _, track in tracks do
		have += Stats.level(ClientState.profile, id, track)
		total += Upgrades.Tracks[track].levels
	end
	return have, total
end

return {
	title = "Upgrade Station",
	subtitle = "Improve the gear you already own",
	watch = { "credits", "upgrades", "owned", "subs", "storageLevel" },
	build = function(body: Frame, theme: Theme.Theme, parameter: any)
		return Catalog.new(body, theme, {
			tabs = {
				{ id = "scanner", label = "Scanners" },
				{ id = "camera", label = "Cameras" },
				{ id = "suit", label = "Diving Suits" },
				{ id = "light", label = "Flashlights" },
				{ id = "tool", label = "Tools" },
				{ id = "sub", label = "Submarines" },
				{ id = "storage", label = "Storage" },
			},
			empty = "You do not own anything here that can be upgraded yet.",
			items = function(tab)
				local profile = ClientState.profile
				local list: { Catalog.Item } = {}
				if tab == "storage" then
					table.insert(list, { id = "storage", title = "Specimen Storage", caption = Stats.capacity(profile) .. " units", badge = profile.storageLevel .. "/" .. Economy.StorageMaxLevel })
					return list
				end
				local source: { any } = if tab == "sub" then Submarines.List else Equipment.List
				for _, item in source do
					local owned = if tab == "sub" then profile.subs[item.id] else (item.category == tab and profile.owned[item.id])
					local have, total = progress(item.id)
					if owned and total > 0 then
						table.insert(list, { id = item.id, title = item.name, caption = have .. " of " .. total .. " levels", captionColor = if have == total then Theme.Good else theme.muted, preview = preview(item.id), angle = if tab == "sub" then nil else Vector3.new(-0.7, 0.4, -1) })
					end
				end
				return list
			end,
			detail = function(id)
				local profile = ClientState.profile
				local here = Shared.station() ~= nil
				local note = if here then nil else "Visit a research station to upgrade"
				if id == "storage" then
					local maxed = profile.storageLevel >= Economy.StorageMaxLevel
					local cost = Stats.storageCost(profile.storageLevel)
					return {
						title = "Specimen Storage",
						subtitle = "Holds samples and minerals",
						text = "Scans and photographs are digital and never take up space. Tissue samples and minerals do.",
						stats = {
							{ "Current capacity", Stats.capacity(profile) .. " units" },
							{ "In use", Stats.load(profile) .. " units" },
							{ "Next level", if maxed then "Maximum" else "+" .. Economy.StoragePerLevel .. " units" },
						},
						note = note,
						actions = { { text = if maxed then "Maximum level" else "Expand for " .. Util.comma(cost) .. " Credits", disabled = maxed or not here or profile.credits < cost, onClick = function()
							Shared.request("BuyStorage")
						end } },
					}
				end
				local item, tracks = Stats.lookup(id)
				local rows = {}
				for _, trackId in tracks do
					local track = Upgrades.Tracks[trackId]
					local level = Stats.level(profile, id, trackId)
					local base = item.stats[track.stat]
					local now = Stats.applyTrack(trackId, base, level)
					local maxed = level >= track.levels
					local cost = Stats.upgradeCost(id, trackId, level)
					table.insert(rows, {
						title = track.name,
						caption = Shared.formatTrack(track, now) .. (if maxed then "" else "  >  " .. Shared.formatTrack(track, Stats.applyTrack(trackId, base, level + 1))),
						level = level,
						levels = track.levels,
						button = if maxed then "MAX" else Util.comma(cost),
						disabled = maxed or not here or profile.credits < cost,
						onClick = function()
							Shared.request("BuyUpgrade", id, trackId)
						end,
					})
				end
				return { title = item.name, subtitle = "Prices are in Credits", rows = rows, note = note }
			end,
		}, parameter and parameter.tab, parameter and parameter.item)
	end,
}
