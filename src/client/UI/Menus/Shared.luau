--!strict
-- Text and formatting shared by the menus.
local Abyssal = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Net = require(Abyssal.Net)
local Ranks = require(Abyssal.Config.Ranks)
local Stats = require(Abyssal.Logic.Stats)
local Upgrades = require(Abyssal.Config.Upgrades)
local WorldMap = require(Abyssal.Logic.WorldMap)
local ClientState = require(script.Parent.Parent.Parent.Controllers.ClientState)
local MenuHost = require(script.Parent.Parent.MenuHost)
local Popups = require(script.Parent.Parent.Popups)
local Theme = require(script.Parent.Parent.Theme)

local Shared = {}

-- Runs a request in the background and reports the result.
function Shared.request(name: string, ...: any)
	local arguments = table.pack(...)
	task.spawn(function()
		local ok, result = Net.call(name, table.unpack(arguments, 1, arguments.n))
		Popups.result(ok, result, if name:find("^Buy") then "purchase" elseif name:find("Equip") or name == "ApplyLoadout" then "equip" else nil)
		MenuHost.refresh()
	end)
end

function Shared.station(): (string?, number)
	local stationId = ClientState.attribute("Station", nil)
	return stationId, if stationId then WorldMap.StationById[stationId].order else 0
end

-- Reason an item cannot be bought right now, or nil.
function Shared.blocked(item: any): string?
	local profile = ClientState.profile
	local _, tier = Shared.station()
	if Stats.rank(profile.xp) < item.rank then
		return "Requires rank: " .. Ranks[item.rank].name
	elseif tier == 0 then
		return "Visit a research station to buy"
	elseif tier < item.station then
		return "Sold at tier " .. item.station .. " stations and deeper"
	elseif profile.credits < item.price then
		return "Not enough Credits"
	end
	return nil
end

local LABELS = {
	range = { "Range", "%.0f m" }, speed = { "Scan speed", "%.2fx" }, accuracy = { "Accuracy", "%.0f%%", 100 }, detect = { "Detection radius", "%.0f m" },
	zoom = { "Zoom", "%.1fx" }, quality = { "Image quality", "%.0f%%", 100 }, focus = { "Focus time", "%.2f s" }, rareBonus = { "Rare photo bonus", "+%.0f%%", 100 },
	depth = { "Depth rating", "%.0f m" }, swim = { "Swim speed", "%.0f m/s" }, oxygen = { "Oxygen", "%.0f s" },
	brightness = { "Brightness", "%.1f" }, reach = { "Reach", "%.0f m" }, angle = { "Beam angle", "%.0f deg" }, efficiency = { "Efficiency", "%.2fx" },
	cooldown = { "Cooldown", "%.0f s" }, duration = { "Duration", "%.0f s" }, bonus = { "Quality bonus", "+%.0f%%", 100 }, radius = { "Radius", "%.0f m" },
} :: { [string]: { any } }
local ORDER = { "range", "speed", "accuracy", "detect", "zoom", "quality", "focus", "rareBonus", "depth", "swim", "oxygen", "brightness", "reach", "angle", "efficiency", "bonus", "radius", "duration", "cooldown" }

-- Stat rows, coloured against `compare` when given. Lower is better for times.
function Shared.statRows(stats: { [string]: number }, compare: { [string]: number }?, category: string?): { { any } }
	local rows = {}
	for _, key in ORDER do
		local value = stats[key]
		local label = LABELS[key]
		if value and not (value == 0 and (key == "detect" or key == "rareBonus")) then
			local color = nil
			if compare and compare[key] and math.abs(compare[key] - value) > 0.001 then
				local better = value > compare[key]
				if key == "focus" or key == "cooldown" then
					better = not better
				end
				color = if better then Theme.Good else Theme.Bad
			end
			local name = if key == "quality" and category == "tool" then "Sample quality" else label[1]
			table.insert(rows, { name, string.format(label[2], value * (label[3] or 1)), color })
		end
	end
	return rows
end

function Shared.subRows(stats: { [string]: number }): { { any } }
	return {
		{ "Top speed", string.format("%.0f m/s", stats.speed) },
		{ "Manoeuvrability", string.format("%.1f", stats.turn) },
		{ "Hull rating", string.format("%.0f m", stats.depth) },
		{ "Battery", string.format("%.0f s", stats.battery) },
		{ "Storage", string.format("%.0f units", stats.storage) },
		{ "Exterior lighting", string.format("%.1f", stats.light) },
		{ "Sonar range", string.format("%.0f m", stats.sonar) },
		{ "Scanner bonus", string.format("+%.0f%%", stats.scan * 100) },
		{ "Seats", stats.seats },
	}
end

function Shared.formatTrack(track: Upgrades.Track, value: number): string
	if track.format:find("%%%%") then
		value *= 100
	end
	return string.format(track.format, value)
end

return Shared
