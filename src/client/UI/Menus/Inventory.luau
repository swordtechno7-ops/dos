--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local CreatureBuilder = require(Abyssal.Build.CreatureBuilder)
local Economy = require(Abyssal.Config.Economy)
local Equipment = require(Abyssal.Config.Equipment)
local ItemBuilder = require(Abyssal.Build.ItemBuilder)
local Make = require(Abyssal.Build.Make)
local Minerals = require(Abyssal.Config.Minerals)
local PropBuilder = require(Abyssal.Build.PropBuilder)
local Rarity = require(Abyssal.Config.Rarity)
local Relics = require(Abyssal.Config.Relics)
local Species = require(Abyssal.Config.Species)
local Stats = require(Abyssal.Logic.Stats)
local Upgrades = require(Abyssal.Config.Upgrades)
local Util = require(Abyssal.Util)
local Valuation = require(Abyssal.Logic.Valuation)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Catalog = require(script.Parent.Parent.Catalog)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local GEAR = { scanner = true, camera = true, suit = true, light = true, tool = true } :: { [string]: boolean }

local function mineralModel(id: string): () -> Model
	return function()
		local mineral = Minerals.ById[id]
		local model = Instance.new("Model")
		PropBuilder.crystalMineral(CFrame.new(), Make.color(mineral.color), mineral.precious, Random.new(#id), model)
		return model
	end
end

local function relicModel(relic: any): () -> Model
	return function()
		local model = Instance.new("Model")
		Make.part({ size = Vector3.new(1.6, 1.6, 1.6), cf = CFrame.Angles(0.6, 0.7, 0), color = Make.color(relic.color), material = Enum.Material.Metal, parent = model })
		return model
	end
end

local function gearDetail(id: string): Catalog.Detail
	local profile = ClientState.profile
	local item = Equipment.ById[id]
	local actions = {}
	if item.category == "tool" then
		local current = table.find(profile.equipped.tools, id)
		for slot = 1, Economy.ToolSlots do
			local occupant = profile.equipped.tools[slot]
			table.insert(actions, {
				text = if current == slot then "Remove from slot " .. slot else "Slot " .. slot .. ": " .. (if occupant == "" then "empty" else Equipment.ById[occupant].name),
				style = if current == slot then "primary" else "quiet",
				onClick = function()
					Shared.request("EquipTool", if current == slot then "" else id, slot)
				end,
			})
		end
	else
		local equipped = profile.equipped[item.category] == id
		table.insert(actions, { text = if equipped then "Equipped" else "Equip", disabled = equipped, onClick = function()
			Shared.request("Equip", id)
		end })
	end
	if #item.upgrades > 0 then
		table.insert(actions, { text = "Upgrade", style = "quiet", onClick = function()
			MenuHost.open("Upgrades", { tab = item.category, item = id })
		end })
	end
	return {
		title = item.name,
		subtitle = "Tier " .. item.tier,
		text = item.desc,
		preview = function()
			return ItemBuilder.build(id)
		end,
		angle = Vector3.new(-0.7, 0.4, -1),
		stats = Shared.statRows(Stats.item(profile, id), nil, item.category),
		perks = item.perks,
		actions = actions,
	}
end

return {
	title = "Inventory",
	subtitle = "Equipment, specimens and saved loadouts",
	watch = { "owned", "equipped", "cargo", "upgrades", "relics", "loadouts", "storageLevel" },
	build = function(body: Frame, theme: Theme.Theme, parameter: any)
		return Catalog.new(body, theme, {
			tabs = {
				{ id = "scanner", label = "Scanners" },
				{ id = "camera", label = "Cameras" },
				{ id = "suit", label = "Diving Suits" },
				{ id = "light", label = "Flashlights" },
				{ id = "tool", label = "Exploration Tools" },
				{ id = "specimen", label = "Specimens" },
				{ id = "mineral", label = "Geology" },
				{ id = "relic", label = "Collectibles" },
				{ id = "upgrades", label = "Upgrades" },
				{ id = "loadout", label = "Loadouts" },
			},
			header = function(tab)
				local profile = ClientState.profile
				if tab == "specimen" or tab == "mineral" then
					return string.format("Hold: %d of %d units used", Stats.load(profile), Stats.capacity(profile))
				elseif tab == "relic" then
					return string.format("%d of %d relics recovered", profile.stats.relics, #Relics.List)
				end
				return ""
			end,
			items = function(tab)
				local profile = ClientState.profile
				local list: { Catalog.Item } = {}
				if GEAR[tab] then
					for _, item in Equipment.List do
						if item.category == tab and profile.owned[item.id] then
							local equipped = if tab == "tool" then Stats.hasTool(profile, item.id) else profile.equipped[tab] == item.id
							table.insert(list, { id = item.id, title = item.name, caption = if equipped then "Equipped" else "Tier " .. item.tier, captionColor = if equipped then Theme.Good else nil, preview = function()
								return ItemBuilder.build(item.id)
							end, angle = Vector3.new(-0.7, 0.4, -1) })
						end
					end
				elseif tab == "specimen" or tab == "mineral" then
					for key, stack in profile.cargo do
						if tab == "mineral" and stack.kind == "mineral" then
							table.insert(list, { id = key, title = Minerals.ById[stack.id].name, caption = "x" .. stack.n, preview = mineralModel(stack.id) })
						elseif tab == "specimen" and stack.kind == "sample" then
							local species = Species.ById[stack.id]
							table.insert(list, { id = key, title = species.name, caption = "x" .. stack.n .. "  " .. Rarity[species.rarity].name, captionColor = Color3.fromHex(Rarity[species.rarity].color), preview = function()
								return CreatureBuilder.build(species.id).model
							end })
						end
					end
					table.sort(list, function(a: Catalog.Item, b: Catalog.Item): boolean
						return a.title < b.title
					end)
				elseif tab == "relic" then
					for _, relic in Relics.List do
						local found = profile.relics[relic.id] ~= nil
						table.insert(list, { id = relic.id, title = if found then relic.name else "Unknown relic", caption = relic.set, captionColor = if found then Color3.fromHex(relic.color) else nil, silhouette = not found, preview = relicModel(relic) })
					end
				elseif tab == "upgrades" then
					for itemId, levels in profile.upgrades do
						local item = Stats.lookup(itemId)
						local total = 0
						for _, level in levels do
							total += level
						end
						table.insert(list, { id = itemId, title = item.name, caption = total .. " levels installed" })
					end
				else
					for slot = 1, Economy.PassLoadouts do
						local loadout = profile.loadouts["slot" .. slot]
						local open = slot <= Stats.maxLoadouts(profile)
						table.insert(list, { id = "slot" .. slot, title = if loadout then loadout.name else "Loadout " .. slot, caption = if not open then "Locked" elseif loadout then "Saved" else "Empty", captionColor = if loadout and open then Theme.Good else nil })
					end
				end
				return list
			end,
			detail = function(id, tab)
				local profile = ClientState.profile
				if GEAR[tab] then
					return if Equipment.ById[id] and profile.owned[id] then gearDetail(id) else nil
				elseif tab == "specimen" or tab == "mineral" then
					local stack = profile.cargo[id]
					if not stack then
						return nil
					end
					local mineral, species = Minerals.ById[stack.id], Species.ById[stack.id]
					local quality = stack.q / stack.n
					return {
						title = if mineral then mineral.name else species.name,
						subtitle = Valuation.KindNames[stack.kind],
						text = if mineral then mineral.desc else species.desc,
						preview = if mineral then mineralModel(stack.id) else function(): Model
							return CreatureBuilder.build(stack.id).model
						end,
						stats = {
							{ "Quantity", stack.n },
							{ "Average quality", string.format("%d%%", quality * 100) },
							{ "Base value each", Util.comma(Valuation.unit(stack.kind, stack.id, quality)) .. " Cr" },
						},
						actions = {
							{ text = "Open research exchange", onClick = function()
								MenuHost.open("Sell")
							end },
							{ text = if stack.lock then "Include in Sell All" else "Keep out of Sell All", style = "quiet", onClick = function()
								Shared.request("SetFavourite", id, not stack.lock)
							end },
						},
					}
				elseif tab == "relic" then
					local relic = Relics.ById[id]
					local found = profile.relics[id] ~= nil
					return {
						title = if found then relic.name else "Unknown relic",
						subtitle = "Set: " .. relic.set,
						text = if found then relic.desc else "Still out there. Sonar can detect relics.",
						preview = relicModel(relic),
						silhouette = not found,
					}
				elseif tab == "upgrades" then
					local item, tracks = Stats.lookup(id)
					local rows = {}
					for _, trackId in tracks do
						local track = Upgrades.Tracks[trackId]
						local level = Stats.level(profile, id, trackId)
						table.insert(rows, { track.name, "Level " .. level .. " / " .. track.levels })
					end
					return { title = item.name, subtitle = "Installed upgrades", stats = rows, actions = { { text = "Open upgrade station", onClick = function()
						MenuHost.open("Upgrades", { tab = item.category or "sub", item = id })
					end } } }
				end
				local slot = tonumber(id:match("%d+")) :: number
				local loadout = profile.loadouts[id]
				if slot > Stats.maxLoadouts(profile) then
					return { title = "Loadout " .. slot, subtitle = "Locked", text = "The Extra Equipment Loadouts pass opens five saved loadouts.", actions = { { text = "View pass", style = "gold", onClick = function()
						MenuHost.open("Robux", "passes")
					end } } }
				end
				local rows = {}
				if loadout then
					for _, category in { "scanner", "camera", "suit", "light" } do
						table.insert(rows, { category:sub(1, 1):upper() .. category:sub(2), Equipment.ById[loadout.equipped[category]].name })
					end
					for index, tool in loadout.equipped.tools do
						table.insert(rows, { "Tool " .. index, if tool == "" then "Empty" else Equipment.ById[tool].name })
					end
				end
				return {
					title = if loadout then loadout.name else "Loadout " .. slot,
					subtitle = if loadout then "Saved configuration" else "Empty",
					text = "Saves everything you have equipped right now, including tool slots.",
					stats = rows,
					actions = {
						{ text = "Equip loadout", disabled = loadout == nil, onClick = function()
							Shared.request("ApplyLoadout", slot)
						end },
						{ text = "Save current equipment here", style = "quiet", onClick = function()
							Shared.request("SaveLoadout", slot, "Loadout " .. slot)
						end },
					},
				}
			end,
		}, parameter)
	end,
}
