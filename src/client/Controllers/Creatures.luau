--!strict
-- Draws nearby creatures. The server only sends spawn records; position and animation are computed here
-- from the shared clock, so every player sees an animal in the same place.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local CreatureBuilder = require(Shared.Build.CreatureBuilder)
local CreatureMotion = require(Shared.Logic.CreatureMotion)
local Net = require(Shared.Net)
local Species = require(Shared.Config.Species)
local ClientState = require(script.Parent.ClientState)
local Settings = require(script.Parent.Settings)

-- Model distance and count for low, medium and high detail. The lowest still covers every scanner's range.
local DRAW, KEEP = { 150, 175, 210 }, 30
local LIMIT = { 14, 22, 32 }

export type Entry = {
	record: CreatureMotion.Record,
	species: Species.Species,
	position: Vector3,
	distance: number,
	built: CreatureBuilder.Built?,
	scanned: boolean,
}

local Creatures = {}
Creatures.farView = false -- set while the camera is open, so long lenses work at every detail level
Creatures.entries = {} :: { [number]: Entry }

local folder: Folder
local drawn = 0
local frame = 0
local elapsed = 1

function Creatures.now(): number
	return workspace:GetServerTimeNow()
end

-- Hidden species need the experimental scanner or ultraviolet light.
function Creatures.visible(entry: Entry): boolean
	if not entry.species.hidden then
		return true
	end
	local _, features = ClientState.equipped("scanner")
	return features.hidden == true or ClientState.attribute("Light", "off") == "uv"
end

local function remove(entry: Entry)
	if entry.built then
		entry.built.model:Destroy()
		entry.built = nil
		drawn -= 1
	end
end

-- Chooses which creatures have models, nearest first, building at most two per pass.
local function review()
	local order: { Entry } = {}
	local draw, most = if Creatures.farView then DRAW[3] else DRAW[Settings.detail], LIMIT[Settings.detail]
	for _, entry in Creatures.entries do
		local limit = (if entry.built then draw + KEEP else draw) + entry.species.size
		if entry.distance < limit and Creatures.visible(entry) then
			table.insert(order, entry)
		else
			remove(entry)
		end
	end
	table.sort(order, function(a: Entry, b: Entry): boolean
		return a.distance - a.species.size < b.distance - b.species.size
	end)
	for index = most + 1, #order do
		remove(order[index])
	end
	local budget = 2
	for index = 1, math.min(most, #order) do
		local entry = order[index]
		if not entry.built and budget > 0 then
			budget -= 1
			local built = CreatureBuilder.build(entry.record.species)
			entry.built = built
			if entry.record.variant then
				CreatureBuilder.prismatic(built)
			end
			built.model:PivotTo(CreatureMotion.cframe(entry.record, Creatures.now()))
			built.model.Parent = folder
			drawn += 1
		end
	end
end

function Creatures.update(dt: number)
	local view = workspace.CurrentCamera.CFrame
	local origin, forward = view.Position, view.LookVector
	local now = Creatures.now()
	frame += 1
	local parts: { BasePart }, poses: { CFrame } = {}, {}
	for id, entry in Creatures.entries do
		-- Distant animals update less often, and those out of view hardly at all.
		local behind = entry.distance > 25 + entry.species.size and forward:Dot(entry.position - origin) < 0
		local stride = if entry.built == nil then 12 elseif behind then 8 elseif entry.distance > 120 then 4 elseif entry.distance > 60 then 2 else 1
		if (frame + id) % stride == 0 then
			local pose = CreatureMotion.cframe(entry.record, now)
			entry.position = pose.Position
			entry.distance = (pose.Position - origin).Magnitude
			local built = entry.built
			if built then
				-- Bigger animals beat their tails more slowly; fleeing ones much faster.
				local flee = entry.record.flee
				local pace = 7 / math.sqrt(math.max(entry.species.size, 0.6))
				local t = now * pace + entry.record.seed
				if flee and now - flee.at < 4 then
					t += math.max(0, now - flee.at) * 10
				end
				for _, joint in built.rig do
					table.insert(parts, joint.part)
					table.insert(poses, CreatureBuilder.pose(joint, pose, t))
				end
			end
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, poses, Enum.BulkMoveMode.FireCFrameChanged)
	end
	elapsed += dt
	if elapsed > 0.12 then
		elapsed = 0
		review()
	end
end

function Creatures.start()
	folder = Instance.new("Folder")
	folder.Name = "AbyssalCreatures"
	folder.Parent = workspace
	Net.event("Creatures").OnClientEvent:Connect(function(added, removed)
		for _, packed in added do
			local id = packed[1]
			local record: CreatureMotion.Record = {
				id = id,
				species = packed[2],
				home = packed[3],
				seed = packed[4],
				variant = packed[5],
				flee = if packed[6] then { at = packed[6], dir = packed[7] } else nil,
			}
			local existing = Creatures.entries[id]
			if existing then
				existing.record = record
			else
				local position = CreatureMotion.position(record, Creatures.now())
				Creatures.entries[id] = {
					record = record,
					species = Species.ById[record.species],
					position = position,
					distance = (position - workspace.CurrentCamera.CFrame.Position).Magnitude,
					built = nil,
					scanned = false,
				}
			end
		end
		for _, id in removed do
			local entry = Creatures.entries[id]
			if entry then
				remove(entry)
				Creatures.entries[id] = nil
			end
		end
	end)
end

return Creatures
