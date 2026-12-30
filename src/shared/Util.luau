--!strict
local Util = {}

function Util.deepCopy(value: any): any
	if type(value) ~= "table" then
		return value
	end
	local copy = {}
	for key, item in value do
		copy[key] = Util.deepCopy(item)
	end
	return copy
end

-- Adds keys missing from `target` using `template`; never overwrites saved values.
function Util.reconcile(target: any, template: any): any
	for key, default in template do
		if target[key] == nil then
			target[key] = Util.deepCopy(default)
		elseif type(default) == "table" and type(target[key]) == "table" then
			Util.reconcile(target[key], default)
		end
	end
	return target
end

function Util.count(map: any): number
	local total = 0
	for _ in map do
		total += 1
	end
	return total
end

function Util.comma(value: number): string
	local negative = value < 0
	local text = tostring(math.floor(math.abs(value) + 0.5))
	local grouped = text:reverse():gsub("(%d%d%d)", "%1,"):reverse():gsub("^,", "")
	return (if negative then "-" else "") .. grouped
end

function Util.slug(name: string): string
	return (name:lower():gsub("['’%.]", ""):gsub("[^%w]+", "_"):gsub("^_+", ""):gsub("_+$", ""))
end

-- Stable string hash in [0, 1). Used for values that must never change between servers.
function Util.hash01(text: string): number
	local hash = 5381
	for index = 1, #text do
		hash = (hash * 33 + string.byte(text, index)) % 2147483647
	end
	return (hash % 100003) / 100003
end

function Util.smoothstep(low: number, high: number, value: number): number
	local t = math.clamp((value - low) / (high - low), 0, 1)
	return t * t * (3 - 2 * t)
end

function Util.duration(seconds: number): string
	seconds = math.max(0, math.floor(seconds))
	if seconds >= 3600 then
		return string.format("%dh %02dm", seconds // 3600, (seconds % 3600) // 60)
	end
	return string.format("%d:%02d", seconds // 60, seconds % 60)
end

-- Picks a key from { {weight = n, ...}, ... }.
function Util.weighted(entries: { any }, random: Random): any
	local total = 0
	for _, entry in entries do
		total += entry.weight
	end
	if total <= 0 then
		return nil
	end
	local roll = random:NextNumber() * total
	for _, entry in entries do
		roll -= entry.weight
		if roll <= 0 then
			return entry
		end
	end
	return entries[#entries]
end

return Util
