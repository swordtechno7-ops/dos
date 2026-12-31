--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Achievements = require(Abyssal.Config.Achievements)
local Ranks = require(Abyssal.Config.Ranks)
local Stats = require(Abyssal.Logic.Stats)
local Util = require(Abyssal.Util)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Kit = require(script.Parent.Parent.Kit)
local Theme = require(script.Parent.Parent.Theme)

local FIGURES = {
	{ "Species registered", "species" }, { "Creatures scanned", "scans" }, { "Photographs taken", "photos" }, { "Rare finds", "rares" },
	{ "Legendary scans", "legendaries" }, { "Mythical scans", "mythicals" }, { "Deepest dive", "maxDepth", " m" }, { "Map sectors", "cells" },
	{ "Landmarks", "landmarks" }, { "Relics", "relics" }, { "Minerals", "minerals" }, { "Contracts", "contracts" },
	{ "Expeditions", "expeditions" }, { "Prismatic variants", "variants" }, { "Ocean events", "events" }, { "Species mastered", "mastered" }, { "Team discoveries", "teamFinds" }, { "Credits earned", "earned" }, { "Credits spent", "spent" }, { "Time explored", "playtime" },
}

return {
	title = "Player Statistics",
	subtitle = "Your record, rank and achievements",
	watch = { "xp", "achievements" },
	build = function(body: Frame, theme: Theme.Theme)
		local self = {}
		function self.refresh()
			body:ClearAllChildren()
			local profile = ClientState.profile
			local rank = Stats.rank(profile.xp)
			local info, following = Ranks[rank], Ranks[rank + 1]

			local top = Kit.frame({ Size = UDim2.new(1, 0, 0, 74), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) })
			Kit.text(info.name, 22, Color3.fromHex(info.color), { Font = Theme.Bold, Position = UDim2.fromOffset(18, 8), Size = UDim2.new(0.5, 0, 0, 28), Parent = top })
			Kit.text(if following then string.format("%s / %s XP to %s", Util.comma(profile.xp), Util.comma(following.xp), following.name) else Util.comma(profile.xp) .. " XP", 13, theme.muted, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -18, 0, 13), Size = UDim2.new(0.5, 0, 0, 20), TextXAlignment = Enum.TextXAlignment.Right, Parent = top })
			local _, set = Kit.meter(theme.back, Color3.fromHex(info.color), { Position = UDim2.fromOffset(18, 47), Size = UDim2.new(1, -36, 0, 12), Parent = top })
			set(if following then (profile.xp - info.xp) / (following.xp - info.xp) else 1)

			local grid = Kit.frame({ Position = UDim2.fromOffset(0, 86), Size = UDim2.new(0.56, 0, 1, -86), Parent = body }, {
				Kit.new("UIGridLayout", { CellSize = UDim2.new(0.25, -8, 0, 81), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
			})
			for index, figure in FIGURES do
				local value = profile.stats[figure[2]]
				local text = if figure[2] == "playtime" then Util.duration(value) elseif value >= 1e6 then string.format("%.2fM", value / 1e6) else Util.comma(value) .. (figure[3] or "")
				local cell = Kit.frame({ BackgroundColor3 = theme.surface, LayoutOrder = index, Parent = grid }, { Kit.corner(10) })
				Kit.text(text, 20, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(12, 14), Size = UDim2.new(1, -20, 0, 26), Parent = cell })
				Kit.text(figure[1], 12, theme.muted, { Position = UDim2.fromOffset(12, 43), Size = UDim2.new(1, -16, 0, 18), Parent = cell })
			end

			local list = Kit.scroll({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, 0, 0, 86), Size = UDim2.new(0.44, -10, 1, -86), Parent = body }, { Kit.list(6) })
			for index, achievement in Achievements do
				local done = profile.achievements[achievement.id] ~= nil
				local value = math.min(profile.stats[achievement.stat], achievement.goal)
				local row = Kit.frame({ Size = UDim2.new(1, -8, 0, 62), BackgroundColor3 = theme.surface, LayoutOrder = if done then 100 + index else index, Parent = list }, { Kit.corner(8) })
				Kit.text(achievement.name, 14, if done then Theme.Good else theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(12, 6), Size = UDim2.new(1, -140, 0, 18), Parent = row })
				Kit.text(achievement.desc, 12, theme.muted, { Position = UDim2.fromOffset(12, 24), Size = UDim2.new(1, -24, 0, 16), Parent = row })
				Kit.text(if done then "Complete" else "+" .. Util.comma(achievement.credits) .. " Cr", 13, if done then Theme.Good else Theme.Credits, { Font = Theme.Medium, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 6), Size = UDim2.fromOffset(120, 18), TextXAlignment = Enum.TextXAlignment.Right, Parent = row })
				local _, fill = Kit.meter(theme.back, if done then Theme.Good else theme.accent, { Position = UDim2.fromOffset(12, 47), Size = UDim2.new(1, -24, 0, 6), Parent = row })
				fill(value / achievement.goal)
			end
		end
		self.refresh()
		return self
	end,
}
