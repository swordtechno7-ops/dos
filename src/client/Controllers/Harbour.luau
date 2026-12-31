--!strict
-- Life on the island: buyers turn to face you and breathe, the lighthouse sweeps, spray rises.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local WorldMap = require(Shared.Logic.WorldMap)
local ClientState = require(script.Parent.ClientState)

local Harbour = {}

type Person = { home: CFrame, yaw: number, seed: number, parts: { BasePart }, offsets: { CFrame } }
local people: { [Model]: Person } = {}
local beams: { { part: BasePart, offset: CFrame } } = {}
local lantern: Vector3? = nil
local nextLook = 0
local carry = 0

local function find()
	local world = workspace:FindFirstChild("World")
	local town = world and world:FindFirstChild("Haven Harbour")
	local folder = town and town:FindFirstChild("Buyers")
	if folder then
		for _, model in folder:GetChildren() do
			if model:IsA("Model") and not people[model] and model.PrimaryPart then
				local home = model:GetPivot()
				local parts: { BasePart }, offsets: { CFrame } = {}, {}
				for _, part in model:GetChildren() do
					if part:IsA("BasePart") then
						table.insert(parts, part)
						local offset = home:ToObjectSpace(part.CFrame)
						table.insert(offsets, offset)
					end
				end
				people[model :: Model] = { home = home, yaw = 0, seed = #model.Name * 1.7, parts = parts, offsets = offsets }
			end
		end
	end
	local scenery = world and world:FindFirstChild("HarbourScenery")
	if scenery and #beams == 0 then
		local found: { BasePart } = {}
		for _, part in scenery:GetChildren() do
			if part:IsA("BasePart") and part.Name == "Beam" then
				table.insert(found, part :: any)
			end
		end
		if #found == 2 then
			local middle = (found[1].Position + found[2].Position) / 2
			lantern = middle
			for _, part in found do
				table.insert(beams, { part = part, offset = CFrame.new(middle):ToObjectSpace(part.CFrame) })
			end
		end
	end
end

function Harbour.update(dt: number)
	local root = ClientState.root()
	if not root then
		return
	end
	local position = root.Position
	local dx, dz = position.X - WorldMap.Harbour.x, position.Z - WorldMap.Harbour.z
	if dx * dx + dz * dz > 420 * 420 or position.Y < -30 then
		return
	end
	local now = os.clock()
	if now > nextLook then
		nextLook = now + 1
		find()
	end
	carry += dt
	if carry < 1 / 30 then
		return
	end
	dt, carry = carry, 0
	local middle = lantern
	if middle then
		local turn = CFrame.new(middle) * CFrame.Angles(0, now * 0.45, 0)
		for _, beam in beams do
			beam.part.CFrame = turn * beam.offset
		end
	end
	local parts: { BasePart }, poses: { CFrame } = {}, {}
	for model, person in people do
		if not model.Parent then
			people[model] = nil
		elseif (person.home.Position - position).Magnitude < 48 then
			local toward = person.home:PointToObjectSpace(position)
			local wish = if toward.Z < 4 and toward.Magnitude < 40 then math.clamp(math.atan2(-toward.X, -toward.Z), -0.9, 0.9) else math.sin(now * 0.3 + person.seed) * 0.35
			person.yaw += (wish - person.yaw) * math.clamp(dt * 4, 0, 1)
			local pose = person.home * CFrame.new(0, math.sin(now * 1.6 + person.seed) * 0.05, 0) * CFrame.Angles(0, person.yaw, math.sin(now * 0.8 + person.seed) * 0.015)
			for index, part in person.parts do
				table.insert(parts, part)
				table.insert(poses, pose * person.offsets[index])
			end
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, poses, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

return Harbour
