--!strict
-- Dive teams: friends who explore together. `chat` is the Roblox team colour, which gives each team its
-- own /team chat, so every colour here must be a different, valid BrickColor name.
local Teams = {
	Max = 6, -- the Expedition Submarine seats exactly this many
	Range = 200, -- metres within which team bonuses work
	XpBonus = 0.25, -- instead of Economy.TeamXpBonus, which is for any nearby diver
	FindShare = 0.1, -- of a first discovery's payout, paid on top to each teammate in range
	Shared = { scan = true, photo = true, sample = true, mineral = true } :: { [string]: boolean }, -- also count for teammates' contracts and expeditions
	InviteSeconds = 60,
	InviteCooldown = 15, -- before the same person can be invited again
	DeclineCooldown = 120, -- and after they said no
	RejoinSeconds = 300, -- a teammate who lost connection returns to the team within this time
	PingSeconds = 25,
	PingRange = 450,
}

Teams.List = {
	{ name = "Coral", color = "FF8A65", chat = "Neon orange" },
	{ name = "Lagoon", color = "35D0E6", chat = "Toothpaste" },
	{ name = "Kelp", color = "7BE07B", chat = "Lime green" },
	{ name = "Anemone", color = "FF6FB5", chat = "Hot pink" },
	{ name = "Amber", color = "FFD166", chat = "New Yeller" },
	{ name = "Urchin", color = "B48CFF", chat = "Royal purple" },
	{ name = "Ember", color = "FF6B6B", chat = "Really red" },
	{ name = "Tide", color = "6FA8FF", chat = "Really blue" },
	{ name = "Pearl", color = "F1EADB", chat = "Institutional white" },
	{ name = "Jade", color = "4FD1A5", chat = "Mint" },
}

return Teams
