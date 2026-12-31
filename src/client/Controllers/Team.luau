--!strict
-- The local view of the dive team: who is in it, where they are, their pings and open invitations.
local Players = game:GetService("Players")
local SocialService = game:GetService("SocialService")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Signal = require(Shared.Signal)
local Teams = require(Shared.Config.Teams)
local WorldMap = require(Shared.Logic.WorldMap)
local ClientState = require(script.Parent.ClientState)
local Markers = require(script.Parent.Markers)
local Scanner = require(script.Parent.Scanner)
local Sound = require(script.Parent.Sound)

export type Invitation = { userId: number, name: string, note: string?, ends: number }

local Team = {}
Team.Changed = Signal.new() -- () members or invitations changed
Team.Message = Signal.new() -- (text: string, color: Color3)
Team.invitations = {} :: { Invitation }

local friends: { [number]: boolean } = {}
local signature = ""
local elapsed = 1

-- Name and colour of the player's team, or nil.
function Team.mine(): { name: string, color: string }?
	return Teams.List[ClientState.attribute("Team", 0)]
end

-- Everyone else on the team, in a steady order.
function Team.mates(): { Player }
	local slot = ClientState.attribute("Team", nil)
	local found = {}
	if slot then
		for _, player in Players:GetPlayers() do
			if player ~= ClientState.player and player:GetAttribute("Team") == slot then
				table.insert(found, player)
			end
		end
		table.sort(found, function(a: Player, b: Player): boolean
			return a.UserId < b.UserId
		end)
	end
	return found
end

-- Exact while the character is near enough to be streamed in, otherwise what the server last shared.
function Team.position(mate: Player): Vector3?
	local character = mate.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	return if root then root.Position else mate:GetAttribute("TeamAt") :: Vector3?
end

-- "Haven Harbour", "Blue Expanse  212 m"
function Team.place(mate: Player): string
	local station = WorldMap.StationById[(mate:GetAttribute("Station") or "") :: string]
	if station and mate:GetAttribute("Dry") then
		return station.name
	end
	local position = Team.position(mate)
	if not position then
		return "On the way"
	end
	local region = WorldMap.RegionById[(mate:GetAttribute("Region") or "coral") :: string]
	return string.format("%s  %d m", region.name, math.max(0, -position.Y))
end

-- Looks up friendship once per player; false until the answer arrives.
function Team.isFriend(player: Player): boolean
	if friends[player.UserId] == nil then
		friends[player.UserId] = false
		task.spawn(function()
			local ok, result = pcall(function(): boolean
				return ClientState.player:IsFriendsWithAsync(player.UserId)
			end)
			if ok and result then
				friends[player.UserId] = true
				Team.Changed:fire()
			end
		end)
	end
	return friends[player.UserId]
end

-- Roblox's own window for inviting friends who are not in the game.
function Team.inviteFriends(): (boolean, string?)
	local ok, allowed = pcall(function(): boolean
		return SocialService:CanSendGameInviteAsync(ClientState.player)
	end)
	if not ok or not allowed then
		return false, "Roblox does not allow invitations on this account right now."
	end
	local opened = pcall(function()
		local options = Instance.new("ExperienceInviteOptions")
		options.LaunchData = "team:" .. ClientState.player.UserId
		SocialService:PromptGameInvite(ClientState.player, options)
	end)
	return opened, if opened then nil else "The invitation window could not open. Try again in a moment."
end

function Team.answer(userId: number, accept: boolean): (boolean, any)
	for index, invitation in Team.invitations do
		if invitation.userId == userId then
			table.remove(Team.invitations, index)
			break
		end
	end
	Team.Changed:fire()
	return Net.call("TeamAnswer", userId, accept)
end

-- Marks what the player is looking at for the whole team.
function Team.ping()
	if not Team.mine() then
		Team.Message:fire("Join a team to mark places for each other.", Color3.fromHex("FF6B6B"))
		return
	end
	local root = ClientState.root()
	local camera = workspace.CurrentCamera
	if not root or not camera then
		return
	end
	local position: Vector3
	local target = Scanner.target
	if target then
		position = target.position
	else
		local parameters = RaycastParams.new()
		parameters.FilterType = Enum.RaycastFilterType.Exclude
		parameters.FilterDescendantsInstances = { ClientState.player.Character :: Instance }
		parameters.IgnoreWater = true
		local look = camera.CFrame.LookVector
		local hit = workspace:Raycast(camera.CFrame.Position, look * (Teams.PingRange - 60), parameters)
		position = if hit then hit.Position else root.Position + look * 60
	end
	local ok, message = Net.call("TeamPing", position)
	if not ok and type(message) == "string" then
		Team.Message:fire(message, Color3.fromHex("FF6B6B"))
	end
end

local function drawMarkers()
	local mine = Team.mine()
	local keep: { [string]: boolean } = {}
	if mine then
		for _, mate in Team.mates() do
			local key = "team:" .. mine.name .. mate.UserId
			keep[key] = true
			Markers.set(key, {
				position = function(): Vector3?
					local position = Team.position(mate)
					return if position then position + Vector3.new(0, 5, 0) else nil
				end,
				text = mate.DisplayName, color = Color3.fromHex(mine.color), size = 9,
			})
		end
	end
	Markers.prune("team:", keep)
end

function Team.update(dt: number)
	elapsed += dt
	if elapsed < 0.25 then
		return
	end
	elapsed = 0
	drawMarkers()
	local now = os.clock()
	for index = #Team.invitations, 1, -1 do
		local from = Players:GetPlayerByUserId(Team.invitations[index].userId)
		if now > Team.invitations[index].ends or not from or Team.mine() then
			table.remove(Team.invitations, index)
		end
	end
	-- Compare against last time instead of listening to every player's attributes.
	local parts = {}
	for _, player in Players:GetPlayers() do
		table.insert(parts, table.concat({ tostring(player.UserId), tostring(player:GetAttribute("Team")), tostring(player:GetAttribute("TeamLead")) }, ":"))
	end
	for _, invitation in Team.invitations do
		table.insert(parts, "i" .. invitation.userId)
	end
	local current = table.concat(parts, " ")
	if current ~= signature then
		signature = current
		Team.Changed:fire()
	end
end

function Team.start()
	Net.event("Team").OnClientEvent:Connect(function(info: any)
		if info.kind == "invite" then
			for index, invitation in Team.invitations do
				if invitation.userId == info.userId then
					table.remove(Team.invitations, index)
					break
				end
			end
			table.insert(Team.invitations, { userId = info.userId, name = info.name, note = info.note, ends = os.clock() + info.seconds })
			Sound.play("landmark")
			Team.Changed:fire()
		elseif info.kind == "ping" then
			local mine = Team.mine()
			Markers.clear("teamping:" .. info.userId) -- one per diver
			Markers.set("teamping:" .. info.userId, { position = info.position, text = info.name .. ": look here", color = Color3.fromHex(if mine then mine.color else "FFFFFF"), size = 18, untilTime = os.clock() + Teams.PingSeconds })
			Sound.play("sonar")
		end
	end)
end

return Team
