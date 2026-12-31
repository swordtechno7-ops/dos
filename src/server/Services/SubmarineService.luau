--!strict
-- Submarine ownership, spawning, boarding, battery and storage. Driving itself is simulated by the
-- driver's client (network ownership); PresenceService checks speeds.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Ranks = require(Shared.Config.Ranks)
local Stats = require(Shared.Logic.Stats)
local SubmarineBuilder = require(Shared.Build.SubmarineBuilder)
local Submarines = require(Shared.Config.Submarines)
local WorldMap = require(Shared.Logic.WorldMap)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

export type Craft = { model: Model, root: BasePart, owner: Player, id: string, stats: any, battery: number }

local SPAWN_COOLDOWN = 8

local SubmarineService = {}
local crafts: { [Player]: Craft } = {}
local lastSpawn: { [Player]: number } = {}
local folder: Folder

-- The craft a player is sitting in, if any, and whether they are driving.
function SubmarineService.current(player: Player): (Craft?, boolean)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local seat = humanoid and humanoid.SeatPart
	if seat then
		for _, craft in crafts do
			if seat:IsDescendantOf(craft.model) then
				return craft, seat.Name == "Driver"
			end
		end
	end
	return nil, false
end

function SubmarineService.crafts(): { [Player]: Craft }
	return crafts
end

local function seatPlayer(player: Player, seat: Seat | VehicleSeat, craft: Craft)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return
	end
	-- The client releases its swim controller when it sees this attribute, then can be seated.
	player:SetAttribute("Boarding", true)
	task.wait(0.2)
	if seat.Occupant or not craft.model.Parent then
		player:SetAttribute("Boarding", nil)
		return
	end
	(seat :: any):Sit(humanoid)
	player:SetAttribute("InSub", craft.id)
	player:SetAttribute("Boarding", nil)
	if seat.Name == "Driver" and craft.root:CanSetNetworkOwnership() then
		craft.root:SetNetworkOwner(player)
	end
end

function SubmarineService.leave(player: Player)
	local craft, driving = SubmarineService.current(player)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	player:SetAttribute("InSub", nil)
	if not craft or not humanoid or not character then
		return
	end
	local seat = humanoid.SeatPart
	local weld = seat and seat:FindFirstChild("SeatWeld")
	if weld then
		weld:Destroy()
	end
	humanoid.Sit = false
	if driving and craft.root:CanSetNetworkOwnership() then
		craft.root:SetNetworkOwner(nil)
	end
	local width = craft.root.Size.X
	character:PivotTo(craft.root.CFrame * CFrame.new(width / 2 + 5, 3, 0))
end

local function board(player: Player, craft: Craft)
	if SubmarineService.current(player) then
		return
	end
	local team = craft.owner:GetAttribute("Team")
	if player ~= craft.owner and team and player:GetAttribute("Team") ~= team then
		ProgressService.notify(player, "This submarine is reserved for its owner's team.", "error")
		return
	end
	local driver = craft.model:FindFirstChild("Driver") :: VehicleSeat
	if player == craft.owner and not driver.Occupant then
		seatPlayer(player, driver, craft)
		return
	end
	for _, child in craft.model:GetChildren() do
		if child:IsA("Seat") and not child.Occupant then
			seatPlayer(player, child, craft)
			return
		end
	end
	ProgressService.notify(player, "No free passenger seats.", "error")
end

local function despawn(player: Player)
	local craft = crafts[player]
	if not craft then
		return
	end
	for _, other in Players:GetPlayers() do
		if SubmarineService.current(other) == craft then
			SubmarineService.leave(other)
		end
	end
	crafts[player] = nil
	craft.model:Destroy()
	player:SetAttribute("SubActive", nil)
end

local function configureLights(craft: Craft)
	for _, child in craft.model:GetChildren() do
		if child.Name == "Lens" then
			local anchor = Instance.new("Attachment")
			anchor.CFrame = (child :: BasePart).CFrame:ToObjectSpace(craft.root.CFrame).Rotation
			anchor.Parent = child
			local beam = Instance.new("SpotLight")
			beam.Range = 60
			beam.Angle = 70
			beam.Brightness = craft.stats.light
			beam.Shadows = false
			beam.Parent = anchor
		end
	end
end

local function spawnCraft(player: Player, profile: any, subId: string): (boolean, any)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then
		return false, "You need to be in the water."
	end
	if os.clock() - (lastSpawn[player] or -math.huge) < SPAWN_COOLDOWN then
		return false, "The launch system is resetting. Wait a few seconds."
	end
	local sub = Submarines.ById[subId]
	local stationId = WorldMap.stationAt(root.Position)
	local position: Vector3
	if stationId == "harbour" then
		position = WorldMap.stationPosition("harbour") * Vector3.new(1, 0, 1) + Vector3.new(0, -7 - sub.length * 0.2, 256 + sub.length * 0.5)
	elseif stationId then
		position = WorldMap.stationPosition(stationId) + Vector3.new(0, 9 + sub.length * 0.3, -(WorldMap.StationRadius + 26))
	else
		if -root.Position.Y < 8 then
			return false, "Too close to the surface."
		end
		local forward = root.CFrame.LookVector * Vector3.new(1, 0, 1)
		position = root.Position + (if forward.Magnitude > 0.1 then forward.Unit else Vector3.zAxis) * (sub.length * 0.6 + 8)
		local ground = -WorldMap.floorDepth(position.X, position.Z)
		position = Vector3.new(position.X, math.clamp(position.Y, ground + sub.length * 0.35 + 3, -6), position.Z)
	end
	lastSpawn[player] = os.clock()
	despawn(player)

	local cosmetics = profile.cosmetics.equipped
	local model = SubmarineBuilder.build(subId, cosmetics.subSkin, cosmetics.subTheme)
	local hull = model.PrimaryPart :: BasePart
	local stats = Stats.item(profile, subId)
	local craft: Craft = { model = model, root = hull, owner = player, id = subId, stats = stats, battery = stats.battery }

	local center = Instance.new("Attachment")
	center.Name = "Center"
	center.Parent = hull
	local drive = Instance.new("LinearVelocity")
	drive.Name = "Drive"
	drive.Attachment0 = center
	drive.MaxForce = math.huge
	drive.RelativeTo = Enum.ActuatorRelativeTo.World
	drive.VectorVelocity = Vector3.zero
	drive.Parent = hull
	local steer = Instance.new("AlignOrientation")
	steer.Name = "Steer"
	steer.Mode = Enum.OrientationAlignmentMode.OneAttachment
	steer.Attachment0 = center
	steer.MaxTorque = math.huge
	steer.Responsiveness = 14
	steer.Parent = hull

	model:SetAttribute("Owner", player.UserId)
	model:SetAttribute("SubId", subId)
	model:SetAttribute("Battery", 1)
	for _, key in { "speed", "turn", "depth", "sonar", "light", "scan" } do
		model:SetAttribute(key, stats[key])
	end
	configureLights(craft)

	local hatch = Instance.new("ProximityPrompt")
	hatch.ObjectText = player.DisplayName .. "'s " .. sub.name
	hatch.ActionText = "Board"
	hatch.MaxActivationDistance = sub.length * 0.5 + 10
	hatch.RequiresLineOfSight = false
	hatch.Parent = hull
	hatch.Triggered:Connect(function(visitor)
		board(visitor, craft)
	end)

	model:PivotTo(CFrame.new(position))
	model.Parent = folder
	for _, descendant in model:GetDescendants() do
		if descendant:IsA("BasePart") then
			descendant.Anchored = false
		end
	end
	hull:SetNetworkOwner(nil)
	crafts[player] = craft
	player:SetAttribute("SubActive", subId)
	profile.activeSub = subId
	DataService.mark(player, "activeSub")
	return true, sub.name .. (if stationId then " is waiting at the dock." else " launched beside you.")
end

-- Re-reads statistics after an upgrade so the player does not have to relaunch.
function SubmarineService.refresh(player: Player)
	local craft, profile = crafts[player], DataService.get(player)
	if craft and profile then
		local fraction = craft.battery / craft.stats.battery
		craft.stats = Stats.item(profile, craft.id)
		craft.battery = craft.stats.battery * fraction
		for _, key in { "speed", "turn", "depth", "sonar", "light", "scan" } do
			craft.model:SetAttribute(key, craft.stats[key])
		end
		for _, light in craft.model:GetDescendants() do
			if light:IsA("SpotLight") then
				light.Brightness = craft.stats.light
			end
		end
	end
end

local function step(dt: number)
	for player, craft in crafts do
		if not craft.model.Parent or not craft.root.Parent then
			crafts[player] = nil
			player:SetAttribute("SubActive", nil)
			continue
		end
		local driver = craft.model:FindFirstChild("Driver") :: VehicleSeat
		local moving = driver.Occupant ~= nil and craft.root.AssemblyLinearVelocity.Magnitude > 4
		local capacity = craft.stats.battery
		if WorldMap.stationAt(craft.root.Position) then
			craft.battery += capacity * 0.08 * dt
		elseif moving then
			craft.battery -= dt
		else
			craft.battery += capacity * 0.004 * dt
		end
		craft.battery = math.clamp(craft.battery, 0, capacity)
		craft.model:SetAttribute("Battery", math.floor(craft.battery / capacity * 100 + 0.5) / 100)
	end
end

function SubmarineService.start()
	folder = Instance.new("Folder")
	folder.Name = "Submarines"
	folder.Parent = workspace

	Requests.bind("BuySubmarine", function(player, profile, subId)
		local sub = Submarines.ById[subId]
		if not sub then
			return false, "Unknown submarine."
		end
		if profile.subs[subId] then
			return false, "You already own the " .. sub.name .. "."
		end
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local stationId = root and WorldMap.stationAt(root.Position)
		if not stationId then
			return false, "Visit a station dealership to buy submarines."
		end
		if WorldMap.StationById[stationId].order < sub.station then
			return false, "Sold at tier " .. sub.station .. " stations and deeper."
		end
		if Stats.rank(profile.xp) < sub.rank then
			return false, "Requires the rank " .. Ranks[sub.rank].name .. "."
		end
		if not CurrencyService.spend(player, sub.price) then
			return false, "Not enough Credits."
		end
		profile.subs[subId] = true
		profile.activeSub = subId
		DataService.mark(player, "subs", "activeSub")
		return true, sub.name .. " purchased. Launch it from the dealership or the submarine menu."
	end)

	Requests.bind("SpawnSubmarine", function(player, profile, subId)
		if not Submarines.ById[subId] or not profile.subs[subId] then
			return false, "You do not own that submarine."
		end
		if SubmarineService.current(player) then
			return false, "Leave your current submarine first."
		end
		return spawnCraft(player, profile, subId)
	end)

	Requests.bind("LeaveSubmarine", function(player)
		SubmarineService.leave(player)
		return true
	end)

	Requests.bind("StoreSubmarine", function(player)
		if not crafts[player] then
			return false, "You have no submarine out."
		end
		despawn(player)
		return true, "Submarine stored."
	end)

	InventoryService.CosmeticsChanged:connect(function(player: Player, slot: string)
		if (slot == "subSkin" or slot == "subTheme") and crafts[player] then
			ProgressService.notify(player, "The new finish appears the next time you launch.")
		end
	end)
	Players.PlayerRemoving:Connect(function(player)
		despawn(player)
		lastSpawn[player] = nil
	end)
	task.spawn(function()
		while true do
			step(task.wait(0.5))
		end
	end)
end

return SubmarineService
