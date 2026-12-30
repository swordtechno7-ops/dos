--!strict
-- Upgrade tracks. Effective stat = base * (1 + mult * level) + add * level, clamped to `max`.
-- `invert` tracks (like focus time) divide instead of multiply.
export type Track = {
	name: string,
	stat: string,
	levels: number,
	mult: number,
	add: number,
	max: number?,
	invert: boolean?,
	format: string,
}

local Upgrades = {}

Upgrades.Tracks = {
	range = { name = "Range", stat = "range", levels = 5, mult = 0.1, add = 0, format = "%.0f m" },
	speed = { name = "Scanning Speed", stat = "speed", levels = 5, mult = 0.12, add = 0, format = "%.2fx" },
	accuracy = { name = "Detection Accuracy", stat = "accuracy", levels = 5, mult = 0, add = 0.03, max = 0.99, format = "%.0f%%" },
	zoom = { name = "Zoom", stat = "zoom", levels = 5, mult = 0.12, add = 0, format = "%.1fx" },
	quality = { name = "Image Quality", stat = "quality", levels = 5, mult = 0, add = 0.03, max = 0.99, format = "%.0f%%" },
	focus = { name = "Focus Speed", stat = "focus", levels = 5, mult = 0.14, add = 0, invert = true, format = "%.2f s" },
	swim = { name = "Movement Speed", stat = "swim", levels = 5, mult = 0.05, add = 0, format = "%.0f m/s" },
	depth = { name = "Depth Resistance", stat = "depth", levels = 6, mult = 0.07, add = 0, format = "%.0f m" },
	oxygen = { name = "Oxygen Supply", stat = "oxygen", levels = 6, mult = 0.12, add = 0, format = "%.0f s" },
	brightness = { name = "Brightness", stat = "brightness", levels = 5, mult = 0.1, add = 0, format = "%.1f" },
	efficiency = { name = "Light Efficiency", stat = "efficiency", levels = 5, mult = 0.15, add = 0, format = "%.2fx" },
	-- Submarine tracks
	subSpeed = { name = "Engine", stat = "speed", levels = 6, mult = 0.06, add = 0, format = "%.0f m/s" },
	battery = { name = "Battery Capacity", stat = "battery", levels = 6, mult = 0.15, add = 0, format = "%.0f s" },
	storage = { name = "Cargo Bay", stat = "storage", levels = 6, mult = 0.2, add = 0, format = "%.0f units" },
	lighting = { name = "Exterior Lighting", stat = "light", levels = 5, mult = 0.12, add = 0, format = "%.1f" },
	sonar = { name = "Sonar", stat = "sonar", levels = 5, mult = 0.12, add = 0, format = "%.0f m" },
	hull = { name = "Hull Plating", stat = "depth", levels = 5, mult = 0.05, add = 0, format = "%.0f m" },
} :: { [string]: Track }

Upgrades.Submarine = { "subSpeed", "battery", "storage", "lighting", "sonar", "hull" }

-- Cost of the next level = max(MinBase, price * PriceShare) * Growth ^ currentLevel
Upgrades.MinBase = 160
Upgrades.PriceShare = 0.14
Upgrades.Growth = 1.55

return Upgrades
