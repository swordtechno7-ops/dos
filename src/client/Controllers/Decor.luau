--!strict
-- Scenery around the camera. Cells are seeded by position, so everyone sees the same reef without any
-- of it being replicated.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local PropBuilder = require(Shared.Build.PropBuilder)
local WorldMap = require(Shared.Logic.WorldMap)
local Settings = require(script.Parent.Settings)

local CELL = 64
-- By detail setting: how far scenery is built, and how much of each cell is used.
local RANGE = { 130, 195, 250 }
local SHARE = { 0.45, 0.75, 1 }
local SWAY_RANGE = 95
-- How far soft growth leans in the current, in radians.
local SWAY: { [string]: number } = { kelp = 0.07, seagrass = 0.16, anemone = 0.14, fern = 0.07, glowStalk = 0.07, tubeworms = 0.05 }

type Plant = { base: Vector3, lean: number, parts: { BasePart }, rests: { CFrame } }
type Cell = { folder: Folder, plants: { Plant }, x: number, z: number }
local VERTICAL = 230

local Decor = {}
local cells: { [string]: Cell } = {}
local folder: Folder
local elapsed, frame = 0, 0
local pending: { { any } } = {}

local function build(ix: number, iz: number): Cell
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
	for index = 1, math.ceil(count * SHARE[Settings.detail]) do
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
		if dx * dx + dz * dz > 100 * 100 and depth > 22 and WorldMap.insideWorld(Vector3.new(x, 0, z)) then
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
	return { folder = cell, plants = plants, x = (ix + 0.5) * CELL, z = (iz + 0.5) * CELL }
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
	-- One cell per frame keeps the frame time flat while travelling.
	local job = table.remove(pending)
	if job and not cells[job[1]] then
		local cell = build(job[2], job[3])
		cells[job[1]] = cell
		cell.folder.Parent = folder
	end
	-- Every other frame is smooth enough for a slow sway.
	frame += 1
	if frame % 2 == 0 and Settings.detail >= 2 then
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
				if not cells[key] and distance < range then
					table.insert(pending, { key, ix, iz, distance })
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
	local detail = Settings.detail
	Settings.Changed:connect(function()
		if Settings.detail ~= detail then
			-- Rebuild at the new density.
			detail = Settings.detail
			for key, cell in cells do
				cell.folder:Destroy()
				cells[key] = nil
			end
		end
	end)
end

return Decor
