--!strict
-- Research exchange: one row per stack, priced by the same code the server uses.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Minerals = require(Abyssal.Config.Minerals)
local Net = require(Abyssal.Net)
local Rarity = require(Abyssal.Config.Rarity)
local Species = require(Abyssal.Config.Species)
local Stats = require(Abyssal.Logic.Stats)
local Util = require(Abyssal.Util)
local Valuation = require(Abyssal.Logic.Valuation)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Sound = require(script.Parent.Parent.Parent.Controllers.Sound)
local Kit = require(script.Parent.Parent.Kit)
local Popups = require(script.Parent.Parent.Popups)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local FILTERS = { { "all", "Everything" }, { "scan", "Research data" }, { "photo", "Photographs" }, { "sample", "Tissue samples" }, { "mineral", "Minerals" } }
local COLUMNS: { { any } } = { { "Item", 0, 0.27 }, { "Rarity", 0.27, 0.11 }, { "Type", 0.38, 0.13 }, { "Qty", 0.51, 0.06 }, { "Quality", 0.57, 0.08 }, { "Each", 0.65, 0.08 }, { "Total", 0.73, 0.09 } }

local function sell(name: string, ...: any)
	local arguments = table.pack(...)
	task.spawn(function()
		local ok, result = Net.call(name, table.unpack(arguments, 1, arguments.n))
		if ok then
			Popups.toast(string.format("Sold %d for %s Credits", result.count, Util.comma(result.credits)), Theme.Credits)
			Sound.play("sell")
		else
			Popups.result(false, result)
		end
	end)
end

return {
	title = "Research Exchange",
	subtitle = "Data and photographs are worth more than samples, and leave the animal alone",
	watch = { "cargo", "species" },
	build = function(body: Frame, theme: Theme.Theme)
		local filter = "all"
		local tabs = Kit.frame({ Size = UDim2.new(1, 0, 0, 36), Parent = body }, { Kit.list(8, true) })
		local head = Kit.frame({ Position = UDim2.fromOffset(0, 46), Size = UDim2.new(1, -8, 0, 24), Parent = body })
		for _, column in COLUMNS do
			Kit.text(column[1], 12, theme.muted, { Font = Theme.Medium, Position = UDim2.new(column[2], 10, 0, 0), Size = UDim2.new(column[3], -8, 1, 0), Parent = head })
		end
		local scroll = Kit.scroll({ Position = UDim2.fromOffset(0, 74), Size = UDim2.new(1, 0, 1, -146), Parent = body }, { Kit.list(6) })
		local footer = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.new(1, 0, 0, 62), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) })
		local buttons: { [string]: TextButton } = {}
		local self = {}

		local function market(): (number, string, boolean)
			local stationId, tier = Shared.station()
			if stationId then
				return Valuation.placeMultiplier(tier), string.format("Tier %d station: +%d%% on every sale", tier, (Valuation.placeMultiplier(tier) - 1) * 100), true
			end
			return Valuation.placeMultiplier(nil), "Away from a station. A portable or on-board terminal takes a 15% fee.", ClientState.attribute("InSub", "") == "sub_expedition" or ClientState.hasTool("tool_station")
		end

		function self.refresh()
			local profile = ClientState.profile
			local multiplier, place, open = market()
			for _, child in scroll:GetChildren() do
				if child:IsA("GuiObject") then
					child:Destroy()
				end
			end
			footer:ClearAllChildren()
			Kit.corner(10).Parent = footer
			for id, button in buttons do
				button.BackgroundColor3 = if id == filter then theme.raised else theme.surface
				button.TextColor3 = if id == filter then theme.accent else theme.text
			end

			local rows: { any } = {}
			for key, stack in profile.cargo do
				if filter == "all" or stack.kind == filter then
					local species = Species.ById[stack.id]
					local record = profile.species[stack.id]
					local total = Valuation.stack(stack, stack.n, if record then record.sold else 0, multiplier)
					table.insert(rows, { key = key, stack = stack, species = species, total = total, scanned = record ~= nil and record.scans > 0 })
				end
			end
			table.sort(rows, function(a: any, b: any): boolean
				return a.total > b.total
			end)
			local sum, units = 0, 0
			for index, row in rows do
				local stack, species = row.stack, row.species
				local rarity = species and Rarity[species.rarity]
				local frame = Kit.frame({ Size = UDim2.new(1, -8, 0, 44), BackgroundColor3 = theme.surface, LayoutOrder = index, Parent = scroll }, { Kit.corner(8) })
				local name = if not species then Minerals.ById[stack.id].name elseif row.scanned then species.name else "Unidentified species"
				local cells = {
					name, if rarity then rarity.name else "Mineral", Valuation.KindNames[stack.kind], tostring(stack.n),
					if stack.kind == "mineral" then "-" else string.format("%d%%", stack.q / stack.n * 100),
					Util.comma(row.total / stack.n), Util.comma(row.total),
				}
				for column, value in cells do
					local spec = COLUMNS[column]
					Kit.text(value, 14, if column == 7 then Theme.Credits elseif column == 2 and rarity then Color3.fromHex(rarity.color) else theme.text, {
						Font = if column == 1 or column == 7 then Theme.Medium else Theme.Body,
						Position = UDim2.new(spec[2], 10, 0, 0), Size = UDim2.new(spec[3], -8, 1, 0), Parent = frame,
					})
				end
				local function small(text: string, x: number, width: number, style: string, enabled: boolean, onClick: () -> ())
					local button = Kit.button(theme, text, style, onClick, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, x, 0.5, 0), Size = UDim2.fromOffset(width, 32), TextSize = 13, Parent = frame })
					if not enabled then
						Kit.disable(button, theme)
						button.BackgroundColor3 = theme.back
					end
				end
				small("All", -6, 48, "primary", open, function()
					sell("SellStack", row.key, stack.n)
				end)
				small("Sell 1", -58, 58, "quiet", open, function()
					sell("SellStack", row.key, 1)
				end)
				small(if stack.lock then "Kept" else "Keep", -120, 50, if stack.lock then "gold" else "quiet", true, function()
					Shared.request("SetFavourite", row.key, not stack.lock)
				end)
				if not stack.lock then
					sum += row.total
					units += stack.n
				end
			end
			if #rows == 0 then
				Kit.text("Nothing to sell yet. Scan or photograph creatures, then come back.", 15, theme.muted, { Size = UDim2.new(1, 0, 0, 60), TextXAlignment = Enum.TextXAlignment.Center, Parent = scroll })
			end
			Kit.text(string.format("%s Credits for %d items", Util.comma(sum), units), 18, Theme.Credits, { Font = Theme.Bold, Position = UDim2.fromOffset(16, 8), Size = UDim2.new(0.6, 0, 0, 24), Parent = footer })
			Kit.text(string.format("%s    Hold %d/%d", place, Stats.load(profile), Stats.capacity(profile)), 13, theme.muted, { Position = UDim2.fromOffset(16, 34), Size = UDim2.new(0.7, 0, 0, 18), Parent = footer })
			local all = Kit.button(theme, if filter == "all" then "Sell everything" else "Sell all shown", "primary", function()
				sell("SellAll", if filter == "all" then nil else filter)
			end, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0), Size = UDim2.fromOffset(190, 42), Parent = footer })
			if units == 0 or not open then
				Kit.disable(all, theme)
				all.BackgroundColor3 = theme.back
			end
		end

		for index, entry in FILTERS do
			buttons[entry[1]] = Kit.button(theme, entry[2], "quiet", function()
				filter = entry[1]
				self.refresh()
			end, { Size = UDim2.fromOffset(136, 34), TextSize = 13, LayoutOrder = index, Parent = tabs })
		end
		self.refresh()
		return self
	end,
}
