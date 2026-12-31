--!strict
-- Shows the current ocean event: its marker, and the leviathan itself.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local CreatureBuilder = require(Shared.Build.CreatureBuilder)
local Events = require(Shared.Config.Events)
local Species = require(Shared.Config.Species)
local ClientState = require(script.Parent.ClientState)
local Markers = require(script.Parent.Markers)
local Sound = require(script.Parent.Sound)

export type View = { event: any, region: string, center: Vector3, ends: number, progress: number }

local DRAW, KEEP = 420, 480

local OceanEvents = {}
OceanEvents.current = nil :: View?

local giant: CreatureBuilder.Built? = nil
local giantRegion = ""
local elapsed, frame, nextCall = 1, 0, 0

local function read(): View?
	local event = Events.ById[(workspace:GetAttribute("EventId") or "") :: string]
	local center = workspace:GetAttribute("EventPosition") :: Vector3?
	if not event or not center then
		return nil
	end
	return {
		event = event, center = center, region = workspace:GetAttribute("EventRegion") :: string,
		ends = (workspace:GetAttribute("EventEnds") or 0) :: number, progress = (workspace:GetAttribute("EventProgress") or 0) :: number,
	}
end

local function remove()
	if giant then
		giant.model:Destroy()
		giant = nil
	end
end

local function speciesFor(region: string): Species.Species?
	for _, species in Species.ByRegion[region] do
		if species.name == Events.Leviathans[region] then
			return species
		end
	end
	return nil
end

function OceanEvents.update(dt: number)
	elapsed += dt
	if elapsed > 0.2 then
		elapsed = 0
		local view = read()
		OceanEvents.current = view
		if view then
			Markers.set("event", {
				position = function(): Vector3?
					local now = OceanEvents.current
					if not now then
						return nil
					end
					return if now.event.id == "leviathan" then Events.leviathan(now.center, workspace:GetServerTimeNow()).Position else now.center
				end,
				text = view.event.name, color = Color3.fromHex(view.event.color), size = 16,
			})
		else
			Markers.clear("event")
		end
	end
	local view = OceanEvents.current
	if not view or view.event.id ~= "leviathan" then
		remove()
		return
	end
	local now = workspace:GetServerTimeNow()
	local pose = Events.leviathan(view.center, now)
	local distance = (pose.Position - workspace.CurrentCamera.CFrame.Position).Magnitude
	if giant and (distance > KEEP or giantRegion ~= view.region) then
		remove()
	elseif not giant and distance < DRAW then
		local species = speciesFor(view.region)
		if species then
			local built = CreatureBuilder.build(species.id, Events.LeviathanLength)
			built.model.Name = "Leviathan"
			built.model.Parent = workspace
			giant, giantRegion = built, view.region
		end
	end
	local root = ClientState.root()
	if root and distance < 380 and os.clock() > nextCall then
		nextCall = os.clock() + 14
		Sound.play("call_whale", 0.55, 1)
	end
	frame += 1
	if giant and frame % 2 == 0 then
		local parts: { BasePart }, poses: { CFrame } = {}, {}
		for _, joint in giant.rig do
			table.insert(parts, joint.part)
			table.insert(poses, CreatureBuilder.pose(joint, pose, now * 0.8))
		end
		workspace:BulkMoveTo(parts, poses, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

return OceanEvents
