--!strict
-- Teammates beside the identity card, and the card that asks about an invitation.
local Players = game:GetService("Players")
local Controllers = script.Parent.Parent.Controllers
local Input = require(Controllers.Input)
local PhotoCamera = require(Controllers.Camera)
local Team = require(Controllers.Team)
local Kit = require(script.Parent.Kit)
local MenuHost = require(script.Parent.MenuHost)
local Popups = require(script.Parent.Popups)
local Scale = require(script.Parent.Scale)
local Theme = require(script.Parent.Theme)

local WIDTH = 162

local TeamPanel = {}
local theme = Theme.Deep
local panel: Frame
local card: Frame
local rows: { { mate: Player, place: TextLabel, oxygen: (number, Color3?) -> () } } = {}
local elapsed = 0

local function drawPanel()
	for _, child in panel:GetChildren() do
		if child:IsA("GuiObject") then
			child:Destroy()
		end
	end
	table.clear(rows)
	local mine = Team.mine()
	local tint = if mine then Color3.fromHex(mine.color) else theme.accent
	local key = if Input.Touch then "" else "  " .. Input.label("Team")
	Kit.button(theme, (if mine then "Team " .. mine.name else "Dive together") .. key, "quiet", function()
		MenuHost.toggle("Team")
	end, { TextSize = 13, TextColor3 = tint, Size = UDim2.fromOffset(WIDTH, 32), BackgroundColor3 = theme.back, BackgroundTransparency = 0.22, LayoutOrder = 1, Parent = panel })
	for index, mate in Team.mates() do
		local row = Kit.frame({ Size = UDim2.fromOffset(WIDTH, 44), BackgroundColor3 = theme.back, BackgroundTransparency = 0.22, LayoutOrder = 1 + index, Parent = panel }, { Kit.corner(8) })
		Kit.text(mate.DisplayName, 13, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(10, 3), Size = UDim2.new(1, -20, 0, 17), Parent = row })
		local place = Kit.text("", 11, theme.muted, { Position = UDim2.fromOffset(10, 19), Size = UDim2.new(1, -20, 0, 14), Parent = row })
		local _, oxygen = Kit.meter(theme.raised, theme.accent, { Position = UDim2.fromOffset(10, 36), Size = UDim2.new(1, -20, 0, 4), Parent = row })
		table.insert(rows, { mate = mate, place = place, oxygen = oxygen })
	end
	if mine and Input.Touch then
		Kit.button(theme, "Mark a spot", "quiet", function()
			task.spawn(Team.ping)
		end, { TextSize = 13, Size = UDim2.fromOffset(WIDTH, 32), BackgroundColor3 = theme.back, BackgroundTransparency = 0.22, LayoutOrder = 20, Parent = panel })
	end
end

local function drawCard()
	card:ClearAllChildren()
	local invitation = Team.invitations[1]
	-- The Team window lists invitations itself.
	card.Visible = invitation ~= nil and MenuHost.current ~= "Team"
	if not card.Visible then
		return
	end
	local box = Kit.frame({ Size = UDim2.fromScale(1, 1), BackgroundColor3 = theme.back, BackgroundTransparency = 0.05, Active = true, Parent = card }, { Kit.corner(12), Kit.stroke(theme.accent, 2) })
	Kit.text(invitation.name .. (if invitation.note then " " .. invitation.note else " wants to dive with you"), 16, theme.text, { Font = Theme.Bold, TextXAlignment = Enum.TextXAlignment.Center, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -32, 0, 24), Parent = box })
	local function reply(accept: boolean)
		task.spawn(function()
			local ok, message = Team.answer(invitation.userId, accept)
			if accept or not ok then
				Popups.result(ok, message)
			end
		end)
	end
	Kit.button(theme, "Not now", "quiet", function()
		reply(false)
	end, { Position = UDim2.fromOffset(16, 44), Size = UDim2.new(0.5, -22, 0, 38), Parent = box })
	Kit.button(theme, "Join team", "primary", function()
		reply(true)
	end, { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -16, 0, 44), Size = UDim2.new(0.5, -22, 0, 38), Parent = box })
end

function TeamPanel.update(dt: number)
	elapsed += dt
	if elapsed < 0.25 then
		return
	end
	elapsed = 0
	for _, row in rows do
		if row.mate.Parent == Players then
			row.place.Text = Team.place(row.mate)
			local share = ((row.mate:GetAttribute("Oxygen") or 1) :: number) / math.max((row.mate:GetAttribute("OxygenMax") or 1) :: number, 1)
			row.oxygen(share, if share < 0.25 then Theme.Bad else theme.accent)
		end
	end
end

function TeamPanel.start(gui: ScreenGui)
	-- Shares the identity card's corner, so both scale together.
	local corner = Kit.frame({ Name = "TeamCorner", Position = UDim2.fromOffset(14, 10), Size = UDim2.fromOffset(276 + WIDTH, 260), Parent = gui })
	Scale.attach(corner)
	panel = Kit.frame({ Name = "TeamPanel", Position = UDim2.fromOffset(276, 0), Size = UDim2.new(0, WIDTH, 1, 0), Parent = corner }, { Kit.list(4) })
	card = Kit.frame({ Name = "TeamInvitation", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -170), Size = UDim2.fromOffset(400, 96), Visible = false, Parent = gui })
	Scale.attach(card)
	drawPanel()
	Team.Changed:connect(function()
		drawPanel()
		drawCard()
		if MenuHost.current == "Team" then
			MenuHost.refresh()
		end
	end)
	MenuHost.Toggled:connect(drawCard)
	Team.Message:connect(Popups.toast)
	PhotoCamera.Toggled:connect(function(on: boolean)
		corner.Visible = not on
	end)
end

return TeamPanel
