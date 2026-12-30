--!strict
-- Scenery around the camera. Cells are seeded by position, so everyone sees the same reef without any
-- of it being replicated.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local PropBuilder = require(Shared.Build.PropBuilder)
local WorldMap = require(Shared.Logic.WorldMap)

local CELL = 64
local RANGE = 250 -- raise for denser horizons, lower for weak devices
local VERTICAL = 230

local Decor = {}
local cells: { [string]: Folder } = {}
local folder: Folder
local elapsed = 0
local pending: { { any } } = {}

local function build(ix: number, iz: number): Folder
	local cell = Instance.new("Folder")
	local random = Random.new(ix * 73856 + iz * 19349 + 911)
	local region = WorldMap.columnRegion((ix + 0.5) * CELL, (iz + 0.5) * CELL)
	local theme = PropBuilder.Themes[region.id]
	local total = 0
	for _, entry in theme.list do
		total += entry[2]
	end
	for _ = 1, random:NextInteger(math.ceil(theme.density * 0.6), math.ceil(theme.density * 1.3)) do
		local x, z = (ix + random:NextNumber()) * CELL, (iz + random:NextNumber()) * CELL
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
			PropBuilder.decor(kind, CFrame.new(x, -depth - 0.6, z) * CFrame.Angles(0, random:NextNumber(0, 6.28), 0), random, cell)
		end
	end
	return cell
end

function Decor.update(dt: number)
	-- One cell per frame keeps the frame time flat while travelling.
	local job = table.remove(pending)
	if job and not cells[job[1]] then
		local cell = build(job[2], job[3])
		cells[job[1]] = cell
		cell.Parent = folder
	end
	elapsed += dt
	if elapsed < 0.5 then
		return
	end
	elapsed = 0
	local position = workspace.CurrentCamera.CFrame.Position
	local wanted: { [string]: boolean } = {}
	pending = {}
	local reach = math.ceil(RANGE / CELL)
	local cx, cz = math.floor(position.X / CELL), math.floor(position.Z / CELL)
	for ix = cx - reach, cx + reach do
		for iz = cz - reach, cz + reach do
			local x, z = (ix + 0.5) * CELL, (iz + 0.5) * CELL
			local dx, dz = x - position.X, z - position.Z
			local distance = math.sqrt(dx * dx + dz * dz)
			if distance < RANGE + CELL and position.Y + WorldMap.floorDepth(x, z) < VERTICAL then
				local key = ix .. "_" .. iz
				wanted[key] = true
				if not cells[key] and distance < RANGE then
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
			cell:Destroy()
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
