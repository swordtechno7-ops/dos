--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Equipment = require(Abyssal.Config.Equipment)
local ItemBuilder = require(Abyssal.Build.ItemBuilder)
local Regions = require(Abyssal.Config.Regions)
local Species = require(Abyssal.Config.Species)
local Stats = require(Abyssal.Logic.Stats)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local tabs = {}
for _, category in Equipment.Categories do
	table.insert(tabs, { id = category.id, label = category.name })
end
table.insert(tabs, { id = "calibration", label = "Region Access" })

local function registered(regionId: string): number
	local count = 0
	for _, species in Species.ByRegion[regionId] do
		local entry = ClientState.profile.species[species.id]
		if entry and entry.scans > 0 then
			count += 1
		end
	end
	return count
end

local function itemDetail(id: string): Catalog.Detail
	local profile = ClientState.profile
	local item = Equipment.ById[id]
	local owned = profile.owned[id] == true
	local isTool = item.category == "tool"
	local equipped = if isTool then Stats.hasTool(profile, id) else profile.equipped[item.category] == id
	local compare = if isTool or equipped then nil else Stats.item(profile, profile.equipped[item.category])
	local actions = {}
	local note = nil
	if owned then
		table.insert(actions, {
			text = if equipped then "Equipped" else "Equip",
			disabled = equipped,
			onClick = function()
				if isTool then
					local slot = table.find(profile.equipped.tools, "") or 1
					Shared.request("EquipTool", id, slot)
				else
					Shared.request("Equip", id)
				end
			end,
		})
	else
		note = Shared.blocked(item)
		table.insert(actions, {
			text = "Buy for " .. Util.comma(item.price) .. " Credits",
			disabled = note ~= nil,
			onClick = function()
				Shared.request("BuyEquipment", id)
			end,
		})
	end
	return {
		title = item.name,
		subtitle = "Tier " .. item.tier .. (if compare then "  /  compared with your current gear" else ""),
		text = item.desc,
		preview = function()
			return ItemBuilder.build(id)
		end,
		angle = Vector3.new(-0.7, 0.4, -1),
		stats = Shared.statRows(Stats.item(profile, id), compare, item.category),
		perks = item.perks,
		note = note,
		actions = actions,
	}
end

local function regionDetail(id: string): Catalog.Detail
	local profile = ClientState.profile
	for index, region in Regions do
		if region.id == id then
			local calibration = region.calibration
			if not calibration then
				return { title = region.name, subtitle = "Open to everyone", text = region.blurb }
			end
			local previous = Regions[index - 1]
			local unlocked = profile.regions[id] == true
			local station = Shared.station()
			local note = nil
			if not unlocked then
				if not profile.regions[previous.id] then
					note = "Unlock the " .. previous.name .. " first"
				elseif not station then
					note = "Visit a research station to buy"
				elseif profile.credits < calibration.cost then
					note = "Not enough Credits"
				end
			end
			return {
				title = region.name,
				subtitle = if unlocked then "Calibrated" else "Not calibrated",
				color = if unlocked then Theme.Good else Theme.Bad,
				text = region.blurb .. "\n\nRegister species in the " .. previous.name .. " to unlock this region for free, or pay for a calibration.",
				stats = {
					{ "Registered in " .. previous.name, math.min(registered(previous.id), 30) .. " / " .. calibration.species },
					{ "Depth", string.format("%s to %s m", Util.comma(region.top), Util.comma(region.floor)) },
					{ "Recommended", region.recommended },
				},
				note = note,
				actions = if unlocked then nil else {
					{ text = "Calibrate for " .. Util.comma(calibration.cost) .. " Credits", disabled = note ~= nil, onClick = function()
						Shared.request("BuyCalibration", id)
					end },
				},
			}
		end
	end
	return { title = "Unknown" }
end

return {
	title = "Equipment Shop",
	subtitle = "Gear, tools and region calibration",
	watch = { "credits", "owned", "equipped", "upgrades", "regions" },
	build = function(body: Frame, theme: Theme.Theme, parameter: any)
		return Catalog.new(body, theme, {
			tabs = tabs,
			items = function(tab)
				local profile = ClientState.profile
				local list: { Catalog.Item } = {}
				if tab == "calibration" then
					for _, region in Regions do
						local unlocked = profile.regions[region.id] == true
						table.insert(list, {
							id = region.id,
							title = region.name,
							caption = if unlocked then "Calibrated" else Util.comma((region.calibration :: any).cost) .. " Cr",
							captionColor = if unlocked then Theme.Good else Theme.Credits,
							badge = Util.comma(region.floor) .. " m",
							badgeColor = Color3.fromHex(region.accent),
						})
					end
					return list
				end
				for _, item in Equipment.List do
					if item.category == tab then
						local owned = profile.owned[item.id] == true
						table.insert(list, {
							id = item.id,
							title = item.name,
							caption = if owned then "Owned" else Util.comma(item.price) .. " Cr",
							captionColor = if owned then Theme.Good elseif profile.credits >= item.price then Theme.Credits else theme.muted,
							badge = "T" .. item.tier,
							preview = function()
								return ItemBuilder.build(item.id)
							end,
							angle = Vector3.new(-0.7, 0.4, -1),
						})
					end
				end
				return list
			end,
			detail = function(id, tab)
				return if tab == "calibration" then regionDetail(id) else itemDetail(id)
			end,
			header = function(tab)
				local stationId, tier = Shared.station()
				if tab == "calibration" then
					return "Explore to unlock regions for free, or buy a calibration."
				end
				return if stationId then "Tier " .. tier .. " station. Deeper stations stock better equipment." else "Browsing remotely. Visit a station to buy."
			end,
		}, parameter)
	end,
}
