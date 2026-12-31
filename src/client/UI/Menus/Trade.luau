--!strict
-- Trading Hall counter: choose what to sell, then argue about the price.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local BuyerBuilder = require(Abyssal.Build.BuyerBuilder)
local Buyers = require(Abyssal.Config.Buyers)
local Haggle = require(Abyssal.Logic.Haggle)
local Minerals = require(Abyssal.Config.Minerals)
local Net = require(Abyssal.Net)
local Rarity = require(Abyssal.Config.Rarity)
local Regions = require(Abyssal.Config.Regions)
local Species = require(Abyssal.Config.Species)
local Util = require(Abyssal.Util)
local Valuation = require(Abyssal.Logic.Valuation)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Sound = require(script.Parent.Parent.Parent.Controllers.Sound)
local Kit = require(script.Parent.Parent.Kit)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Popups = require(script.Parent.Parent.Popups)
local Theme = require(script.Parent.Parent.Theme)

local LIKES = { scan = "research data", photo = "photographs", sample = "tissue samples", mineral = "minerals", rare = "Very Rare finds and better" } :: { [string]: string }
local MOOD_COLORS = { great = Theme.Good, good = Theme.Good, deal = Theme.Credits, weak = Theme.Credits, bad = Theme.Bad, leave = Theme.Bad } :: { [string]: Color3 }
local STEPS = { { "-10%", -0.1 }, { "-1%", -0.01 }, { "+1%", 0.01 }, { "+10%", 0.1 } } :: { { any } }

-- The same rate the server uses: that of the deepest region the player has unlocked.
local function rate(): number
	local tier = 1
	for _, region in Regions do
		if ClientState.profile.regions[region.id] then
			tier = math.max(tier, region.order)
		end
	end
	return Valuation.placeMultiplier(tier)
end

return {
	title = "Trading Hall",
	subtitle = "Name your price, make your case, and know when to shake hands",
	watch = { "cargo" },
	build = function(body: Frame, theme: Theme.Theme, parameter: any)
		local buyer = Buyers.ById[parameter or ""] or Buyers.List[1]
		local tint = Color3.fromHex(buyer.color)
		local self = {}
		local lot: { [string]: number } = {}
		local talk: any = nil -- the server's view of the negotiation
		local log: { { mine: boolean, text: string, color: Color3? } } = {}
		local ask, busy = 0, false

		-- Buyer card.
		local card = Kit.frame({ Size = UDim2.new(0, 270, 1, 0), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) })
		local frame = Kit.frame({ Position = UDim2.fromOffset(12, 12), Size = UDim2.new(1, -24, 0, 214), BackgroundColor3 = tint:Lerp(theme.back, 0.72), ClipsDescendants = true, Parent = card }, { Kit.corner(8) })
		Kit.preview(BuyerBuilder.build(buyer.id), { Size = UDim2.fromScale(1, 1), Parent = frame }, { angle = Vector3.new(-0.28, 0.12, -1), zoom = 0.8 })
		Kit.text(buyer.name, 20, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(16, 236), Size = UDim2.new(1, -32, 0, 26), Parent = card })
		Kit.text(buyer.title, 13, tint, { Font = Theme.Medium, Position = UDim2.fromOffset(16, 260), Size = UDim2.new(1, -32, 0, 20), Parent = card })
		Kit.text(buyer.about, 13, theme.muted, { TextWrapped = true, Position = UDim2.fromOffset(16, 286), Size = UDim2.new(1, -32, 0, 66), Parent = card })
		local likes = {}
		for _, kind in buyer.likes do
			table.insert(likes, LIKES[kind])
		end
		Kit.text("Pays extra for " .. table.concat(likes, " and "), 13, theme.text, { TextWrapped = true, Position = UDim2.fromOffset(16, 356), Size = UDim2.new(1, -32, 0, 36), Parent = card })
		Kit.text("Short today: " .. LIKES[Haggle.wants(buyer.id, os.time())], 13, Theme.Good, { Font = Theme.Medium, Position = UDim2.fromOffset(16, 394), Size = UDim2.new(1, -32, 0, 20), Parent = card })
		Kit.text("Patience", 12, theme.muted, { Font = Theme.Medium, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 16, 1, -34), Size = UDim2.new(1, -32, 0, 18), Parent = card })
		local pips = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 16, 1, -16), Size = UDim2.new(1, -32, 0, 12), Parent = card }, { Kit.list(6, true) })
		local desk = Kit.frame({ Position = UDim2.fromOffset(286, 0), Size = UDim2.new(1, -286, 1, 0), Parent = body })

		local function drawPatience()
			for _, child in pips:GetChildren() do
				if child:IsA("Frame") then
					child:Destroy()
				end
			end
			local left = if talk then talk.patience else buyer.patience
			for index = 1, buyer.patience do
				local color = if index > left then theme.raised elseif left <= 1 then Theme.Bad elseif left <= buyer.patience / 2 then Theme.Credits else Theme.Good
				Kit.frame({ Size = UDim2.fromOffset(28, 10), BackgroundColor3 = color, LayoutOrder = index, Parent = pips }, { Kit.corner(5) })
			end
		end

		local function worth(): (number, number)
			local total, count, multiplier = 0, 0, rate()
			for key, amount in lot do
				local stack = ClientState.profile.cargo[key]
				local entry = ClientState.profile.species[stack.id]
				total += Valuation.stack(stack, amount, if entry then entry.sold else 0, multiplier)
				count += amount
			end
			return total, count
		end

		local function apply(ok: boolean, result: any)
			busy = false
			if not ok then
				Popups.result(false, result)
				local message = tostring(result)
				if talk and not message:find("whole number") and not message:find("respond") and not message:find("Slow") then
					talk = nil -- the server has ended these talks
				end
				self.refresh()
				return
			end
			local before = if talk then talk.offer else 0
			talk = result
			table.insert(log, { mine = false, text = result.line, color = MOOD_COLORS[result.mood] })
			if result.mood == "deal" then
				Sound.play("sell")
				local gained = result.offer - result.opening
				Popups.toast(string.format("Sold %d for %s Credits%s", result.count, Util.comma(result.offer), if gained > 0 then string.format("\nYou talked them up by %s", Util.comma(gained)) else ""), Theme.Credits)
			elseif result.mood == "leave" then
				Sound.play("error")
			elseif result.mood ~= "greet" then
				Sound.play(if result.offer > before then "offer_up" else "offer_down")
			end
			ask = math.max(math.ceil(result.offer * 1.12), result.offer + 1)
			self.refresh()
		end
		local function send(line: string?, name: string, ...: any)
			if busy then
				return
			end
			busy = true
			if line then
				table.insert(log, { mine = true, text = line })
			end
			local arguments = table.pack(...)
			task.spawn(function()
				apply(Net.call(name, table.unpack(arguments, 1, arguments.n)))
			end)
		end

		-- Step 1: what goes on the counter.
		local function drawLot()
			local profile, multiplier = ClientState.profile, rate()
			for key, amount in lot do
				local stack = profile.cargo[key]
				if not stack or stack.lock then
					lot[key] = nil
				else
					lot[key] = math.min(amount, stack.n)
				end
			end
			Kit.text("What will you put on the counter?", 17, theme.text, { Font = Theme.Bold, Size = UDim2.new(0.6, 0, 0, 34), Parent = desk })
			local scroll = Kit.scroll({ Position = UDim2.fromOffset(0, 44), Size = UDim2.new(1, 0, 1, -122), Parent = desk }, { Kit.list(6) })
			local rows: { any } = {}
			for key, stack in profile.cargo do
				if not stack.lock then
					local entry = profile.species[stack.id]
					table.insert(rows, { key = key, stack = stack, scanned = entry ~= nil and entry.scans > 0, total = Valuation.stack(stack, stack.n, if entry then entry.sold else 0, multiplier) })
				end
			end
			table.sort(rows, function(a: any, b: any): boolean
				return a.total > b.total
			end)
			for index, row in rows do
				local stack, species = row.stack, Species.ById[row.stack.id]
				local rarity = species and Rarity[species.rarity]
				local chosen = lot[row.key] or 0
				local line = Kit.frame({ Size = UDim2.new(1, -8, 0, 46), BackgroundColor3 = if chosen > 0 then theme.raised else theme.surface, LayoutOrder = index, Parent = scroll }, { Kit.corner(8) })
				Kit.text(if not species then Minerals.ById[stack.id].name elseif row.scanned then species.name else "Unidentified species", 14, theme.text, { Font = Theme.Medium, Position = UDim2.fromOffset(12, 5), Size = UDim2.new(0.5, 0, 0, 20), Parent = line })
				Kit.text(if rarity then string.format("%s, %s, %d%% quality", rarity.name, Valuation.KindNames[stack.kind]:lower(), stack.q / stack.n * 100) else "Mineral", 12, if rarity then Color3.fromHex(rarity.color) else theme.muted, { Position = UDim2.fromOffset(12, 24), Size = UDim2.new(0.5, 0, 0, 16), Parent = line })
				Kit.text(Util.comma(row.total), 14, Theme.Credits, { Font = Theme.Medium, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -214, 0, 0), Size = UDim2.new(0, 90, 1, 0), TextXAlignment = Enum.TextXAlignment.Right, Parent = line })
				local function set(amount: number)
					lot[row.key] = if amount > 0 then math.min(amount, stack.n) else nil
					self.refresh()
				end
				local function small(text: string, x: number, width: number, style: string, amount: number)
					Kit.button(theme, text, style, function()
						set(amount)
					end, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, x, 0.5, 0), Size = UDim2.fromOffset(width, 32), TextSize = 14, Parent = line })
				end
				small("All", -8, 52, if chosen == stack.n then "gold" else "quiet", if chosen == stack.n then 0 else stack.n)
				small("+", -66, 32, "quiet", chosen + 1)
				Kit.text(chosen .. " / " .. stack.n, 13, theme.text, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -100, 0, 0), Size = UDim2.new(0, 60, 1, 0), TextXAlignment = Enum.TextXAlignment.Center, Parent = line })
				small("-", -162, 32, "quiet", math.max(0, chosen - 1))
			end
			if #rows == 0 then
				Kit.text("Your hold is empty. Scan or photograph something first, then come back.", 15, theme.muted, { Size = UDim2.new(1, 0, 0, 60), TextXAlignment = Enum.TextXAlignment.Center, Parent = scroll })
			else
				Kit.button(theme, if next(lot) then "Clear" else "Add everything", "quiet", function()
					if next(lot) then
						lot = {}
					else
						for _, row in rows do
							lot[row.key] = row.stack.n
						end
					end
					self.refresh()
				end, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -8, 0, 0), Size = UDim2.fromOffset(150, 34), TextSize = 13, Parent = desk })
			end
			local total, count = worth()
			local footer = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.new(1, 0, 0, 66), BackgroundColor3 = theme.surface, Parent = desk }, { Kit.corner(10) })
			Kit.text(string.format("%d on the counter, worth about %s", count, Util.comma(total)), 17, Theme.Credits, { Font = Theme.Bold, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -230, 0, 24), Parent = footer })
			Kit.text("The first offer is always lower. Talk it up.", 13, theme.muted, { Position = UDim2.fromOffset(16, 35), Size = UDim2.new(1, -230, 0, 18), Parent = footer })
			local start = Kit.button(theme, "Ask for an offer", "primary", function()
				log = {}
				send(nil, "HaggleStart", buyer.id, table.clone(lot))
			end, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0), Size = UDim2.fromOffset(190, 44), Parent = footer })
			if count == 0 then
				Kit.disable(start, theme)
				start.BackgroundColor3 = theme.back
			end
		end

		-- Step 2: the argument.
		local function drawTalk()
			local chat = Kit.frame({ Size = UDim2.new(1, 0, 0, 196), BackgroundColor3 = theme.surface, ClipsDescendants = true, Parent = desk }, { Kit.corner(10) })
			local lines = Kit.frame({ Position = UDim2.fromOffset(14, 10), Size = UDim2.new(1, -28, 1, -20), Parent = chat }, { Kit.list(8, false, Enum.VerticalAlignment.Bottom) })
			for index = math.max(1, #log - 3), #log do
				local entry = log[index]
				local bubble = Kit.frame({ Size = UDim2.new(1, 0, 0, 36), LayoutOrder = index, Parent = lines })
				Kit.text((if entry.mine then "You: " else buyer.name .. ": ") .. entry.text, 14, if entry.mine then theme.text else entry.color or theme.text, {
					Font = Theme.Medium, TextWrapped = true, BackgroundTransparency = 0, BackgroundColor3 = if entry.mine then theme.raised else theme.back, TextYAlignment = Enum.TextYAlignment.Center,
					AnchorPoint = Vector2.new(if entry.mine then 1 else 0, 0), Position = UDim2.fromScale(if entry.mine then 1 else 0, 0), Size = UDim2.new(0.86, 0, 1, 0), Parent = bubble,
				})
				local label = bubble:FindFirstChildOfClass("TextLabel") :: TextLabel
				Kit.corner(8).Parent = label
				Kit.pad(12, 2).Parent = label
				label.TextYAlignment = Enum.TextYAlignment.Center
			end

			local money = Kit.frame({ Position = UDim2.fromOffset(0, 206), Size = UDim2.new(1, 0, 0, 82), BackgroundColor3 = theme.surface, Parent = desk }, { Kit.corner(10) })
			local final = talk.closed == true
			Kit.text(if talk.mood == "deal" then "Sold for" elseif final then "They walked away from" elseif talk.final then "Final offer" else "Their offer", 13, theme.muted, { Position = UDim2.fromOffset(18, 10), Size = UDim2.new(0.5, 0, 0, 18), Parent = money })
			Kit.text(Util.comma(talk.offer), 34, Theme.Credits, { Font = Theme.Bold, Position = UDim2.fromOffset(18, 30), Size = UDim2.new(0.5, 0, 0, 42), Parent = money })
			local change = (talk.offer / math.max(talk.fair, 1) - 1) * 100
			Kit.text(string.format("Terminal price %s", Util.comma(talk.fair)), 14, theme.text, { Position = UDim2.fromScale(0.5, 0) + UDim2.fromOffset(0, 16), Size = UDim2.new(0.5, -18, 0, 20), TextXAlignment = Enum.TextXAlignment.Right, Parent = money })
			Kit.text(if math.abs(change) < 0.5 then "Same as a terminal" else string.format("%d%% %s a terminal", math.abs(change), if change > 0 then "better than" else "below"), 14, if change >= 0 then Theme.Good else Theme.Bad, { Font = Theme.Medium, Position = UDim2.fromScale(0.5, 0) + UDim2.fromOffset(0, 42), Size = UDim2.new(0.5, -18, 0, 20), TextXAlignment = Enum.TextXAlignment.Right, Parent = money })

			if final then
				local text = if talk.mood == "deal"
					then (if talk.offer >= talk.limit * 0.985 then "You got every Credit they had." else string.format("They would have gone to %s.", Util.comma(talk.limit)))
					else "Nothing was sold. Your finds are still in your hold."
				Kit.text(text, 17, theme.text, { Font = Theme.Medium, Position = UDim2.fromOffset(0, 312), Size = UDim2.new(1, 0, 0, 30), TextXAlignment = Enum.TextXAlignment.Center, Parent = desk })
				Kit.button(theme, if next(ClientState.profile.cargo) then "Back to the counter" else "Done", "primary", function()
					if next(ClientState.profile.cargo) then
						talk, lot = nil, {}
						self.refresh()
					else
						MenuHost.close()
					end
				end, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 356), Size = UDim2.fromOffset(240, 46), Parent = desk })
				return
			end

			Kit.text("Make your case", 13, theme.muted, { Font = Theme.Medium, Position = UDim2.fromOffset(2, 296), Size = UDim2.new(1, 0, 0, 18), Parent = desk })
			for index, tactic in Haggle.Tactics do
				local column, row = (index - 1) % 3, (index - 1) // 3
				local button = Kit.button(theme, tactic.label, "quiet", function()
					send(tactic.say, "HaggleArgue", tactic.id)
				end, { Position = UDim2.new(column / 3, if column == 0 then 0 else 4, 0, 318 + row * 44), Size = UDim2.new(1 / 3, -6, 0, 38), TextSize = 13, Parent = desk })
				if talk.used[tactic.id] or talk.final then
					Kit.disable(button, theme)
				end
			end
			-- Name a price.
			local price = Kit.frame({ Position = UDim2.fromOffset(0, 412), Size = UDim2.new(1, 0, 0, 50), BackgroundColor3 = theme.surface, Parent = desk }, { Kit.corner(10) })
			local box = Kit.new("TextBox", { Text = Util.comma(ask), Font = Theme.Bold, TextSize = 18, TextColor3 = Theme.Credits, BackgroundColor3 = theme.back, BorderSizePixel = 0, ClearTextOnFocus = true, Position = UDim2.new(0, 128, 0, 7), Size = UDim2.fromOffset(150, 36), Parent = price }, { Kit.corner(8) })
			local function show()
				ask = math.clamp(math.floor(ask), 1, 999999999)
				box.Text = Util.comma(ask)
			end
			box.FocusLost:Connect(function()
				local typed = tonumber((box.Text:gsub("[^%d]", "")))
				ask = typed or ask
				show()
			end)
			for index, step in STEPS do
				Kit.button(theme, step[1], "quiet", function()
					local move = math.max(1, math.floor(talk.offer * math.abs(step[2])))
					ask += if step[2] > 0 then move else -move
					ask = math.max(ask, talk.offer + 1)
					show()
				end, { Position = UDim2.fromOffset(if index <= 2 then 8 + (index - 1) * 60 else 284 + (index - 3) * 60, 7), Size = UDim2.fromOffset(56, 36), TextSize = 13, Parent = price })
			end
			local name = Kit.button(theme, "Ask for this price", "primary", function()
				show()
				send(string.format("I want %s for it.", Util.comma(ask)), "HaggleCounter", ask)
			end, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -8, 0, 7), Size = UDim2.new(1, -418, 0, 36), TextSize = 14, Parent = price })
			if talk.final then
				Kit.disable(name, theme)
			end
			Kit.button(theme, "Shake hands for " .. Util.comma(talk.offer), "gold", function()
				send("You have a deal.", "HaggleAccept")
			end, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.new(0.66, -6, 0, 48), TextSize = 17, Parent = desk })
			Kit.button(theme, "Leave", "danger", function()
				task.spawn(Net.call, "HaggleLeave")
				talk, log = nil, {}
				self.refresh()
			end, { AnchorPoint = Vector2.new(1, 1), Position = UDim2.fromScale(1, 1), Size = UDim2.new(0.34, -4, 0, 48), Parent = desk })
		end

		function self.refresh()
			desk:ClearAllChildren()
			drawPatience()
			if talk then
				drawTalk()
			else
				drawLot()
			end
		end
		-- Closing the window is walking away.
		body.Destroying:Connect(function()
			if talk and not talk.closed then
				task.spawn(Net.call, "HaggleLeave")
			end
		end)
		self.refresh()
		return self
	end,
}
