--!strict
-- Directions for tracked objectives that need the diver to go somewhere. One of them, the followed one,
-- also gets a marker in the water and on the map.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Missions = require(Shared.Config.Missions)
local ObjectiveGuide = require(Shared.Logic.ObjectiveGuide)
local ClientState = require(script.Parent.ClientState)
local Markers = require(script.Parent.Markers)

local Guidance = {}
Guidance.guides = {} :: { [string]: ObjectiveGuide.Guide } -- by objective text
Guidance.followed = nil :: string?

local chosen: string? = nil -- picked by the player; "" hides the marker
local elapsed = 1

-- Tracked objectives in the order the HUD shows them.
function Guidance.objectives(): { any }
	local profile = ClientState.profile
	local list = {}
	local expedition = Missions.ExpeditionById[profile.expedition.id]
	local stage = expedition and expedition.stages[profile.expedition.stage]
	if stage then
		table.insert(list, stage)
	end
	for _, contract in profile.contracts.active do
		table.insert(list, contract)
	end
	return list
end

-- Follows an objective, or hides the marker when it is already followed.
function Guidance.toggle(key: string)
	chosen = if Guidance.followed == key then "" else key
	elapsed = 1
end

-- The followed place, for the map.
function Guidance.current(): ObjectiveGuide.Guide?
	return if Guidance.followed then Guidance.guides[Guidance.followed] else nil
end

function Guidance.update(dt: number)
	elapsed += dt
	if elapsed < 0.5 then
		return
	end
	elapsed = 0
	local root = ClientState.root()
	if not root then
		return
	end
	local here = { position = root.Position, region = ClientState.attribute("Region", "coral"), station = ClientState.attribute("Station", nil) }
	local guides: { [string]: ObjectiveGuide.Guide } = {}
	local first: string? = nil
	local tracked = false
	for _, objective in Guidance.objectives() do
		local guide = ObjectiveGuide.find(objective, ClientState.profile, here)
		tracked = tracked or objective.text == chosen
		if guide then
			guides[objective.text] = guide
			first = first or (if guide.position then objective.text else nil)
		end
	end
	if chosen ~= "" and not tracked then
		chosen = nil -- finished or abandoned
	end
	Guidance.guides = guides
	local pick = if chosen and chosen ~= "" and guides[chosen] and guides[chosen].position then chosen else first
	Guidance.followed = if chosen == "" then nil else pick

	local guide = Guidance.current()
	local keep: { [string]: boolean } = {}
	if guide and guide.position then
		local key = "quest:" .. (guide.label or "")
		keep[key] = true
		Markers.set(key, { position = guide.position, text = guide.label, color = Color3.fromHex("FF8CC6"), size = 16 })
	end
	Markers.prune("quest:", keep)
end

return Guidance
