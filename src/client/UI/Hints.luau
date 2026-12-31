--!strict
-- Turns {Scan} in a hint into the player's own control.
local Input = require(script.Parent.Parent.Controllers.Input)

local TOUCH = { Scan = "the scan button", Camera = "the camera button", Ping = "the Mark a spot button" } :: { [string]: string }

return function(text: string): string
	return (text:gsub("{(%w+)}", function(action: string): string
		return if Input.Touch then TOUCH[action] or "the " .. action:lower() .. " button" else Input.label(action)
	end))
end
