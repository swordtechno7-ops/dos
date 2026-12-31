--!strict
-- Always-on interface: balance, rank, region, depth, oxygen, equipment bar, scan panel, viewfinder,
-- submarine instruments and the mission tracker.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Equipment = require(Shared.Config.Equipment)
local Missions = require(Shared.Config.Missions)
local Ranks = require(Shared.Config.Ranks)
local Rarity = require(Shared.Config.Rarity)
local Stats = require(Shared.Logic.Stats)
local Submarines = require(Shared.Config.Submarines)
local Util = require(Shared.Util)
local WorldMap = require(Shared.Logic.WorldMap)
local Controllers = script.Parent.Parent.Controllers
local ClientState = require(Controllers.ClientState)
local Guidance = require(Controllers.Guidance)
local Input = require(Controllers.Input)
local Movement = require(Controllers.Movement)
local OceanEvents = require(Controllers.OceanEvents)
local PhotoCamera = require(Controllers.Camera)
local Scanner = require(Controllers.Scanner)
local Tools = require(Controllers.Tools)
local Hints = require(script.Parent.Hints)
local Kit = require(script.Parent.Kit)
local MenuHost = require(script.Parent.MenuHost)
local Scale = require(script.Parent.Scale)
local Theme = require(script.Parent.Theme)

local Hud = {}
local theme = Theme.Deep
local labels: { [string]: TextLabel } = {}
local setters: { [string]: (number, Color3?) -> () } = {}
local frames: { [string]: Frame } = {}
local slots: { [string]: { frame: TextButton, name: TextLabel, state: TextLabel, cooldown: Frame, stroke: UIStroke } } = {}
local directions: { { key: string, card: Frame, button: TextButton, stroke: UIStroke } } = {}
local elapsed = 0
local shownCredits = 0

local GLASS = 0.22
-- Tool names that fit the equipment bar
local SHORT = {
	tool_kit = "Sample Kit", tool_geo = "Geo Scanner", tool_nav = "Navigation", tool_sonar = "Sonar",
	tool_tripod = "Tripod", tool_drone = "Drone", tool_station = "Portable Lab",
} :: { [string]: string }

local function group(gui: Instance, name: string, anchor: Vector2, position: UDim2, size: UDim2, panel: boolean?): Frame
	local frame = Kit.frame({ Name = name, AnchorPoint = anchor, Position = position, Size = size, BackgroundColor3 = if panel then theme.back else nil, BackgroundTransparency = if panel then GLASS else 1, Parent = gui })
	if panel then
		Kit.corner(12).Parent = frame
		Kit.stroke(theme.line, 1, 0.5).Parent = frame
	end
	Scale.attach(frame)
	frames[name] = frame
	return frame
end

local function text(parent: Instance, key: string, size: number, color: Color3, x: number, y: number, w: number, props: { [string]: any }?): TextLabel
	local merged: { [string]: any } = { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(w, size + 6), Parent = parent }
	for name, value in props or {} do
		merged[name] = value
	end
	local label = Kit.text("", size, color, merged)
	labels[key] = label
	return label
end

local MENUS = {
	{ "Inventory", "Inventory" }, { "Database", "Database" }, { "Map", "Map" }, { "Missions", "Missions" },
	{ "Shop", "Shop" }, { "Submarines", "Subs" }, { "Sell", "Sell" }, { "Profile", "Stats" }, { "Guide", "How to Play" }, { "Upgrades", "Upgrades" },
}

local function buildIdentity(gui: ScreenGui)
	local card = group(gui, "Identity", Vector2.zero, UDim2.fromOffset(14, 10), UDim2.fromOffset(264, 104), true)
	text(card, "credits", 25, Theme.Credits, 16, 8, 180, { Font = Theme.Bold })
	text(card, "creditsName", 12, theme.muted, 16, 36, 100).Text = "CREDITS"
	text(card, "rank", 14, theme.text, 16, 56, 160, { Font = Theme.Bold })
	text(card, "xp", 12, theme.muted, 146, 58, 102, { TextXAlignment = Enum.TextXAlignment.Right })
	local _, set = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(16, 82), Size = UDim2.fromOffset(232, 8), Parent = card })
	setters.xp = set

	local menu = group(gui, "Menu", Vector2.zero, UDim2.fromOffset(14, 124), UDim2.fromOffset(264, 222))
	-- Sits under the identity card at every scale.
	frames.Identity:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		menu.Position = UDim2.fromOffset(14, 20 + frames.Identity.AbsoluteSize.Y)
	end)
	Kit.new("UIGridLayout", { CellSize = UDim2.fromOffset(128, 32), CellPadding = UDim2.fromOffset(6, 6), SortOrder = Enum.SortOrder.LayoutOrder, Parent = menu })
	for index, entry in MENUS do
		local key = Input.label(entry[1])
		local button = Kit.button(theme, entry[2], "quiet", function()
			MenuHost.toggle(entry[1])
		end, { TextSize = 13, Font = Theme.Medium, BackgroundColor3 = theme.back, BackgroundTransparency = GLASS, TextXAlignment = Enum.TextXAlignment.Left, LayoutOrder = index, Parent = menu })
		Kit.pad(12, 0).Parent = button
		if not Input.Touch then
			Kit.text(key, 12, theme.accent, { Font = Theme.Bold, AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.new(0, 20, 1, 0), TextXAlignment = Enum.TextXAlignment.Right, Parent = button })
		end
	end
	Kit.button(theme, "Wardrobe", "quiet", function()
		MenuHost.toggle("Wardrobe")
	end, { TextSize = 13, Font = Theme.Medium, BackgroundColor3 = theme.back, BackgroundTransparency = GLASS, LayoutOrder = 11, Parent = menu })
	Kit.button(theme, "Settings", "quiet", function()
		MenuHost.toggle("Settings")
	end, { TextSize = 13, Font = Theme.Medium, BackgroundColor3 = theme.back, BackgroundTransparency = GLASS, LayoutOrder = 12, Parent = menu })
	-- Kept apart from the station menus, in its own colours.
	local premium = group(gui, "Premium", Vector2.zero, UDim2.fromOffset(14, 358), UDim2.fromOffset(264, 38))
	menu:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		premium.Position = UDim2.fromOffset(14, 32 + frames.Identity.AbsoluteSize.Y + menu.AbsoluteSize.Y)
	end)
	Kit.button(Theme.Premium, "Robux Shop", "gold", function()
		MenuHost.toggle("Robux")
	end, { TextSize = 14, Size = UDim2.new(1, -96, 1, 0), Parent = premium })
	Kit.button(Theme.Premium, "Tip Jar", "quiet", function()
		MenuHost.toggle("TipJar")
	end, { TextSize = 14, AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.new(0, 90, 1, 0), Parent = premium })
end

local function buildLocation(gui: ScreenGui)
	local top = group(gui, "Location", Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0, 8), UDim2.fromOffset(360, 78), true)
	local centered = { TextXAlignment = Enum.TextXAlignment.Center, Font = Theme.Bold }
	text(top, "depth", 26, theme.text, 100, 5, 160, centered)
	text(top, "region", 13, theme.accent, 80, 35, 200, centered)
	text(top, "heading", 13, theme.muted, 10, 14, 84, { Font = Theme.Medium })
	text(top, "limit", 12, theme.muted, 258, 14, 92, { TextXAlignment = Enum.TextXAlignment.Right })
	text(top, "nav", 12, Color3.fromHex("6CF0C2"), 10, 54, 340, { TextXAlignment = Enum.TextXAlignment.Center })
	-- Ocean event strip.
	local event = group(gui, "Event", Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0, 92), UDim2.fromOffset(360, 52), true)
	text(event, "eventName", 13, theme.text, 12, 4, 200, { Font = Theme.Bold })
	text(event, "eventTime", 12, theme.muted, 200, 4, 148, { TextXAlignment = Enum.TextXAlignment.Right })
	text(event, "eventAction", 12, theme.text, 12, 21, 336)
	local _, progress = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(12, 41), Size = UDim2.fromOffset(336, 5), Parent = event })
	setters.event = progress
	event.Visible = false
	local warning = group(gui, "Warning", Vector2.new(0.5, 0), UDim2.new(0.5, 0, 0.27, 0), UDim2.fromOffset(520, 34))
	text(warning, "warning", 20, Theme.Bad, 0, 0, 520, { TextXAlignment = Enum.TextXAlignment.Center, Font = Theme.Bold, TextStrokeTransparency = 0.5 })
end

local function buildVitals(gui: ScreenGui)
	local vitals = group(gui, "Vitals", Vector2.new(0, 1), UDim2.new(0, 14, 1, -14), UDim2.fromOffset(264, 78), true)
	text(vitals, "oxygenName", 12, theme.muted, 14, 6, 100)
	text(vitals, "oxygen", 14, theme.text, 130, 5, 120, { Font = Theme.Bold, TextXAlignment = Enum.TextXAlignment.Right })
	local _, oxygen = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(14, 27), Size = UDim2.fromOffset(236, 12), Parent = vitals })
	setters.oxygen = oxygen
	text(vitals, "healthName", 12, theme.muted, 14, 44, 100).Text = "HEALTH"
	local _, health = Kit.meter(theme.raised, Theme.Good, { Position = UDim2.fromOffset(74, 50), Size = UDim2.fromOffset(176, 8), Parent = vitals })
	setters.health = health

	local craft = group(gui, "Craft", Vector2.new(0, 1), UDim2.new(0, 14, 1, -102), UDim2.fromOffset(264, 78), true)
	vitals:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		craft.Position = UDim2.new(0, 14, 1, -24 - vitals.AbsoluteSize.Y)
	end)
	text(craft, "craftName", 14, theme.text, 14, 6, 150, { Font = Theme.Bold })
	text(craft, "craftSpeed", 13, theme.muted, 150, 7, 100, { TextXAlignment = Enum.TextXAlignment.Right })
	text(craft, "craftBattery", 12, theme.muted, 14, 28, 236)
	local _, battery = Kit.meter(theme.raised, Color3.fromHex("8BE36A"), { Position = UDim2.fromOffset(14, 48), Size = UDim2.fromOffset(236, 8), Parent = craft })
	setters.battery = battery
	text(craft, "craftHint", 12, theme.accent, 14, 57, 236)
	craft.Visible = false
end

local function slot(parent: Instance, id: string, action: string, onClick: () -> ())
	local stroke = Kit.stroke(theme.line, 1, 0.4)
	local button: TextButton = Kit.new("TextButton", { Text = "", AutoButtonColor = true, Size = UDim2.fromOffset(104, 58), BackgroundColor3 = theme.back, BackgroundTransparency = GLASS, BorderSizePixel = 0, ClipsDescendants = true, LayoutOrder = #parent:GetChildren(), Parent = parent }, { Kit.corner(10), stroke })
	local cooldown = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.fromScale(0, 1), Size = UDim2.fromScale(1, 0), BackgroundColor3 = theme.raised, BackgroundTransparency = 0.3, Parent = button })
	local kind = if id:sub(1, 4) == "tool" then "Tool" else id:sub(1, 1):upper() .. id:sub(2)
	Kit.text(if Input.Touch then kind else Input.label(action) .. "  " .. kind, 12, theme.accent, { Font = Theme.Bold, Position = UDim2.fromOffset(9, 4), Size = UDim2.new(1, -14, 0, 16), Parent = button })
	local name = Kit.text("", 13, theme.text, { Font = Theme.Medium, Position = UDim2.fromOffset(9, 19), Size = UDim2.new(1, -14, 0, 18), Parent = button })
	local state = Kit.text("", 11, theme.muted, { Position = UDim2.fromOffset(9, 37), Size = UDim2.new(1, -14, 0, 15), Parent = button })
	button.Activated:Connect(function()
		task.spawn(onClick)
	end)
	slots[id] = { frame = button, name = name, state = state, cooldown = cooldown, stroke = stroke }
end

local function buildBar(gui: ScreenGui)
	local bar = group(gui, "Bar", Vector2.new(0.5, 1), UDim2.new(0.5, 0, 1, -14), UDim2.fromOffset(660, 58))
	Kit.list(6, true, nil, Enum.HorizontalAlignment.Center).Parent = bar
	slot(bar, "scanner", "Scan", Scanner.toggle)
	slot(bar, "camera", "Camera", PhotoCamera.toggle)
	slot(bar, "light", "Light", Tools.cycleLight)
	for index = 1, 3 do
		slot(bar, "tool" .. index, "Tool" .. index, function()
			Tools.use(index)
		end)
	end

	local scan = group(gui, "Scan", Vector2.new(0.5, 1), UDim2.new(0.5, 0, 1, -84), UDim2.fromOffset(330, 66), true)
	bar:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		scan.Position = UDim2.new(0.5, 0, 1, -24 - bar.AbsoluteSize.Y)
	end)
	text(scan, "target", 15, theme.text, 14, 6, 210, { Font = Theme.Bold })
	text(scan, "targetDistance", 13, theme.muted, 226, 7, 90, { TextXAlignment = Enum.TextXAlignment.Right })
	text(scan, "targetInfo", 12, theme.muted, 14, 27, 302)
	local _, progress = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(14, 50), Size = UDim2.fromOffset(302, 6), Parent = scan })
	setters.scan = progress
end

local function buildTracker(gui: ScreenGui)
	local tracker = group(gui, "Tracker", Vector2.new(1, 0), UDim2.new(1, -14, 0, 10), UDim2.fromOffset(290, 0))
	tracker.AutomaticSize = Enum.AutomaticSize.Y
	Kit.list(6).Parent = tracker
end

local function buildViewfinder(gui: ScreenGui)
	local view = Kit.frame({ Name = "Viewfinder", Size = UDim2.fromScale(1, 1), Visible = false, Parent = gui })
	frames.Viewfinder = view
	for _, corner in { Vector2.new(0, 0), Vector2.new(1, 0), Vector2.new(0, 1), Vector2.new(1, 1) } do
		local at = UDim2.fromScale(0.22 + corner.X * 0.56, 0.16 + corner.Y * 0.6)
		Kit.frame({ AnchorPoint = corner, Position = at, Size = UDim2.fromOffset(46, 3), BackgroundColor3 = Color3.new(1, 1, 1), Parent = view })
		Kit.frame({ AnchorPoint = corner, Position = at, Size = UDim2.fromOffset(3, 46), BackgroundColor3 = Color3.new(1, 1, 1), Parent = view })
	end
	Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.46), Size = UDim2.fromOffset(6, 6), BackgroundColor3 = Color3.new(1, 1, 1), Parent = view }, { Kit.corner(3) })
	local panel = group(view, "Lens", Vector2.new(0.5, 1), UDim2.new(0.5, 0, 0.9, -50), UDim2.fromOffset(420, 74), true)
	text(panel, "subject", 15, theme.text, 16, 6, 260, { Font = Theme.Bold })
	text(panel, "quality", 18, Theme.Good, 270, 4, 134, { Font = Theme.Bold, TextXAlignment = Enum.TextXAlignment.Right })
	text(panel, "lens", 12, theme.muted, 16, 28, 388)
	local _, focus = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(16, 54), Size = UDim2.fromOffset(388, 8), Parent = panel })
	setters.focus = focus
	if Input.Touch then
		local touch = group(view, "LensButtons", Vector2.new(1, 0.5), UDim2.new(1, -20, 0.42, 0), UDim2.fromOffset(120, 200))
		Kit.list(8).Parent = touch
		Kit.button(theme, "Shoot", "primary", function()
			task.spawn(PhotoCamera.shoot)
		end, { Size = UDim2.fromOffset(120, 64), LayoutOrder = 1, Parent = touch })
		Kit.button(theme, "Zoom in", "quiet", function()
			PhotoCamera.adjustZoom(2)
		end, { LayoutOrder = 2, Parent = touch })
		Kit.button(theme, "Zoom out", "quiet", function()
			PhotoCamera.adjustZoom(-2)
		end, { LayoutOrder = 3, Parent = touch })
	end
	local flash = Kit.frame({ Name = "Flash", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 1, ZIndex = 30, Parent = gui })
	PhotoCamera.Shutter:connect(function()
		flash.BackgroundTransparency = 0.25
		Kit.tween(flash, 0.35, { BackgroundTransparency = 1 })
	end)
	PhotoCamera.Toggled:connect(function(on: boolean)
		view.Visible = on
		frames.Menu.Visible, frames.Tracker.Visible, frames.Premium.Visible = not on, not on, not on
	end)
end

local function buildTouch(gui: ScreenGui)
	if not Input.Touch then
		return
	end
	local pad = group(gui, "Touch", Vector2.new(1, 1), UDim2.new(1, -14, 1, -90), UDim2.fromOffset(180, 126))
	local function hold(label: string, amount: number, y: number)
		local button = Kit.button(theme, label, "quiet", function() end, { Position = UDim2.fromOffset(96, y), Size = UDim2.fromOffset(84, 58), BackgroundTransparency = GLASS, Parent = pad })
		button.InputBegan:Connect(function()
			Input.rise = amount
		end)
		button.InputEnded:Connect(function()
			Input.rise = 0
		end)
	end
	hold("Up", 1, 0)
	hold("Down", -1, 66)
	local sprint: TextButton
	sprint = Kit.button(theme, "Sprint", "quiet", function()
		Input.sprintToggle = not Input.sprintToggle
		sprint.TextColor3 = if Input.sprintToggle then theme.accent else theme.text
	end, { Position = UDim2.fromOffset(0, 66), Size = UDim2.fromOffset(84, 58), BackgroundTransparency = GLASS, Parent = pad })
	Kit.button(theme, "Exit", "quiet", function()
		Input.Action:fire("LeaveSub")
	end, { Position = UDim2.fromOffset(0, 0), Size = UDim2.fromOffset(84, 58), BackgroundTransparency = GLASS, Parent = pad })
end

local COMPASS = { "N", "NE", "E", "SE", "S", "SW", "W", "NW" }

local function bearing(direction: Vector3): number
	return math.deg(math.atan2(direction.X, -direction.Z)) % 360
end

-- Degrees to turn from the way the camera looks; negative is left.
local function relativeBearing(direction: Vector3): number
	return (bearing(direction) - bearing(workspace.CurrentCamera.CFrame.LookVector) + 540) % 360 - 180
end
-- "ahead", "40 right", "120 left"
local function turn(direction: Vector3): string
	local relative = relativeBearing(direction)
	return if math.abs(relative) < 12 then "ahead" elseif relative > 0 then string.format("%d right", relative) else string.format("%d left", -relative)
end

local function turnInWords(direction: Vector3): string
	local relative = relativeBearing(direction)
	local size, side = math.abs(relative), if relative > 0 then "right" else "left"
	return if size < 15 then "straight ahead" elseif size < 50 then "slightly " .. side elseif size < 130 then "to your " .. side else "behind you"
end

-- Where to go, under each objective that needs it. Clicking one moves the marker there or hides it.
local function drawDirections()
	local root = ClientState.root()
	for _, entry in directions do
		local guide = Guidance.guides[entry.key]
		entry.button.Visible = guide ~= nil
		entry.card.Size = UDim2.fromOffset(290, if guide then 128 else 72)
		if guide then
			local where = ""
			if guide.position and root then
				local offset = guide.position - root.Position
				where = string.format("\n%s m, %s", Util.comma(offset.Magnitude), turnInWords(offset))
				if Guidance.followed ~= entry.key then
					where ..= if Input.Touch then "  (tap to mark)" else "  (click to mark)"
				end
			end
			entry.button.Text = Hints(guide.text) .. where
			entry.stroke.Transparency = if Guidance.followed == entry.key then 0 else 1
		end
	end
end

local function drawTracker()
	local tracker = frames.Tracker
	for _, child in tracker:GetChildren() do
		if child:IsA("GuiObject") then
			child:Destroy()
		end
	end
	table.clear(directions)
	local profile = ClientState.profile
	local function card(kicker: string, title: string, have: number, need: number, color: Color3, order: number)
		local frame = Kit.frame({ Size = UDim2.fromOffset(290, 72), BackgroundColor3 = theme.back, BackgroundTransparency = GLASS, LayoutOrder = order, Parent = tracker }, { Kit.corner(10) })
		Kit.text(kicker, 11, color, { Font = Theme.Bold, Position = UDim2.fromOffset(12, 5), Size = UDim2.fromOffset(180, 16), Parent = frame })
		Kit.text(string.format("%s / %s", Util.comma(math.min(have, need)), Util.comma(need)), 12, theme.text, { Font = Theme.Bold, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 5), Size = UDim2.fromOffset(100, 16), TextXAlignment = Enum.TextXAlignment.Right, Parent = frame })
		Kit.text(title, 13, theme.text, { TextWrapped = true, Position = UDim2.fromOffset(12, 23), Size = UDim2.new(1, -24, 0, 32), Parent = frame })
		local _, set = Kit.meter(theme.raised, color, { Position = UDim2.fromOffset(12, 60), Size = UDim2.new(1, -24, 0, 5), Parent = frame })
		set(have / need)
		local button = Kit.button(theme, "", "quiet", function()
			Guidance.toggle(title)
		end, { TextSize = 12, Font = Theme.Medium, TextColor3 = Color3.fromHex("FFC2E0"), TextWrapped = true, TextTruncate = Enum.TextTruncate.None, TextXAlignment = Enum.TextXAlignment.Left, Position = UDim2.fromOffset(8, 70), Size = UDim2.new(1, -16, 0, 52), Visible = false, Parent = frame })
		Kit.pad(8, 0).Parent = button
		local stroke = Kit.stroke(Color3.fromHex("FF8CC6"), 1, 1)
		stroke.Parent = button
		table.insert(directions, { key = title, card = frame, button = button, stroke = stroke })
	end
	for _, expedition in Missions.Expeditions do
		if expedition.id == profile.expedition.id then
			local stage = expedition.stages[profile.expedition.stage]
			if stage then
				card(expedition.name:upper(), stage.text, profile.expedition.have, stage.need, Color3.fromHex("FF8CC6"), 1)
			end
		end
	end
	for index, contract in profile.contracts.active do
		card("CONTRACT", contract.text, contract.have, contract.need, theme.accent, 1 + index)
	end
	drawDirections()
end

local function drawIdentity()
	local profile = ClientState.profile
	local rank = Stats.rank(profile.xp)
	local info, following = Ranks[rank], Ranks[rank + 1]
	labels.rank.Text = info.name
	labels.rank.TextColor3 = Color3.fromHex(info.color)
	labels.xp.Text = if following then Util.comma(following.xp - profile.xp) .. " XP to go" else "Highest rank"
	setters.xp(if following then (profile.xp - info.xp) / (following.xp - info.xp) else 1)
end

local function drawBar()
	local profile = ClientState.profile
	for _, category in { "scanner", "camera", "light" } do
		-- "Advanced Scanner" reads as "Advanced" because the slot already says what it is.
		slots[category].name.Text = Equipment.ById[profile.equipped[category]].name:match("^%S+") or ""
	end
	for index = 1, 3 do
		local tool = profile.equipped.tools[index]
		slots["tool" .. index].name.Text = if tool and tool ~= "" then SHORT[tool] or Equipment.ById[tool].name else "Empty"
		slots["tool" .. index].name.TextColor3 = if tool and tool ~= "" then theme.text else theme.muted
	end
end

local function drawSlots()
	local lightMode = ClientState.attribute("Light", "off")
	slots.scanner.state.Text = if Scanner.active then "Scanning" elseif Scanner.target and Scanner.inRange then "Target in range" else "Ready"
	slots.scanner.stroke.Color = if Scanner.active or (Scanner.target and Scanner.inRange) then theme.accent else theme.line
	slots.camera.state.Text = if PhotoCamera.active then "Active" else "Ready"
	slots.camera.stroke.Color = if PhotoCamera.active then theme.accent else theme.line
	slots.light.state.Text = if lightMode == "off" then "Off" else lightMode:sub(1, 1):upper() .. lightMode:sub(2)
	slots.light.stroke.Color = if lightMode ~= "off" then Theme.Credits else theme.line
	for index = 1, 3 do
		local tool = ClientState.profile.equipped.tools[index]
		local entry = slots["tool" .. index]
		local ready = Tools.ready[tool or ""]
		local left = if ready then ready.at - os.clock() else 0
		if not tool or tool == "" then
			entry.state.Text = "See inventory"
		elseif left > 0 then
			entry.state.Text = math.ceil(left) .. " s"
		elseif tool == "tool_geo" or tool == "tool_nav" then
			entry.state.Text = "Always on"
		elseif tool == "tool_kit" then
			local target = Tools.sampleTarget()
			entry.state.Text = if target then target.species.name else "Nothing close"
		else
			entry.state.Text = "Ready"
		end
		entry.cooldown.Size = UDim2.fromScale(1, if ready and left > 0 then left / ready.length else 0)
	end
end

local function drawScan()
	local target = Scanner.target
	frames.Scan.Visible = target ~= nil and not PhotoCamera.active
	if not target then
		return
	end
	local _, features = ClientState.equipped("scanner")
	local known = Scanner.known(target)
	local rarity = Rarity[target.species.rarity]
	local root = ClientState.root()
	local distance = if root then (target.position - root.Position).Magnitude else 0
	labels.target.Text = if known then target.species.name else "Unknown species"
	labels.target.TextColor3 = if known or features.info then Color3.fromHex(rarity.color) else theme.text
	labels.targetDistance.Text = string.format("%d m", distance)
	if Scanner.active then
		labels.targetInfo.Text = "Scanning. Stay within range."
	elseif not Scanner.inRange then
		labels.targetInfo.Text = "Out of range. Move closer."
	elseif features.info then
		labels.targetInfo.Text = string.format("%s, %.1f m long. Data worth about %s Credits.", rarity.name, target.species.size, Util.comma(target.species.researchValue))
	else
		labels.targetInfo.Text = if known then rarity.name .. ". Scan again for more data." else "New discovery. Scan it to register the species."
	end
	setters.scan(Scanner.progress())
end

local function drawLens()
	if not PhotoCamera.active then
		return
	end
	local subject, quality = PhotoCamera.subject, PhotoCamera.quality
	if subject and quality then
		labels.subject.Text = if Scanner.known(subject) then subject.species.name else "Unknown species"
		labels.quality.Text = string.format("%d%%", quality * 100)
		labels.quality.TextColor3 = if quality > 0.7 then Theme.Good elseif quality > 0.4 then Theme.Credits else Theme.Bad
	else
		labels.subject.Text, labels.quality.Text = "No creature in frame", ""
	end
	labels.lens.Text = string.format("%.1fx zoom.  ", PhotoCamera.zoom) .. (if Input.Touch then "Fill the frame and hold steady." else "Click to shoot, scroll to zoom, Q to close.")
	setters.focus(PhotoCamera.focus())
end

local function drawEvent()
	local view = OceanEvents.current
	frames.Event.Visible = view ~= nil and not PhotoCamera.active
	if not view then
		return
	end
	local tint = Color3.fromHex(view.event.color)
	local root = ClientState.root()
	local distance = if root then (view.center - root.Position).Magnitude else 0
	labels.eventName.Text, labels.eventName.TextColor3 = view.event.name:upper(), tint
	labels.eventTime.Text = Util.duration(math.max(0, view.ends - workspace:GetServerTimeNow())) .. " left"
	labels.eventAction.Text = if distance > 320 then string.format("%s, %s m away", WorldMap.RegionById[view.region].name, Util.comma(distance)) else view.event.action
	setters.event(view.progress, tint)
end

local function drawStatus()
	local root = ClientState.root()
	local humanoid = ClientState.humanoid()
	local position = if root then root.Position else workspace.CurrentCamera.CFrame.Position
	local depth = math.max(0, -position.Y)
	local limit = ClientState.attribute("DepthLimit", 0)
	local region = WorldMap.RegionById[ClientState.attribute("Region", "coral")]
	labels.depth.Text = Util.comma(depth) .. " m"
	local ashore = ClientState.attribute("Station", nil) == "harbour" and ClientState.attribute("Dry", false)
	labels.region.Text = if ashore then "HAVEN HARBOUR" else region.name:upper()
	labels.region.TextColor3 = Color3.fromHex(if ashore then WorldMap.StationById.harbour.accent else region.accent)
	labels.limit.Text = "Limit " .. Util.comma(limit) .. " m"
	labels.limit.TextColor3 = if depth > limit then Theme.Bad elseif depth > limit * 0.85 then Theme.Credits else theme.muted
	local degrees = bearing(workspace.CurrentCamera.CFrame.LookVector)
	labels.heading.Text = string.format("%s  %03d", COMPASS[math.floor(degrees / 45 + 0.5) % 8 + 1], degrees)
	local heading = Tools.heading
	if heading then
		labels.nav.Text = string.format("%s  %s m  %s", heading.label, Util.comma(heading.distance), turn(heading.position - position))
	else
		local stationId = ClientState.attribute("Station", nil)
		labels.nav.Text = if stationId then "Docked at " .. WorldMap.StationById[stationId].name else ""
	end

	local oxygen, maximum = ClientState.attribute("Oxygen", 100), math.max(ClientState.attribute("OxygenMax", 100), 1)
	local dry, aboard = ClientState.attribute("Dry", false), Movement.submarine ~= nil
	labels.oxygenName.Text = if ashore then "OXYGEN  fresh air" elseif dry then "OXYGEN  station air" elseif aboard then "OXYGEN  cabin air" else "OXYGEN"
	labels.oxygen.Text = Util.duration(oxygen)
	setters.oxygen(oxygen / maximum, if oxygen / maximum < 0.25 then Theme.Bad else theme.accent)
	setters.health(if humanoid then humanoid.Health / math.max(humanoid.MaxHealth, 1) else 0)

	local warning = ""
	if humanoid and humanoid.Health <= 0 then
		warning = "Blacked out. The rescue drone is on its way."
	elseif depth > limit and not dry then
		warning = if ClientState.attribute("Calibrated", true) then "Too deep for your equipment" else "Equipment not calibrated for this region"
	elseif oxygen / maximum < 0.2 and not dry and not aboard then
		warning = "Oxygen low. Return to a station or the surface."
	end
	labels.warning.Text = warning

	local craft = Movement.submarine
	frames.Craft.Visible = craft ~= nil
	if craft and craft.PrimaryPart then
		local battery = craft:GetAttribute("Battery") :: number
		labels.craftName.Text = Submarines.ById[craft:GetAttribute("SubId") :: string].name
		labels.craftSpeed.Text = string.format("%d m/s", craft.PrimaryPart.AssemblyLinearVelocity.Magnitude)
		labels.craftBattery.Text = if battery <= 0 then "Battery flat: emergency power" else string.format("Battery %d%%   Hull rated to %s m", battery * 100, Util.comma(craft:GetAttribute("depth") :: number))
		labels.craftHint.Text = if Input.Touch then "" else (if Movement.mode == "drive" then "W to follow your view, Space and C for depth, X to leave" else "X to leave")
		setters.battery(battery, if battery < 0.2 then Theme.Bad else nil)
	end
end

function Hud.update(dt: number)
	-- The balance counts up to its new value.
	local goal = ClientState.profile.credits
	if shownCredits ~= goal then
		local delta = (goal - shownCredits) * math.clamp(dt * 7, 0, 1)
		shownCredits = if math.abs(goal - shownCredits) < 2 then goal else shownCredits + delta
		labels.credits.Text = Util.comma(shownCredits)
	end
	elapsed += dt
	if elapsed > 0.08 then
		elapsed = 0
		drawStatus()
		drawEvent()
		drawDirections()
		drawSlots()
		drawScan()
		drawLens()
	end
end

function Hud.start(gui: ScreenGui)
	buildIdentity(gui)
	buildLocation(gui)
	buildVitals(gui)
	buildBar(gui)
	buildTracker(gui)
	buildViewfinder(gui)
	buildTouch(gui)
	shownCredits = ClientState.profile.credits
	labels.credits.Text = Util.comma(shownCredits)
	drawIdentity()
	drawBar()
	drawTracker()
	ClientState.Changed:connect(function(changed: { [string]: boolean })
		if changed.xp then
			drawIdentity()
		end
		if changed.equipped or changed.owned then
			drawBar()
		end
		if changed.contracts or changed.expedition then
			drawTracker()
		end
	end)
end

return Hud
