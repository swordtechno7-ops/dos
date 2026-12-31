--!strict
-- Long-term goals on top of single discoveries: region surveys, species mastery, the daily research
-- grant, and saved client settings.
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Economy = require(Shared.Config.Economy)
local Rarity = require(Shared.Config.Rarity)
local Species = require(Shared.Config.Species)
local Stats = require(Shared.Logic.Stats)
local WorldMap = require(Shared.Logic.WorldMap)
local Bus = require(script.Parent.Bus)
local DataService = require(script.Parent.DataService)
local ProgressService = require(script.Parent.ProgressService)
local Requests = require(script.Parent.Requests)

local ResearchService = {}

-- Pays each survey milestone (10, 20 and 30 species) of a region once.
local function survey(player: Player, profile: any, regionId: string)
	local registered = 0
	for _, species in Species.ByRegion[regionId] do
		local entry = profile.species[species.id]
		if entry and entry.scans > 0 then
			registered += 1
		end
	end
	local claimed = profile.surveys[regionId] or 0
	local order = WorldMap.RegionById[regionId].order
	while claimed < #Economy.SurveyMilestones and registered >= Economy.SurveyMilestones[claimed + 1] do
		claimed += 1
		profile.surveys[regionId] = claimed
		DataService.mark(player, "surveys")
		ProgressService.reward(player, {
			type = "survey",
			id = regionId,
			count = Economy.SurveyMilestones[claimed],
			credits = Economy.SurveyCredits * claimed * order * order,
			xp = math.floor(Economy.SurveyXp * claimed * order ^ 1.5),
		})
	end
end

local function mastery(player: Player, profile: any, speciesId: string)
	local species = Species.ById[speciesId]
	local entry = profile.species[speciesId]
	if entry and not entry.mastered and entry.scans >= Economy.MasteryScans[species.rarity] then
		entry.mastered = true
		DataService.mark(player, "species")
		ProgressService.stat(player, "mastered", 1)
		ProgressService.reward(player, { type = "mastery", id = speciesId, credits = species.discoveryValue, xp = Rarity[species.rarity].xp * 4 })
	end
end

-- Returning on a new UTC day pays a small grant that grows with rank and streak. Nothing is paid on the
-- very first visit, so new accounts are worth nothing to a farmer.
local function daily(player: Player, profile: any)
	local today = os.time() // 86400
	local record = profile.daily
	if record.day == today then
		return
	end
	local first = record.day == 0
	record.streak = if record.day == today - 1 then record.streak + 1 else 1
	record.day = today
	DataService.mark(player, "daily")
	if not first then
		local rank = Stats.rank(profile.xp)
		local bonus = 1 + Economy.DailyStreakBonus * (math.min(record.streak, 7) - 1)
		ProgressService.reward(player, { type = "daily", count = record.streak, credits = math.floor(Economy.DailyGrant * rank ^ 1.6 * bonus) })
	end
end

function ResearchService.start()
	Bus.Fired:connect(function(event: string, player: Player, info: any)
		local profile = DataService.get(player)
		if not profile then
			return
		end
		if event == "scan" then
			mastery(player, profile, info.id)
		elseif event == "discover" then
			survey(player, profile, info.region)
		elseif event == "variant" then
			ProgressService.stat(player, "variants", 1)
		end
	end)
	DataService.Loaded:connect(daily)

	Requests.bind("SaveSettings", function(player, profile, detail, volume, music)
		if detail % 1 ~= 0 or detail < 1 or detail > 3 or volume < 0 or volume > 1 or music < 0 or music > 1 then
			return false, "Invalid settings."
		end
		profile.settings = { detail = detail, volume = math.floor(volume * 20 + 0.5) / 20, music = math.floor(music * 20 + 0.5) / 20 }
		DataService.mark(player, "settings")
		return true
	end)
end

return ResearchService
