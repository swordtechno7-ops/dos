--!strict
-- Wraps every client request: argument types, finite numbers, rate limit, loaded profile, errors.
-- Handlers receive (player, profile, ...) and return ok, result.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage").Abyssal
local Net = require(Shared.Net)
local DataService = require(script.Parent.DataService)

local BURST, REFILL = 25, 12 -- requests, requests per second

local Requests = {}
local buckets: { [Player]: { tokens: number, at: number } } = {}

local function finite(value: number): boolean
	return value == value and math.abs(value) < 1e9
end

local function valid(value: any, expected: string): boolean
	if expected:sub(-1) == "?" then
		if value == nil then
			return true
		end
		expected = expected:sub(1, -2)
	end
	if typeof(value) ~= expected then
		return false
	end
	if expected == "number" then
		return finite(value)
	elseif expected == "string" then
		return #value <= 64
	elseif expected == "Vector3" then
		return finite(value.X) and finite(value.Y) and finite(value.Z)
	elseif expected == "CFrame" then
		for _, component in { value:GetComponents() } do
			if not finite(component) then
				return false
			end
		end
	end
	return true
end

local function allowed(player: Player): boolean
	local now = os.clock()
	local bucket = buckets[player]
	if not bucket then
		bucket = { tokens = BURST, at = now }
		buckets[player] = bucket
	end
	bucket.tokens = math.min(BURST, bucket.tokens + (now - bucket.at) * REFILL)
	bucket.at = now
	if bucket.tokens < 1 then
		return false
	end
	bucket.tokens -= 1
	return true
end

function Requests.bind(name: string, handler: (Player, any, ...any) -> (boolean, any))
	local types = Net.Requests[name]
	assert(types, "Unknown request " .. name)
	Net.request(name).OnServerInvoke = function(player: Player, ...: any): (boolean, any)
		if not allowed(player) then
			return false, "Slow down a little."
		end
		local arguments = table.pack(...)
		for index, expected in types do
			if not valid(arguments[index], expected) then
				return false, "Invalid request."
			end
		end
		local profile = DataService.get(player)
		if not profile then
			return false, "Your save is still loading."
		end
		local ok, success, result = pcall(handler, player, profile, table.unpack(arguments, 1, #types))
		if not ok then
			warn("[ABYSSAL] Request " .. name .. " failed: " .. tostring(success))
			return false, "Something went wrong. Nothing was charged."
		end
		return success, result
	end
end

function Requests.start()
	Players.PlayerRemoving:Connect(function(player)
		buckets[player] = nil
	end)
end

return Requests
