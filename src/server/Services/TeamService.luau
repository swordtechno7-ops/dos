--!strict
-- Dive teams. A team exists while it has at least two members and lives only on this server.
-- Clients read who is in which team from player attributes: Team (index in Config/Teams), TeamLead and,
-- because distant characters are not streamed in, TeamAt (rough position).
local Players = game:GetService("Players")
local RobloxTeams = game:GetService("Teams")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Net = require(Shared.Net)
local Species = require(Shared.Config.Species)
local Teams = require(Shared.Config.Teams)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local CharacterService = require(script.Parent.CharacterService)
local DataService = require(script.Parent.DataService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

type Squad = { slot: number, leader: Player, members: { Player }, object: Team }

local TeamService = {}
local bySlot: { [number]: Squad } = {}
local teamOf: { [Player]: Squad } = {}
local invites: { [Player]: { [Player]: number } } = {} -- [invited][inviter] = expiry
local quiet: { [string]: number } = {} -- "inviter:invited" = when they may be asked again
local lost: { [number]: { squad: Squad, friends: { number }, untilTime: number } } = {} -- by user ID, after a disconnect
local lastPing: { [Player]: number } = {}

local function send(player: Player, info: { [string]: any })
	Net.event("Team"):FireClient(player, info)
end

local function tell(team: Squad, text: string, except: Player?)
	for _, member in team.members do
		if member ~= except then
			ProgressService.notify(member, text, "team")
		end
	end
end

local function publish(team: Squad)
	for _, member in team.members do
		member:SetAttribute("Team", team.slot)
		member:SetAttribute("TeamLead", member == team.leader)
	end
end

local function add(team: Squad, player: Player)
	table.insert(team.members, player)
	teamOf[player] = team
	invites[player] = nil
	player.Team = team.object -- private chat with /team
	publish(team)
end

local function create(leader: Player): Squad?
	for slot, info in Teams.List do
		if not bySlot[slot] then
			local object = Instance.new("Team")
			object.Name = "Team " .. info.name
			object.TeamColor = (BrickColor.new :: any)(info.chat)
			object.AutoAssignable = false
			object.Parent = RobloxTeams
			local team: Squad = { slot = slot, leader = leader, members = {}, object = object }
			bySlot[slot] = team
			add(team, leader)
			return team
		end
	end
	return nil
end

local function release(player: Player)
	teamOf[player] = nil
	player:SetAttribute("Team", nil)
	player:SetAttribute("TeamLead", nil)
	player:SetAttribute("TeamAt", nil)
	player.Team = nil
	player.Neutral = true
end

local function remove(player: Player, reason: string)
	local team = teamOf[player]
	if not team then
		return
	end
	table.remove(team.members, table.find(team.members, player) or #team.members)
	release(player)
	tell(team, player.DisplayName .. reason)
	if #team.members >= 2 then
		if team.leader == player then
			team.leader = team.members[1]
			tell(team, team.leader.DisplayName .. " now leads the team.")
		end
		publish(team)
		return
	end
	for _, member in table.clone(team.members) do
		release(member)
	end
	bySlot[team.slot] = nil
	team.object:Destroy()
end

-- Someone who left on purpose is not a reason to bring others back to them.
local function forget(player: Player)
	for _, memory in lost do
		local index = table.find(memory.friends, player.UserId)
		if index then
			table.remove(memory.friends, index)
		end
	end
end

function TeamService.members(player: Player): { Player }
	local team = teamOf[player]
	return if team then table.clone(team.members) else {}
end

-- Puts two people in one team. Every check that can fail happens here, at the moment of joining.
local function unite(host: Player, guest: Player): (boolean, string)
	if host == guest or host.Parent ~= Players or not DataService.get(host) then
		return false, "They are no longer here."
	end
	if teamOf[guest] then
		return false, "You are already in a team. Leave it first."
	end
	local team = teamOf[host]
	if team and #team.members >= Teams.Max then
		return false, "That team is full."
	end
	team = team or create(host)
	if not team then
		return false, "Every team colour is in use. Try again later."
	end
	tell(team, guest.DisplayName .. " joined the team.")
	add(team, guest)
	return true, "You are in Team " .. Teams.List[team.slot].name .. ". Type /team in chat to talk to it."
end

local function invite(from: Player, target: Player, note: string?)
	local list = invites[target] or {}
	invites[target] = list
	list[from] = os.clock() + Teams.InviteSeconds
	quiet[from.UserId .. ":" .. target.UserId] = os.clock() + Teams.InviteCooldown
	send(target, { kind = "invite", userId = from.UserId, name = from.DisplayName, seconds = Teams.InviteSeconds, note = note })
end

local function invited(player: Player, from: Player): boolean
	local expires = invites[player] and invites[player][from]
	return expires ~= nil and os.clock() < expires
end

local function playerFrom(userId: number): Player?
	local player = Players:GetPlayerByUserId(userId)
	return if player and DataService.get(player) then player else nil
end

local function bindRequests()
	Requests.bind("TeamInvite", function(player, _profile, userId)
		local target = playerFrom(userId)
		if not target or target == player then
			return false, "They are no longer here."
		end
		local team, theirs = teamOf[player], teamOf[target]
		if theirs then
			return false, if theirs == team then target.DisplayName .. " is already on your team." else target.DisplayName .. " is already in a team."
		end
		if invited(player, target) and not team then
			return unite(target, player) -- both asked
		end
		if team and #team.members >= Teams.Max then
			return false, "Your team is full."
		end
		if os.clock() < (quiet[player.UserId .. ":" .. target.UserId] or 0) then
			return false, "Give " .. target.DisplayName .. " a moment to answer."
		end
		invite(player, target)
		return true, "Invitation sent to " .. target.DisplayName .. "."
	end)

	Requests.bind("TeamAnswer", function(player, _profile, userId, accept)
		local from = Players:GetPlayerByUserId(userId)
		if not from or not invited(player, from) then
			return false, "That invitation has expired."
		end
		invites[player][from] = nil
		if not accept then
			quiet[from.UserId .. ":" .. player.UserId] = os.clock() + Teams.DeclineCooldown
			ProgressService.notify(from, player.DisplayName .. " declined.", "team")
			return true
		end
		return unite(from, player)
	end)

	Requests.bind("TeamLeave", function(player)
		if not teamOf[player] then
			return false, "You are not in a team."
		end
		remove(player, " left the team.")
		forget(player)
		return true, "You left the team."
	end)

	-- Leader only.
	local function subordinate(player: Player, userId: number): Player?
		local team, target = teamOf[player], Players:GetPlayerByUserId(userId)
		return if team and team.leader == player and target and target ~= player and teamOf[target] == team then target else nil
	end
	Requests.bind("TeamKick", function(player, _profile, userId)
		local target = subordinate(player, userId)
		if not target then
			return false, "Only the team leader can do that."
		end
		quiet[target.UserId .. ":" .. player.UserId] = os.clock() + Teams.DeclineCooldown
		remove(target, " was removed from the team.")
		forget(target)
		ProgressService.notify(target, "You were removed from the team.", "team")
		return true
	end)
	Requests.bind("TeamLeader", function(player, _profile, userId)
		local target = subordinate(player, userId)
		if not target then
			return false, "Only the team leader can do that."
		end
		local team = teamOf[player]
		team.leader = target
		publish(team)
		tell(team, target.DisplayName .. " now leads the team.")
		return true
	end)

	-- A marker everyone on the team can see.
	Requests.bind("TeamPing", function(player, _profile, position)
		local team, root = teamOf[player], PresenceService.root(player)
		if not team then
			return false, "Join a team to mark places for each other."
		end
		if not root or (position - root.Position).Magnitude > Teams.PingRange then
			return false, "Too far away to mark."
		end
		if os.clock() - (lastPing[player] or -math.huge) < 1 then
			return false
		end
		lastPing[player] = os.clock()
		for _, member in team.members do
			send(member, { kind = "ping", userId = player.UserId, name = player.DisplayName, position = position })
		end
		return true
	end)

	-- Station transit to wherever a teammate is. Regions still have to be unlocked, but not visited before.
	Requests.bind("TeamTravel", function(player, profile, userId)
		local team, target = teamOf[player], Players:GetPlayerByUserId(userId)
		local root = target and PresenceService.root(target)
		if not team or not target or target == player or teamOf[target] ~= team or not root then
			return false, "They are not on your team right now."
		end
		local stationId = WorldMap.stationAt(root.Position) or (target:GetAttribute("Region") or "coral") :: string
		if stationId ~= "harbour" and not profile.regions[stationId] then
			return false, "Unlock the " .. WorldMap.RegionById[stationId].name .. " to follow " .. target.DisplayName .. "."
		end
		return CharacterService.transit(player, profile, stationId)
	end)
end

-- Someone arrived. Bring them back to the team they dropped out of, or tell their friend they came.
local function arrive(player: Player)
	local memory = lost[player.UserId]
	lost[player.UserId] = nil
	if memory and os.clock() < memory.untilTime then
		for _, userId in memory.friends do
			local friend = playerFrom(userId)
			if friend and (teamOf[friend] == nil or teamOf[friend] == memory.squad) and unite(friend, player) then
				ProgressService.notify(player, "Welcome back to the team.", "team")
				return
			end
		end
	end
	-- The friend is asked, never the newcomer's word taken: launch data can be made up by anyone.
	local ok, join = pcall(function(): any
		return player:GetJoinData()
	end)
	if ok and join then
		local launch = string.match(tostring(join.LaunchData), "^team:(%d+)$")
		local host = playerFrom(tonumber(join.ReferredByPlayerId) or 0) or playerFrom(tonumber(launch or "") or 0)
		if host and host ~= player and #TeamService.members(host) < Teams.Max then
			invite(player, host, "came through your invitation")
		end
	end
end

function TeamService.start()
	bindRequests()
	DataService.Loaded:connect(arrive)

	Players.PlayerRemoving:Connect(function(player)
		local team = teamOf[player]
		if team then
			local friends = {}
			for _, member in team.members do
				if member ~= player then
					table.insert(friends, member.UserId)
				end
			end
			lost[player.UserId] = { squad = team, friends = friends, untilTime = os.clock() + Teams.RejoinSeconds }
			remove(player, " disconnected.")
		end
		invites[player], lastPing[player] = nil, nil
		for _, list in invites do
			list[player] = nil
		end
	end)

	-- A first discovery is worth a little to everyone who was there.
	Bus.Fired:connect(function(event: string, player: Player, info: any)
		if event == "discover" then
			for _, mate in PresenceService.teammates(player) do
				ProgressService.stat(mate, "teamFinds", 1)
				ProgressService.reward(mate, { type = "teamfind", id = info.id, name = player.DisplayName, credits = math.max(1, math.floor(Species.ById[info.id].discoveryValue * Teams.FindShare)) })
			end
		end
	end)

	task.spawn(function()
		while true do
			task.wait(0.5)
			for player in teamOf do
				local root = PresenceService.root(player)
				local at = root and root.Position
				player:SetAttribute("TeamAt", if at then Vector3.new(math.round(at.X), math.round(at.Y), math.round(at.Z)) else nil)
			end
			local now = os.clock()
			for key, untilTime in quiet do
				if now > untilTime then
					quiet[key] = nil
				end
			end
			for userId, memory in lost do
				if now > memory.untilTime then
					lost[userId] = nil
				end
			end
		end
	end)
end

return TeamService
