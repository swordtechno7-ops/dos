--!strict
-- Underwater look: fog, colour and light by depth and region, the surface, drifting particles, and a
-- backdrop that hides the sky and the edge of streamed terrain.
local Lighting = game:GetService("Lighting")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Make = require(Shared.Build.Make)
local Regions = require(Shared.Config.Regions)
local Util = require(Shared.Util)
local WorldMap = require(Shared.Logic.WorldMap)

local Settings = require(script.Parent.Settings)

local Environment = {}
Environment.visibility = 400

local BACKDROP_SIDE = 1000
local SURFACE_TILE = 2000

local waters: { [string]: Color3 } = {}
for _, region in Regions do
	waters[region.id] = Color3.fromHex(region.water)
end

local folder: Folder
local walls: { { part: BasePart, normal: Vector3 } } = {}
local surface: { BasePart } = {}
local snow: BasePart
local flakes: ParticleEmitter
local bubbles: ParticleEmitter
local atmosphere: Atmosphere
local color, fogEnd, light = waters.coral, 400, 1
local painted: Color3? = nil -- last colour given to the backdrop
local gridX, gridZ = math.huge, math.huge
local wasAbove: boolean? = nil

local function slab(size: Vector3, tint: Color3, transparency: number, material: Enum.Material): BasePart
	local part = Make.part({ size = size, cf = CFrame.new(), color = tint, transparency = transparency, material = material, parent = folder })
	part.CastShadow = false
	part.CanQuery = false
	return part
end

-- Region colour, visibility and brightness, blended by distance so borders are never a hard line.
local function sample(position: Vector3): (Color3, number, number)
	local depth = math.max(0, -position.Y)
	local total, r, g, b, fog, bright = 0, 0, 0, 0, 0, 0
	for _, region in Regions do
		local dx, dz = position.X - region.x, position.Z - region.z
		local weight = 1 / ((dx * dx + dz * dz) / (region.radius * region.radius) + 0.05) ^ 3
		if region.top > 0 then
			weight *= Util.smoothstep(region.top - 120, region.top + 20, depth)
		end
		if region.id == "expanse" then
			-- Shallow water anywhere looks like the open ocean.
			weight += 0.05
		end
		local water = waters[region.id]
		total += weight
		r += water.R * weight
		g += water.G * weight
		b += water.B * weight
		fog += region.fog * weight
		bright += region.light * weight
	end
	return Color3.new(r / total, g / total, b / total), fog / total, bright / total
end

function Environment.start()
	folder = Instance.new("Folder")
	folder.Name = "AbyssalEnvironment"
	folder.Parent = workspace
	for _, normal in { Vector3.xAxis, -Vector3.xAxis, Vector3.zAxis, -Vector3.zAxis, Vector3.yAxis, -Vector3.yAxis } do
		local size = if normal.X ~= 0 then Vector3.new(1, BACKDROP_SIDE, BACKDROP_SIDE) elseif normal.Y ~= 0 then Vector3.new(BACKDROP_SIDE, 1, BACKDROP_SIDE) else Vector3.new(BACKDROP_SIDE, BACKDROP_SIDE, 1)
		table.insert(walls, { part = slab(size, color, 0, Enum.Material.SmoothPlastic), normal = normal })
	end
	for _ = 1, 9 do
		local tile = slab(Vector3.new(SURFACE_TILE, 0.4, SURFACE_TILE), Color3.fromHex("8FE3F5"), 0.4, Enum.Material.SmoothPlastic)
		table.insert(surface, tile)
	end
	snow = slab(Vector3.new(90, 60, 90), Color3.new(1, 1, 1), 1, Enum.Material.SmoothPlastic)
	flakes = Instance.new("ParticleEmitter")
	flakes.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	flakes.Rate, flakes.Lifetime = 45, NumberRange.new(5, 9)
	flakes.Speed, flakes.SpreadAngle = NumberRange.new(0.2, 1.2), Vector2.new(180, 180)
	flakes.Size = NumberSequence.new(0.12)
	flakes.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.3, 0.55), NumberSequenceKeypoint.new(1, 1) })
	flakes.LightInfluence, flakes.LightEmission = 0.4, 0.3
	flakes.Parent = snow
	bubbles = Instance.new("ParticleEmitter")
	bubbles.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	bubbles.Color = ColorSequence.new(Color3.fromHex("CFF4FF"))
	bubbles.Rate, bubbles.Lifetime = 5, NumberRange.new(3, 5)
	bubbles.Speed, bubbles.Acceleration = NumberRange.new(1, 2), Vector3.new(0, 3, 0)
	bubbles.Size, bubbles.Transparency = NumberSequence.new(0.22), NumberSequence.new(0.5)
	bubbles.Parent = snow
	atmosphere = Instance.new("Atmosphere")
	atmosphere.Density, atmosphere.Offset, atmosphere.Haze = 0.42, 0.1, 1.6
	atmosphere.Color, atmosphere.Decay = Color3.fromHex("CFE8F5"), Color3.fromHex("6FA3C0")
	Lighting.EnvironmentSpecularScale = 0
	Lighting.EnvironmentDiffuseScale = 0
end

local function update(dt: number)
	local camera = workspace.CurrentCamera
	local position = camera.CFrame.Position
	local depth = -position.Y
	local above = depth < 0
	local blend = math.clamp(dt * 1.8, 0, 1)

	local tint, visibility, bright = sample(position)
	local daylight = math.clamp(math.cos((Lighting.ClockTime - 13) / 24 * math.pi * 2) * 1.6 + 0.35, 0.12, 1)
	-- Sunlight fades out over the first few hundred metres.
	local sun = daylight * math.exp(-math.max(depth, 0) / 260)
	local glow = math.clamp(0.1 + bright * 0.42 + sun * 0.55, 0.08, 1)
	color = color:Lerp(tint, blend)
	fogEnd += (visibility * (0.75 + 0.25 * daylight) - fogEnd) * blend
	light += (glow - light) * blend
	Environment.visibility = fogEnd
	local fog = Color3.new(color.R * light, color.G * light, color.B * light)

	atmosphere.Parent = if above then Lighting else nil
	Lighting.FogColor = fog
	Lighting.FogStart = if above then 200 else 4
	Lighting.FogEnd = if above then 4000 else fogEnd
	local ambient = color:Lerp(Color3.new(1, 1, 1), 0.45)
	local level = if above then 0.28 + daylight * 0.3 else 0.16 + light * 0.62
	Lighting.Ambient = Color3.new(ambient.R * level, ambient.G * level, ambient.B * level)
	Lighting.OutdoorAmbient = Lighting.Ambient
	Lighting.Brightness = if above then 0.4 + daylight * 2 else sun * 2.4
	Lighting.GlobalShadows = Settings.detail >= 2 and depth < 60

	local distance = math.min(fogEnd + 12, BACKDROP_SIDE / 2 - 1)
	for _, wall in walls do
		wall.part.CFrame = CFrame.new(position + wall.normal * distance)
	end
	-- Properties are only touched when they change visibly: every write makes the renderer rebuild.
	local last = painted
	local repaint = not last or math.abs(last.R - fog.R) + math.abs(last.G - fog.G) + math.abs(last.B - fog.B) > 0.012
	if repaint or above ~= wasAbove then
		painted = fog
		for _, wall in walls do
			wall.part.Color = fog
			wall.part.Transparency = if above then 1 else 0
		end
	end
	local near = depth < fogEnd + 20
	local gx, gz = math.round(position.X / 200) * 200, math.round(position.Z / 200) * 200
	local moved = gx ~= gridX or gz ~= gridZ
	if moved or repaint or above ~= wasAbove then
		gridX, gridZ = gx, gz
		local water = if above then Color3.fromHex("2F8FB8"):Lerp(Color3.fromHex("0B2A3D"), 1 - daylight) else Color3.fromHex("BFF3FF"):Lerp(fog, 1 - daylight * 0.8)
		for index, tile in surface do
			local ix, iz = (index - 1) % 3 - 1, (index - 1) // 3 - 1
			if moved then
				tile.CFrame = CFrame.new(gx + ix * SURFACE_TILE, 0, gz + iz * SURFACE_TILE)
			end
			tile.Transparency = if above then 0.18 elseif near then 0.4 else 1
			tile.Color = water
			-- Glass draws the whole scene again behind it, so it is kept for high detail.
			tile.Material = if above and Settings.detail == 3 then Enum.Material.Glass else Enum.Material.SmoothPlastic
		end
	end
	wasAbove = above
	snow.CFrame = CFrame.new(position)
	local _, dry = WorldMap.stationAt(position)
	flakes.Enabled = not above and not dry
	Lighting.EnvironmentDiffuseScale = if above then 0.5 else 0
	Lighting.EnvironmentSpecularScale = if above then 0.5 else 0
	flakes.Color = ColorSequence.new(fog:Lerp(Color3.new(1, 1, 1), 0.55))
	bubbles.Enabled = not above and not dry and depth < 400
end

Environment.update = update

return Environment
