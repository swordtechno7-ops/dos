--!strict
-- Game events. Systems announce what happened here instead of calling each other, which is how
-- missions, achievements and statistics see every scan, sale and discovery.
-- Events: scan, discover, photo, sample, mineral, relic, landmark, map, depth, sell, item
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Signal = require(Shared.Signal)

local Bus = { Fired = Signal.new() }

function Bus.fire(event: string, player: Player, info: any?, amount: number?)
	Bus.Fired:fire(event, player, info or {}, amount or 1)
end

return Bus
