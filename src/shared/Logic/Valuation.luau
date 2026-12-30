--!strict
-- All sale prices come from here, on both server and client.
local Shared = script.Parent.Parent
local Economy = require(Shared.Config.Economy)
local Minerals = require(Shared.Config.Minerals)
local Species = require(Shared.Config.Species)

local Valuation = {}

Valuation.KindNames = { scan = "Research data", photo = "Photograph", sample = "Tissue sample", mineral = "Mineral" } :: { [string]: string }

function Valuation.unit(kind: string, id: string, quality: number): number
	if kind == "mineral" then
		return Minerals.ById[id].value
	end
	local species = Species.ById[id]
	if kind == "scan" then
		return species.researchValue * (0.45 + 0.75 * quality)
	elseif kind == "photo" then
		return species.photoValue * (0.25 + 0.95 * quality)
	end
	return species.sampleValue * (0.7 + 0.3 * quality)
end

function Valuation.repeatFactor(sold: number): number
	return math.max(Economy.RepeatFloor, 1 - sold * Economy.RepeatDecayPerSale)
end

-- Multiplier for the place of sale. `tier` nil means a portable or on-board terminal.
function Valuation.placeMultiplier(tier: number?): number
	if tier then
		return 1 + (tier - 1) * Economy.StationTierBonus
	end
	return 1 - Economy.PortableStationFee
end

-- Total for selling `count` units from a stack; decay applies unit by unit so batching gains nothing.
function Valuation.stack(stack: any, count: number, sold: number, multiplier: number): number
	local quality = stack.q / math.max(stack.n, 1)
	local unit = Valuation.unit(stack.kind, stack.id, quality)
	local total = 0
	for index = 0, count - 1 do
		local factor = if stack.kind == "mineral" then 1 else Valuation.repeatFactor(sold + index)
		total += unit * factor
	end
	return math.max(count, math.floor(total * multiplier + 0.5))
end

return Valuation
