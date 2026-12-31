--!strict
-- Roblox IDs of everything sold for Robux, kept as attributes on the ShopIds object next to this folder
-- (ReplicatedStorage/Abyssal/ShopIds), so they can be typed into Studio's Properties window.
--  * Passes: must be filled in.
--  * Developer Products: may stay 0. The server looks them up by name and fills them in while it runs.
local RunService = game:GetService("RunService")
local root = script.Parent.Parent

local Shop = {}

function Shop.holder(): Instance
	local found = root:FindFirstChild("ShopIds")
	if not found and RunService:IsServer() then
		found = Instance.new("Configuration")
		assert(found)
		found.Name = "ShopIds"
		found.Parent = root
	end
	return found or root:WaitForChild("ShopIds")
end

-- 0 means "not on sale yet".
function Shop.id(key: string): number
	return tonumber(Shop.holder():GetAttribute(key)) or 0
end

-- "2,500 Credits" and "2500 credits" are the same product.
function Shop.normalize(name: string): string
	return (name:lower():gsub("[^%w]", ""))
end

return Shop
