--!strict
--!native
-- Builds the ocean: terrain, stations, landmarks, relics and mineral deposits.
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)
local Landmarks = require(Shared.Config.Landmarks)
local Make = require(Shared.Build.Make)
local Minerals = require(Shared.Config.Minerals)
local Net = require(Shared.Net)
local PropBuilder = require(Shared.Build.PropBuilder)
local Regions = require(Shared.Config.Regions)
local Relics = require(Shared.Config.Relics)
local HarbourBuilder = require(Shared.Build.HarbourBuilder)
local StationBuilder = require(Shared.Build.StationBuilder)
local Stats = require(Shared.Logic.Stats)
local Util = require(Shared.Util)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local DataService = require(script.Parent.DataService)
local InventoryService = require(script.Parent.InventoryService)
local ProgressService = require(script.Parent.ProgressService)

local WorldService = {}
WorldService.Stations = {} :: { [string]: any }
WorldService.Deposits = {} :: { [Model]: any }
WorldService.Relics = {} :: { [string]: Vector3 } -- where each relic lies

local VOXEL = 4
local CHUNK = 32 -- voxels per chunk side
local START_BUDGET, FRAME_BUDGET = 0.012, 0.003 -- seconds of terrain work per frame: until the harbour is ready, and after
local DEPOSITS_PER_REGION = 34

local AIR = Enum.Material.Air
local floorDepth, ceiling = WorldMap.floorDepth, WorldMap.ceiling

-- One terrain column chunk. Only a shell is filled: nobody can get underneath the seabed.
local function buildChunk(cx: number, cz: number)
	local span = CHUNK * VOXEL
	local originX, originZ = cx * span, cz * span
	local heights: { { number } } = {}
	local low: number = math.huge
	local high: number = -math.huge
	for ix = 0, CHUNK + 1 do
		local row: { number } = table.create(CHUNK + 2, 0)
		for iz = 0, CHUNK + 1 do
			local height = -floorDepth(originX + (ix - 0.5) * VOXEL, originZ + (iz - 0.5) * VOXEL)
			row[iz + 1] = height
			low = math.min(low, height)
			high = math.max(high, height)
		end
		heights[ix + 1] = row
	end

	local region, distance = WorldMap.columnRegion(originX + span / 2, originZ + span / 2)
	local roofs: { [number]: { any } }? = nil
	if region.id == "caverns" and distance < 1.1 then
		local found: { [number]: { any } } = {}
		for ix = 1, CHUNK do
			found[ix] = {}
			for iz = 1, CHUNK do
				local under, over = ceiling(originX + (ix - 0.5) * VOXEL, originZ + (iz - 0.5) * VOXEL)
				if under and over then
					local bottom: number = -under
					local crest: number = -over
					found[ix][iz] = { bottom, crest }
					high = math.max(high, crest)
				end
			end
		end
		roofs = found
	end

	local minY = math.floor((low - 14) / VOXEL)
	local maxY = math.ceil((high + 4) / VOXEL)
	local layers = maxY - minY
	local materials: { any }, occupancy: { any } = table.create(CHUNK), table.create(CHUNK)
	local top, accent = region.materials[1], region.materials[2]
	for ix = 1, CHUNK do
		local slabM: { any }, slabO: { any } = table.create(layers), table.create(layers)
		for iy = 1, layers do
			slabM[iy] = table.create(CHUNK, AIR)
			slabO[iy] = table.create(CHUNK, 0)
		end
		for iz = 1, CHUNK do
			local height = heights[ix + 1][iz + 1]
			local lowest = math.min(height, heights[ix][iz + 1], heights[ix + 2][iz + 1], heights[ix + 1][iz], heights[ix + 1][iz + 2])
			local worldX, worldZ = originX + ix * VOXEL, originZ + iz * VOXEL
			local steep = height - lowest > 5
			local patch = math.noise(worldX / 70, worldZ / 70, 3.3) > 0.22
			local material = if steep or patch then accent else top
			if height > -26 and region.id == "coral" then
				material = if height > 5.5 then Enum.Material.Grass else Enum.Material.Sand
			end
			local from = math.max(1, math.floor((lowest - 10) / VOXEL) - minY + 1)
			local to = math.min(layers, math.ceil(height / VOXEL) - minY)
			for iy = from, to do
				local bottom = (minY + iy - 1) * VOXEL
				slabM[iy][iz] = material
				slabO[iy][iz] = math.clamp((height - bottom) / VOXEL, 0.05, 1)
			end
			local roof = roofs and roofs[ix][iz]
			if roof then
				local under: number, over: number = roof[1], roof[2]
				for iy = math.max(1, math.floor(under / VOXEL) - minY + 1), math.min(layers, math.floor(over / VOXEL) - minY + 1) do
					slabM[iy][iz] = accent
					slabO[iy][iz] = 1
				end
			end
		end
		materials[ix], occupancy[ix] = slabM, slabO
	end
	local area = Region3.new(Vector3.new(originX, minY * VOXEL, originZ), Vector3.new(originX + span, maxY * VOXEL, originZ + span))
	workspace.Terrain:WriteVoxels(area, VOXEL, materials, occupancy)
end

-- Generates outward from the starting reef; the game is playable long before it finishes.
local function generateTerrain()
	local span = CHUNK * VOXEL
	local reach = math.ceil(WorldMap.Radius / span)
	local queue: { { x: number, z: number, priority: number } } = {}
	for cx = -reach, reach - 1 do
		for cz = -reach, reach - 1 do
			local x, z = (cx + 0.5) * span, (cz + 0.5) * span
			local distance = math.sqrt(x * x + z * z)
			if distance < WorldMap.Radius + span then
				-- Chunks around any station jump the queue, because players may spawn there.
				local nearStation = math.sqrt((x - WorldMap.Harbour.x) ^ 2 + (z - WorldMap.Harbour.z) ^ 2) - 100
				for _, region in Regions do
					nearStation = math.min(nearStation, math.sqrt((x - region.x) ^ 2 + (z - region.z) ^ 2))
				end
				table.insert(queue, { x = cx, z = cz, priority = if nearStation < 200 then nearStation - 10000 else distance })
			end
		end
	end
	local function byPriority(a: any, b: any): boolean
		return a.priority > b.priority -- jobs are taken from the end
	end
	table.sort(queue, byPriority)
	local total, urgent = #queue, 0
	for _, chunk in queue do
		urgent += if chunk.priority < 0 then 1 else 0
	end
	local frame, sorted = os.clock(), os.clock()
	while #queue > 0 do
		local chunk = table.remove(queue) :: any
		buildChunk(chunk.x, chunk.z)
		local done = total - #queue
		if os.clock() - frame > (if done < urgent then START_BUDGET else FRAME_BUDGET) then
			workspace:SetAttribute("TerrainProgress", done / total)
			workspace:SetAttribute("TerrainReady", math.min(1, done / urgent))
			task.wait()
			frame = os.clock()
			-- Once the stations stand, whatever is nearest to a diver comes first.
			if done >= urgent and frame - sorted > 3 then
				sorted = frame
				for _, item in queue do
					local x, z = (item.x + 0.5) * span, (item.z + 0.5) * span
					local nearest = math.huge
					for _, player in Players:GetPlayers() do
						local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
						if root then
							nearest = math.min(nearest, (root.Position.X - x) ^ 2 + (root.Position.Z - z) ^ 2)
						end
					end
					item.priority = nearest
				end
				table.sort(queue, byPriority)
			end
		end
	end
	workspace:SetAttribute("TerrainReady", 1)
	workspace:SetAttribute("TerrainProgress", 1)
end

local function prompt(parent: BasePart, object: string, action: string, hold: number): ProximityPrompt
	local created = Instance.new("ProximityPrompt")
	created.ObjectText = object
	created.ActionText = action
	created.HoldDuration = hold
	created.MaxActivationDistance = 14
	created.RequiresLineOfSight = false
	created.Parent = parent
	return created
end

local function buildRelics(parent: Instance, spots: { [string]: { Vector3 } })
	for _, relic in Relics.List do
		local region = WorldMap.RegionById[relic.region]
		local x, z = region.x + relic.x, region.z + relic.z
		local inside = if relic.site then spots[relic.site] else nil
		local at = if inside then CFrame.new(inside[1] + Vector3.new(0, 2.4, 0)) else CFrame.new(x, -WorldMap.floorDepth(x, z) + 2.4, z)
		WorldService.Relics[relic.id] = at.Position
		local model = Instance.new("Model")
		model.Name = relic.name
		model:SetAttribute("Relic", relic.id)
		Make.part({ shape = "cylinder", size = Vector3.new(1.4, 5, 5), cf = at * CFrame.new(0, -2.2, 0) * CFrame.Angles(0, 0, math.pi / 2), color = Make.color("4A4A4E"), material = Enum.Material.Slate, collide = true, parent = model })
		local item = Make.part({ size = Vector3.new(1.6, 1.6, 1.6), cf = at * CFrame.Angles(0.6, 0.7, 0), color = Make.color(relic.color), material = Enum.Material.Metal, reflectance = 0.2, parent = model })
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = Make.color(relic.color), 18, 1.6
		light.Parent = item
		model.PrimaryPart = item
		model.Parent = parent
		prompt(item, relic.name, "Recover relic", 1.5).Triggered:Connect(function(player)
			local profile = DataService.get(player)
			if not profile then
				return
			end
			if profile.relics[relic.id] then
				ProgressService.notify(player, "You have already recovered this relic.")
				return
			end
			profile.relics[relic.id] = os.time()
			DataService.mark(player, "relics")
			Bus.fire("relic", player, { id = relic.id, region = relic.region })
			ProgressService.reward(player, { type = "relic", id = relic.id, credits = relic.value, xp = math.floor(relic.value * 0.6) })
		end)
	end
end

-- `spot` pins the deposit to a hiding place inside a structure.
local function placeDeposit(region: any, parent: Instance, random: Random, spot: Vector3?)
	local options = Minerals.forRegion(region.order)
	local mineral = Util.weighted(options, random)
	local angle, distance = random:NextNumber(0, math.pi * 2), random:NextNumber(0.22, 0.95) * region.radius
	local x, z = region.x + math.cos(angle) * distance, region.z + math.sin(angle) * distance
	local model = Instance.new("Model")
	model.Name = mineral.name
	model:SetAttribute("Mineral", mineral.id) -- read by the geological scanner overlay
	local at = if spot then CFrame.new(spot) else CFrame.new(x, -WorldMap.floorDepth(x, z) + 0.4, z)
	PropBuilder.crystalMineral(at, Make.color(mineral.color), mineral.precious, random, model)
	model.PrimaryPart = model:FindFirstChildWhichIsA("BasePart")
	model.Parent = parent
	WorldService.Deposits[model] = { id = mineral.id, position = at.Position }
	prompt(model.PrimaryPart :: BasePart, mineral.name, "Extract", if mineral.precious then 2 else 1).Triggered:Connect(function(player)
		local profile = DataService.get(player)
		if not profile or not WorldService.Deposits[model] then
			return
		end
		local hasScanner = Stats.hasTool(profile, "tool_geo")
		if mineral.precious and not hasScanner then
			ProgressService.notify(player, "Equip a Geological Scanner to extract " .. mineral.name .. ".", "error")
			return
		end
		local count = random:NextInteger(1, 2) + (if hasScanner then 1 else 0)
		local added = InventoryService.addCargo(player, "mineral", mineral.id, 1, count)
		if added == 0 then
			ProgressService.notify(player, "Your hold is full. Sell something or upgrade storage.", "error")
			return
		end
		WorldService.Deposits[model] = nil
		model:Destroy()
		Bus.fire("mineral", player, { id = mineral.id, region = region.id }, added)
		ProgressService.reward(player, { type = "mineral", id = mineral.id, count = added, xp = math.floor(8 + mineral.value * 0.12) })
		task.delay(random:NextNumber(180, 360), function()
			placeDeposit(region, parent, random, spot)
		end)
	end)
end

-- Builds everything players can spawn on, then streams terrain in the background.
function WorldService.start()
	local world = Instance.new("Folder")
	world.Name = "World"
	world.Parent = workspace

	WorldService.Stations = StationBuilder.all(world)
	WorldService.Stations.harbour = HarbourBuilder.build(world)
	for _, station in WorldService.Stations do
		for _, terminal in station.prompts do
			local menu, parameter = terminal:GetAttribute("Menu"), terminal:GetAttribute("Parameter")
			terminal.Triggered:Connect(function(player)
				Net.event("OpenMenu"):FireClient(player, menu, parameter)
			end)
		end
	end

	task.spawn(generateTerrain)

	task.spawn(function()
		local landmarks = Instance.new("Folder")
		landmarks.Name = "Landmarks"
		landmarks.Parent = world
		local spots: { [string]: { Vector3 } } = {}
		for index, entry in Landmarks.List do
			local _, hiding = PropBuilder.landmark(entry, landmarks)
			spots[entry.id] = hiding
			if index % 4 == 0 then
				task.wait()
			end
		end
		local relics = Instance.new("Folder")
		relics.Name = "Relics"
		relics.Parent = world
		buildRelics(relics, spots)
		local deposits = Instance.new("Folder")
		deposits.Name = "Deposits"
		deposits.Parent = world
		-- Salvage inside the structures.
		for _, entry in Landmarks.List do
			local random = Random.new(os.time() % 10000 + #entry.id)
			for index, spot in spots[entry.id] do
				if index > 1 then
					placeDeposit(WorldMap.RegionById[entry.region], deposits, random, spot)
				end
			end
		end
		for _, region in Regions do
			local random = Random.new(region.order * 977 + os.time() % 10000)
			for _ = 1, DEPOSITS_PER_REGION do
				placeDeposit(region, deposits, random)
			end
			task.wait()
		end
	end)

	-- Day and night.
	Lighting.ClockTime = 9
	task.spawn(function()
		while true do
			task.wait(1)
			Lighting.ClockTime = (Lighting.ClockTime + 24 / Economy.DayLength) % 24
		end
	end)
end

function WorldService.isNight(depth: number): boolean
	-- Daylight never reaches the deep regions, so nocturnal species are always active there.
	return depth > 500 or Lighting.ClockTime < 6 or Lighting.ClockTime >= 18
end

return WorldService
