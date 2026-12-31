--!strict
-- Opens one full-size window at a time and keeps it in step with the player's save.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Signal = require(Shared.Signal)
local Util = require(Shared.Util)
local ClientState = require(script.Parent.Parent.Controllers.ClientState)
local Sound = require(script.Parent.Parent.Controllers.Sound)
local Kit = require(script.Parent.Kit)
local Scale = require(script.Parent.Scale)
local Theme = require(script.Parent.Theme)

export type Menu = {
	title: string,
	subtitle: string?,
	premium: boolean?,
	watch: { string }, -- profile keys that redraw the menu when they change
	build: (body: Frame, theme: Theme.Theme, parameter: any) -> { refresh: () -> () },
}

local MenuHost = {}
MenuHost.Toggled = Signal.new() -- (openMenuName or nil)
MenuHost.current = nil :: string?

local menus: { [string]: Menu } = {}
local screen: ScreenGui
local view: any = nil
local window: Frame? = nil
local creditLabel: TextLabel? = nil
local refreshQueued = false

function MenuHost.register(name: string, menu: Menu)
	menus[name] = menu
end

local function shut(): boolean
	if window then
		window:Destroy()
		window, view, creditLabel = nil, nil, nil
		MenuHost.current = nil
		MenuHost.Toggled:fire(nil)
		return true
	end
	return false
end

function MenuHost.close()
	if shut() then
		Sound.play("close")
	end
end

function MenuHost.open(name: string, parameter: any?)
	local menu = menus[name]
	if not menu then
		return
	end
	shut()
	Sound.play("open")
	local theme = if menu.premium then Theme.Premium else Theme.Deep
	local frame = Kit.frame({ Name = "Window", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(1010, 624), BackgroundColor3 = theme.back, BackgroundTransparency = 0.03, Active = true, Parent = screen }, { Kit.corner(14), Kit.stroke(theme.line, if menu.premium then 2 else 1) })
	window = frame
	Scale.attach(frame)
	local header = Kit.frame({ Size = UDim2.new(1, 0, 0, 62), Parent = frame })
	Kit.text(menu.title, 24, if menu.premium then theme.accent else theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(20, if menu.subtitle then 9 else 16), Size = UDim2.new(0.6, 0, 0, 30), Parent = header })
	if menu.subtitle then
		Kit.text(menu.subtitle, 13, theme.muted, { Position = UDim2.fromOffset(20, 37), Size = UDim2.new(0.6, 0, 0, 18), Parent = header })
	end
	creditLabel = Kit.text(Util.comma(ClientState.profile.credits) .. " Credits", 17, Theme.Credits, { Font = Theme.Bold, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -72, 0, 16), Size = UDim2.fromOffset(260, 30), TextXAlignment = Enum.TextXAlignment.Right, Parent = header })
	Kit.button(theme, "X", "quiet", MenuHost.close, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 11), Size = UDim2.fromOffset(42, 40), Modal = true, Parent = header }) -- Modal frees the mouse in first person
	Kit.frame({ Position = UDim2.fromOffset(0, 62), Size = UDim2.new(1, 0, 0, 1), BackgroundColor3 = theme.line, BackgroundTransparency = 0.4, Parent = frame })
	local body = Kit.frame({ Name = "Body", Position = UDim2.fromOffset(18, 76), Size = UDim2.new(1, -36, 1, -92), Parent = frame })
	MenuHost.current = name
	view = menu.build(body, theme, parameter)
	MenuHost.Toggled:fire(name)
end

function MenuHost.toggle(name: string)
	if MenuHost.current == name then
		MenuHost.close()
	else
		MenuHost.open(name)
	end
end

function MenuHost.refresh()
	if view and not refreshQueued then
		refreshQueued = true
		task.defer(function()
			refreshQueued = false
			if view then
				view.refresh()
			end
		end)
	end
end

function MenuHost.start(gui: ScreenGui)
	screen = gui
	ClientState.Changed:connect(function(changed: { [string]: boolean })
		local label = creditLabel
		if changed.credits and label then
			label.Text = Util.comma(ClientState.profile.credits) .. " Credits"
		end
		local name = MenuHost.current
		if name then
			for _, key in menus[name].watch do
				if changed[key] then
					MenuHost.refresh()
					return
				end
			end
		end
	end)
end

return MenuHost
