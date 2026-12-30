--!strict
-- Small helpers for building models from primitive parts. No uploaded assets are needed.
local Make = {}

export type Options = {
	name: string?,
	size: Vector3,
	cf: CFrame,
	color: Color3,
	material: Enum.Material?,
	transparency: number?,
	shape: string?, -- block, ball (ellipsoid), cylinder (axis = X), wedge, corner
	collide: boolean?,
	anchored: boolean?,
	parent: Instance?,
	reflectance: number?,
}

local color: { [string]: Color3 } = {}
function Make.color(hex: string): Color3
	local value = color[hex]
	if not value then
		value = Color3.fromHex(hex)
		color[hex] = value
	end
	return value
end

function Make.part(options: Options): BasePart
	local shape = options.shape or "block"
	local part: BasePart
	if shape == "wedge" then
		part = Instance.new("WedgePart")
	elseif shape == "corner" then
		part = Instance.new("CornerWedgePart")
	else
		local basic = Instance.new("Part")
		if shape == "cylinder" then
			basic.Shape = Enum.PartType.Cylinder
		elseif shape == "ball" then
			local size = options.size
			if math.abs(size.X - size.Y) < 0.01 and math.abs(size.Y - size.Z) < 0.01 then
				basic.Shape = Enum.PartType.Ball
			else
				-- Balls cannot be stretched, so ellipsoids use a sphere mesh on a block.
				local mesh = Instance.new("SpecialMesh")
				mesh.MeshType = Enum.MeshType.Sphere
				mesh.Parent = basic
			end
		end
		part = basic
	end
	part.Name = options.name or "Part"
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.Size = options.size
	part.CFrame = options.cf
	part.Color = options.color
	part.Material = options.material or Enum.Material.SmoothPlastic
	part.Transparency = options.transparency or 0
	part.Reflectance = options.reflectance or 0
	part.Anchored = options.anchored ~= false
	local collide = options.collide == true
	part.CanCollide = collide
	part.CanTouch = false
	part.CanQuery = collide
	part.CastShadow = collide
	part.Parent = options.parent
	return part
end

-- A box or cylinder stretched between two points.
function Make.beam(from: Vector3, to: Vector3, width: number, options: any): BasePart
	local length = (to - from).Magnitude
	local middle = CFrame.lookAt((from + to) / 2, to, if math.abs((to - from).Unit.Y) > 0.99 then Vector3.xAxis else Vector3.yAxis)
	local copy = table.clone(options)
	if options.shape == "cylinder" then
		copy.cf = middle * CFrame.Angles(0, math.pi / 2, 0)
		copy.size = Vector3.new(length, width, width)
	else
		copy.cf = middle
		copy.size = Vector3.new(width, width, length)
	end
	return Make.part(copy)
end

return Make
