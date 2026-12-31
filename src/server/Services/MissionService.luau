--!strict
-- Contracts (generated, repeatable) and expeditions (hand-written, staged).
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)
local Equipment = require(Shared.Config.Equipment)
local MissionLogic = require(Shared.Logic.MissionLogic)
local Missions = require(Shared.Config.Missions)
local Ranks = require(Shared.Config.Ranks)
local Stats = require(Shared.Logic.Stats)
local Teams = require(Shared.Config.Teams)
local Bus = require(script.Parent.Bus)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local DiscoveryService = require(script.Parent.DiscoveryService)
local InventoryService = require(script.Parent.InventoryService)
local PresenceService = require(script.Parent.PresenceService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

local MissionService = {}
local random = Random.new()

local function refresh(player: Player, profile: any)
	profile.contracts.offers = MissionLogic.offers(profile, Stats.rank(profile.xp), Economy.ContractOffers, random)
	profile.contracts.refreshAt = os.time() + Economy.ContractRefreshSeconds
	DataService.mark(player, "contracts")
end

local function advanceContracts(player: Player, profile: any, event: string, info: any, amount: number)
	local active = profile.contracts.active
	for index = #active, 1, -1 do
		local contract = active[index]
		if MissionLogic.matches(contract, event, info) then
			contract.have = MissionLogic.advance(contract, contract.have, amount)
			DataService.mark(player, "contracts")
			if contract.have >= contract.need then
				table.remove(active, index)
				ProgressService.stat(player, "contracts", 1)
				ProgressService.reward(player, { type = "contract", title = contract.title, credits = contract.credits, xp = contract.xp })
			end
		end
	end
end

local function completeExpedition(player: Player, profile: any, expedition: any)
	local repeated = profile.expeditionsDone[expedition.id] ~= nil
	profile.expeditionsDone[expedition.id] = (profile.expeditionsDone[expedition.id] or 0) + 1
	profile.expedition = { id = "", stage = 1, have = 0 }
	DataService.mark(player, "expedition", "expeditionsDone")
	ProgressService.stat(player, "expeditions", 1)
	local reward = expedition.reward
	local factor = if repeated then Economy.ExpeditionRepeatFactor else 1
	local itemName = nil
	if not repeated then
		if reward.item then
			local granted, refund = InventoryService.grantItem(player, reward.item)
			itemName = Equipment.ById[reward.item].name .. (if granted then "" else " (owned: " .. refund .. " Credits)")
		end
		if reward.region then
			DiscoveryService.calibrate(player, reward.region)
		end
		if reward.cosmetic then
			ProgressService.grantCosmetic(player, reward.cosmetic)
		end
	end
	ProgressService.reward(player, {
		type = "expedition",
		title = expedition.name,
		credits = math.floor(reward.credits * factor),
		xp = math.floor(reward.xp * factor),
		item = itemName,
	})
end

-- Discoveries, landmarks and relics happen once, so a new stage counts the ones already made.
local function enterStage(player: Player, profile: any, expedition: any, index: number)
	while index <= #expedition.stages do
		local stage = expedition.stages[index]
		local have = math.min(stage.need, MissionLogic.existing(stage, profile))
		profile.expedition = { id = expedition.id, stage = index, have = have }
		DataService.mark(player, "expedition")
		if have < stage.need then
			if index > 1 then
				ProgressService.notify(player, "Next objective: " .. stage.text, "mission")
			end
			return
		end
		index += 1
	end
	completeExpedition(player, profile, expedition)
end

local function advanceExpedition(player: Player, profile: any, event: string, info: any, amount: number)
	local expedition = Missions.ExpeditionById[profile.expedition.id]
	local stage = expedition and expedition.stages[profile.expedition.stage]
	if not stage or not MissionLogic.matches(stage, event, info) then
		return
	end
	local have = MissionLogic.advance(stage, profile.expedition.have, amount)
	if have ~= profile.expedition.have then
		profile.expedition.have = have
		DataService.mark(player, "expedition")
	end
	if have >= stage.need then
		enterStage(player, profile, expedition, profile.expedition.stage + 1)
	end
end

function MissionService.start()
	Bus.Fired:connect(function(event: string, player: Player, info: any, amount: number)
		local function advance(diver: Player)
			local profile = DataService.get(diver)
			if profile then
				advanceContracts(diver, profile, event, info, amount)
				advanceExpedition(diver, profile, event, info, amount)
			end
		end
		advance(player)
		if Teams.Shared[event] then
			for _, mate in PresenceService.teammates(player) do
				advance(mate)
			end
		end
	end)

	DataService.Loaded:connect(function(player: Player, profile: any)
		if os.time() >= profile.contracts.refreshAt or #profile.contracts.offers == 0 then
			refresh(player, profile)
		end
		-- New divers start on the tutorial expedition, so the tracker always says what to do first.
		if profile.stats.scans == 0 and profile.expedition.id == "" and next(profile.expeditionsDone) == nil then
			enterStage(player, profile, Missions.Expeditions[1], 1)
		end
	end)

	Requests.bind("AcceptContract", function(player, profile, index)
		local contracts = profile.contracts
		local offer = contracts.offers[index]
		if not offer then
			return false, "That contract is no longer available."
		end
		if #contracts.active >= Economy.ContractMaxActive then
			return false, "You can hold " .. Economy.ContractMaxActive .. " contracts at once."
		end
		table.remove(contracts.offers, index)
		table.insert(contracts.active, offer)
		if #contracts.offers == 0 then
			refresh(player, profile)
		end
		DataService.mark(player, "contracts")
		return true, "Contract accepted: " .. offer.title
	end)

	Requests.bind("AbandonContract", function(player, profile, index)
		if not profile.contracts.active[index] then
			return false, "Contract not found."
		end
		table.remove(profile.contracts.active, index)
		DataService.mark(player, "contracts")
		return true, "Contract abandoned."
	end)

	-- Free once the timer has run out, otherwise a small fee.
	Requests.bind("RerollContracts", function(player, profile)
		if os.time() < profile.contracts.refreshAt and not CurrencyService.spend(player, Economy.ContractRerollCost) then
			return false, "Not enough Credits."
		end
		refresh(player, profile)
		return true, "New contracts posted."
	end)

	Requests.bind("StartExpedition", function(player, profile, expeditionId)
		local expedition = Missions.ExpeditionById[expeditionId]
		if not expedition then
			return false, "Unknown expedition."
		end
		if profile.expedition.id ~= "" then
			return false, "Finish or abandon your current expedition first."
		end
		if Stats.rank(profile.xp) < expedition.rank then
			return false, "Requires the rank " .. Ranks[expedition.rank].name .. "."
		end
		enterStage(player, profile, expedition, 1)
		return true, "Expedition started: " .. expedition.name
	end)

	Requests.bind("AbandonExpedition", function(player, profile)
		profile.expedition = { id = "", stage = 1, have = 0 }
		DataService.mark(player, "expedition")
		return true, "Expedition abandoned."
	end)
end

return MissionService
