--!strict
-- Discovery map: charted sectors, stations, landmarks, transit and waypoints.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Landmarks = require(Abyssal.Config.Landmarks)
local Regions = require(Abyssal.Config.Regions)
local Species = require(Abyssal.Config.Species)
local Util = require(Abyssal.Util)
local WorldMap = require(Abyssal.Logic.WorldMap)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local Guidance = require(script.Parent.Parent.Parent.Controllers.Guidance)
local Team = require(script.Parent.Parent.Parent.Controllers.Team)
local OceanEvents = require(script.Parent.Parent.Parent.Controllers.OceanEvents)
local Waypoint = require(script.Parent.Parent.Parent.Controllers.Waypoint)
local Kit = require(script.Parent.Parent.Kit)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Shared = require(script.Parent.Shared)
local Theme = require(script.Parent.Parent.Theme)

local PIXELS = 520
local TILE = WorldMap.CellSize / 2 -- two map tiles per chart cell side

return {
	title = "Discovery Map",
	subtitle = "Swim through a sector to chart it",
	watch = { "cells", "regions", "stations", "landmarks" },
	build = function(body: Frame, theme: Theme.Theme)
		local half = WorldMap.Radius
		local board = Kit.frame({ Size = UDim2.fromOffset(PIXELS, PIXELS), BackgroundColor3 = Color3.fromHex("050C13"), ClipsDescendants = true, Parent = body }, { Kit.corner(10) })
		local tiles = Kit.frame({ Size = UDim2.fromScale(1, 1), Parent = board })
		local markers = Kit.frame({ Size = UDim2.fromScale(1, 1), ZIndex = 3, Parent = board })
		local divers = Kit.frame({ Size = UDim2.fromScale(1, 1), ZIndex = 4, Parent = board })
		local panel = Kit.frame({ Position = UDim2.fromOffset(PIXELS + 18, 0), Size = UDim2.new(1, -PIXELS - 18, 1, 0), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10) })
		local selected = ClientState.attribute("Region", "coral")
		local self = {}

		local function at(x: number, z: number): UDim2
			return UDim2.fromScale((x + half) / (half * 2), (z + half) / (half * 2))
		end

		local function drawTiles()
			tiles:ClearAllChildren()
			local cells = ClientState.profile.cells
			local count = math.ceil(half / TILE)
			for ix = -count, count - 1 do
				for iz = -count, count - 1 do
					local x, z = (ix + 0.5) * TILE, (iz + 0.5) * TILE
					if x * x + z * z < half * half then
						local region = WorldMap.columnRegion(x, z)
						local charted = cells[WorldMap.cellKey(Vector3.new(x, 0, z))]
						local depth = WorldMap.floorDepth(x, z)
						local shade = math.clamp(1 - depth / 2700, 0.12, 1)
						local color = if charted then Color3.fromHex("06121C"):Lerp(Color3.fromHex(region.accent), 0.25 + shade * 0.45) else Color3.fromHex("0C1A26")
						Kit.frame({ Position = at(ix * TILE, iz * TILE), Size = UDim2.fromScale(TILE / (half * 2) + 0.0006, TILE / (half * 2) + 0.0006), BackgroundColor3 = color, Parent = tiles })
					end
				end
			end
		end

		local function drawMarkers()
			markers:ClearAllChildren()
			local profile = ClientState.profile
			local event = OceanEvents.current
			if event then
				local tint = Color3.fromHex(event.event.color)
				Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = at(event.center.X, event.center.Z), Size = UDim2.fromOffset(26, 26), BackgroundColor3 = tint, BackgroundTransparency = 0.55, Parent = markers }, { Kit.corner(13), Kit.stroke(tint, 2) })
				Kit.text(event.event.name, 12, tint, { Font = Theme.Bold, AnchorPoint = Vector2.new(0.5, 1), Position = at(event.center.X, event.center.Z) - UDim2.fromOffset(0, 14), Size = UDim2.fromOffset(150, 16), TextXAlignment = Enum.TextXAlignment.Center, TextStrokeTransparency = 0.4, Parent = markers })
			end
			for _, landmark in Landmarks.List do
				if profile.landmarks[landmark.id] then
					local region = WorldMap.RegionById[landmark.region]
					Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = at(region.x + landmark.x, region.z + landmark.z), Size = UDim2.fromOffset(8, 8), Rotation = 45, BackgroundColor3 = Color3.fromHex("F2CF7C"), Parent = markers })
				end
			end
			for _, region in Regions do
				local visited = profile.stations[region.id] == true
				local button = Kit.button(theme, tostring(region.order), "quiet", function()
					selected = region.id
					self.refresh()
				end, { AnchorPoint = Vector2.new(0.5, 0.5), Position = at(region.x, region.z), Size = UDim2.fromOffset(32, 32), TextSize = 15, BackgroundColor3 = if visited then Color3.fromHex(region.accent) else theme.raised, TextColor3 = if visited then theme.back else theme.muted, Parent = markers })
				Kit.stroke(if region.id == selected then Color3.new(1, 1, 1) else theme.back, 2).Parent = button
				Kit.text(region.name, 12, theme.text, { Font = Theme.Medium, AnchorPoint = Vector2.new(0.5, 0), Position = at(region.x, region.z) + UDim2.fromOffset(0, 18), Size = UDim2.fromOffset(130, 16), TextXAlignment = Enum.TextXAlignment.Center, TextStrokeTransparency = 0.5, Parent = markers })
			end
			local harbour = WorldMap.Harbour
			local home = Kit.button(theme, "H", "gold", function()
				selected = "harbour"
				self.refresh()
			end, { AnchorPoint = Vector2.new(0.5, 0.5), Position = at(harbour.x, harbour.z), Size = UDim2.fromOffset(28, 28), TextSize = 14, Parent = markers })
			Kit.stroke(if selected == "harbour" then Color3.new(1, 1, 1) else theme.back, 2).Parent = home
			local waypoint = Waypoint.position
			if waypoint then
				Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = at(waypoint.X, waypoint.Z), Size = UDim2.fromOffset(12, 12), BackgroundColor3 = Color3.fromHex("FF4DC4"), Parent = markers }, { Kit.corner(6), Kit.stroke(Color3.new(1, 1, 1), 2) })
			end
		end

		-- People and the current objective change while the map is open, so they have their own layer.
		local function drawDivers()
			divers:ClearAllChildren()
			local quest = Guidance.current()
			if quest and quest.position then
				local tint = Color3.fromHex("FF8CC6")
				local spot = at(quest.position.X, quest.position.Z)
				Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = spot, Size = UDim2.fromOffset(14, 14), Rotation = 45, BackgroundColor3 = tint, Parent = divers }, { Kit.stroke(Color3.new(1, 1, 1), 2) })
				Kit.text("Objective", 12, tint, { Font = Theme.Bold, AnchorPoint = Vector2.new(0.5, 1), Position = spot - UDim2.fromOffset(0, 11), Size = UDim2.fromOffset(110, 16), TextXAlignment = Enum.TextXAlignment.Center, TextStrokeTransparency = 0.3, Parent = divers })
			end
			local mine = Team.mine()
			if mine then
				local tint = Color3.fromHex(mine.color)
				local named: { Vector2 } = {}
				for _, mate in Team.mates() do
					local position = Team.position(mate)
					if position then
						Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = at(position.X, position.Z), Size = UDim2.fromOffset(12, 12), BackgroundColor3 = tint, Parent = divers }, { Kit.corner(6), Kit.stroke(Color3.new(1, 1, 1), 1) })
						-- Divers side by side share one name instead of printing over each other.
						local spot = Vector2.new(position.X, position.Z) * PIXELS / (half * 2)
						local clear = true
						for _, other in named do
							clear = clear and (math.abs(other.X - spot.X) > 80 or math.abs(other.Y - spot.Y) > 14)
						end
						if not clear then
							continue
						end
						table.insert(named, spot)
						Kit.text(mate.DisplayName, 12, tint, { Font = Theme.Bold, AnchorPoint = Vector2.new(0.5, 1), Position = at(position.X, position.Z) - UDim2.fromOffset(0, 7), Size = UDim2.fromOffset(130, 16), TextXAlignment = Enum.TextXAlignment.Center, TextStrokeTransparency = 0.3, Parent = divers })
					end
				end
			end
			local root = ClientState.root()
			if root then
				Kit.frame({ AnchorPoint = Vector2.new(0.5, 0.5), Position = at(root.Position.X, root.Position.Z), Size = UDim2.fromOffset(12, 12), BackgroundColor3 = Theme.Good, Parent = divers }, { Kit.corner(6), Kit.stroke(Color3.new(1, 1, 1), 2) })
			end
		end

		local function drawPanel()
			local profile = ClientState.profile
			for _, child in panel:GetChildren() do
				if child:IsA("GuiObject") then
					child:Destroy()
				end
			end
			local region = WorldMap.RegionById[selected] or WorldMap.RegionById.coral
			local place = WorldMap.StationById[selected]
			local content = Kit.scroll({ Size = UDim2.new(1, 0, 1, -112), Parent = panel }, { Kit.list(8), Kit.pad(18, 14) })
			local order = 0
			local function line(text: string, size: number, color: Color3, font: Enum.Font)
				order += 1
				Kit.text(text, size, color, { Font = font, TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0), LayoutOrder = order, Parent = content })
			end
			if place.id == "harbour" then
				line(place.name, 22, theme.text, Theme.Bold)
				line("Island in the Coral Gardens", 13, Color3.fromHex(place.accent), Theme.Medium)
				line("Shops, the species museum and the Trading Hall, where six buyers will argue over anything you bring up.", 14, theme.text, Theme.Body)
				line("Buyers pay the rate of the deepest region you have unlocked, and more if you haggle well.", 13, theme.muted, Theme.Body)
			else
				line(region.name, 22, theme.text, Theme.Bold)
				line(string.format("%s to %s m  /  %s", Util.comma(region.top), Util.comma(region.floor), region.station), 13, Color3.fromHex(region.accent), Theme.Medium)
				line(region.blurb, 14, theme.text, Theme.Body)
				line("Recommended: " .. region.recommended, 13, theme.muted, Theme.Body)
				local registered = 0
				for _, species in Species.ByRegion[region.id] do
					local entry = profile.species[species.id]
					registered += if entry and entry.scans > 0 then 1 else 0
				end
				local unlocked = profile.regions[region.id] == true
				line(string.format("Species registered: %d of 30  (survey stage %d of 3)", registered, profile.surveys[region.id] or 0), 14, theme.text, Theme.Medium)
				line(if unlocked then "Equipment calibrated" else "Not calibrated: unlock it under Region Access in the shop", 14, if unlocked then Theme.Good else Theme.Bad, Theme.Medium)
				line("Landmarks", 14, theme.accent, Theme.Bold)
				for _, landmark in Landmarks.List do
					if landmark.region == region.id then
						local found = profile.landmarks[landmark.id] ~= nil
						line(if found then landmark.name else "Undiscovered location", 13, if found then Color3.fromHex("F2CF7C") else theme.muted, Theme.Body)
					end
				end
			end

			local bottom = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 18, 1, -12), Size = UDim2.new(1, -36, 0, 90), Parent = panel }, { Kit.list(8, false, Enum.VerticalAlignment.Bottom) })
			local marked = Waypoint.label == place.name
			Kit.button(theme, if marked then "Clear waypoint" else "Set waypoint", "quiet", function()
				if marked then
					Waypoint.clear()
				else
					Waypoint.set(WorldMap.stationPosition(place.id), place.name)
				end
				self.refresh()
			end, { LayoutOrder = 1, Parent = bottom })
			local station = Shared.station()
			local visited = place.id == "harbour" or profile.stations[place.id] == true
			local travel = Kit.button(theme, if not visited then "Station not visited yet" elseif not station then "Transit leaves from stations" elseif station == place.id then "You are here" else "Take the transit pod", "primary", function()
				MenuHost.close()
				Shared.request("Travel", place.id)
			end, { LayoutOrder = 2, Parent = bottom })
			if not visited or not station or station == place.id then
				Kit.disable(travel, theme)
				travel.BackgroundColor3 = theme.back
			end
		end

		function self.refresh()
			drawMarkers()
			drawDivers()
			drawPanel()
		end
		drawTiles()
		self.refresh()
		task.spawn(function()
			while task.wait(0.5) and board:IsDescendantOf(game) do
				drawDivers()
			end
		end)
		return self
	end,
}
