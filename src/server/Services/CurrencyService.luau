--!strict
-- The only module that changes a Credits balance.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)
local DataService = require(script.Parent.DataService)

local CurrencyService = {}

local function whole(amount: number): boolean
	return amount == amount and amount > 0 and amount < math.huge and amount % 1 == 0
end

-- `purchased` marks Credits bought with Robux, which do not count towards earning achievements.
function CurrencyService.add(player: Player, amount: number, purchased: boolean?): boolean
	local profile = DataService.get(player)
	if not profile or not whole(amount) then
		return false
	end
	profile.credits = math.min(Economy.MaxCredits, profile.credits + amount)
	if not purchased then
		profile.stats.earned += amount
	end
	DataService.mark(player, "credits", "stats")
	return true
end

-- Takes the full amount or nothing. Callers must grant goods in the same frame (no yielding between).
function CurrencyService.spend(player: Player, amount: number): boolean
	local profile = DataService.get(player)
	if not profile or amount == 0 then
		return profile ~= nil
	end
	if not whole(amount) or profile.credits < amount then
		return false
	end
	profile.credits -= amount
	profile.stats.spent += amount
	DataService.mark(player, "credits", "stats")
	return true
end

return CurrencyService
