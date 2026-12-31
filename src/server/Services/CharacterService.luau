--!strict
-- Spawning, rescue after a blackout, diving gear, name tags, emotes, station travel and plinths.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Cosmetics = require(Shared.Config.Cosmetics)
local GearBuilder = require(Shared.Build.GearBuilder)
local Make = require(Shared.Build.Make)
local Ranks = require(Shared.Config.Ranks)
local Stats = require(Shared.Logic.Stats)
local WorldMap = require(Shared.Logic.WorldMap)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)
local WorldService = require(script.Parent.WorldService)

local RESPAWN_DELAY = 4

local CharacterService = {}
local plinths: { [Player]: Model } = {}

local function stationSpawn(stationId: string): CFrame
	if stationId == "harbour" then
		-- On the plaza, facing the trading hall.
		return CFrame.new(WorldMap.stationPosition(stationId) + Vector3.new(math.random(-20, 20), 4, math.random(26, 40)))
	end
	return CFrame.new(WorldMap.stationPosition(stationId) + Vector3.new(math.random(-5, 5), 4, math.random(-5, 5)))
end

local function nameTag(player: Player, profile: any, character: Model)
	local head = character:WaitForChild("Head", 5) :: BasePart?
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not head or not humanoid then
		return
	end
	humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	local existing = head:FindFirstChild("AbyssalTag")
	if existing then
		existing:Destroy()
	end
	local vip = profile.passes.vip == true
	local rank = Ranks[Stats.rank(profile.xp)]
	local title = Cosmetics.ById[profile.cosmetics.equipped.title or ""]
	local gui = Instance.new("BillboardGui")
	gui.Name = "AbyssalTag"
	gui.Size = UDim2.fromOffset(220, 54)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 3, 0)
	gui.MaxDistance = 90
	gui.LightInfluence = 0
	local function line(text: string, tint: Color3, y: number, height: number, font: Enum.Font)
		local label = Instance.new("TextLabel")
		label.BackgroundTransparency = 1
		label.Size = UDim2.new(1, 0, 0, height)
		label.Position = UDim2.fromOffset(0, y)
		label.Font = font
		label.TextSize = height - 4
		label.TextColor3 = tint
		label.TextStrokeTransparency = 0.6
		label.Text = text
		label.Parent = gui
	end
	line(player.DisplayName, if vip then Make.color("FFD700") else Color3.new(1, 1, 1), 0, 24, Enum.Font.GothamBold)
	line(if title then title.name else rank.name, Make.color(if title and title.color then title.color else rank.color), 24, 18, Enum.Font.GothamMedium)
	gui.Parent = head
end

local function dress(player: Player)
	local profile = DataService.get(player)
	local character = player.Character
	if not profile or not character then
		return
	end
	local equipped = profile.cosmetics.equipped
	GearBuilder.apply(character, {
		suit = profile.equipped.suit,
		skin = equipped.suitSkin,
		accessory = equipped.accessory,
		camera = profile.equipped.camera,
		cameraSkin = equipped.cameraSkin,
		effect = equipped.lightFx,
	})
	nameTag(player, profile, character)
	-- Light statistics are attributes because every client draws every diver's beam locally.
	local light, features = Stats.equipped(profile, "light")
	player:SetAttribute("LightBrightness", light.brightness)
	player:SetAttribute("LightReach", light.reach)
	player:SetAttribute("LightAngle", light.angle)
	local mode = (player:GetAttribute("Light") or "off") :: string
	if mode ~= "off" and mode ~= "flood" and not features[mode] then
		player:SetAttribute("Light", "flood")
	end
end

local function removeDecoration(player: Player)
	local existing = plinths[player]
	if existing then
		existing:Destroy()
		plinths[player] = nil
	end
end

-- Shows a docked player's decoration on a free plinth.
local function updateDecoration(player: Player)
	local profile = DataService.get(player)
	local stationId = player:GetAttribute("Station") :: string?
	local cosmetic = profile and Cosmetics.ById[profile.cosmetics.equipped.decor or ""]
	if not cosmetic or not stationId or not player:GetAttribute("Dry") then
		removeDecoration(player)
		return
	end
	local current = plinths[player]
	if current and current:GetAttribute("Station") == stationId and current:GetAttribute("Decor") == cosmetic.id then
		return
	end
	removeDecoration(player)
	local station = WorldService.Stations[stationId]
	for index = 1, 6 do
		local plinth = station.model:FindFirstChild("Plinth" .. index) :: BasePart?
		if plinth and not plinth:FindFirstChildWhichIsA("Model") then
			local model = GearBuilder.decoration(cosmetic, CFrame.new(plinth.Position + Vector3.new(0, 1.2, 0)))
			model:SetAttribute("Station", stationId)
			model:SetAttribute("Decor", cosmetic.id)
			model.Parent = plinth
			plinths[player] = model
			return
		end
	end
end

local function spawnPlayer(player: Player)
	local profile = DataService.get(player)
	if not profile or not player:IsDescendantOf(Players) then
		return
	end
	local stationId = if WorldMap.StationById[profile.lastStation] then profile.lastStation else "harbour"
	player.RespawnLocation = WorldService.Stations[stationId].spawn
	PresenceService.reset(player)
	player:SetAttribute("InSub", nil)
	player:SetAttribute("Boarding", nil)
	player:LoadCharacterAsync()
end

local function onCharacter(player: Player, character: Model)
	local profile = DataService.get(player)
	local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
	local root = character:WaitForChild("HumanoidRootPart", 10)
	if not profile or not humanoid or not root then
		return
	end
	PresenceService.teleport(player, stationSpawn(profile.lastStation))
	humanoid.WalkSpeed = 18
	humanoid.BreakJointsOnDeath = false
	dress(player)
	humanoid.Died:Once(function()
		task.wait(RESPAWN_DELAY)
		local lost = InventoryService.rescueLoss(player)
		ProgressService.stat(player, "rescues", 1)
		spawnPlayer(player)
		ProgressService.notify(player, if lost > 0
			then "Rescue divers brought you back. " .. lost .. " samples were lost; your data and photographs are safe."
			else "Rescue divers brought you back to the station.", "error")
	end)
end

local function leaderboard(player: Player, profile: any)
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	local rank = Instance.new("StringValue")
	rank.Name = "Rank"
	rank.Value = Ranks[Stats.rank(profile.xp)].name
	rank.Parent = stats
	local species = Instance.new("IntValue")
	species.Name = "Species"
	species.Value = profile.stats.species
	species.Parent = stats
	stats.Parent = player
end

-- Takes a docked player to a station. Callers decide whether that station is allowed.
function CharacterService.transit(player: Player, profile: any, stationId: string): (boolean, any)
	local here = PresenceService.station(player)
	if not here then
		return false, "Transit pods leave from research stations."
	end
	if here == stationId then
		return false, "You are already there."
	end
	local target = stationSpawn(stationId)
	pcall(function()
		player:RequestStreamAroundAsync(target.Position, 5)
	end)
	if DataService.get(player) ~= profile then
		return false, "Transit cancelled."
	end
	if not PresenceService.station(player) then
		return false, "You left the station."
	end
	PresenceService.teleport(player, target)
	return true, "Arrived at " .. WorldMap.StationById[stationId].name .. "."
end

function CharacterService.start()
	DataService.Loaded:connect(function(player: Player, profile: any)
		leaderboard(player, profile)
		player:SetAttribute("Light", "off")
		profile.lastStation = "harbour" -- every session starts on dry land
		player.CharacterAdded:Connect(function(character)
			onCharacter(player, character)
		end)
		spawnPlayer(player)
	end)
	InventoryService.EquipmentChanged:connect(dress)
	InventoryService.CosmeticsChanged:connect(function(player: Player)
		dress(player)
		updateDecoration(player)
	end)
	ProgressService.RankChanged:connect(function(player: Player)
		dress(player)
	end)
	Players.PlayerRemoving:Connect(removeDecoration)

	task.spawn(function()
		while true do
			task.wait(2)
			for _, player in Players:GetPlayers() do
				local profile = DataService.get(player)
				local stats = player:FindFirstChild("leaderstats")
				if profile and stats then
					(stats:FindFirstChild("Rank") :: StringValue).Value = Ranks[Stats.rank(profile.xp)].name;
					(stats:FindFirstChild("Species") :: IntValue).Value = profile.stats.species
					updateDecoration(player)
				end
			end
		end
	end)

	for _, ladder in WorldService.Stations.harbour.ladders do
		ladder.prompt.Triggered:Connect(function(player: Player)
			PresenceService.teleport(player, ladder.top)
		end)
	end

	Requests.bind("Emote", function(player, profile, cosmeticId)
		local cosmetic = Cosmetics.ById[cosmeticId]
		if not cosmetic or not cosmetic.animation or not Stats.ownsCosmetic(profile, cosmeticId) then
			return false, "You do not own that emote."
		end
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local animator = humanoid and humanoid:FindFirstChildOfClass("Animator")
		if not character or not animator then
			return false, "You cannot emote right now."
		end
		local animation = Instance.new("Animation")
		animation.AnimationId = "rbxassetid://" .. cosmetic.animation
		local track = animator:LoadAnimation(animation)
		track.Priority = Enum.AnimationPriority.Action
		track:Play()
		task.delay(4, function()
			track:Stop(0.4)
		end)
		if cosmetic.color then
			GearBuilder.burst(character, Make.color(cosmetic.color), 4)
		end
		return true
	end)

	-- Transit between stations the player has already visited.
	Requests.bind("Travel", function(player, profile, stationId)
		if not PresenceService.station(player) then
			return false, "Transit pods leave from research stations."
		end
		if stationId ~= "harbour" and not (WorldMap.RegionById[stationId] and profile.stations[stationId] and profile.regions[stationId]) then
			return false, "Visit that station yourself first."
		end
		return CharacterService.transit(player, profile, stationId)
	end)
end

return CharacterService
