--!strict
-- Rarity ladder. `value` is the base research value range; `weight` drives spawn odds.
export type Rarity = {
	order: number,
	name: string,
	color: string,
	value: { number },
	weight: number,
	xp: number,
	scanTime: number,
}

local Rarity: { [number]: Rarity } = {
	{ order = 1, name = "Common", color = "B8C7D3", value = { 10, 30 }, weight = 100, xp = 6, scanTime = 2.0 },
	{ order = 2, name = "Uncommon", color = "5FD38D", value = { 30, 75 }, weight = 42, xp = 14, scanTime = 2.6 },
	{ order = 3, name = "Rare", color = "4DA3FF", value = { 100, 250 }, weight = 12, xp = 40, scanTime = 3.6 },
	{ order = 4, name = "Very Rare", color = "A97BFF", value = { 300, 600 }, weight = 3.6, xp = 100, scanTime = 5.0 },
	{ order = 5, name = "Exotic", color = "FF6FB5", value = { 700, 1200 }, weight = 1.0, xp = 240, scanTime = 6.5 },
	{ order = 6, name = "Legendary", color = "FFB53D", value = { 1500, 3000 }, weight = 0.28, xp = 650, scanTime = 8.0 },
	{ order = 7, name = "Mythical", color = "FF4D5E", value = { 5000, 9000 }, weight = 0.05, xp = 2200, scanTime = 10.0 },
}

return Rarity
