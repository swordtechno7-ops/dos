--!strict
-- Toasts, reward feed and the full-width card shown for new species and other big moments.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Abyssal")
local Achievements = require(Shared.Config.Achievements)
local CreatureBuilder = require(Shared.Build.CreatureBuilder)
local Events = require(Shared.Config.Events)
local Landmarks = require(Shared.Config.Landmarks)
local Minerals = require(Shared.Config.Minerals)
local Net = require(Shared.Net)
local Ranks = require(Shared.Config.Ranks)
local Rarity = require(Shared.Config.Rarity)
local Relics = require(Shared.Config.Relics)
local Species = require(Shared.Config.Species)
local Util = require(Shared.Util)
local WorldMap = require(Shared.Logic.WorldMap)
local Sound = require(script.Parent.Parent.Controllers.Sound)
local Kit = require(script.Parent.Kit)
local Scale = require(script.Parent.Scale)
local Theme = require(script.Parent.Theme)

local Popups = {}
local theme = Theme.Deep
local feed: Frame
local stage: Frame
local queue: { any } = {}
local showing = false
local order = 0

function Popups.toast(text: string, color: Color3?)
	order += 1
	local tint = color or theme.accent
	local toast = Kit.frame({ Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = theme.back, BackgroundTransparency = 0.12, LayoutOrder = order, Parent = feed }, {
		Kit.corner(8),
		Kit.pad(14, 9),
		Kit.text(text, 14, theme.text, { Font = Theme.Medium, TextWrapped = true, AutomaticSize = Enum.AutomaticSize.Y, Size = UDim2.new(1, 0, 0, 0) }),
	})
	Kit.stroke(tint, 1, 0.35).Parent = toast
	-- Keep the feed short so it never covers the view.
	local toasts = {}
	for _, child in feed:GetChildren() do
		if child:IsA("Frame") then
			table.insert(toasts, child)
		end
	end
	if #toasts > 5 then
		table.sort(toasts, function(a: any, b: any): boolean
			return a.LayoutOrder < b.LayoutOrder
		end)
		toasts[1]:Destroy()
	end
	task.delay(5.5, function()
		if toast.Parent then
			toast:Destroy()
		end
	end)
end

local function amounts(info: any): string
	local parts = {}
	if (info.credits or 0) > 0 then
		table.insert(parts, "+" .. Util.comma(info.credits) .. " Credits")
	end
	if (info.xp or 0) > 0 then
		table.insert(parts, "+" .. Util.comma(info.xp) .. " XP")
	end
	return table.concat(parts, "   ")
end

local function playNext()
	local card = table.remove(queue, 1)
	if not card then
		showing = false
		return
	end
	showing = true
	Sound.play(card.sound or "discovery")
	local tint: Color3 = card.color
	local width = 460
	local frame = Kit.frame({ AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, -320), Size = UDim2.fromOffset(width, 142), BackgroundColor3 = theme.back, BackgroundTransparency = 0.06, Parent = stage }, { Kit.corner(12), Kit.stroke(tint, 2) })
	local inset = 20
	if card.preview then
		Kit.preview(card.preview(), { Size = UDim2.fromOffset(138, 130), Position = UDim2.fromOffset(8, 6), Parent = frame })
		inset = 156
	end
	Kit.text(card.kicker, 13, tint, { Font = Theme.Bold, Position = UDim2.fromOffset(inset, 16), Size = UDim2.new(1, -inset - 14, 0, 18), Parent = frame })
	Kit.text(card.title, 23, theme.text, { Font = Theme.Bold, Position = UDim2.fromOffset(inset, 36), Size = UDim2.new(1, -inset - 14, 0, 28), TextScaled = false, Parent = frame })
	Kit.text(card.text or "", 13, theme.muted, { Position = UDim2.fromOffset(inset, 66), Size = UDim2.new(1, -inset - 14, 0, 34), TextWrapped = true, TextTruncate = Enum.TextTruncate.AtEnd, Parent = frame })
	Kit.text(card.reward or "", 15, Theme.Credits, { Font = Theme.Bold, Position = UDim2.fromOffset(inset, 106), Size = UDim2.new(1, -inset - 14, 0, 22), Parent = frame })
	Kit.tween(frame, 0.45, { Position = UDim2.fromScale(0.5, 0) }, Enum.EasingStyle.Back)
	task.delay(card.seconds or 3.6, function()
		Kit.tween(frame, 0.3, { Position = UDim2.new(0.5, 0, 0, -320) })
		task.wait(0.32)
		frame:Destroy()
		playNext()
	end)
end

function Popups.card(card: any)
	if card.first then
		table.insert(queue, 1, card)
	elseif #queue < 6 then
		table.insert(queue, card)
	end
	if not showing then
		showing = true
		-- A new species can also complete an achievement; wait a moment so the species comes first.
		task.delay(0.15, playNext)
	end
end

local handlers: { [string]: (any) -> () } = {}

function handlers.discovery(info)
	local species = Species.ById[info.id]
	local rarity = Rarity[species.rarity]
	Popups.card({
		first = true,
		kicker = (if info.variant then "NEW SPECIES  /  PRISMATIC " else "NEW SPECIES  /  ") .. rarity.name:upper(),
		title = species.name,
		text = species.desc,
		color = Color3.fromHex(rarity.color),
		reward = amounts(info),
		preview = function()
			local built = CreatureBuilder.build(species.id)
			if info.variant then
				CreatureBuilder.prismatic(built)
			end
			return built.model
		end,
		sound = if species.rarity >= 6 then "legendary" elseif info.variant then "prismatic" elseif species.rarity >= 4 then "rare" else "discovery",
		seconds = if species.rarity >= 4 then 6 else 3.6,
	})
end
function handlers.scan(info)
	local species = Species.ById[info.id]
	if info.variant then
		Popups.card({
			first = true, kicker = "PRISMATIC VARIANT", title = species.name, text = "One animal in eighty carries this colouring.", color = Color3.fromHex("FFB3F5"), reward = amounts(info), sound = "prismatic", seconds = 5,
			preview = function()
				local built = CreatureBuilder.build(species.id)
				CreatureBuilder.prismatic(built)
				return built.model
			end,
		})
		return
	end
	Popups.toast(string.format("%s scanned at %d%% quality\n%s", species.name, info.quality * 100, amounts(info)), Color3.fromHex(Rarity[species.rarity].color))
end
function handlers.photo(info)
	local species = Species.ById[info.id]
	Popups.toast(string.format("%s: %s  (%d%%)\n%s", if info.first then "First photograph" else "Photograph", species.name, info.quality * 100, amounts(info)), Color3.fromHex(Rarity[species.rarity].color))
end
function handlers.sample(info)
	Sound.play("sample")
	Popups.toast("Tissue sample: " .. Species.ById[info.id].name .. "\n" .. amounts(info), Theme.Good)
end
function handlers.mineral(info)
	Sound.play("mineral")
	Popups.toast(info.count .. " x " .. Minerals.ById[info.id].name .. "\n" .. amounts(info), Color3.fromHex(Minerals.ById[info.id].color))
end
function handlers.map(info)
	Popups.toast("New sector charted\n" .. amounts(info))
end
function handlers.landmark(info)
	local landmark = Landmarks.ById[info.id]
	Popups.card({ kicker = "LOCATION DISCOVERED", title = landmark.name, text = landmark.desc, color = Color3.fromHex("F2CF7C"), reward = amounts(info), seconds = 5, sound = "landmark" })
end
function handlers.teamfind(info)
	local species = Species.ById[info.id]
	Popups.toast(string.format("%s discovered %s\n%s for your team", info.name, species.name, amounts(info)), Color3.fromHex(Rarity[species.rarity].color))
end
function handlers.relic(info)
	local relic = Relics.ById[info.id]
	Popups.card({ kicker = "RELIC RECOVERED  /  " .. relic.set:upper(), title = relic.name, text = relic.desc, color = Color3.fromHex(relic.color), reward = amounts(info), seconds = 5, sound = "relic" })
end
function handlers.station(info)
	Popups.card({ kicker = "STATION REACHED", title = WorldMap.StationById[info.id].name, text = "Transit pods can now bring you here from any station.", color = theme.accent, reward = amounts(info) })
end
function handlers.region(info)
	local region = WorldMap.RegionById[info.id]
	Popups.card({ kicker = "REGION UNLOCKED", title = region.name, text = region.blurb, color = Color3.fromHex(region.accent), reward = "Recommended: " .. region.recommended, seconds = 6, sound = "expedition" })
end
function handlers.rank(info)
	local rank = Ranks[info.rank]
	Popups.card({ kicker = "RANK UP", title = rank.name, text = "Unlocked: " .. table.concat(rank.unlocks, ", "), color = Color3.fromHex(rank.color), reward = amounts(info), seconds = 6, sound = "rank_up" })
end
function handlers.achievement(info)
	for _, achievement in Achievements do
		if achievement.id == info.id then
			Popups.card({ kicker = "ACHIEVEMENT", title = achievement.name, text = achievement.desc, color = Theme.Credits, reward = amounts(info), sound = "achievement" })
		end
	end
end
function handlers.survey(info)
	local region = WorldMap.RegionById[info.id]
	Popups.card({ kicker = "REGION SURVEY", title = info.count .. " species registered", text = if info.count == 30 then "The " .. region.name .. " is fully documented." else "Survey of the " .. region.name .. " is under way.", color = Color3.fromHex(region.accent), reward = amounts(info), seconds = 5, sound = "expedition" })
end
function handlers.mastery(info)
	local species = Species.ById[info.id]
	Popups.card({ kicker = "SPECIES MASTERED", title = species.name, text = "Your field notes on this species are complete.", color = Color3.fromHex(Rarity[species.rarity].color), reward = amounts(info), sound = "achievement" })
end
function handlers.event(info)
	Popups.card({ kicker = "OCEAN EVENT COMPLETE", title = Events.ById[info.id].name, text = "Everyone who helped has been paid.", color = Color3.fromHex(Events.ById[info.id].color), reward = amounts(info), sound = "expedition" })
end

function handlers.daily(info)
	Popups.card({ kicker = "DAILY RESEARCH GRANT", title = "Day " .. info.count, text = "Come back tomorrow to keep your streak. The grant grows until day 7 and with your rank.", color = Theme.Credits, reward = amounts(info), seconds = 5, sound = "achievement" })
end
function handlers.contract(info)
	Popups.card({ kicker = "CONTRACT COMPLETE", title = info.title, text = "Payment has been transferred.", color = Theme.Good, reward = amounts(info), sound = "achievement" })
end
function handlers.expedition(info)
	Popups.card({ kicker = "EXPEDITION COMPLETE", title = info.title, text = if info.item then "Received: " .. info.item else "Your findings have been published.", color = Color3.fromHex("FF6FB5"), reward = amounts(info), seconds = 6, sound = "expedition" })
end

local STYLES = { info = theme.accent, error = Theme.Bad, robux = Theme.Credits, mission = Color3.fromHex("FF6FB5"), anomaly = Color3.fromHex("E27BFF"), team = Color3.fromHex("7BE07B") } :: { [string]: Color3 }

function Popups.start(gui: ScreenGui)
	feed = Kit.frame({ Name = "Feed", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -14, 1, -14), Size = UDim2.fromOffset(290, 360), Parent = gui }, { Kit.list(6, false, Enum.VerticalAlignment.Bottom) })
	stage = Kit.frame({ Name = "Stage", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 96), Size = UDim2.fromOffset(470, 160), ZIndex = 20, Parent = gui })
	Scale.attach(feed)
	Scale.attach(stage)
	Net.event("Reward").OnClientEvent:Connect(function(info)
		local handler = handlers[info.type]
		if handler then
			handler(info)
		end
	end)
	Net.event("Notify").OnClientEvent:Connect(function(text: string, style: string)
		Popups.toast(text, STYLES[style] or theme.accent)
		if style == "error" then
			Sound.play("error")
		end
	end)
	Net.event("Announce").OnClientEvent:Connect(function(text: string, color: string)
		Popups.toast(text, Color3.fromHex(color))
	end)
end

-- Shows the outcome of a request as a toast.
function Popups.result(ok: boolean, message: any, sound: string?)
	if type(message) == "string" and message ~= "" then
		Popups.toast(message, if ok then Theme.Good else Theme.Bad)
	end
	Sound.play(if ok then sound or "success" else "error")
end

return Popups
