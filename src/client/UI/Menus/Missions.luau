--!strict
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Cosmetics = require(Abyssal.Config.Cosmetics)
local Economy = require(Abyssal.Config.Economy)
local Equipment = require(Abyssal.Config.Equipment)
local Missions = require(Abyssal.Config.Missions)
local Ranks = require(Abyssal.Config.Ranks)
local Stats = require(Abyssal.Logic.Stats)
local Util = require(Abyssal.Util)
local WorldMap = require(Abyssal.Logic.WorldMap)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Kit = require(script.Parent.Parent.Kit)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

return {
	title = "Expedition Board",
	subtitle = "Contracts pay Credits. Expeditions also give equipment you would otherwise have to buy",
	watch = { "contracts", "expedition", "expeditionsDone", "xp" },
	build = function(body: Frame, theme: Theme.Theme)
		local left = Kit.scroll({ Size = UDim2.new(0.5, -8, 1, 0), Parent = body }, { Kit.list(8), Kit.new("UIPadding", { PaddingLeft = UDim.new(0, 2), PaddingTop = UDim.new(0, 1) }) })
		local right = Kit.scroll({ Position = UDim2.new(0.5, 8, 0, 0), Size = UDim2.new(0.5, -8, 1, 0), Parent = body }, { Kit.list(8), Kit.new("UIPadding", { PaddingLeft = UDim.new(0, 2), PaddingTop = UDim.new(0, 1) }) })
		local self = {}

		local function heading(parent: Instance, text: string, order: number)
			Kit.text(text, 16, theme.accent, { Font = Theme.Bold, LayoutOrder = order, Size = UDim2.new(1, 0, 0, 26), Parent = parent })
		end

		local function contractCard(contract: any, order: number, active: boolean, index: number)
			local card = Kit.frame({ Size = UDim2.new(1, -8, 0, 88), BackgroundColor3 = theme.surface, LayoutOrder = order, Parent = left }, { Kit.corner(10) })
			Kit.text(contract.title, 15, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(14, 8), Size = UDim2.new(1, -124, 0, 20), Parent = card })
			Kit.text(contract.text, 13, theme.muted, { TextWrapped = true, Position = UDim2.fromOffset(14, 28), Size = UDim2.new(1, -124, 0, 32), Parent = card })
			Kit.text(string.format("%s Credits   %s XP", Util.comma(contract.credits), Util.comma(contract.xp)), 13, Theme.Credits, { Font = Theme.Medium, Position = UDim2.fromOffset(14, 62), Size = UDim2.new(1, -124, 0, 18), Parent = card })
			if active then
				Kit.text(contract.have .. " / " .. contract.need, 16, theme.accent, { Font = Theme.Bold, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 12), Size = UDim2.fromOffset(92, 22), TextXAlignment = Enum.TextXAlignment.Center, Parent = card })
			end
			Kit.button(theme, if active then "Abandon" else "Accept", if active then "quiet" else "primary", function()
				Shared.request(if active then "AbandonContract" else "AcceptContract", index)
			end, { AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -12, 1, -12), Size = UDim2.fromOffset(92, 34), TextSize = 13, Parent = card })
		end

		local function expeditionCard(expedition: any, order: number)
			local profile = ClientState.profile
			local current = profile.expedition.id == expedition.id
			local done = profile.expeditionsDone[expedition.id]
			local locked = Stats.rank(profile.xp) < expedition.rank
			local region = WorldMap.RegionById[expedition.region]
			local height = if current then 106 + #expedition.stages * 20 else 128
			local card = Kit.frame({ Size = UDim2.new(1, -8, 0, height), BackgroundColor3 = if current then theme.raised else theme.surface, LayoutOrder = order, Parent = right }, { Kit.corner(10) })
			if current then
				Kit.stroke(theme.accent, 1).Parent = card
			end
			Kit.text(expedition.name, 16, if locked then theme.muted else theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(14, 8), Size = UDim2.new(1, -124, 0, 20), Parent = card })
			Kit.text(region.name .. (if done then "  /  completed" else ""), 12, if done then Theme.Good else Color3.fromHex(region.accent), { Font = Theme.Medium, Position = UDim2.fromOffset(14, 28), Size = UDim2.new(1, -124, 0, 16), Parent = card })
			local reward = expedition.reward
			local parts = {}
			if not done then
				if reward.item then
					table.insert(parts, Equipment.ById[reward.item].name)
				end
				if reward.region then
					table.insert(parts, WorldMap.RegionById[reward.region].name .. " access")
				end
				if reward.cosmetic then
					table.insert(parts, Cosmetics.ById[reward.cosmetic].name)
				end
			end
			local factor = if done then Economy.ExpeditionRepeatFactor else 1
			table.insert(parts, 1, Util.comma(reward.credits * factor) .. " Credits")
			if current then
				for index, stage in expedition.stages do
					local state = if index < profile.expedition.stage then "Done" elseif index == profile.expedition.stage then string.format("%s / %s", Util.comma(profile.expedition.have), Util.comma(stage.need)) else ""
					local color = if index < profile.expedition.stage then Theme.Good elseif index == profile.expedition.stage then theme.text else theme.muted
					Kit.text(index .. ".  " .. stage.text, 13, color, { Position = UDim2.fromOffset(14, 50 + (index - 1) * 20), Size = UDim2.new(1, -124, 0, 18), Parent = card })
					Kit.text(state, 13, color, { Font = Theme.Bold, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 50 + (index - 1) * 20), Size = UDim2.fromOffset(104, 18), TextXAlignment = Enum.TextXAlignment.Right, Parent = card })
				end
			else
				Kit.text(expedition.desc, 13, theme.muted, { TextWrapped = true, Position = UDim2.fromOffset(14, 48), Size = UDim2.new(1, -124, 0, 34), Parent = card })
			end
			Kit.text(table.concat(parts, "  +  "), 13, Theme.Credits, { TextWrapped = true, Font = Theme.Medium, Position = UDim2.new(0, 14, 1, -44), Size = UDim2.new(1, -28, 0, 34), Parent = card })
			local button = Kit.button(theme, if current then "Abandon" elseif locked then "Locked" elseif done then "Repeat" else "Start", if current or done then "quiet" else "primary", function()
				if current then
					Shared.request("AbandonExpedition")
				else
					Shared.request("StartExpedition", expedition.id)
				end
			end, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 10), Size = UDim2.fromOffset(92, 32), TextSize = 13, Parent = card })
			if locked then
				Kit.disable(button, theme)
				button.BackgroundColor3 = theme.back
				Kit.text(Ranks[expedition.rank].name, 11, theme.muted, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -8, 0, 44), Size = UDim2.fromOffset(110, 14), TextXAlignment = Enum.TextXAlignment.Center, Parent = card })
			end
		end

		function self.refresh()
			local profile = ClientState.profile
			for _, side in { left, right } do
				for _, child in side:GetChildren() do
					if child:IsA("GuiObject") then
						child:Destroy()
					end
				end
			end
			local contracts = profile.contracts
			heading(left, string.format("Active contracts (%d of %d)", #contracts.active, Economy.ContractMaxActive), 1)
			for index, contract in contracts.active do
				contractCard(contract, 1 + index, true, index)
			end
			if #contracts.active == 0 then
				Kit.text("None. Accept one below.", 13, theme.muted, { LayoutOrder = 2, Parent = left })
			end
			heading(left, "Available contracts", 10)
			for index, contract in contracts.offers do
				contractCard(contract, 10 + index, false, index)
			end
			local wait = contracts.refreshAt - os.time()
			Kit.button(theme, if wait <= 0 then "Refresh contracts (free)" else string.format("Refresh for %d Credits (free in %s)", Economy.ContractRerollCost, Util.duration(wait)), "quiet", function()
				Shared.request("RerollContracts")
			end, { LayoutOrder = 30, Size = UDim2.new(1, -8, 0, 38), TextSize = 13, Parent = left })

			heading(right, "Expeditions", 0)
			for index, expedition in Missions.Expeditions do
				local order = if profile.expedition.id == expedition.id then 1 elseif profile.expeditionsDone[expedition.id] then 100 + index else 10 + index
				expeditionCard(expedition, order)
			end
		end
		self.refresh()
		return self
	end,
}
