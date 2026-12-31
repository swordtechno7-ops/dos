--!strict
-- Cosmetics never change statistics. `source` is one of:
--   { free = true } | { credits = n, rank = r } | { rank = r } | { pass = "vip" } |
--   { product = true, robux = suggestedPrice } | { reward = "where it comes from" }
export type Cosmetic = {
	id: string,
	slot: string,
	name: string,
	desc: string,
	source: any,
	color: string?,
	accent: string?,
	material: Enum.Material?,
	kind: string?,
	animation: number?,
}

local Cosmetics = {}

Cosmetics.Slots = {
	{ id = "subSkin", name = "Submarine Skins" },
	{ id = "subTheme", name = "Submarine Interiors" },
	{ id = "suitSkin", name = "Diving Suit Skins" },
	{ id = "cameraSkin", name = "Camera Skins" },
	{ id = "lightFx", name = "Lighting Effects" },
	{ id = "accessory", name = "Accessories" },
	{ id = "emote", name = "Emotes" },
	{ id = "decor", name = "Station Decorations" },
	{ id = "title", name = "Titles" },
}

local M = Enum.Material

Cosmetics.List = {
	-- Submarine skins
	{ id = "skin_sub_reef", slot = "subSkin", name = "Reef Stripe", desc = "Coral orange over cream.", source = { credits = 4000, rank = 1 }, color = "FF7F50", accent = "FFF1DC" },
	{ id = "skin_sub_night", slot = "subSkin", name = "Night Shift", desc = "Matte black with cyan trim.", source = { credits = 25000, rank = 3 }, color = "15181F", accent = "2EE6FF" },
	{ id = "skin_sub_ocean", slot = "subSkin", name = "Oceanographer White", desc = "Awarded to Master Oceanographers.", source = { rank = 7 }, color = "F4F7FA", accent = "FFB53D" },
	{ id = "skin_sub_veil", slot = "subSkin", name = "Veilglass", desc = "Reward for completing Behind the Veil.", source = { reward = "Expedition: Behind the Veil" }, color = "2A1040", accent = "E27BFF", material = M.Glass },
	{ id = "skin_sub_explorer", slot = "subSkin", name = "Pathfinder Design", desc = "Two-tone expedition livery from the Explorer Pack.", source = { pass = "explorer" }, color = "0F3D3E", accent = "FFD166" },
	{ id = "skin_sub_vip", slot = "subSkin", name = "Gilded Hull", desc = "Brushed gold plating for VIP Explorers.", source = { pass = "vip" }, color = "C9A227", accent = "1A1A1A", material = M.Metal },
	{ id = "skin_sub_orca", slot = "subSkin", name = "Orca", desc = "Black and white, unmistakable from below.", source = { product = true, robux = 149 }, color = "0E0E12", accent = "FFFFFF" },
	{ id = "skin_sub_nova", slot = "subSkin", name = "Supernova", desc = "Hot magenta with glowing seams.", source = { product = true, robux = 249 }, color = "6A0572", accent = "FF3DBE", material = M.Neon },
	-- Interiors
	{ id = "theme_warm", slot = "subTheme", name = "Lamplight", desc = "Warm cabin lighting.", source = { credits = 6000, rank = 2 }, color = "FFB46B" },
	{ id = "theme_vip", slot = "subTheme", name = "Captain's Quarters", desc = "Dark leather and gold light for VIP Explorers.", source = { pass = "vip" }, color = "FFD700", accent = "3B2415" },
	{ id = "theme_deep", slot = "subTheme", name = "Red Alert", desc = "Low red light that preserves night vision.", source = { credits = 40000, rank = 4 }, color = "FF2E2E" },
	-- Suit skins
	{ id = "skin_suit_hazard", slot = "suitSkin", name = "High Visibility", desc = "Safety orange. Your crew will thank you.", source = { credits = 1500, rank = 1 }, color = "FF6A00", accent = "F5F5F5" },
	{ id = "skin_suit_arctic", slot = "suitSkin", name = "Arctic Survey", desc = "Ice white with blue seals.", source = { credits = 15000, rank = 3 }, color = "EAF4FB", accent = "3A86FF" },
	{ id = "skin_suit_library", slot = "suitSkin", name = "Living Library", desc = "For registering 150 species.", source = { reward = "Achievement: Living Library" }, color = "1B4332", accent = "FFD166" },
	{ id = "skin_suit_legend", slot = "suitSkin", name = "Legendary Discoverer", desc = "Awarded at the final rank.", source = { rank = 8 }, color = "14080E", accent = "FF4D5E" },
	{ id = "skin_suit_explorer", slot = "suitSkin", name = "Pathfinder Suit", desc = "Part of the Explorer Pack.", source = { pass = "explorer" }, color = "0F3D3E", accent = "FFD166" },
	{ id = "skin_suit_vip", slot = "suitSkin", name = "Executive Diver", desc = "Black and gold for VIP Explorers.", source = { pass = "vip" }, color = "17171B", accent = "D4AF37" },
	{ id = "skin_suit_biolume", slot = "suitSkin", name = "Bioluminescent", desc = "Panels that glow like the animals you study.", source = { product = true, robux = 199 }, color = "0A1128", accent = "3DFFD0", material = M.Neon },
	-- Camera skins
	{ id = "skin_camera_brass", slot = "cameraSkin", name = "Brass Classic", desc = "Looks a century old. Is not.", source = { credits = 3000, rank = 2 }, color = "B08D57", accent = "2B2B2B" },
	{ id = "skin_camera_gallery", slot = "cameraSkin", name = "Gallery Edition", desc = "For taking 500 rated photographs.", source = { reward = "Achievement: Exhibition Ready" }, color = "F5F5F5", accent = "D90429" },
	{ id = "skin_camera_explorer", slot = "cameraSkin", name = "Pathfinder Camera", desc = "Part of the Explorer Pack.", source = { pass = "explorer" }, color = "0F3D3E", accent = "FFD166" },
	{ id = "skin_camera_prism", slot = "cameraSkin", name = "Prism", desc = "Glass housing with a violet core.", source = { product = true, robux = 99 }, color = "CDB4FF", accent = "7B2CBF", material = M.Glass },
	-- Light effects
	{ id = "fx_bubbles", slot = "lightFx", name = "Bubble Trail", desc = "A steady stream of bubbles.", source = { credits = 2500, rank = 1 }, color = "DFF6FF" },
	{ id = "fx_plankton", slot = "lightFx", name = "Plankton Wake", desc = "Disturbed plankton glows behind you.", source = { credits = 30000, rank = 4 }, color = "3DFFD0" },
	{ id = "fx_aurora", slot = "lightFx", name = "Aurora", desc = "For confirming a Mythical creature.", source = { reward = "Achievement: It Was Real" }, color = "B388FF" },
	{ id = "fx_ember", slot = "lightFx", name = "Ember Wake", desc = "Sparks that should not burn underwater.", source = { product = true, robux = 149 }, color = "FF7A3D" },
	-- Accessories
	{ id = "acc_antenna", slot = "accessory", name = "Survey Antenna", desc = "A small transmitter mast for your tank.", source = { credits = 1800, rank = 1 }, color = "E63946", kind = "antenna" },
	{ id = "acc_crown", slot = "accessory", name = "Coral Crown", desc = "Farmed coral, ethically sourced.", source = { credits = 60000, rank = 5 }, color = "FF6F91", kind = "crown" },
	{ id = "acc_halo", slot = "accessory", name = "Angler Lure", desc = "A light that hangs in front of your helmet.", source = { product = true, robux = 129 }, color = "FFF3B0", kind = "lure" },
	-- Emotes
	{ id = "emote_wave", slot = "emote", name = "Wave", desc = "Say hello.", source = { free = true }, animation = 507770239 },
	{ id = "emote_point", slot = "emote", name = "Point", desc = "Over there.", source = { free = true }, animation = 507770453 },
	{ id = "emote_cheer", slot = "emote", name = "Cheer", desc = "For discoveries.", source = { rank = 2 }, animation = 507770677 },
	{ id = "emote_laugh", slot = "emote", name = "Laugh", desc = "Mind your oxygen.", source = { credits = 2000, rank = 1 }, animation = 507770818 },
	{ id = "emote_dance", slot = "emote", name = "Luminous Dance", desc = "Dance in a swirl of glowing plankton.", source = { product = true, robux = 99 }, animation = 507771019, color = "3DFFD0" },
	-- Station decorations: shown on the display plinths while you are docked
	{ id = "decor_globe", slot = "decor", name = "Ocean Globe", desc = "For finding all 40 landmarks.", source = { reward = "Achievement: Every Corner" }, color = "2E8BC0", kind = "globe" },
	{ id = "decor_relic", slot = "decor", name = "Curator's Case", desc = "For recovering every relic.", source = { reward = "Achievement: Curator" }, color = "F2CF7C", kind = "case" },
	{ id = "decor_plant", slot = "decor", name = "Kelp Planter", desc = "A little of the forest.", source = { credits = 5000, rank = 2 }, color = "4F9D5B", kind = "plant" },
	{ id = "decor_vip", slot = "decor", name = "Golden Anchor", desc = "Station decoration for VIP Explorers.", source = { pass = "vip" }, color = "FFD700", kind = "anchor" },
	{ id = "decor_jelly", slot = "decor", name = "Jelly Tank", desc = "A slowly pulsing luminous column.", source = { product = true, robux = 149 }, color = "9D8CFF", kind = "tank" },
	-- Titles
	{ id = "title_naturalist", slot = "title", name = "Naturalist", desc = "Register 30 species.", source = { reward = "Achievement: Naturalist" }, color = "5FD38D" },
	{ id = "title_archaeologist", slot = "title", name = "Archaeologist", desc = "Complete The Builders' Question.", source = { reward = "Expedition: The Builders' Question" }, color = "F2CF7C" },
	{ id = "title_witness", slot = "title", name = "Witness", desc = "Scan a Legendary creature.", source = { reward = "Achievement: Legend Confirmed" }, color = "FFB53D" },
	{ id = "title_bottom", slot = "title", name = "Bottom Dweller", desc = "Reach 2,200 m.", source = { reward = "Achievement: Nothing Below" }, color = "E27BFF" },
	{ id = "title_everything", slot = "title", name = "Keeper of the Catalogue", desc = "Register every species.", source = { reward = "Achievement: Everything That Swims" }, color = "FF4D5E" },
	{ id = "title_impossible", slot = "title", name = "The Impossible", desc = "Complete The Impossible Catalogue.", source = { reward = "Expedition: The Impossible Catalogue" }, color = "FFFFFF" },
	{ id = "title_vip", slot = "title", name = "VIP Explorer", desc = "Special title for VIP Explorers.", source = { pass = "vip" }, color = "FFD700" },
	{ id = "title_patron", slot = "title", name = "Patron", desc = "A thank-you to everyone who leaves a tip in the Tip Jar.", source = { reward = "Leave any tip in the Tip Jar" }, color = "FFC94D" },
	-- Premium Customization
	{ id = "skin_sub_chrome", slot = "subSkin", name = "Chrome", desc = "Premium Customization finish.", source = { pass = "customization" }, color = "D7DEE5", accent = "8FA3B5", material = M.Metal },
	{ id = "skin_suit_carbon", slot = "suitSkin", name = "Carbon Weave", desc = "Premium Customization finish.", source = { pass = "customization" }, color = "24262B", accent = "9AA5B1", material = M.DiamondPlate },
	{ id = "fx_starlight", slot = "lightFx", name = "Starlight", desc = "Premium Customization effect.", source = { pass = "customization" }, color = "FFFFFF" },
	{ id = "theme_neon", slot = "subTheme", name = "Violet Cabin", desc = "Premium Customization interior.", source = { pass = "customization" }, color = "B14CFF", accent = "1B1030" },
} :: { Cosmetic }

Cosmetics.ById = {} :: { [string]: Cosmetic }
for _, cosmetic in Cosmetics.List do
	Cosmetics.ById[cosmetic.id] = cosmetic
end

return Cosmetics
