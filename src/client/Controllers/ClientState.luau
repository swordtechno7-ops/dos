--!strict
-- Local mirror of the player's save. Read-only: the server is always the authority.
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Shared.Net)
local Signal = require(Shared.Signal)
local Stats = require(Shared.Logic.Stats)

local ClientState = {}
ClientState.Changed = Signal.new() -- (changedKeys: {[string]: true})
ClientState.profile = nil :: any
ClientState.player = Players.LocalPlayer

function ClientState.start()
	Net.event("State").OnClientEvent:Connect(function(slices)
		local profile = ClientState.profile
		if not profile then
			return
		end
		local changed = {}
		for key, value in slices do
			profile[key] = value
			changed[key] = true
		end
		ClientState.Changed:fire(changed)
	end)
	-- The save may still be loading (or waiting for another server to release it).
	repeat
		local ok, profile = Net.call("GetState")
		if ok and profile then
			ClientState.profile = profile
		else
			task.wait(0.5)
		end
	until ClientState.profile
end

function ClientState.root(): BasePart?
	local character = ClientState.player.Character
	return character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
end

function ClientState.humanoid(): Humanoid?
	local character = ClientState.player.Character
	return character and character:FindFirstChildOfClass("Humanoid")
end

function ClientState.attribute(name: string, default: any): any
	local value = ClientState.player:GetAttribute(name)
	return if value == nil then default else value
end

-- Effective stats and features of an equipped category.
function ClientState.equipped(category: string): ({ [string]: number }, { [string]: boolean }, string)
	return Stats.equipped(ClientState.profile, category)
end

function ClientState.hasTool(toolId: string): boolean
	return Stats.hasTool(ClientState.profile, toolId)
end

return ClientState
