--!strict
-- Trading Hall negotiations. Offers live here, so a client can only argue, never name what it is paid.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Buyers = require(Shared.Config.Buyers)
local Economy = require(Shared.Config.Economy)
local Haggle = require(Shared.Logic.Haggle)
local Regions = require(Shared.Config.Regions)
local Valuation = require(Shared.Logic.Valuation)
local Bus = require(script.Parent.Bus)
local CurrencyService = require(script.Parent.CurrencyService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)
local ShopService = require(script.Parent.ShopService)
local WorldService = require(script.Parent.WorldService)
local Players = game:GetService("Players")

local REACH = 34 -- studs from the buyer's counter

local HaggleService = {}
local sessions: { [Player]: Haggle.Session } = {}
local cooldowns: { [Player]: { [string]: number } } = {}
local random = Random.new()

local function say(buyerId: string, mood: string): string
	local lines = Buyers.ById[buyerId].lines[mood]
	return lines[random:NextInteger(1, #lines)]
end

local function near(player: Player, buyerId: string): boolean
	local root = PresenceService.root(player)
	local spot = WorldService.Stations.harbour.buyers[buyerId]
	return root ~= nil and spot ~= nil and (root.Position - spot).Magnitude < REACH
end

local function rest(player: Player, buyerId: string, seconds: number)
	local list = cooldowns[player] or {}
	list[buyerId] = os.clock() + seconds
	cooldowns[player] = list
end

-- Traders pay what the deepest station open to the player would, so the hall stays worth the trip.
local function multiplier(profile: any): number
	local tier = 1
	for _, region in Regions do
		if profile.regions[region.id] then
			tier = math.max(tier, region.order)
		end
	end
	return Valuation.placeMultiplier(tier)
end

-- Ends the talks without a sale.
local function walk(player: Player, seconds: number)
	local session = sessions[player]
	if session then
		sessions[player] = nil
		rest(player, session.buyer, seconds)
	end
end

local function active(player: Player): (Haggle.Session?, string)
	local session = sessions[player]
	if not session then
		return nil, "You are not negotiating with anyone."
	elseif not near(player, session.buyer) then
		walk(player, Economy.Haggle.WalkCooldown)
		return nil, Buyers.ById[session.buyer].name .. " saw you wander off. Start again in a moment."
	end
	return session, ""
end

local function close(player: Player, profile: any, session: Haggle.Session): (boolean, any)
	for key, count in session.lot do
		local stack = profile.cargo[key]
		if not stack or stack.n < count or stack.lock then
			sessions[player] = nil
			return false, "Something in the lot is no longer in your hold. The deal is off."
		end
	end
	sessions[player] = nil
	local count = 0
	for key, amount in session.lot do
		ShopService.take(player, profile, key, amount)
		count += amount
	end
	CurrencyService.add(player, session.offer)
	Bus.fire("sell", player, { value = session.offer })
	ProgressService.stat(player, "deals", 1)
	ProgressService.stat(player, "bargained", session.offer - session.opening)
	rest(player, session.buyer, Economy.Haggle.DealCooldown)
	local view = Haggle.view(session, "deal", say(session.buyer, "deal"))
	view.closed, view.limit, view.count = true, session.ceiling, count
	return true, view
end

local function respond(player: Player, profile: any, session: Haggle.Session, mood: string): (boolean, any)
	if mood == "deal" then
		return close(player, profile, session)
	elseif mood == "leave" then
		walk(player, Economy.Haggle.OffendedCooldown)
		local view = Haggle.view(session, "leave", say(session.buyer, "leave"))
		view.closed = true
		return true, view
	end
	local line = say(session.buyer, mood)
	if session.final then
		line ..= " " .. say(session.buyer, "final")
	end
	return true, Haggle.view(session, mood, line)
end

function HaggleService.start()
	Players.PlayerRemoving:Connect(function(player)
		sessions[player], cooldowns[player] = nil, nil
	end)

	Requests.bind("HaggleStart", function(player, profile, buyerId, lot)
		local buyer = Buyers.ById[buyerId]
		if not buyer then
			return false, "Nobody by that name trades here."
		end
		if not near(player, buyerId) then
			return false, "Go to " .. buyer.name .. "'s counter in the Trading Hall."
		end
		if sessions[player] then
			walk(player, Economy.Haggle.WalkCooldown)
		end
		local resting: { [string]: number } = cooldowns[player] or {}
		local wait = (resting[buyerId] or 0) - os.clock()
		if wait > 0 then
			return false, string.format("%s is busy. Try again in %d seconds, or ask another buyer.", buyer.name, math.ceil(wait))
		end
		local entries, clean, fair, rate = {}, {}, 0, multiplier(profile)
		for key, count in lot do
			local stack = if type(key) == "string" then profile.cargo[key] else nil
			if not stack or type(count) ~= "number" or count % 1 ~= 0 or count < 1 or count > stack.n then
				return false, "You do not have that many."
			elseif stack.lock then
				return false, "Something in that lot is marked Keep."
			end
			local entry = profile.species[stack.id]
			local worth = Valuation.stack(stack, count, if entry then entry.sold else 0, rate)
			table.insert(entries, { stack = stack, count = count, worth = worth })
			clean[key] = count
			fair += worth
		end
		if #entries == 0 then
			return false, "Put something on the counter first."
		end
		local session = Haggle.open(buyerId, clean, Haggle.facts(buyerId, entries, os.time()), fair, random)
		sessions[player] = session
		return true, Haggle.view(session, "greet", say(buyerId, "greet"))
	end)

	Requests.bind("HaggleArgue", function(player, profile, tactic)
		local session, message = active(player)
		if not session then
			return false, message
		elseif not Haggle.TacticById[tactic] then
			return false, "That made no sense to them."
		end
		return respond(player, profile, session, Haggle.argue(session, tactic, random))
	end)

	Requests.bind("HaggleCounter", function(player, profile, price)
		local session, message = active(player)
		if not session then
			return false, message
		elseif price < 1 or price % 1 ~= 0 then
			return false, "Name a whole number of Credits."
		end
		return respond(player, profile, session, Haggle.counter(session, price, random))
	end)

	Requests.bind("HaggleAccept", function(player, profile)
		local session, message = active(player)
		if not session then
			return false, message
		end
		return close(player, profile, session)
	end)

	Requests.bind("HaggleLeave", function(player)
		walk(player, Economy.Haggle.WalkCooldown)
		return true
	end)
end

return HaggleService
