--!strict
export type Submarine = {
	id: string,
	tier: number,
	name: string,
	desc: string,
	price: number,
	rank: number,
	station: number,
	length: number,
	color: string,
	stats: { [string]: number },
	perks: { string },
}

local Submarines = {}

Submarines.List = {
	{ id = "sub_starter", tier = 1, name = "Starter Submarine", price = 4500, rank = 1, station = 1, length = 13, color = "F2B632",
		desc = "Affordable single-seat craft for shallow exploration.",
		stats = { speed = 42, turn = 1.6, depth = 260, battery = 320, storage = 15, light = 3, sonar = 120, seats = 1, scan = 0 },
		perks = { "Unlimited oxygen while aboard" } },
	{ id = "sub_scout", tier = 2, name = "Scout Submarine", price = 28000, rank = 2, station = 2, length = 14, color = "E8553A",
		desc = "Fast, narrow and nimble enough for caves.",
		stats = { speed = 68, turn = 2.6, depth = 720, battery = 420, storage = 20, light = 4, sonar = 180, seats = 2, scan = 0 },
		perks = { "Best manoeuvrability", "Fits cavern passages" } },
	{ id = "sub_research", tier = 3, name = "Research Submarine", price = 110000, rank = 3, station = 3, length = 20, color = "E9EEF2",
		desc = "A floating laboratory with hull-mounted scanners.",
		stats = { speed = 54, turn = 1.5, depth = 1050, battery = 640, storage = 60, light = 5, sonar = 280, seats = 3, scan = 0.35 },
		perks = { "+35% scanning range aboard", "Large storage" } },
	{ id = "sub_deep", tier = 4, name = "Deep Explorer", price = 620000, rank = 5, station = 5, length = 18, color = "3C4A66",
		desc = "A titanium pressure sphere wrapped in lights.",
		stats = { speed = 60, turn = 1.8, depth = 2700, battery = 800, storage = 45, light = 9, sonar = 340, seats = 2, scan = 0.2 },
		perks = { "Reaches every depth", "Powerful exterior lighting" } },
	{ id = "sub_expedition", tier = 5, name = "Expedition Submarine", price = 1800000, rank = 6, station = 6, length = 30, color = "2F7F79",
		desc = "Carries a full crew, their cargo and a working laboratory.",
		stats = { speed = 64, turn = 1.3, depth = 2500, battery = 1300, storage = 140, light = 8, sonar = 420, seats = 6, scan = 0.5 },
		perks = { "Six seats", "+50% scanning range aboard", "Crew can sell research aboard (15% fee)" } },
} :: { Submarine }

Submarines.ById = {} :: { [string]: Submarine }
for _, sub in Submarines.List do
	Submarines.ById[sub.id] = sub
end

return Submarines
