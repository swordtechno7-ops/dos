--!strict
-- Screens are laid out for 1280 x 720 and scaled to the device. Each corner of the HUD scales around its
-- own anchor point, so nothing drifts away from the screen edge.
local Scale = {}

local attached: { [UIScale]: boolean } = {}
local current = 1

local function measure()
	local size = workspace.CurrentCamera.ViewportSize
	current = math.clamp(math.min(size.X / 1280, size.Y / 720), 0.45, 1.6)
	for scale in attached do
		if scale.Parent then
			scale.Scale = current
		else
			attached[scale] = nil
		end
	end
end

function Scale.attach(object: GuiObject)
	local scale = Instance.new("UIScale")
	scale.Scale = current
	scale.Parent = object
	attached[scale] = true
end

function Scale.start()
	measure()
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(measure)
end

return Scale
