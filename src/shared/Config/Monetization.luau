--!strict
-- Replace every 0 with the ID from Creator Dashboard > your experience > Monetization.
-- Anything left at 0 is shown as "Coming soon" and cannot be prompted.
local Monetization = {}

Monetization.Passes = {
	{ key = "vip", id = 0, robux = 499, name = "VIP Explorer", color = "FFD700",
		desc = "Recognition and style for dedicated explorers. No gameplay advantage.",
		perks = { "Gold name tag", "VIP Explorer title", "Gilded Hull and Executive Diver skins", "Captain's Quarters submarine interior", "Golden Anchor station decoration" } },
	{ key = "storage", id = 0, robux = 249, name = "Extra Storage", color = "5FD38D",
		desc = "A larger hold for samples and minerals.",
		perks = { "+75 specimen storage, permanently" } },
	{ key = "explorer", id = 0, robux = 349, name = "Explorer Pack", color = "4DC3FF",
		desc = "The matching Pathfinder set.",
		perks = { "Pathfinder diving suit skin", "Pathfinder camera skin", "Pathfinder submarine design" } },
	{ key = "customization", id = 0, robux = 199, name = "Premium Customization", color = "B14CFF",
		desc = "Extra finishes for people who care about the finish.",
		perks = { "Chrome submarine finish", "Carbon Weave suit", "Starlight effect", "Violet Cabin interior" } },
	{ key = "loadouts", id = 0, robux = 149, name = "Extra Equipment Loadouts", color = "FF8A65",
		desc = "Save more equipment configurations.",
		perks = { "5 saved loadouts instead of 2" } },
}

Monetization.Credits = {
	{ key = "credits_500", id = 0, robux = 25, credits = 500, name = "Pocket Change" },
	{ key = "credits_2500", id = 0, robux = 99, credits = 2500, name = "Field Grant" },
	{ key = "credits_7500", id = 0, robux = 249, credits = 7500, name = "Research Grant" },
	{ key = "credits_20000", id = 0, robux = 549, credits = 20000, name = "Expedition Budget" },
	{ key = "credits_50000", id = 0, robux = 1199, credits = 50000, name = "Institution Endowment" },
}

-- Developer Product IDs for cosmetics whose source is { product = true }.
Monetization.CosmeticProducts = {
	skin_sub_orca = 0,
	skin_sub_nova = 0,
	skin_suit_biolume = 0,
	skin_camera_prism = 0,
	fx_ember = 0,
	acc_halo = 0,
	emote_dance = 0,
	decor_jelly = 0,
} :: { [string]: number }

-- Credits granted if a cosmetic product is somehow charged when it is already owned.
Monetization.DuplicateCosmeticCredits = 7500

return Monetization
