--!strict
-- Client entry point: loads the save, builds the interface and runs every controller once per frame.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Tips = require(Shared.Config.Tips)
local WorldMap = require(Shared.Logic.WorldMap)

local Controllers, UI = script.Parent.Controllers, script.Parent.UI
local ClientState = require(Controllers.ClientState)
local Creatures = require(Controllers.Creatures)
local Decor = require(Controllers.Decor)
local Environment = require(Controllers.Environment)
local Guidance = require(Controllers.Guidance)
local Harbour = require(Controllers.Harbour)
local OceanEvents = require(Controllers.OceanEvents)
local Input = require(Controllers.Input)
local Lamps = require(Controllers.Lamps)
local Markers = require(Controllers.Markers)
local Movement = require(Controllers.Movement)
local PhotoCamera = require(Controllers.Camera)
local Scanner = require(Controllers.Scanner)
local Settings = require(Controllers.Settings)
local Effects = require(Controllers.Effects)
local Sound = require(Controllers.Sound)
local Soundscape = require(Controllers.Soundscape)
local Team = require(Controllers.Team)
local Tools = require(Controllers.Tools)
local Hud = require(UI.Hud)
local Hints = require(UI.Hints)
local Kit = require(UI.Kit)
local MenuHost = require(UI.MenuHost)
local Popups = require(UI.Popups)
local Scale = require(UI.Scale)
local TeamPanel = require(UI.TeamPanel)
local Theme = require(UI.Theme)

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local function screen(name: string, order: number): ScreenGui
	return Kit.new("ScreenGui", { Name = name, ResetOnSpawn = false, DisplayOrder = order, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, Parent = playerGui })
end

-- Loading screen, shown until the save has arrived and the sea around the player exists.
Scale.start()
local loading = screen("AbyssalLoading", 50)
loading.IgnoreGuiInset = true
local curtain = Kit.frame({ Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromHex("031019"), Parent = loading }, {
	Kit.new("UIGradient", { Rotation = 90, Color = ColorSequence.new(Color3.fromHex("FFFFFF"), Color3.fromHex("6E8794")) }),
})
Kit.text("ABYSSAL", 64, Theme.Deep.text, { Font = Theme.Bold, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromScale(0, 0.38), Size = UDim2.new(1, 0, 0, 76), Parent = curtain })
local status = Kit.text("Contacting the research network", 16, Theme.Deep.muted, { TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.new(0, 0, 0.38, 84), Size = UDim2.new(1, 0, 0, 24), Parent = curtain })

-- A new hint every few seconds while the player waits.
local hint = Kit.text("", 17, Theme.Deep.text, { TextXAlignment = Enum.TextXAlignment.Center, TextWrapped = true, AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromScale(0.5, 0.88), Size = UDim2.new(0.8, 0, 0, 52), Parent = curtain })
task.spawn(function()
	local all: { string } = {}
	for _, section in Tips do
		for _, tip in section.list do
			table.insert(all, tip[2])
		end
	end
	while loading.Parent do
		hint.Text = "Tip: " .. Hints(all[math.random(#all)])
		task.wait(6)
	end
end)

for _, menu in UI.Menus:GetChildren() do
	if menu.Name ~= "Shared" then
		MenuHost.register(menu.Name, (require :: any)(menu))
	end
end

ClientState.start()
Input.start()
Settings.Changed:connect(function()
	Sound.volume, Sound.music = Settings.volume, Settings.music
end)
Settings.start()
Sound.start()
Environment.start()
Decor.start()
Creatures.start()
Effects.start()
Markers.start(screen("AbyssalMarkers", 1))
Lamps.start()
Movement.start()
Popups.start(screen("AbyssalPopups", 20))
Scanner.start()
PhotoCamera.start()
Tools.start()
Soundscape.start()
Team.start()
local hudScreen = screen("AbyssalHud", 5)
Hud.start(hudScreen)
TeamPanel.start(hudScreen)
MenuHost.start(screen("AbyssalMenus", 10))

for _, kind in { Enum.CoreGuiType.Backpack, Enum.CoreGuiType.Health, Enum.CoreGuiType.PlayerList } do
	pcall(function()
		StarterGui:SetCoreGuiEnabled(kind, false)
	end)
end

local actions: { [string]: () -> () } = {
	Scan = Scanner.toggle,
	Camera = PhotoCamera.toggle,
	Light = Tools.cycleLight,
	Sample = Tools.sample,
	Ping = Team.ping,
	Tool1 = function()
		Tools.use(1)
	end,
	Tool2 = function()
		Tools.use(2)
	end,
	Tool3 = function()
		Tools.use(3)
	end,
}
Input.Action:connect(function(action: string)
	if actions[action] then
		if not MenuHost.current then
			actions[action]()
		end
	else
		MenuHost.toggle(action)
	end
end)
MenuHost.Toggled:connect(function(name: string?)
	if name then
		PhotoCamera.close()
	end
end)
Net.event("OpenMenu").OnClientEvent:Connect(function(name: string, parameter: any?)
	MenuHost.open(name, parameter)
end)

-- The camera script runs at Camera priority; world visuals follow it.
RunService:BindToRenderStep("AbyssalWorld", Enum.RenderPriority.Camera.Value + 1, function(dt: number)
	Environment.update(dt)
	Creatures.update(dt)
	Effects.update(dt)
	OceanEvents.update(dt)
	Lamps.update()
	PhotoCamera.update(dt)
	Markers.update()
end)
RunService.Heartbeat:Connect(function(dt: number)
	Settings.update(dt)
	Movement.update(dt)
	Decor.update(dt)
	Scanner.update(dt)
	Tools.update(dt)
	Team.update(dt)
	Guidance.update(dt)
	TeamPanel.update(dt)
	Hud.update(dt)
	Soundscape.update(dt)
	Harbour.update(dt)
end)

-- Lift the curtain once the seabed near the spawn has been generated.
task.spawn(function()
	local deadline = os.clock() + 45
	while os.clock() < deadline do
		local progress = (workspace:GetAttribute("TerrainReady") or 0) :: number
		local root = ClientState.root()
		if root and WorldMap.stationAt(root.Position) and progress > 0.3 then
			break
		end
		status.Text = if progress > 0 then string.format("Charting the seabed  %d%%", progress * 100) else "Preparing your dive"
		task.wait(0.2)
	end
	status.Text = "Diving"
	Kit.tween(curtain, 0.8, { BackgroundTransparency = 1 })
	for _, child in curtain:GetChildren() do
		if child:IsA("TextLabel") then
			Kit.tween(child, 0.5, { TextTransparency = 1 })
		end
	end
	task.wait(0.9)
	loading:Destroy()
	if ClientState.profile.stats.scans == 0 then
		Popups.toast(if Input.Touch then "Welcome to Haven Harbour. Walk down the pier, jump in, look at a fish and tap the scanner." else "Welcome to Haven Harbour. Walk down the pier behind you, jump in, look at a fish and press F to scan it.")
		task.wait(5)
		Popups.toast(if Input.Touch then "Sell what you find at any terminal, or haggle for more in the Trading Hall." else "Q opens your camera. Sell what you find at any terminal, or haggle for more in the Trading Hall.")
	end
end)
