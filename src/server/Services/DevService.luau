--!strict
-- Chat commands for testing. They exist only in Studio and are never registered on a live server.
--   /abyss credits 5000      /abyss xp 3000         /abyss tp trench       /abyss unlock
--   /abyss spawn <species>   /abyss variant <species>   /abyss rarity 6        /abyss give <itemId>   /abyss time 22
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TextChatService = game:GetService("TextChatService")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Regions = require(Shared.Config.Regions)
local Species = require(Shared.Config.Species)
local WorldMap = require(Shared.Logic.WorldMap)
local CreatureService = require(script.Parent.CreatureService)
local CurrencyService = require(script.Parent.CurrencyService)
local DataService = require(script.Parent.DataService)
local DiscoveryService = require(script.Parent.DiscoveryService)
local EventService = require(script.Parent.EventService)
local InventoryService = require(script.Parent.InventoryService)
local PresenceService = require(script.Parent.PresenceService)
local MonetizationService = require(script.Parent.MonetizationService)
local ProgressService = require(script.Parent.ProgressService)

local DevService = {}

local function spawnAhead(player: Player, speciesId: string, variant: boolean?)
	local root = PresenceService.root(player)
	if root and Species.ById[speciesId] then
		CreatureService.spawn(speciesId, root.Position + root.CFrame.LookVector * (18 + Species.ById[speciesId].size), variant)
		ProgressService.notify(player, "Spawned " .. Species.ById[speciesId].name)
	end
end

local commands: { [string]: (Player, any, string) -> () } = {
	credits = function(player, _profile, value)
		CurrencyService.add(player, math.floor(tonumber(value) or 1000), true)
	end,
	xp = function(player, _profile, value)
		ProgressService.addXp(player, tonumber(value) or 1000)
	end,
	tp = function(player, _profile, value)
		if WorldMap.StationById[value] then
			PresenceService.teleport(player, CFrame.new(WorldMap.stationPosition(value) + Vector3.new(0, 5, 0)))
		end
	end,
	unlock = function(player, profile)
		for _, region in Regions do
			DiscoveryService.calibrate(player, region.id)
			profile.stations[region.id] = true
		end
		DataService.mark(player, "stations")
	end,
	give = function(player, _profile, value)
		InventoryService.grantItem(player, value)
	end,
	spawn = function(player, _profile, value)
		spawnAhead(player, value)
	end,
	variant = function(player, _profile, value)
		spawnAhead(player, value, true)
	end,
	rarity = function(player, _profile, value)
		local region = (player:GetAttribute("Region") or "coral") :: string
		for _, species in Species.ByRegion[region] do
			if species.rarity == tonumber(value) then
				spawnAhead(player, species.id)
				return
			end
		end
	end,
	event = function(player, _profile, value)
		local ok = EventService.begin(value, (player:GetAttribute("Region") or "coral") :: string)
		ProgressService.notify(player, if ok then "Event started in this region." else "Use leviathan, migration, frenzy or bloom.")
	end,
	-- Runs the real purchase handler with a made-up receipt, so the shop can be tried before it is published.
	buy = function(player, _profile, value)
		MonetizationService.simulate(player, value)
	end,
	time = function(_player, _profile, value)
		Lighting.ClockTime = (tonumber(value) or 12) % 24
	end,
}

function DevService.start()
	if not RunService:IsStudio() then
		return
	end
	local command = Instance.new("TextChatCommand")
	command.Name = "AbyssalDev"
	command.PrimaryAlias = "/abyss"
	command.Triggered:Connect(function(source, text)
		local player = Players:GetPlayerByUserId(source.UserId)
		local profile = player and DataService.get(player)
		local words = text:split(" ")
		local run = commands[words[2] or ""]
		if player and profile and run then
			run(player, profile, words[3] or "")
		end
	end)
	command.Parent = TextChatService
end

return DevService
