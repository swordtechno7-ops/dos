--!strict
-- Server entry point. Services are started in dependency order; DataService goes last so that every
-- `Loaded` handler is connected before the first profile arrives.
local Services = script.Parent.Services
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Net = require(ReplicatedStorage.Abyssal.Net)

Net.event("State") -- creates the remotes before anything else runs

local DataService = require(Services.DataService)
local Requests = require(Services.Requests)

Requests.bind("GetState", function(player)
	return true, DataService.view(player)
end)

for _, name in {
	"Requests",
	"ProgressService",
	"InventoryService",
	"WorldService",
	"SubmarineService",
	"PresenceService",
	"CreatureService",
	"ToolService",
	"DiscoveryService",
	"ShopService",
	"HaggleService",
	"EventService",
	"ResearchService",
	"MissionService",
	"MonetizationService",
	"CharacterService",
	"TeamService",
	"DevService",
	"DataService",
} do
	local service = require(Services:FindFirstChild(name)) :: any
	service.start()
end

print("[ABYSSAL] Server ready")
