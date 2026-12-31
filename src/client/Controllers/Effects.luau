--!strict
-- Purely visual extras: sunlight shafts, shoals of small fry, colour grading, and depth of field in photo
-- mode. Nothing here affects play, and the detail setting turns it off step by step.
local Lighting = game:GetService("Lighting")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Make = require(Shared.Build.Make)
local WorldMap = require(Shared.Logic.WorldMap)
local ClientState = require(script.Parent.ClientState)
local PhotoCamera = require(script.Parent.Camera)
local Settings = require(script.Parent.Settings)

local Effects = {}

local SHAFTS, SHAFT_SPACING, SHAFT_DEPTH = 9, 170, 95
local SHOALS, FRY = 3, 16
local SHOAL_RANGE = 170
-- Fry colour by region. Regions without an entry have none: the deep stays empty.
local FRY_COLORS: { [string]: string } = { coral = "E9F6FF", expanse = "B8D4E6", forest = "9FD8B4", caverns = "B7A8F0", city = "E8D7A0" }

type Shaft = { beam: Beam, top: Attachment, bottom: Attachment, x: number, z: number, lean: number }
type Shoal = { parts: { BasePart }, centre: Vector3, heading: number, speed: number, seed: number, visible: boolean }

local folder: Folder
local grading: ColorCorrectionEffect
local bloom: BloomEffect
local focus: DepthOfFieldEffect
local shafts: { Shaft } = {}
local shoals: { Shoal } = {}
local random = Random.new()

local function applyDetail()
	local detail = Settings.detail
	grading.Enabled, bloom.Enabled = detail >= 2, detail >= 2
	for _, shaft in shafts do
		shaft.beam.Enabled = false
	end
	for index, shoal in shoals do
		-- Three shoals on high, one on medium, none on low.
		shoal.visible = detail == 3 or (detail == 2 and index == 1)
		for _, part in shoal.parts do
			part.Parent = if shoal.visible then folder else nil
		end
	end
end

local function updateShafts(origin: Vector3)
	local depth = -origin.Y
	local daylight = math.clamp(math.cos((Lighting.ClockTime - 13) / 24 * math.pi * 2) * 1.6, 0, 1)
	local strength = if Settings.detail == 3 and depth > 0 then daylight * math.clamp(1 - (depth - 40) / 90, 0, 1) else 0
	for index, shaft in shafts do
		shaft.beam.Enabled = strength > 0.03
		if strength > 0.03 then
			-- Each shaft stands on its own world grid, so it stays put while the diver swims past.
			local x = math.round((origin.X - shaft.x) / SHAFT_SPACING) * SHAFT_SPACING + shaft.x
			local z = math.round((origin.Z - shaft.z) / SHAFT_SPACING) * SHAFT_SPACING + shaft.z
			shaft.top.WorldPosition = Vector3.new(x, -1, z)
			shaft.bottom.WorldPosition = Vector3.new(x + shaft.lean, -SHAFT_DEPTH, z + 14)
			local flicker = 0.75 + 0.25 * math.sin(os.clock() * 0.6 + index * 1.9)
			-- Fade at the edge of the grid, so wrapping around is never visible.
			local dx, dz = x - origin.X, z - origin.Z
			local fade = math.clamp(1 - math.max(math.abs(dx), math.abs(dz)) / (SHAFT_SPACING / 2), 0, 0.35) / 0.35
			local alpha = 1 - 0.13 * strength * flicker * fade
			shaft.beam.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, alpha), NumberSequenceKeypoint.new(1, 1) })
		end
	end
end

local function reseat(shoal: Shoal, origin: Vector3): boolean
	local angle = random:NextNumber(0, math.pi * 2)
	local x, z = origin.X + math.cos(angle) * 130, origin.Z + math.sin(angle) * 130
	local floor = -WorldMap.floorDepth(x, z)
	if floor > -26 then
		return false
	end
	local y = math.clamp(origin.Y + random:NextNumber(-12, 18), floor + 10, -8)
	local centre = Vector3.new(x, y, z)
	local station = WorldMap.stationAt(centre)
	if (station and station ~= "harbour") or not FRY_COLORS[WorldMap.regionAt(centre).id] then
		return false
	end
	shoal.centre = centre
	-- Swim roughly past the diver.
	shoal.heading = angle + math.pi + random:NextNumber(-0.7, 0.7)
	local tint = Make.color(FRY_COLORS[WorldMap.regionAt(centre).id])
	for _, part in shoal.parts do
		part.Color = tint
	end
	return true
end

local HIDDEN = CFrame.new(0, 3000, 0)

local function updateShoals(dt: number, origin: Vector3)
	local parts: { BasePart }, poses: { CFrame } = {}, {}
	local root = ClientState.root()
	local diver = if root then root.Position else origin
	local now = os.clock()
	for _, shoal in shoals do
		if shoal.visible then
			local lost = (shoal.centre - origin).Magnitude > SHOAL_RANGE or WorldMap.floorDepth(shoal.centre.X, shoal.centre.Z) < 18 or (WorldMap.stationAt(shoal.centre) or "harbour") ~= "harbour"
			local present = not lost or reseat(shoal, origin)
			if not present then
				shoal.centre = Vector3.new(0, 5000, 0)
			end
			shoal.heading += math.sin(now * 0.23 + shoal.seed) * 0.35 * dt
			local forward = Vector3.new(math.cos(shoal.heading), math.sin(now * 0.31 + shoal.seed) * 0.12, math.sin(shoal.heading))
			if present then
				shoal.centre += forward * shoal.speed * dt
				local floor = -WorldMap.floorDepth(shoal.centre.X, shoal.centre.Z) + 7
				shoal.centre = Vector3.new(shoal.centre.X, math.clamp(shoal.centre.Y, floor, math.max(floor, -6)), shoal.centre.Z)
			end
			for index, part in shoal.parts do
				local phase = index * 2.4 + shoal.seed
				local spread = 2 + index * 0.42
				local at = shoal.centre + Vector3.new(math.sin(now * 0.7 + phase) * spread, math.sin(now * 0.9 + phase * 1.7) * spread * 0.45, math.cos(now * 0.6 + phase * 1.3) * spread)
				-- Part around the diver.
				local away = at - diver
				if away.Magnitude < 12 then
					at += (if away.Magnitude > 0.1 then away.Unit else Vector3.yAxis) * (12 - away.Magnitude)
				end
				table.insert(parts, part)
				table.insert(poses, if present then CFrame.lookAt(at, at + forward) * CFrame.Angles(0, math.sin(now * 9 + phase) * 0.22, 0) else HIDDEN)
			end
		end
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, poses, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

function Effects.update(dt: number)
	local origin = workspace.CurrentCamera.CFrame.Position
	updateShafts(origin)
	updateShoals(math.min(dt, 0.1), origin)
	local subject = PhotoCamera.subject
	focus.Enabled = PhotoCamera.active and subject ~= nil and Settings.detail == 3
	if focus.Enabled and subject then
		-- Settle on the subject the way the lens does.
		focus.FocusDistance += (subject.distance - focus.FocusDistance) * math.clamp(dt * 6, 0, 1)
		focus.InFocusRadius = 8 + subject.distance * 0.35
	end
end

function Effects.start()
	folder = Instance.new("Folder")
	folder.Name = "AbyssalEffects"
	folder.Parent = workspace

	grading = Instance.new("ColorCorrectionEffect")
	grading.Contrast, grading.Saturation = 0.07, 0.14
	grading.Parent = Lighting
	bloom = Instance.new("BloomEffect")
	bloom.Intensity, bloom.Size, bloom.Threshold = 0.45, 28, 1.2
	bloom.Parent = Lighting
	focus = Instance.new("DepthOfFieldEffect")
	focus.FarIntensity, focus.NearIntensity, focus.FocusDistance, focus.InFocusRadius, focus.Enabled = 0.35, 0.2, 30, 15, false
	focus.Parent = Lighting

	local host = Make.part({ size = Vector3.one, cf = CFrame.new(), color = Color3.new(), transparency = 1, parent = folder })
	local layout = Random.new(77)
	for _ = 1, SHAFTS do
		local top, bottom, beam = Instance.new("Attachment"), Instance.new("Attachment"), Instance.new("Beam")
		top.Parent, bottom.Parent = host, host
		beam.Attachment0, beam.Attachment1 = top, bottom
		beam.Width0, beam.Width1 = layout:NextNumber(3, 7), layout:NextNumber(12, 24)
		beam.Color = ColorSequence.new(Color3.fromHex("E6FBFF"), Color3.fromHex("8FE0F5"))
		beam.FaceCamera, beam.LightEmission, beam.LightInfluence, beam.Segments = true, 1, 0, 1
		beam.Enabled = false
		beam.Parent = host
		table.insert(shafts, { beam = beam, top = top, bottom = bottom, x = layout:NextNumber(0, SHAFT_SPACING), z = layout:NextNumber(0, SHAFT_SPACING), lean = layout:NextNumber(18, 30) })
	end
	for index = 1, SHOALS do
		local parts = {}
		for _ = 1, FRY do
			table.insert(parts, Make.part({ shape = "ball", size = Vector3.new(0.22, 0.42, 1.25), cf = HIDDEN, color = Color3.new(1, 1, 1), reflectance = 0.1, parent = folder }))
		end
		table.insert(shoals, { parts = parts, centre = Vector3.new(0, 5000, 0), heading = 0, speed = 5 + index * 1.4, seed = index * 2.1, visible = true })
	end
	Settings.Changed:connect(applyDetail)
	applyDetail()
end

return Effects
