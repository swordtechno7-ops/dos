--!strict
-- Ocean events: something big happens somewhere, everyone sees it on the map, and everyone who helps is
-- paid. `goal` is for one diver and grows with the number of divers who can reach the region.
local Events = {}

Events.First = 100 -- seconds after the server starts
Events.Between = { 150, 260 } -- quiet time between events
Events.Length = 330
Events.Radius = 280 -- how close to the centre finds must be made
Events.GrowthPerDiver = 0.35
Events.WatchRange = 130 -- distance at which a diver helps to survey a leviathan
Events.LeviathanLength = 92
-- Credits for everyone who took part, by region order. Experience is half of this.
Events.Reward = { 150, 300, 500, 900, 1500, 2200, 3500, 5000 }

Events.List = {
	{ id = "leviathan", name = "Leviathan", color = "8FD3FF", goal = 45, herd = 0, limit = 0, action = "Swim beside it to survey it", text = "Something enormous is moving through the %s." },
	{ id = "migration", name = "Great Migration", color = "6CF0C2", goal = 10, herd = 14, limit = 60, action = "Scan or photograph the herd", text = "A great herd is passing through the %s." },
	{ id = "frenzy", name = "Feeding Frenzy", color = "FF8A5C", goal = 8, herd = 9, limit = 40, action = "Document Rare or better species", text = "Rare hunters are gathering in the %s." },
	{ id = "bloom", name = "Prismatic Bloom", color = "FFB3F5", goal = 4, herd = 6, limit = 14, action = "Scan prismatic animals", text = "The %s is shimmering. Prismatic animals have surfaced." },
} :: { { id: string, name: string, color: string, goal: number, herd: number, limit: number, action: string, text: string } }

Events.ById = {} :: { [string]: any }
for _, event in Events.List do
	Events.ById[event.id] = event
end

-- The legendary animal each leviathan is a giant of.
Events.Leviathans = {
	coral = "Reefheart Whale", expanse = "Leviathan Blue", forest = "Verdant Manta", caverns = "Celestine Leviathan",
	city = "Colossus Turtle", vents = "Tectonic Whale", trench = "Trenchwall Titan", hadal = "The Pale Cartographer",
} :: { [string]: string }

local ORBIT, PACE = 95, 0.062

-- Where a leviathan is at a moment, the same on the server and on every screen.
function Events.leviathan(center: Vector3, now: number): CFrame
	local angle = now * PACE % (math.pi * 2)
	local at = center + Vector3.new(math.cos(angle) * ORBIT, math.sin(now * 0.11) * 5, math.sin(angle) * ORBIT)
	local ahead = Vector3.new(-math.sin(angle), math.cos(now * 0.11) * 0.08, math.cos(angle))
	return CFrame.lookAt(at, at + ahead) * CFrame.Angles(0, 0, 0.12)
end
Events.Orbit = ORBIT

return Events
