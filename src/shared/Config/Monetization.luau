--!strict
-- What the Robux shop and the Tip Jar sell. IDs are not kept here: see Logic/Shop.luau.
-- `robux` is the suggested price. Players always see and pay the price set in Creator Dashboard.
local Util = require(script.Parent.Parent.Util)
local Cosmetics = require(script.Parent.Cosmetics)

local Monetization = {}

Monetization.Passes = {
	{ key = "vip", robux = 499, name = "VIP Explorer", color = "FFD700",
		desc = "Recognition and style for dedicated explorers. No gameplay advantage.",
		perks = { "Gold name tag", "VIP Explorer title", "Gilded Hull and Executive Diver skins", "Captain's Quarters submarine interior", "Golden Anchor station decoration" } },
	{ key = "storage", robux = 249, name = "Extra Storage", color = "5FD38D",
		desc = "A larger hold for samples and minerals.",
		perks = { "+75 specimen storage, permanently" } },
	{ key = "explorer", robux = 349, name = "Explorer Pack", color = "4DC3FF",
		desc = "The matching Pathfinder set.",
		perks = { "Pathfinder diving suit skin", "Pathfinder camera skin", "Pathfinder submarine design" } },
	{ key = "customization", robux = 199, name = "Premium Customization", color = "B14CFF",
		desc = "Extra finishes for people who care about the finish.",
		perks = { "Chrome submarine finish", "Carbon Weave suit", "Starlight effect", "Violet Cabin interior" } },
	{ key = "loadouts", robux = 149, name = "Extra Equipment Loadouts", color = "FF8A65",
		desc = "Save more equipment configurations.",
		perks = { "5 saved loadouts instead of 2" } },
}

Monetization.Credits = {
	{ key = "credits_500", robux = 25, credits = 500, name = "Pocket Change" },
	{ key = "credits_2500", robux = 99, credits = 2500, name = "Field Grant" },
	{ key = "credits_7500", robux = 249, credits = 7500, name = "Research Grant" },
	{ key = "credits_20000", robux = 549, credits = 20000, name = "Expedition Budget" },
	{ key = "credits_50000", robux = 1199, credits = 50000, name = "Institution Endowment" },
}

-- Voluntary tips to the developer. They give a thank-you title and an announcement, never gameplay.
Monetization.Tips = {
	{ key = "tip_small", robux = 25, name = "Kind Tip", desc = "A small thank-you. It is noticed." },
	{ key = "tip_medium", robux = 100, name = "Generous Tip", desc = "Keeps the lighthouse lit for a while." },
	{ key = "tip_large", robux = 400, name = "Captain's Tip", desc = "Pays for a good part of a new creature." },
	{ key = "tip_huge", robux = 1000, name = "Legendary Tip", desc = "The whole harbour will hear about this." },
}
Monetization.TipTitle = "title_patron"

-- Credits granted if a cosmetic product is somehow charged when it is already owned.
Monetization.DuplicateCosmeticCredits = 7500

-- Every Developer Product to create. The game finds each one by its `name`, so the name in Creator
-- Dashboard must match (capitals, spaces and punctuation do not matter). See Logic/Shop.luau.
Monetization.Products = {} :: { { key: string, name: string, robux: number, desc: string, kind: string } }

local KIND = { subSkin = "Submarine Skin", subTheme = "Interior", suitSkin = "Suit Skin", cameraSkin = "Camera Skin", lightFx = "Light Effect", accessory = "Accessory", emote = "Emote", decor = "Station Decoration" }

local function product(key: string, name: string, robux: number, desc: string, kind: string)
	table.insert(Monetization.Products, { key = key, name = name, robux = robux, desc = desc, kind = kind })
end
for _, pack in Monetization.Credits do
	product(pack.key, Util.comma(pack.credits) .. " Credits", pack.robux, "Adds " .. Util.comma(pack.credits) .. " Credits to your ABYSSAL balance.", "credits")
end
for _, cosmetic in Cosmetics.List do
	if cosmetic.source.product then
		product(cosmetic.id, `{cosmetic.name} {KIND[cosmetic.slot]}`, cosmetic.source.robux, cosmetic.desc .. " Cosmetic only, permanent.", "cosmetic")
	end
end
for _, tip in Monetization.Tips do
	product(tip.key, tip.name, tip.robux, tip.desc .. " Gives the Patron title and no gameplay advantage.", "tip")
end

return Monetization
