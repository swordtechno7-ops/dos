--!strict
-- Building blocks for every screen.
local TweenService = game:GetService("TweenService")
local Sound = require(script.Parent.Parent.Controllers.Sound)
local Theme = require(script.Parent.Theme)

local Kit = {}

function Kit.new(class: string, props: { [string]: any }, children: { Instance }?): any
	local object = Instance.new(class :: any) :: any
	for key, value in props do
		if key ~= "Parent" then
			object[key] = value
		end
	end
	if children then
		for _, child in children do
			child.Parent = object
		end
	end
	if props.Parent then
		object.Parent = props.Parent
	end
	return object
end

local new = Kit.new

function Kit.corner(radius: number): UICorner
	return new("UICorner", { CornerRadius = UDim.new(0, radius) })
end

function Kit.stroke(color: Color3, thickness: number?, transparency: number?): UIStroke
	return new("UIStroke", { Color = color, Thickness = thickness or 1, Transparency = transparency or 0, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end

function Kit.pad(x: number, y: number?): UIPadding
	local vertical = UDim.new(0, y or x)
	return new("UIPadding", { PaddingLeft = UDim.new(0, x), PaddingRight = UDim.new(0, x), PaddingTop = vertical, PaddingBottom = vertical })
end

function Kit.list(gap: number, horizontal: boolean?, align: Enum.VerticalAlignment?, justify: Enum.HorizontalAlignment?): UIListLayout
	return new("UIListLayout", {
		Padding = UDim.new(0, gap),
		FillDirection = if horizontal then Enum.FillDirection.Horizontal else Enum.FillDirection.Vertical,
		SortOrder = Enum.SortOrder.LayoutOrder,
		VerticalAlignment = align or (if horizontal then Enum.VerticalAlignment.Center else Enum.VerticalAlignment.Top),
		HorizontalAlignment = justify or Enum.HorizontalAlignment.Left,
	})
end

function Kit.frame(props: { [string]: any }, children: { Instance }?): Frame
	props.BorderSizePixel = 0
	if not props.BackgroundColor3 then
		props.BackgroundTransparency = 1
	end
	return new("Frame", props, children)
end

-- Text label. `size` is the text size; labels wrap and grow with `AutomaticSize` when requested.
function Kit.text(text: string, size: number, color: Color3, props: { [string]: any }?): TextLabel
	local merged: { [string]: any } = {
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		Font = Theme.Body,
		Text = text,
		TextSize = size,
		TextColor3 = color,
		TextXAlignment = Enum.TextXAlignment.Left,
		TextYAlignment = Enum.TextYAlignment.Center,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Size = UDim2.new(1, 0, 0, size + 6),
	}
	for key, value in props or {} do
		merged[key] = value
	end
	if merged.TextWrapped then
		merged.TextTruncate = Enum.TextTruncate.None
		merged.TextYAlignment = Enum.TextYAlignment.Top
	end
	return new("TextLabel", merged)
end

-- styles: primary, quiet, danger, gold
function Kit.button(theme: Theme.Theme, text: string, style: string, onClick: () -> (), props: { [string]: any }?): TextButton
	local fill, ink = theme.raised, theme.text
	if style == "primary" then
		fill, ink = theme.accent, theme.onAccent
	elseif style == "danger" then
		fill, ink = Color3.fromHex("5B2530"), Color3.fromHex("FFC9CE")
	elseif style == "gold" then
		fill, ink = Color3.fromHex("FFC94D"), Color3.fromHex("33230A")
	end
	local merged: { [string]: any } = {
		AutoButtonColor = true,
		BackgroundColor3 = fill,
		BorderSizePixel = 0,
		Font = Theme.Bold,
		Text = text,
		TextSize = 15,
		TextColor3 = ink,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Size = UDim2.new(1, 0, 0, 40),
	}
	for key, value in props or {} do
		merged[key] = value
	end
	local button = new("TextButton", merged, { Kit.corner(8) })
	button.Activated:Connect(function()
		if button:GetAttribute("Disabled") then
			Sound.play("error")
			return
		end
		Sound.play("click")
		onClick()
	end)
	return button
end

function Kit.disable(button: TextButton, theme: Theme.Theme)
	button:SetAttribute("Disabled", true)
	button.AutoButtonColor = false
	button.BackgroundColor3 = theme.surface
	button.TextColor3 = theme.muted
end

function Kit.scroll(props: { [string]: any }, children: { Instance }?): ScrollingFrame
	props.BackgroundTransparency = 1
	props.BorderSizePixel = 0
	props.CanvasSize = UDim2.new()
	props.AutomaticCanvasSize = Enum.AutomaticSize.Y
	props.ScrollBarThickness = 5
	props.ScrollBarImageTransparency = 0.4
	props.ScrollingDirection = Enum.ScrollingDirection.Y
	return new("ScrollingFrame", props, children)
end

-- Horizontal meter; returns the frame and a setter taking 0..1 and an optional colour.
function Kit.meter(back: Color3, fill: Color3, props: { [string]: any }): (Frame, (number, Color3?) -> ())
	props.BackgroundColor3 = back
	local bar = Kit.frame({ Size = UDim2.fromScale(0, 1), BackgroundColor3 = fill }, { Kit.corner(6) })
	local frame = Kit.frame(props, { Kit.corner(6), bar })
	return frame, function(value: number, color: Color3?)
		bar.Size = UDim2.fromScale(math.clamp(value, 0, 1), 1)
		if color then
			bar.BackgroundColor3 = color
		end
	end
end

function Kit.chip(text: string, color: Color3, props: { [string]: any }?): TextLabel
	local label = Kit.text(text, 12, color, {
		Font = Theme.Bold,
		BackgroundColor3 = color,
		BackgroundTransparency = 0.86,
		AutomaticSize = Enum.AutomaticSize.X,
		Size = UDim2.fromOffset(0, 22),
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	for key, value in props or {} do
		(label :: any)[key] = value
	end
	Kit.corner(6).Parent = label
	Kit.pad(8, 0).Parent = label
	return label
end

-- 3D preview of a model, framed from a three-quarter angle. `silhouette` hides unknown species.
function Kit.preview(model: Model, props: { [string]: any }, options: any?): ViewportFrame
	local settings = options or {}
	local low: Vector3 = Vector3.one * 1e6
	local high: Vector3 = Vector3.one * -1e6
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part.Transparency < 1 then
			local half = part.Size / 2
			-- Rotated extents: project the half size onto world axes.
			local cf = part.CFrame
			local reach = Vector3.new(
				math.abs(cf.RightVector.X) * half.X + math.abs(cf.UpVector.X) * half.Y + math.abs(cf.LookVector.X) * half.Z,
				math.abs(cf.RightVector.Y) * half.X + math.abs(cf.UpVector.Y) * half.Y + math.abs(cf.LookVector.Y) * half.Z,
				math.abs(cf.RightVector.Z) * half.X + math.abs(cf.UpVector.Z) * half.Y + math.abs(cf.LookVector.Z) * half.Z
			)
			low = low:Min(cf.Position - reach) :: Vector3
			high = high:Max(cf.Position + reach) :: Vector3
			if settings.silhouette then
				part.Color = Color3.fromHex("0A1D2B")
				part.Material = Enum.Material.SmoothPlastic
				part.Transparency = 0
			end
		end
	end
	props.BackgroundTransparency = props.BackgroundTransparency or 1
	props.Ambient = if settings.silhouette then Color3.fromRGB(70, 110, 140) else Color3.fromRGB(150, 165, 180)
	props.LightColor = if settings.silhouette then Color3.fromRGB(60, 90, 110) else Color3.fromRGB(255, 250, 240)
	props.LightDirection = Vector3.new(-0.6, -1, 0.7)
	local viewport: ViewportFrame = new("ViewportFrame", props)
	local camera = Instance.new("Camera")
	local center, size = (low + high) / 2, high - low
	-- Creatures face -Z, so look at their left side from slightly ahead and above.
	local direction = (settings.angle or Vector3.new(-1, 0.38, -0.55)).Unit
	local radius = size.Magnitude * 0.5
	camera.FieldOfView = 30
	camera.CFrame = CFrame.lookAt(center + direction * radius / math.sin(math.rad(15)) * (settings.zoom or 0.86), center)
	camera.Parent = viewport
	viewport.CurrentCamera = camera
	model.Parent = viewport
	return viewport
end

function Kit.tween(object: Instance, seconds: number, goal: { [string]: any }, style: Enum.EasingStyle?): Tween
	local tween = TweenService:Create(object, TweenInfo.new(seconds, style or Enum.EasingStyle.Quad, Enum.EasingDirection.Out), goal)
	tween:Play()
	return tween
end

return Kit
