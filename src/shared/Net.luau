--!strict
-- One place for every remote. Clients call the server through `Request` (RemoteFunctions, one per
-- action) and the server pushes through named RemoteEvents.
local RunService = game:GetService("RunService")

local Net = {}

-- Server -> client events
Net.Events = {
	"State", -- (slices: {[key]: value}) changed parts of the player's profile
	"Creatures", -- (added: {record}, removed: {id}, changed: {record})
	"Scan", -- (status: string, info: any)
	"Reward", -- (info: any) credits/xp popups, discoveries, level-ups
	"Notify", -- (text: string, style: string)
	"Announce", -- (text: string, color: string) server-wide
	"OpenMenu", -- (menu: string, parameter: string?)
	"Team", -- (info: any) invitations and pings from dive teams
	"Contacts", -- (kind: string, list, duration) sonar and drone results
}

-- Client -> server requests: name -> argument types ("string?" marks optional)
Net.Requests = {
	GetState = {},
	-- Economy
	SellStack = { "string", "number" },
	SellAll = { "string?" },
	HaggleStart = { "string", "table" },
	HaggleArgue = { "string" },
	HaggleCounter = { "number" },
	HaggleAccept = {},
	HaggleLeave = {},
	BuyEquipment = { "string" },
	BuyUpgrade = { "string", "string" },
	BuyStorage = {},
	BuySubmarine = { "string" },
	BuyCalibration = { "string" },
	BuyCosmetic = { "string" },
	-- Inventory
	Equip = { "string" },
	EquipTool = { "string", "number" },
	SetFavourite = { "string", "boolean" },
	SaveLoadout = { "number", "string" },
	ApplyLoadout = { "number" },
	EquipCosmetic = { "string", "string" },
	Emote = { "string" },
	-- Field work
	StartScan = { "number" },
	CancelScan = {},
	Focus = { "boolean" },
	TakePhoto = { "CFrame", "number" },
	CollectSample = { "number" },
	UseTool = { "string" },
	SetLight = { "string" },
	-- Submarines and travel
	SpawnSubmarine = { "string" },
	LeaveSubmarine = {},
	StoreSubmarine = {},
	Travel = { "string" },
	-- Missions
	AcceptContract = { "number" },
	AbandonContract = { "number" },
	RerollContracts = {},
	StartExpedition = { "string" },
	AbandonExpedition = {},
	SaveSettings = { "number", "number", "number" },
	-- Dive teams; numbers are user IDs
	TeamInvite = { "number" },
	TeamAnswer = { "number", "boolean" },
	TeamLeave = {},
	TeamKick = { "number" },
	TeamLeader = { "number" },
	TeamPing = { "Vector3" },
	TeamTravel = { "number" },
	-- Robux
	PromptPass = { "string" },
	PromptProduct = { "string" },
} :: { [string]: { string } }

local FOLDER = "AbyssalRemotes"

local function folder(): Folder
	local parent = script.Parent :: Instance
	if RunService:IsServer() then
		local existing = parent:FindFirstChild(FOLDER)
		if existing then
			return existing :: Folder
		end
		local created = Instance.new("Folder")
		created.Name = FOLDER
		for _, name in Net.Events do
			local event = Instance.new("RemoteEvent")
			event.Name = name
			event.Parent = created
		end
		for name in Net.Requests do
			local request = Instance.new("RemoteFunction")
			request.Name = name
			request.Parent = created
		end
		created.Parent = parent
		return created
	end
	return parent:WaitForChild(FOLDER) :: Folder
end

function Net.event(name: string): RemoteEvent
	return folder():WaitForChild(name) :: RemoteEvent
end

function Net.request(name: string): RemoteFunction
	return folder():WaitForChild(name) :: RemoteFunction
end

-- Client helper: returns ok, result-or-message. Never throws.
function Net.call(name: string, ...: any): (boolean, any)
	local remote = Net.request(name)
	local arguments = table.pack(...)
	local called, ok, result = pcall(function()
		return remote:InvokeServer(table.unpack(arguments, 1, arguments.n))
	end)
	if not called then
		return false, "The station did not respond. Try again."
	end
	return ok == true, result
end

return Net
