--!strict
-- Three-column browser used by every shop-like screen: categories, a card grid and a detail panel.
local Kit = require(script.Parent.Kit)
local Theme = require(script.Parent.Theme)

export type Item = {
	id: string,
	title: string,
	caption: string?,
	captionColor: Color3?,
	badge: string?,
	badgeColor: Color3?,
	preview: (() -> Model)?,
	silhouette: boolean?,
	angle: Vector3?,
}
export type Detail = {
	title: string,
	subtitle: string?,
	color: Color3?,
	text: string?,
	preview: (() -> Model)?,
	silhouette: boolean?,
	angle: Vector3?,
	stats: { { any } }?, -- { label, value, note? }
	perks: { string }?,
	rows: { any }?, -- { title, caption, level, levels, button, disabled, onClick }
	note: string?,
	actions: { any }?, -- { text, style, disabled, onClick }
}
export type Source = {
	tabs: { { id: string, label: string } },
	items: (tab: string) -> { Item },
	detail: (id: string, tab: string) -> Detail?,
	header: ((tab: string) -> string)?,
	cardSize: UDim2?,
	empty: string?,
}

local Catalog = {}

function Catalog.new(parent: Instance, theme: Theme.Theme, source: Source, startTab: string?, startItem: string?)
	local tab = startTab or source.tabs[1].id
	local selected: string? = startItem
	local self = {}

	local single = #source.tabs == 1
	local side = Kit.scroll({ Size = UDim2.new(0, 168, 1, 0), Visible = not single, Parent = parent }, { Kit.list(4) })
	local left = if single then 0 else 180
	local middle = Kit.frame({ Position = UDim2.fromOffset(left, 0), Size = UDim2.new(1, -left - 322, 1, 0), Parent = parent })
	local header = Kit.text("", 14, theme.muted, { Size = UDim2.new(1, 0, 0, 22), Parent = middle })
	local grid = Kit.scroll({ Position = UDim2.fromOffset(0, 28), Size = UDim2.new(1, 0, 1, -28), Parent = middle }, {
		Kit.new("UIGridLayout", { CellSize = source.cardSize or UDim2.fromOffset(148, 152), CellPadding = UDim2.fromOffset(10, 10), SortOrder = Enum.SortOrder.LayoutOrder }),
		Kit.new("UIPadding", { PaddingLeft = UDim.new(0, 2), PaddingTop = UDim.new(0, 2), PaddingBottom = UDim.new(0, 8) }),
	})
	local panel = Kit.frame({ AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.new(0, 308, 1, 0), BackgroundColor3 = theme.surface, Parent = parent }, { Kit.corner(10) })

	local cards: { [string]: any } = {}
	local tabButtons: { [string]: TextButton } = {}

	local function clear(container: Instance)
		for _, child in container:GetChildren() do
			if child:IsA("GuiObject") then
				child:Destroy()
			end
		end
	end

	local function drawDetail()
		clear(panel)
		local detail = selected and source.detail(selected, tab)
		if not detail then
			Kit.text(source.empty or "Select an entry to see its details.", 14, theme.muted, { Position = UDim2.fromOffset(18, 18), Size = UDim2.new(1, -36, 0, 60), TextWrapped = true, Parent = panel })
			return
		end
		local actions = detail.actions or {}
		local footer = if #actions > 0 then #actions * 46 + 14 else 0
		if detail.note then
			footer += 40
		end
		local body = Kit.scroll({ Size = UDim2.new(1, 0, 1, -footer), Parent = panel }, { Kit.list(9), Kit.pad(16, 14) })
		local order = 0
		local function put(object: GuiObject)
			order += 1
			object.LayoutOrder = order
			object.Parent = body
		end
		if detail.preview then
			local stage = Kit.frame({ Size = UDim2.new(1, 0, 0, 158), BackgroundColor3 = theme.back }, { Kit.corner(8) })
			Kit.preview(detail.preview(), { Size = UDim2.fromScale(1, 1), Parent = stage }, { silhouette = detail.silhouette, angle = detail.angle })
			put(stage)
		end
		local titles = Kit.frame({ Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y }, { Kit.list(2) })
		Kit.text(detail.title, 20, theme.text, { Font = Theme.Bold, TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0), LayoutOrder = 1, Parent = titles })
		if detail.subtitle then
			Kit.text(detail.subtitle, 13, detail.color or theme.accent, { Font = Theme.Medium, TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0), LayoutOrder = 2, Parent = titles })
		end
		put(titles)
		if detail.text then
			put(Kit.text(detail.text, 14, theme.text, { TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0), TextTransparency = 0.1, LineHeight = 1.12 }))
		end
		for _, stat in detail.stats or {} do
			local row = Kit.frame({ Size = UDim2.new(1, 0, 0, 21) })
			Kit.text(stat[1], 14, theme.muted, { Size = UDim2.new(0.52, 0, 1, 0), Parent = row })
			Kit.text(tostring(stat[2]), 14, stat[3] or theme.text, { Font = Theme.Medium, Size = UDim2.new(0.48, 0, 1, 0), Position = UDim2.fromScale(0.52, 0), TextXAlignment = Enum.TextXAlignment.Right, Parent = row })
			put(row)
		end
		for _, perk in detail.perks or {} do
			put(Kit.text("+  " .. perk, 13, theme.accent, { TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0) }))
		end
		for _, entry in detail.rows or {} do
			local row = Kit.frame({ Size = UDim2.new(1, 0, 0, 62), BackgroundColor3 = theme.back }, { Kit.corner(8) })
			Kit.text(entry.title, 14, theme.text, { Font = Theme.Medium, Position = UDim2.fromOffset(10, 5), Size = UDim2.new(1, -112, 0, 18), Parent = row })
			Kit.text(entry.caption, 12, theme.muted, { Position = UDim2.fromOffset(10, 23), Size = UDim2.new(1, -112, 0, 16), Parent = row })
			if entry.levels then
				local pips = Kit.frame({ Position = UDim2.fromOffset(10, 46), Size = UDim2.new(1, -112, 0, 5), Parent = row }, { Kit.list(4, true) })
				for index = 1, entry.levels do
					Kit.frame({ Size = UDim2.fromOffset(17, 5), BackgroundColor3 = if index <= entry.level then theme.accent else theme.raised, LayoutOrder = index, Parent = pips }, { Kit.corner(2) })
				end
			end
			local button = Kit.button(theme, entry.button, if entry.disabled then "quiet" else "primary", entry.onClick, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.fromOffset(86, 34), TextSize = 13, Parent = row })
			if entry.disabled then
				Kit.disable(button, theme)
			end
			put(row)
		end

		local bottom = Kit.frame({ AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 16, 1, -8), Size = UDim2.new(1, -32, 0, footer - 10), Parent = panel }, { Kit.list(6, false, Enum.VerticalAlignment.Bottom) })
		if detail.note then
			Kit.text(detail.note, 12, theme.muted, { TextWrapped = true, Size = UDim2.new(1, 0, 0, 32), LayoutOrder = 0, Parent = bottom })
		end
		for index, action in actions do
			local button = Kit.button(theme, action.text, action.style or "primary", action.onClick, { LayoutOrder = index, Parent = bottom })
			if action.disabled then
				Kit.disable(button, theme)
			end
		end
	end

	local function highlight()
		for id, card in cards do
			card.stroke.Color = if id == selected then theme.accent else theme.line
			card.stroke.Thickness = if id == selected then 2 else 1
			card.stroke.Transparency = if id == selected then 0 else 0.55
		end
		for id, button in tabButtons do
			button.BackgroundColor3 = if id == tab then theme.raised else theme.back
			button.TextColor3 = if id == tab then theme.accent else theme.text
		end
	end

	local function drawCards()
		clear(grid)
		cards = {}
		local items = source.items(tab)
		header.Text = if source.header then source.header(tab) elseif #items == 0 then (source.empty or "Nothing here yet.") else ""
		local found = false
		for index, item in items do
			found = found or item.id == selected
			local stroke = Kit.stroke(theme.line, 1, 0.55)
			local card = Kit.new("TextButton", { AutoButtonColor = true, Text = "", BackgroundColor3 = theme.surface, BorderSizePixel = 0, LayoutOrder = index, Parent = grid }, { Kit.corner(10), stroke })
			if item.preview then
				Kit.preview(item.preview(), { Size = UDim2.new(1, -12, 1, -58), Position = UDim2.fromOffset(6, 6), Parent = card }, { silhouette = item.silhouette, angle = item.angle })
			end
			Kit.text(item.title, if #item.title > 18 then 12 else 13, theme.text, { Font = Theme.Bold, Position = UDim2.new(0, 9, 1, -46), Size = UDim2.new(1, -18, 0, 18), Parent = card })
			Kit.text(item.caption or "", 12, item.captionColor or theme.muted, { Position = UDim2.new(0, 9, 1, -27), Size = UDim2.new(1, -18, 0, 17), Parent = card })
			if item.badge then
				Kit.chip(item.badge, item.badgeColor or theme.accent, { Position = UDim2.fromOffset(7, 7), BackgroundTransparency = 0.8, Parent = card })
			end
			cards[item.id] = { stroke = stroke }
			card.Activated:Connect(function()
				selected = item.id
				highlight()
				drawDetail()
			end)
		end
		if not found then
			selected = if items[1] then items[1].id else nil
		end
	end

	for index, entry in source.tabs do
		tabButtons[entry.id] = Kit.button(theme, entry.label, "quiet", function()
			tab = entry.id
			selected = nil
			grid.CanvasPosition = Vector2.zero
			self.refresh()
		end, { Size = UDim2.new(1, -8, 0, 36), TextSize = 14, TextXAlignment = Enum.TextXAlignment.Left, Font = Theme.Medium, LayoutOrder = index, Parent = side })
		Kit.pad(12, 0).Parent = tabButtons[entry.id]
	end

	function self.refresh()
		drawCards()
		highlight()
		drawDetail()
	end
	self.refresh()
	return self
end

return Catalog
