--!strict
-- Floating labels over points of interest: scan targets, sonar contacts, minerals, stations.
local Kit = require(script.Parent.Parent.UI.Kit)
local Theme = require(script.Parent.Parent.UI.Theme)
local ClientState = require(script.Parent.ClientState)

export type Marker = {
	position: Vector3 | () -> Vector3?,
	text: string?,
	color: Color3,
	size: number?,
	untilTime: number?,
	distance: boolean?,
}

local Markers = {}
local active: { [string]: { marker: Marker, anchor: Attachment, gui: BillboardGui, label: TextLabel } } = {}
local container: ScreenGui
local host: BasePart

function Markers.clear(key: string)
	local entry = active[key]
	if entry then
		active[key] = nil
		entry.gui:Destroy()
		entry.anchor:Destroy()
	end
end

-- Removes every marker whose key starts with `prefix` and is not in `keep`.
function Markers.prune(prefix: string, keep: { [string]: boolean })
	for key in active do
		if key:sub(1, #prefix) == prefix and not keep[key] then
			Markers.clear(key)
		end
	end
end

function Markers.set(key: string, marker: Marker)
	local entry = active[key]
	if entry then
		entry.marker = marker
		return
	end
	local anchor = Instance.new("Attachment")
	anchor.Parent = host
	local size = marker.size or 12
	local gui = Kit.new("BillboardGui", { Adornee = anchor, AlwaysOnTop = true, LightInfluence = 0, Size = UDim2.fromOffset(170, 56), Parent = container })
	local dot = Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(size, size), Rotation = 45, BackgroundColor3 = marker.color, BackgroundTransparency = 0.25, Parent = gui })
	Kit.stroke(Color3.new(1, 1, 1), 1, 0.4).Parent = dot
	local label = Kit.text("", 12, marker.color, { Font = Theme.Bold, TextStrokeTransparency = 0.45, TextXAlignment = Enum.TextXAlignment.Center, AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0.5, size * 0.7), Size = UDim2.new(1, 0, 0, 16), Parent = gui })
	active[key] = { marker = marker, anchor = anchor, gui = gui, label = label }
end

local tick = 0
function Markers.update()
	tick += 1
	local relabel = tick % 6 == 0
	local root = ClientState.root()
	local origin = if root then root.Position else workspace.CurrentCamera.CFrame.Position
	for key, entry in active do
		local marker = entry.marker
		local position = if type(marker.position) == "function" then marker.position() else marker.position
		if not position or (marker.untilTime and os.clock() > marker.untilTime) then
			Markers.clear(key)
		else
			entry.anchor.WorldPosition = position
			if not relabel then
				continue
			end
			local parts = {}
			if marker.text then
				table.insert(parts, marker.text)
			end
			if marker.distance ~= false then
				table.insert(parts, string.format("%d m", (position - origin).Magnitude))
			end
			entry.label.Text = table.concat(parts, "  ")
		end
	end
end

function Markers.start(gui: ScreenGui)
	container = gui
	-- Attachments need a part; this one never moves or collides.
	host = Instance.new("Part")
	host.Name = "AbyssalMarkers"
	host.Anchored, host.CanCollide, host.CanQuery, host.CanTouch = true, false, false, false
	host.Transparency, host.Size = 1, Vector3.one
	host.CFrame = CFrame.new()
	host.Parent = workspace
end

return Markers
