--!strict
-- How to Play: gameplay hints by subject.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Tips = require(Abyssal.Config.Tips)
local Hints = require(script.Parent.Parent.Hints)
local Kit = require(script.Parent.Parent.Kit)
local Theme = require(script.Parent.Parent.Theme)

return {
	title = "How to Play",
	subtitle = "Short tips from the harbour's oldest divers",
	watch = {},
	build = function(body: Frame, theme: Theme.Theme)
		local self = {}
		local current = 1
		local side = Kit.frame({ Size = UDim2.new(0, 190, 1, 0), Parent = body }, { Kit.list(6) })
		local list = Kit.scroll({ Position = UDim2.fromOffset(206, 0), Size = UDim2.new(1, -206, 1, 0), Parent = body }, { Kit.list(10) })
		local tabs: { TextButton } = {}
		function self.refresh()
			for index, button in tabs do
				button.BackgroundColor3 = if index == current then theme.accent else theme.surface
				button.TextColor3 = if index == current then theme.onAccent else theme.text
			end
			for _, child in list:GetChildren() do
				if child:IsA("Frame") then
					child:Destroy()
				end
			end
			for index, tip in Tips[current].list do
				local card = Kit.frame({ Size = UDim2.new(1, -8, 0, 78), BackgroundColor3 = theme.surface, LayoutOrder = index, Parent = list }, { Kit.corner(10) })
				Kit.text(tostring(index), 26, theme.accent, { Font = Theme.Bold, Size = UDim2.new(0, 56, 1, 0), TextXAlignment = Enum.TextXAlignment.Center, Parent = card })
				Kit.text(tip[1], 17, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(60, 10), Size = UDim2.new(1, -76, 0, 22), Parent = card })
				Kit.text(Hints(tip[2]), 14, theme.muted, { TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top, Position = UDim2.fromOffset(60, 34), Size = UDim2.new(1, -76, 0, 38), Parent = card })
			end
		end
		for index, section in Tips do
			tabs[index] = Kit.button(theme, section.name, "quiet", function()
				current = index
				self.refresh()
			end, { Size = UDim2.new(1, 0, 0, 44), LayoutOrder = index, Parent = side })
		end
		self.refresh()
		return self
	end,
}
