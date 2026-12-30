--!strict
-- The player's custom map marker, shown by the HUD.
local Waypoint = {}
Waypoint.position = nil :: Vector3?
Waypoint.label = nil :: string?

function Waypoint.set(position: Vector3, label: string)
	Waypoint.position, Waypoint.label = position, label
end

function Waypoint.clear()
	Waypoint.position, Waypoint.label = nil, nil
end

return Waypoint
