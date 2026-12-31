--!strict
local Settings = require(script.Parent.Parent.Parent.Controllers.Settings)
local Input = require(script.Parent.Parent.Parent.Controllers.Input)
local Kit = require(script.Parent.Parent.Kit)
local Theme = require(script.Parent.Parent.Theme)

local DETAIL = { { "Auto", "Follows your frame rate, and lowers detail before the game slows down." }, { "Low", "Sparse scenery and no post effects. For phones and older laptops." }, { "Medium", "Full reefs close by, thinner further out." }, { "High", "Everything: dense reefs, light shafts, shoals and depth of field." } }
local HELP = {
	{ "W A S D", "Walk on land, or swim where you look" }, { "Space / C", "Rise / sink" }, { "Shift", "Sprint. Uses more oxygen and startles wildlife" },
	{ "E", "Use terminals, hatches, minerals and relics" }, { "Click / Scroll", "Shutter and zoom while the camera is open" },
}
local ACTIONS = { Scan = "Scan the target", Camera = "Open the camera", Light = "Change light mode", Sample = "Take a tissue sample", LeaveSub = "Leave the submarine" }

return {
	title = "Settings",
	subtitle = "Saved with your profile",
	watch = {},
	build = function(body: Frame, theme: Theme.Theme)
		local self = {}
		function self.refresh()
			body:ClearAllChildren()
			local left = Kit.frame({ Size = UDim2.new(0.5, -10, 1, 0), Parent = body }, { Kit.list(10) })
			local right = Kit.frame({ Position = UDim2.new(0.5, 10, 0, 0), Size = UDim2.new(0.5, -10, 1, 0), BackgroundColor3 = theme.surface, Parent = body }, { Kit.corner(10), Kit.list(8), Kit.pad(20, 16) })
			local function heading(parent: Instance, text: string, order: number)
				Kit.text(text, 17, theme.accent, { Font = Theme.Bold, LayoutOrder = order, Parent = parent })
			end
			local function choices(order: number): Frame
				return Kit.frame({ Size = UDim2.new(1, 0, 0, 44), LayoutOrder = order, Parent = left }, { Kit.list(8, true) })
			end
			heading(left, "Graphics detail", 1)
			local row = choices(2)
			for index, entry in DETAIL do
				local level = index - 1
				Kit.button(theme, entry[1], if Settings.choice == level then "primary" else "quiet", function()
					Settings.set("choice", level)
					self.refresh()
				end, { Size = UDim2.fromOffset(94, 42), LayoutOrder = level, Parent = row })
			end
			Kit.text(DETAIL[Settings.choice + 1][2], 14, theme.muted, { TextWrapped = true, Size = UDim2.new(1, 0, 0, 38), LayoutOrder = 3, Parent = left })
			for index, entry in { { "Effects volume", "volume" }, { "Music volume", "music" } } do
				local key = entry[2]
				heading(left, entry[1], 2 + index * 2)
				local volumes = choices(3 + index * 2)
				for order, volume in { 0, 0.35, 0.7, 1 } do
					Kit.button(theme, if volume == 0 then "Off" else string.format("%d%%", volume * 100), if math.abs((Settings :: any)[key] - volume) < 0.05 then "primary" else "quiet", function()
						Settings.set(key, volume)
						self.refresh()
					end, { Size = UDim2.fromOffset(94, 42), LayoutOrder = order, Parent = volumes })
				end
			end

			heading(right, "Controls", 1)
			local order = 1
			local function line(key: string, text: string)
				order += 1
				local entry = Kit.frame({ Size = UDim2.new(1, 0, 0, 26), LayoutOrder = order, Parent = right })
				Kit.text(key, 14, theme.text, { Font = Theme.Bold, Size = UDim2.new(0, 118, 1, 0), Parent = entry })
				Kit.text(text, 14, theme.muted, { Position = UDim2.fromOffset(122, 0), Size = UDim2.new(1, -122, 1, 0), Parent = entry })
			end
			for _, entry in HELP do
				line(entry[1], entry[2])
			end
			for _, binding in Input.Bindings do
				if ACTIONS[binding.action] then
					line(binding.label, ACTIONS[binding.action])
				end
			end
			line("1 2 3", "Use the tools in your three slots")
		end
		self.refresh()
		return self
	end,
}
