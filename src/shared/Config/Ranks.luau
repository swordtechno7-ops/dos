--!strict
-- `unlocks` is display text; the actual gates are the `rank` fields on items, contracts and cosmetics.
return {
	{ name = "Beginner Explorer", xp = 0, credits = 0, color = "B8C7D3", unlocks = { "Tier 1 contracts" } },
	{ name = "Junior Researcher", xp = 900, credits = 300, color = "5FD38D", unlocks = { "Sonar and Tripod", "Scout Submarine", "Tier 2 contracts" } },
	{ name = "Marine Specialist", xp = 6000, credits = 1200, color = "4DC3FF", unlocks = { "Professional equipment", "Deep-Sea Suit", "Research Submarine", "Drone" } },
	{ name = "Senior Researcher", xp = 24000, credits = 4000, color = "4DA3FF", unlocks = { "Specialized Light", "Tier 4 contracts" } },
	{ name = "Deep-Sea Explorer", xp = 80000, credits = 12000, color = "A97BFF", unlocks = { "Experimental equipment", "Deep Explorer" } },
	{ name = "Expedition Expert", xp = 240000, credits = 30000, color = "FF6FB5", unlocks = { "Expedition Submarine", "Tier 6 contracts" } },
	{ name = "Master Oceanographer", xp = 700000, credits = 80000, color = "FFB53D", unlocks = { "Tier 7 contracts", "Oceanographer cosmetics" } },
	{ name = "Legendary Discoverer", xp = 2000000, credits = 250000, color = "FF4D5E", unlocks = { "Tier 8 contracts", "Legendary cosmetics" } },
} :: { { name: string, xp: number, credits: number, color: string, unlocks: { string } } }
