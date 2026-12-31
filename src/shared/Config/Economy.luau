--!strict
-- Every balancing number that is not attached to a specific item lives here.
return {
	StartingCredits = 250,
	MaxCredits = 2_000_000_000,

	-- Multipliers applied to a species' base value.
	DiscoveryMultiplier = 3, -- instant payout for the first scan
	PhotoMultiplier = 0.9,
	SampleMultiplier = 0.55, -- physical samples are deliberately worth less than scans or photos
	FirstPhotoMultiplier = 1, -- instant payout for the first photograph
	FirstDiscoveryXpMultiplier = 4,
	PhotoXpMultiplier = 0.6,
	SampleXpMultiplier = 0.3,

	-- Repeat sales of the same species slowly lose value, down to a floor.
	RepeatDecayPerSale = 0.015,
	RepeatFloor = 0.55,

	-- Deeper stations pay more: 1 + (tier - 1) * bonus.
	StationTierBonus = 0.08,
	PortableStationFee = 0.15,

	-- Trading Hall. Shares are of the terminal price at the deepest station the player has unlocked.
	DemandSeconds = 900, -- how often each buyer wants something else
	Haggle = {
		Opening = { 0.72, 0.84 }, -- first offer
		Base = 0.97, -- the most an indifferent buyer pays, before generosity
		Liked = 0.12, -- extra for a lot made of their favourite things
		Wanted = 0.08, -- extra for what they are short of today
		Mood = 0.05,
		Insult = 1.35, -- asking for more than this multiple of their limit offends them
		DealCooldown = 20,
		WalkCooldown = 45,
		OffendedCooldown = 150,
	},

	-- Storage (samples and minerals take space; scans and photos are digital and do not).
	BaseStorage = 30,
	StoragePerLevel = 15,
	StorageMaxLevel = 12,
	StorageBaseCost = 400,
	StorageCostGrowth = 1.65,
	ExtraStoragePass = 75,

	-- Fraction of each physical stack lost when a diver has to be rescued.
	RescueCargoLoss = 0.2,

	-- Working near another diver.
	TeamRadius = 120,
	TeamXpBonus = 0.1,

	MapCellXp = 20,
	MapCellCredits = 15,

	ContractRefreshSeconds = 1800,
	ContractRerollCost = 150,
	ContractOffers = 5,
	ContractMaxActive = 3,
	ExpeditionRepeatFactor = 0.1, -- items, calibrations and cosmetics are only given once

	-- Prismatic variants: rare colour forms of any species.
	VariantChance = 1 / 80,
	VariantDiscoveryFactor = 2, -- extra payout, in multiples of the species' discovery value
	VariantXpMultiplier = 3,

	-- Region surveys: paid at each milestone, scaled by region order squared.
	SurveyMilestones = { 10, 20, 30 },
	SurveyCredits = 150,
	SurveyXp = 120,

	-- Scans needed to master a species, by rarity.
	MasteryScans = { 12, 10, 8, 6, 4, 3, 2 },

	-- Daily research grant: DailyGrant * rank^1.6, plus 20% per consecutive day up to day 7.
	DailyGrant = 120,
	DailyStreakBonus = 0.2,

	ToolSlots = 3,
	BaseLoadouts = 2,
	PassLoadouts = 5,

	-- Day length in real seconds (24 in-game hours).
	DayLength = 1200,
}
