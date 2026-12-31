--!strict
-- The rules of a negotiation. The server runs them; the client only sees `Haggle.view`.
local Shared = script.Parent.Parent
local Buyers = require(Shared.Config.Buyers)
local Economy = require(Shared.Config.Economy)
local Species = require(Shared.Config.Species)

local Haggle = {}

export type Facts = { quality: number, rarity: number, liked: number, wanted: number, count: number }
export type Session = {
	buyer: string, lot: { [string]: number }, facts: Facts, fair: number,
	opening: number, offer: number, ceiling: number,
	patience: number, maxPatience: number, final: boolean, used: { [string]: boolean },
}

-- What the player can argue with. `say` is their line.
Haggle.Tactics = {
	{ id = "quality", label = "Point to the quality", say = "Look at the quality of this work." },
	{ id = "rarity", label = "Stress how rare it is", say = "You will not see one of these again this year." },
	{ id = "story", label = "Tell the story", say = "So there I was, almost out of air, when..." },
	{ id = "flatter", label = "Pay a compliment", say = "I came to you first. You know the good stuff." },
	{ id = "bluff", label = "Start to walk away", say = "Then I will take it across the hall." },
}
Haggle.TacticById = {} :: { [string]: any }
for _, tactic in Haggle.Tactics do
	Haggle.TacticById[tactic.id] = tactic
end

local KINDS = { "scan", "photo", "sample", "mineral" }

-- Every buyer is short of something; it changes every quarter of an hour.
function Haggle.wants(buyerId: string, now: number): string
	local index = table.find(Buyers.List, Buyers.ById[buyerId]) :: number
	return KINDS[(index * 7 + math.floor(now / Economy.DemandSeconds) * 3) % #KINDS + 1]
end

-- Summary of a lot, weighted by value. `worth` is the terminal price of each stack.
function Haggle.facts(buyerId: string, entries: { { stack: any, count: number, worth: number } }, now: number): Facts
	local buyer, wanted = Buyers.ById[buyerId], Haggle.wants(buyerId, now)
	local total, quality, liked, demand, rarity, count = 0, 0, 0, 0, 1, 0
	for _, entry in entries do
		local stack, worth = entry.stack, math.max(entry.worth, 1)
		local species = Species.ById[stack.id]
		local order = if species then species.rarity else 1
		total += worth
		count += entry.count
		quality += worth * (stack.q / stack.n)
		rarity = math.max(rarity, order)
		if table.find(buyer.likes, stack.kind) or (order >= 4 and table.find(buyer.likes, "rare")) then
			liked += worth
		end
		if stack.kind == wanted then
			demand += worth
		end
	end
	return { quality = quality / total, rarity = rarity, liked = liked / total, wanted = demand / total, count = count }
end

function Haggle.open(buyerId: string, lot: { [string]: number }, facts: Facts, fair: number, random: Random): Session
	local buyer, rules = Buyers.ById[buyerId], Economy.Haggle
	local limit = rules.Base + buyer.generosity + facts.liked * rules.Liked + facts.wanted * rules.Wanted + random:NextNumber(-rules.Mood, rules.Mood)
	local opening = math.max(1, math.floor(fair * random:NextNumber(rules.Opening[1], rules.Opening[2])))
	return {
		buyer = buyerId, lot = lot, facts = facts, fair = fair,
		opening = opening, offer = opening, ceiling = math.max(opening, math.floor(fair * limit)),
		patience = buyer.patience, maxPatience = buyer.patience, final = false, used = {},
	}
end

local function spend(session: Session, patience: number)
	session.patience = math.max(0, session.patience - patience)
	session.final = session.patience == 0
end

local function raise(session: Session, share: number)
	local gap = session.ceiling - session.offer
	if gap > 0 then
		session.offer = math.min(session.ceiling, session.offer + math.max(1, math.floor(gap * share + 0.5)))
	end
end

-- Uses an argument. Returns how it landed: great, good, weak, bad or leave.
function Haggle.argue(session: Session, tactic: string, random: Random): string
	if session.final then
		return "leave" -- they said it was their last word
	end
	local buyer, facts = Buyers.ById[session.buyer], session.facts
	local mood = "good"
	if session.used[tactic] then
		mood = "weak"
	elseif tactic == buyer.hates then
		mood = "bad"
	elseif tactic == "quality" then
		mood = if facts.quality >= 0.72 then "great" elseif facts.quality >= 0.5 then "good" else "bad"
	elseif tactic == "rarity" then
		mood = if facts.rarity >= 4 then "great" elseif facts.rarity >= 3 then "good" elseif facts.rarity == 2 then "weak" else "bad"
	elseif tactic == "bluff" then
		-- Works on people who really want what is on the table.
		mood = if random:NextNumber() < 0.3 + facts.liked * 0.35 + facts.wanted * 0.2 + (if buyer.loves == "bluff" then 0.3 else 0) then "great" else "bad"
	end
	if tactic == buyer.loves and mood ~= "bad" and not session.used[tactic] then
		mood = "great"
	end
	session.used[tactic] = true
	if mood == "great" then
		raise(session, random:NextNumber(0.36, 0.5))
		spend(session, 1)
	elseif mood == "good" then
		raise(session, random:NextNumber(0.16, 0.28))
		spend(session, 1)
	else
		spend(session, if mood == "bad" then 2 else 1)
	end
	return mood
end

-- Names a price. Returns deal, good, weak, bad or leave.
function Haggle.counter(session: Session, price: number, random: Random): string
	if price <= session.offer then
		return "deal" -- the buyer still pays their own, higher offer
	end
	if session.final then
		return "leave"
	end
	if price <= session.ceiling then
		local stretch = (price - session.offer) / math.max(session.ceiling - session.offer, 1)
		if random:NextNumber() < 1 - stretch * 0.75 then
			session.offer = price
			return "deal"
		end
		session.offer += math.max(1, math.floor((price - session.offer) * random:NextNumber(0.35, 0.55)))
		spend(session, 1)
		return "good"
	end
	if price > session.ceiling * Economy.Haggle.Insult then
		spend(session, 2)
		return "bad"
	end
	raise(session, random:NextNumber(0.1, 0.2))
	spend(session, 1)
	return "weak"
end

-- What the client may know. The buyer's limit is never sent while the deal is open.
function Haggle.view(session: Session, mood: string, line: string): any
	return {
		buyer = session.buyer, offer = session.offer, opening = session.opening, fair = session.fair, count = session.facts.count,
		patience = session.patience, maxPatience = session.maxPatience, final = session.final, used = session.used, mood = mood, line = line,
	}
end

return Haggle
