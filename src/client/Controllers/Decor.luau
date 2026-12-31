--!strict
-- Scenery around the camera. Cells are seeded by position, so everyone sees the same reef without any
-- of it being replicated.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local PropBuilder = require(Shared.Build.PropBuilder)
local WorldMap = require(Shared.Logic.WorldMap)
local Settings = require(script.Parent.Settings)

local CELL = 64
-- By detail setting: how far scenery is built, how close it has to be for full growth, and the share
-- of growth used close by and far away.
local RANGE = { 110, 160, 210 }
local NEAR = { 50, 80, 105 }
local SHARE = { 0.5, 0.75, 1 }
local FAR_SHARE = { 0.25, 0.32, 0.45 }
local BUDGET = 0.0015 -- seconds of building per frame
local SWAY_RANGE = 60
-- How far soft growth leans in the current, in radians.
local SWAY: { [string]: number } = { kelp = 0.07, seagrass = 0.16, anemone = 0.14, fern = 0.07, glowStalk = 0.07, tubeworms = 0.05 }

type Plant = { base: Vector3, lean: number, parts: { BasePart }, rests: { CFrame } }
type Cell = { folder: Folder, plants: { Plant }, x: number, z: number, share: number }
local VERTICAL = 230

local Decor = {}
local cells: { [string]: Cell } = {}
local folder: Folder
local elapsed, frame = 0, 0
local pending: { { any } } = {}
local builder: thread? = nil
local deadline = 0

local function build(ix: number, iz: number, share: number): Cell
	local cell = Instance.new("Folder")
	local plants: { Plant } = {}
	local random = Random.new(ix * 73856 + iz * 19349 + 911)
	local region = WorldMap.columnRegion((ix + 0.5) * CELL, (iz + 0.5) * CELL)
	local theme = PropBuilder.Themes[region.id]
	local total = 0
	for _, entry in theme.list do
		total += entry[2]
	end
	-- Growth gathers in patches with open sand between them.
	local patches: { Vector2 } = {}
	for _ = 1, random:NextInteger(1, 3) do
		table.insert(patches, Vector2.new(ix + random:NextNumber(0.15, 0.85), iz + random:NextNumber(0.15, 0.85)) * CELL)
	end
	local count = random:NextInteger(math.ceil(theme.density * 0.6), math.ceil(theme.density * 1.3))
	for index = 1, math.ceil(count * share) do
		if os.clock() > deadline then
			coroutine.yield()
		end
		-- Every item has its own seed, so lower detail shows a subset of the same reef.
		random = Random.new((ix * 73856 + iz * 19349 + 911) * 64 + index)
		local x, z = (ix + random:NextNumber()) * CELL, (iz + random:NextNumber()) * CELL
		if random:NextNumber() < theme.clump then
			local patch = patches[random:NextInteger(1, #patches)]
			local angle, reach = random:NextNumber(0, 6.28), random:NextNumber() ^ 0.7 * 15
			x, z = patch.X + math.cos(angle) * reach, patch.Y + math.sin(angle) * reach
		end
		local roll = random:NextNumber(0, total)
		local kind = theme.list[1][1]
		for _, entry in theme.list do
			roll -= entry[2]
			if roll <= 0 then
				kind = entry[1]
				break
			end
		end
		local depth = WorldMap.floorDepth(x, z)
		local dx, dz = x - region.x, z - region.z
		if dx * dx + dz * dz > 100 * 100 and depth > 22 and not WorldMap.inSite(x, z) and WorldMap.insideWorld(Vector3.new(x, 0, z)) then
			-- Sink slightly so nothing floats on slopes.
			local at = CFrame.new(x, -depth - 0.6, z) * CFrame.Angles(0, random:NextNumber(0, 6.28), 0)
			local lean = SWAY[kind]
			if lean then
				local holder = Instance.new("Folder")
				PropBuilder.decor(kind, at, random, holder)
				local plant: Plant = { base = at.Position, lean = lean, parts = {}, rests = {} }
				for _, part in holder:GetChildren() do
					table.insert(plant.parts, part :: BasePart)
					table.insert(plant.rests, (part :: BasePart).CFrame)
				end
				holder.Parent = cell
				table.insert(plants, plant)
			else
				PropBuilder.decor(kind, at, random, cell)
			end
		end
	end
	-- Scenery casts no shadows, and distant scenery lights nothing: both cost far more than they show.
	for _, object in cell:GetDescendants() do
		if object:IsA("BasePart") then
			object.CastShadow = false
		elseif object:IsA("Light") and share < SHARE[Settings.detail] then
			object:Destroy()
		end
	end
	return { share = share, folder = cell, plants = plants, x = (ix + 0.5) * CELL, z = (iz + 0.5) * CELL }
end

-- Rocks soft growth back and forth about its root, close to the camera only.
local function sway(position: Vector3)
	local parts: { BasePart }, poses: { CFrame } = {}, {}
	local now = os.clock()
	for _, cell in cells do
		if math.abs(cell.x - position.X) < SWAY_RANGE + CELL / 2 and math.abs(cell.z - position.Z) < SWAY_RANGE + CELL / 2 then
			for _, plant in cell.plants do
				if (plant.base - position).Magnitude < SWAY_RANGE then
					local phase = now * 0.9 + (plant.base.X + plant.base.Z) * 0.06
					local turn = CFrame.new(plant.base) * CFrame.Angles(math.sin(phase) * plant.lean, 0, math.sin(phase * 0.7 + 1) * plant.lean) * CFrame.new(-plant.base)
					for index, part in plant.parts do
						table.insert(parts, part)
						table.insert(poses, turn * plant.rests[index])
					end
				end
			end
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, poses, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

function Decor.update(dt: number)
	-- Building is spread over as many frames as it needs.
	deadline = os.clock() + BUDGET
	if not builder and #pending > 0 then
		local job = table.remove(pending) :: { any }
		builder = coroutine.create(function()
			local cell = build(job[2], job[3], job[5])
			local old = cells[job[1]]
			cells[job[1]] = cell
			cell.folder.Parent = folder
			if old then
				old.folder:Destroy()
			end
		end)
	end
	local running = builder
	if running then
		local ok, message = coroutine.resume(running)
		if not ok then
			warn("[ABYSSAL] Scenery failed: " .. tostring(message))
		end
		if coroutine.status(running) == "dead" then
			builder = nil
		end
	end
	frame += 1
	if frame % 3 == 0 and Settings.detail >= 3 then
		sway(workspace.CurrentCamera.CFrame.Position)
	end
	elapsed += dt
	if elapsed < 0.5 then
		return
	end
	elapsed = 0
	local position = workspace.CurrentCamera.CFrame.Position
	local wanted: { [string]: boolean } = {}
	pending = {}
	local range = RANGE[Settings.detail]
	local reach = math.ceil(range / CELL)
	local cx, cz = math.floor(position.X / CELL), math.floor(position.Z / CELL)
	for ix = cx - reach, cx + reach do
		for iz = cz - reach, cz + reach do
			local x, z = (ix + 0.5) * CELL, (iz + 0.5) * CELL
			local dx, dz = x - position.X, z - position.Z
			local distance = math.sqrt(dx * dx + dz * dz)
			if distance < range + CELL and position.Y + WorldMap.floorDepth(x, z) < VERTICAL then
				local key = ix .. "_" .. iz
				wanted[key] = true
				local cell = cells[key]
				local detail = Settings.detail
				-- Full growth returns at NEAR and thins out a little further away, so cells do not flicker.
				local full = distance < NEAR[detail] + (if cell and cell.share == SHARE[detail] then 35 else 0)
				local share = if full then SHARE[detail] else FAR_SHARE[detail]
				if (cell and cell.share ~= share) or (not cell and distance < range) then
					table.insert(pending, { key, ix, iz, distance, share })
				end
			end
		end
	end
	-- Nearest last, because jobs are taken from the end.
	table.sort(pending, function(a: any, b: any): boolean
		return a[4] > b[4]
	end)
	for key, cell in cells do
		if not wanted[key] then
			cell.folder:Destroy()
			cells[key] = nil
		end
	end
end

function Decor.start()
	folder = Instance.new("Folder")
	folder.Name = "AbyssalDecor"
	folder.Parent = workspace
end

return Decor
