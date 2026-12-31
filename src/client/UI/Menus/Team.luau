--!strict
-- Dive team: members, invitations and everyone else on this server.
local Players = game:GetService("Players")
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Teams = require(Abyssal.Config.Teams)
local Controllers = script.Parent.Parent.Parent.Controllers
local ClientState = require(Controllers.ClientState)
local Input = require(Controllers.Input)
local Team = require(Controllers.Team)
local Waypoint = require(Controllers.Waypoint)
local Kit = require(script.Parent.Parent.Kit)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Popups = require(script.Parent.Parent.Popups)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local BONUSES = {
	string.format("+%d%% XP while a teammate is within %d m", Teams.XpBonus * 100, Teams.Range),
	"Scans, photos, samples and minerals count for the contracts and expeditions of everyone nearby",
	string.format("When a teammate finds a new species, you get %d%% of its value on top", Teams.FindShare * 100),
	"Only teammates can board your submarine",
}

local function rank(player: Player): string
	local stats = player:FindFirstChild("leaderstats")
	local value = stats and stats:FindFirstChild("Rank") :: StringValue?
	return if value then value.Value else ""
end

return {
	title = "Dive Team",
	subtitle = "Explore with up to " .. (Teams.Max - 1) .. " friends",
	watch = { "regions" },
	build = function(body: Frame, theme: Theme.Theme)
		local self = {}

		local function person(parent: Instance, player: Player, order: number, note: string, tint: Color3): Frame
			local row = Kit.frame({ Size = UDim2.new(1, -8, 0, 62), BackgroundColor3 = theme.back, LayoutOrder = order, Parent = parent }, { Kit.corner(8) })
			Kit.text(player.DisplayName, 16, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(14, 9), Size = UDim2.new(0.5, -14, 0, 22), Parent = row })
			Kit.text(note, 12, tint, { Position = UDim2.fromOffset(14, 32), Size = UDim2.new(0.5, -14, 0, 18), Parent = row })
			return row
		end
		-- Buttons fill a row from the right.
		local function buttons(row: Frame, list: { { any } })
			local x = -10
			for _, entry in list do
				local width: number = entry[4] or 84
				Kit.button(theme, entry[1], entry[2], entry[3], { TextSize = 13, AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, x, 0.5, 0), Size = UDim2.fromOffset(width, 36), Parent = row })
				x -= width + 6
			end
		end
		local function invite()
			task.spawn(function()
				local ok, message = Team.inviteFriends()
				if not ok then
					Popups.result(false, message)
				end
			end)
		end

		local function drawTeam(panel: Frame)
			local mine = Team.mine()
			if not mine then
				Kit.text("You are diving alone", 20, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(18, 14), Size = UDim2.new(1, -36, 0, 28), Parent = panel })
				Kit.text("Invite someone on the right to start a team. As a team you get:", 14, theme.muted, { Position = UDim2.fromOffset(18, 44), Size = UDim2.new(1, -36, 0, 20), Parent = panel })
				for index, bonus in BONUSES do
					local row = Kit.frame({ Position = UDim2.fromOffset(18, 24 + index * 58), Size = UDim2.new(1, -36, 0, 50), BackgroundColor3 = theme.raised, Parent = panel }, { Kit.corner(8) })
					Kit.text(bonus, 14, theme.text, { TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Center, Position = UDim2.fromOffset(14, 5), Size = UDim2.new(1, -28, 1, -10), Parent = row }).TextYAlignment = Enum.TextYAlignment.Center
				end
				return
			end
			local tint = Color3.fromHex(mine.color)
			local mates = Team.mates()
			local leading = ClientState.attribute("TeamLead", false)
			Kit.text("Team " .. mine.name, 20, tint, { Font = Theme.Bold, Position = UDim2.fromOffset(18, 14), Size = UDim2.new(0.6, 0, 0, 28), Parent = panel })
			Kit.text(#mates + 1 .. " / " .. Teams.Max, 14, theme.muted, { Font = Theme.Medium, AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -18, 0, 18), Size = UDim2.fromOffset(80, 20), TextXAlignment = Enum.TextXAlignment.Right, Parent = panel })
			local list = Kit.scroll({ Position = UDim2.fromOffset(18, 50), Size = UDim2.new(1, -28, 1, -180), Parent = panel }, { Kit.list(6) })
			person(list, ClientState.player, 1, (if leading then "You, team leader" else "You") .. "  /  " .. rank(ClientState.player), tint)
			for index, mate in mates do
				local row = person(list, mate, 1 + index, (if mate:GetAttribute("TeamLead") then "Leader  /  " else "") .. Team.place(mate), theme.muted)
				local options: { { any } } = {
					{ "Go to", "primary", function()
						MenuHost.close()
						if Shared.station() then
							Shared.request("TeamTravel", mate.UserId)
						else
							local position = Team.position(mate)
							if position then
								Waypoint.set(position, mate.DisplayName)
								Popups.toast("Their marker shows the way. From a station, Go to takes the transit pod instead.")
							end
						end
					end, 66 },
				}
				if leading then
					table.insert(options, { "Lead", "quiet", function()
						Shared.request("TeamLeader", mate.UserId)
					end, 56 })
					table.insert(options, { "Remove", "danger", function()
						Shared.request("TeamKick", mate.UserId)
					end, 72 })
				end
				buttons(row, options)
			end
			Kit.text((if Input.Touch then "Mark a spot points something out" else "Press " .. Input.label("Ping") .. " to point something out") .. ", and type /team in chat to talk only to your team. Bonuses work within " .. Teams.Range .. " m of each other.", 13, theme.muted, { TextWrapped = true, AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 18, 1, -68), Size = UDim2.new(1, -36, 0, 48), Parent = panel })
			Kit.button(theme, "Leave team", "danger", function()
				Shared.request("TeamLeave")
			end, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 18, 1, -16), Size = UDim2.new(1, -36, 0, 40), Parent = panel })
		end

		local function drawDivers(panel: Frame)
			Kit.text("Divers in this server", 20, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(18, 14), Size = UDim2.new(1, -36, 0, 28), Parent = panel })
			local list = Kit.scroll({ Position = UDim2.fromOffset(18, 50), Size = UDim2.new(1, -28, 1, -122), Parent = panel }, { Kit.list(6) })
			local asking: { [number]: boolean } = {}
			for index, invitation in Team.invitations do
				local from = Players:GetPlayerByUserId(invitation.userId)
				if from then
					asking[from.UserId] = true
					buttons(person(list, from, index, "Invited you", theme.accent), {
						{ "Join", "primary", function()
							task.spawn(function()
								local ok, message = Team.answer(from.UserId, true)
								Popups.result(ok, message)
							end)
						end },
						{ "Not now", "quiet", function()
							task.spawn(Team.answer, from.UserId, false)
						end },
					})
				end
			end
			local others = 0
			local mine = ClientState.attribute("Team", nil)
			local full = #Team.mates() + 1 >= Teams.Max
			for _, player in Players:GetPlayers() do
				if player == ClientState.player or asking[player.UserId] or (mine and player:GetAttribute("Team") == mine) then
					continue
				end
				others += 1
				local friend = Team.isFriend(player)
				local theirs = Teams.List[(player:GetAttribute("Team") or 0) :: number]
				local row = person(list, player, (if friend then 100 else 200) + others, if theirs then "In Team " .. theirs.name else (if friend then "Friend  /  " else "") .. rank(player), if friend then Theme.Good else theme.muted)
				if not theirs and not full then
					buttons(row, { { "Invite", "primary", function()
						Shared.request("TeamInvite", player.UserId)
					end } })
				end
			end
			if others == 0 and next(asking) == nil then
				Kit.text("Nobody else is here yet. Invite your friends and they will join this server.", 14, theme.muted, { TextWrapped = true, Size = UDim2.new(1, -8, 0, 44), Parent = list })
			end
			Kit.button(theme, "Invite friends from Roblox", "primary", invite, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 18, 1, -16), Size = UDim2.new(1, -36, 0, 44), Parent = panel })
		end

		function self.refresh()
			body:ClearAllChildren()
			drawTeam(Kit.frame({ Size = UDim2.new(0.55, -7, 1, 0), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) }))
			drawDivers(Kit.frame({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.new(0.45, -7, 1, 0), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) }))
		end
		self.refresh()
		return self
	end,
}
