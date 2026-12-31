-- lune run tests/run                 everything
-- lune run tests/run receipt         tests whose name contains "receipt"
-- lune run tests/run 2/4             the second quarter; run all four at once to save time
-- Drives the real server scripts through player requests, including the ones an exploiter would try.
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local Harness = require("./harness")

local V3, CF = roblox.Vector3, Harness.CFrame
local filter = process.args[1]
local shard, shards = (filter or ""):match("^(%d+)/(%d+)$")
if shard then
	filter = nil
end
local passed, failed, seen = 0, 0, 0

local function test(name, body)
	if filter and not name:lower():find(filter:lower(), 1, true) then
		return
	end
	seen += 1
	if shard and seen % tonumber(shards) ~= tonumber(shard) % tonumber(shards) then
		return
	end
	Harness.reset()
	local ok, message = pcall(body)
	if ok and #Harness.errors > 0 then
		ok, message = false, "Script error: " .. Harness.errors[1]
	end
	if ok then
		passed += 1
		print("  ok    " .. name)
	else
		failed += 1
		print("  FAIL  " .. name .. "\n        " .. tostring(message))
	end
end

local function expect(condition, message)
	if not condition then
		error(message or "expectation failed", 2)
	end
end
local function equal(actual, wanted, label)
	if actual ~= wanted then
		error((label or "value") .. ": expected " .. tostring(wanted) .. ", got " .. tostring(actual), 2)
	end
end

-- Terrain is only exercised once; other tests skip it to stay fast.
local function boot(options)
	options = options or {}
	local world = Harness.new(options)
	if not options.terrain then
		local map = world.shared("Logic", "WorldMap")
		local radius = map.Radius
		map.Radius = 1
		world.start()
		map.Radius = radius
	else
		world.start()
	end
	world.advance(0.5)
	return world
end

local function joined(options)
	local world = boot(options)
	local player = world.join(options and options.userId or 1)
	world.advance(3)
	local data = world.service("DataService")
	local profile = data.get(player)
	expect(profile, "profile did not load")
	return world, player, profile
end

local function openWater(world, player, x, y, z)
	world.teleport(player, V3.new(x, y, z))
	world.advance(1)
end

-- Puts a known creature in front of the player and returns it once the client knows about it.
local function place(world, player, speciesId, distance)
	local creatures = world.service("CreatureService")
	local root = player.Character.HumanoidRootPart
	local species = world.shared("Config", "Species").ById[speciesId]
	local creature = creatures.spawn(speciesId, root.Position + V3.new(0, 0, -(distance or 10)))
	world.advance(1.1)
	expect(creatures.isKnown(player, creature.id), species.name .. " was not sent to the client")
	-- Swim over to wherever it is now.
	world.teleport(player, creatures.position(creature) + V3.new(0, 1, distance or 10))
	return creature, species
end

local function scan(world, player, creature)
	local ok, result = world.call(player, "StartScan", creature.id)
	expect(ok, "StartScan refused: " .. tostring(result))
	-- Follow the animal as a real diver would.
	for _ = 1, 80 do
		if player:GetAttribute("ScanTarget") == nil then
			break
		end
		world.teleport(player, world.service("CreatureService").position(creature) + V3.new(0, 1, 8))
		world.advance(0.15)
	end
end

print("Configuration")

test("species database is complete and consistent", function()
	local world = Harness.new()
	local Species = world.shared("Config", "Species")
	local Rarity = world.shared("Config", "Rarity")
	equal(#Species.List, 240, "species count")
	for region, list in Species.ByRegion do
		local seen = {}
		for _, species in list do
			seen[species.rarity] = true
			local range = Rarity[species.rarity].value
			expect(species.researchValue >= range[1] and species.researchValue <= range[2], species.name .. " is outside its rarity's value range")
			expect(species.discoveryValue > species.researchValue * 2, species.name .. " first discovery is not worth more")
			expect(species.sampleValue < species.photoValue and species.sampleValue < species.researchValue, species.name .. " rewards capture over observation")
			expect(#species.desc > 20 and #species.latin > 3, species.name .. " is missing text")
			for _, hex in species.colors do
				expect(#hex == 6 and tonumber(hex, 16), species.name .. " has a bad colour " .. hex)
			end
		end
		for rarity = 1, 7 do
			expect(seen[rarity], region .. " has no species of rarity " .. rarity)
		end
	end
end)

test("every species can actually spawn", function()
	local world = Harness.new()
	local Species = world.shared("Config", "Species")
	local WorldMap = world.shared("Logic", "WorldMap")
	local creatures = world.service("CreatureService")
	local reachable = {}
	for _, region in world.shared("Config", "Regions") do
		for angle = 0, 5.5, 0.7 do
			for distance = 0.15, 0.85, 0.35 do
				local x, z = region.x + math.cos(angle) * region.radius * distance, region.z + math.sin(angle) * region.radius * distance
				local floor = WorldMap.floorDepth(x, z)
				for fraction = 0.02, 0.99, 0.02 do
					local depth = floor * fraction
					if WorldMap.regionAt(V3.new(x, -depth, z)).id == region.id then
						for rarity = 1, 7 do
							for _, night in { true, depth > 500 } do
								for _, species in creatures.candidates(region.id, rarity, depth, floor, night) do
									reachable[species.id] = true
								end
							end
						end
					end
				end
			end
		end
	end
	for _, species in Species.List do
		expect(reachable[species.id], species.name .. " can never spawn")
	end
end)

test("every creature, submarine, prop and landmark builds", function()
	local world = Harness.new()
	local Creature = world.shared("Build", "CreatureBuilder")
	for _, species in world.shared("Config", "Species").List do
		local built = Creature.build(species.id)
		expect(#built.rig > 4, species.name .. " has almost no parts")
		for _, joint in built.rig do
			Creature.pose(joint, CF.new(), 1.3)
		end
	end
	local Submarine = world.shared("Build", "SubmarineBuilder")
	for _, sub in world.shared("Config", "Submarines").List do
		local model = Submarine.build(sub.id, "skin_sub_nova", "theme_vip")
		local seats = 0
		for _, child in model:GetChildren() do
			if child:IsA("Seat") or child:IsA("VehicleSeat") then
				seats += 1
			end
		end
		equal(seats, sub.stats.seats, sub.name .. " seats")
	end
	local Props = world.shared("Build", "PropBuilder")
	for _, theme in Props.Themes do
		for _, entry in theme.list do
			Props.decor(entry[1], CF.new(), world.server.globals.Random.new(4), Harness.Instance.new("Folder"))
		end
	end
	for _, landmark in world.shared("Config", "Landmarks").List do
		expect(#Props.landmark(landmark, world.workspace):GetChildren() > 3, landmark.name .. " is empty")
	end
end)

test("references between configs resolve", function()
	local world = Harness.new()
	local Equipment = world.shared("Config", "Equipment")
	local Cosmetics = world.shared("Config", "Cosmetics")
	local Upgrades = world.shared("Config", "Upgrades")
	local Regions = world.shared("Logic", "WorldMap").RegionById
	for _, expedition in world.shared("Config", "Missions").Expeditions do
		local reward = expedition.reward
		expect(Regions[expedition.region], expedition.name)
		expect(not reward.item or Equipment.ById[reward.item], expedition.name .. " item")
		expect(not reward.cosmetic or Cosmetics.ById[reward.cosmetic], expedition.name .. " cosmetic")
		expect(not reward.region or Regions[reward.region], expedition.name .. " region")
	end
	for _, achievement in world.shared("Config", "Achievements") do
		expect(not achievement.cosmetic or Cosmetics.ById[achievement.cosmetic], achievement.name)
	end
	for _, item in Equipment.List do
		for _, track in item.upgrades do
			expect(Upgrades.Tracks[track] and item.stats[Upgrades.Tracks[track].stat], item.name .. " track " .. track)
		end
	end
	local Monetization = world.shared("Config", "Monetization")
	local Shop = world.shared("Logic", "Shop")
	local passes = {}
	for _, pass in Monetization.Passes do
		passes[pass.key] = true
	end
	for _, cosmetic in Cosmetics.List do
		expect(not cosmetic.source.pass or passes[cosmetic.source.pass], cosmetic.name .. " pass")
	end
	-- Everything on sale has a slot in Studio and an entry, with its icon, in the publishing kit.
	local slots = Harness.kit.slots
	local kit = {}
	for _, entry in Harness.kit.shop do
		kit[entry.key] = entry
	end
	local names, count = {}, 0
	for _, list in { Monetization.Passes, Monetization.Products } do
		for _, entry in list do
			local name = Shop.normalize(entry.name)
			expect(not names[name], "Two items are called " .. entry.name)
			names[name] = true
			expect(slots[entry.key], entry.key .. " is missing from ShopIds.model.json")
			local listed = kit[entry.key]
			expect(listed and listed.name == entry.name and listed.robux == entry.robux and listed.desc == entry.desc, entry.key .. " differs in publish/shop.json; run tools/publish/catalog.luau")
			expect(Harness.kit.icons[entry.key .. ".png"], entry.key .. " has no icon")
			count += 1
		end
	end
	for _ in slots do
		count -= 1
	end
	equal(count, 0, "slots without an item")
end)

test("regions can be entered with equipment sold before them", function()
	local world = Harness.new()
	local Stats = world.shared("Logic", "Stats")
	local Equipment = world.shared("Config", "Equipment")
	local Upgrades = world.shared("Config", "Upgrades")
	for _, region in world.shared("Config", "Regions") do
		-- Best suit stocked at any shallower station, with its depth upgrades.
		local best = 0
		for _, item in Equipment.List do
			if item.category == "suit" and item.station < math.max(region.order, 2) then
				best = math.max(best, Stats.applyTrack("depth", item.stats.depth, Upgrades.Tracks.depth.levels))
			end
		end
		expect(best >= region.floor, region.name .. " floor is " .. region.floor .. " m but the best available suit reaches " .. math.floor(best))
	end
end)

test("ocean floor matches the design", function()
	local world = Harness.new()
	local WorldMap = world.shared("Logic", "WorldMap")
	for _, region in world.shared("Config", "Regions") do
		equal(WorldMap.floorDepth(region.x, region.z), region.floor, region.name .. " station pad")
		equal(WorldMap.columnRegion(region.x, region.z).id, region.id, "column region")
		local station, dry = WorldMap.stationAt(WorldMap.stationPosition(region.id) + V3.new(0, 4, 0))
		equal(station, region.id, "station lookup")
		expect(dry, region.name .. " dome is not dry")
		expect(region.x ^ 2 + region.z ^ 2 < (WorldMap.Radius - 500) ^ 2, region.name .. " is too close to the edge")
	end
	for _, list in { world.shared("Config", "Landmarks").List, world.shared("Config", "Relics").List } do
		for _, entry in list do
			local region = WorldMap.RegionById[entry.region]
			equal(WorldMap.columnRegion(region.x + entry.x, region.z + entry.z).id, entry.region, entry.name .. " region")
			expect(entry.x ^ 2 + entry.z ^ 2 > 110 ^ 2, entry.name .. " overlaps the station")
		end
	end
end)

print("Boot and saving")

test("server boots with full terrain", function()
	local world = boot({ terrain = true })
	expect(world.terrainChunks > 1200, "only " .. world.terrainChunks .. " chunks")
	equal(world.workspace:GetAttribute("TerrainProgress"), 1, "progress")
end)

test("new player starts on dry land at the harbour with starter gear", function()
	local _, player, profile = joined()
	equal(player:GetAttribute("Station"), "harbour")
	expect(player.Character.HumanoidRootPart.Position.Y > 8, "below the plaza")
	equal(player:GetAttribute("Dry"), true)
	equal(profile.credits, 250)
	equal(profile.equipped.scanner, "scanner_basic")
	expect(player.Character:FindFirstChild("DivingGear"), "no diving gear")
	expect(#profile.contracts.offers == 5, "no contract offers")
end)

test("progress survives rejoining", function()
	local world, player, profile = joined()
	world.service("CurrencyService").add(player, 777)
	profile.cells["1_1"] = true
	world.leave(player)
	world.advance(2)
	equal(world.store.player_1.lock, nil, "lock after leaving")
	local again = world.join(1)
	world.advance(3)
	local loaded = world.service("DataService").get(again)
	equal(loaded.credits, 1027)
	equal(loaded.cells["1_1"], true)
end)

test("a second server cannot load a locked profile", function()
	local first, player = joined({ jobId = "A" })
	first.service("CurrencyService").add(player, 100)
	-- Yielding calls run on the virtual scheduler, never on the test's own thread.
	Harness.task.spawn(first.service("DataService").saveNow, player)
	first.advance(1)
	local second = boot({ jobId = "B", store = first.store })
	local clone = second.join(1)
	second.advance(3)
	equal(second.service("DataService").get(clone), nil, "profile on second server")
	second.advance(60)
	expect(clone.kicked, "player was not asked to rejoin")
	equal(first.store.player_1.lock.server, "A", "lock owner")
	equal(first.store.player_1.data.credits, 350, "saved credits")
end)

test("a waiting server takes over once the lock is released", function()
	local first, player = joined({ jobId = "A" })
	local second = boot({ jobId = "B", store = first.store })
	local clone = second.join(1)
	second.advance(1)
	first.service("CurrencyService").add(player, 50)
	first.leave(player)
	first.advance(10)
	local profile = second.service("DataService").get(clone)
	expect(profile, "second server never loaded")
	equal(profile.credits, 300)
end)

test("stale locks from crashed servers expire", function()
	local store = { player_1 = { data = { credits = 900 }, lock = { server = "dead", time = 1_750_000_000 - 5000 } } }
	local _, _, profile = joined({ jobId = "B", store = store })
	equal(profile.credits, 900)
	equal(profile.equipped.suit, "suit_basic", "missing keys filled in")
end)

test("a failed load never overwrites the save", function()
	local world = boot({ jobId = "A", store = { player_1 = { data = { credits = 5000 } } } })
	world.storeFailures = 1000
	local player = world.join(1)
	world.advance(40)
	expect(player.kicked, "player kept playing without a save")
	equal(world.store.player_1.data.credits, 5000)
end)

test("shutdown saves everyone", function()
	local world, player = joined()
	world.service("CurrencyService").add(player, 12)
	Harness.task.spawn(world.onClose)
	world.advance(5)
	equal(world.store.player_1.data.credits, 262)
	equal(world.store.player_1.lock, nil)
end)

test("Studio without DataStore access still plays", function()
	local world = Harness.new({ studio = true })
	world.storeFailures = 0
	rawset(world.services.DataStoreService, "GetDataStore", function()
		error("You must publish this place to the web to access DataStore.")
	end)
	world.shared("Logic", "WorldMap").Radius = 1
	world.start()
	world.advance(0.5)
	local player = world.join(5)
	world.advance(3)
	expect(world.service("DataService").get(player), "no profile")
end)

print("Discovery")

test("first scan pays a discovery bonus, repeats still earn data", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local before = profile.credits
	local creature, species = place(world, player, "sunspot_damsel")
	scan(world, player, creature)
	local entry = profile.species.sunspot_damsel
	expect(entry and entry.scans == 1, "scan not recorded")
	expect(profile.credits >= before + species.discoveryValue, "no discovery payout")
	expect(profile.cargo["scan:sunspot_damsel"].n == 1, "no research data")
	expect(profile.xp > 0, "no xp")
	local after = profile.credits
	local second = place(world, player, "sunspot_damsel")
	scan(world, player, second)
	equal(profile.species.sunspot_damsel.scans, 2)
	expect(profile.credits - after < species.discoveryValue, "repeat paid the discovery bonus")
	equal(profile.cargo["scan:sunspot_damsel"].n, 2)
	equal(profile.stats.species, 1)
end)

test("prismatic variants reach the client and pay extra", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local creatures = world.service("CreatureService")
	local species = world.shared("Config", "Species").ById.sunspot_damsel
	scan(world, player, (place(world, player, "sunspot_damsel")))
	local before = profile.credits
	local creature = creatures.spawn("sunspot_damsel", player.Character.HumanoidRootPart.Position + V3.new(0, 0, -10), true)
	world.advance(1.1)
	world.teleport(player, creatures.position(creature) + V3.new(0, 1, 10))
	scan(world, player, creature)
	equal(profile.species.sunspot_damsel.variant, true)
	equal(profile.stats.variants, 1)
	expect(profile.credits >= before + species.discoveryValue * 2, "no variant bonus")
end)

test("mastery and region surveys pay once", function()
	local world, player, profile = joined()
	local bus = world.service("Bus")
	local species = world.shared("Config", "Species")
	local first = species.ByRegion.coral[1]
	local function entry(scans)
		return { scans = scans, photos = 0, samples = 0, sold = 0, best = 0.5, bestPhoto = 0, first = 1 }
	end
	local info = { id = first.id, region = "coral", rarity = first.rarity, quality = 0.5, time = "any" }
	profile.species[first.id] = entry(11)
	bus.fire("scan", player, info, 1)
	equal(profile.stats.mastered, 0)
	profile.species[first.id].scans = 12
	bus.fire("scan", player, info, 1)
	bus.fire("scan", player, info, 1)
	equal(profile.stats.mastered, 1)
	for index = 2, 10 do
		profile.species[species.ByRegion.coral[index].id] = entry(1)
	end
	local before = profile.credits
	bus.fire("discover", player, info)
	equal(profile.surveys.coral, 1)
	expect(profile.credits >= before + 150, "survey did not pay")
	local after = profile.credits
	bus.fire("discover", player, info)
	equal(profile.credits, after, "survey paid twice")
end)

test("the daily grant pays once a day, never on the first visit", function()
	local world, player, profile = joined()
	equal(profile.credits, 250)
	equal(profile.daily.streak, 1)
	local function rejoin()
		world.leave(player)
		world.advance(2)
		player = world.join(1)
		world.advance(3)
		profile = world.service("DataService").get(player)
	end
	rejoin()
	equal(profile.credits, 250, "same day")
	profile.daily.day -= 1
	rejoin()
	equal(profile.daily.streak, 2)
	equal(profile.credits, 250 + 144)
	profile.daily.day -= 3
	rejoin()
	equal(profile.daily.streak, 1, "a missed day resets the streak")
	equal(profile.credits, 250 + 144 + 120)
end)

test("the same individual cannot be farmed", function()
	local world, player = joined()
	openWater(world, player, 150, -50, 150)
	local creature = place(world, player, "sunspot_damsel")
	scan(world, player, creature)
	local ok = world.call(player, "StartScan", creature.id)
	equal(ok, false)
end)

test("scans are refused or fail out of range", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local creature = place(world, player, "sunspot_damsel")
	world.teleport(player, V3.new(150, -50, 320))
	equal(world.call(player, "StartScan", creature.id), false)
	world.teleport(player, world.service("CreatureService").position(creature) + V3.new(0, 1, 8))
	expect(world.call(player, "StartScan", creature.id))
	world.teleport(player, V3.new(150, -50, 320))
	world.advance(4)
	equal(profile.species.sunspot_damsel, nil, "species after moving away")
	equal(player:GetAttribute("ScanTarget"), nil)
end)

test("a scan takes real time", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local creature = place(world, player, "sunspot_damsel")
	world.call(player, "StartScan", creature.id)
	world.advance(0.6)
	equal(profile.species.sunspot_damsel, nil)
end)

test("hidden species need the right equipment", function()
	local world, player, profile = joined()
	profile.regions.expanse, profile.regions.forest, profile.regions.caverns = true, true, true
	profile.owned.suit_experimental, profile.equipped.suit = true, "suit_experimental"
	openWater(world, player, -350, -600, 1750)
	local creature = place(world, player, "living_geode")
	equal(world.call(player, "StartScan", creature.id), false, "basic scanner")
	profile.owned.scanner_experimental, profile.equipped.scanner = true, "scanner_experimental"
	equal(world.call(player, "StartScan", creature.id), true, "experimental scanner")
end)

test("photographs are rated by the server", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local creature = place(world, player, "zebra_reef_shark", 12)
	local position = world.service("CreatureService").position(creature)
	local from = player.Character.HumanoidRootPart.Position
	world.call(player, "Focus", true)
	world.advance(2)
	position = world.service("CreatureService").position(creature)
	world.teleport(player, position + V3.new(0, 1, 12))
	from = player.Character.HumanoidRootPart.Position
	local ok, result = world.call(player, "TakePhoto", CF.lookAt(from, position), 60)
	expect(ok, tostring(result))
	expect(result.quality > 0.2 and result.quality <= 1, "quality " .. result.quality)
	equal(result.first, true)
	expect(profile.cargo["photo:zebra_reef_shark"] or result.species ~= "zebra_reef_shark", "photo not stored")
	world.advance(1)
	-- Pointing away from everything
	local miss = world.call(player, "TakePhoto", CF.lookAt(from, from + V3.new(0, 1000, 1)), 14)
	equal(miss, false, "photo of nothing")
	world.advance(1)
	-- Claiming to be somewhere else
	equal(world.call(player, "TakePhoto", CF.lookAt(position + V3.new(0, 200, 0), position), 60), false, "remote camera")
end)

test("samples need a kit, a scan and space, and only one per animal", function()
	local world, player, profile = joined()
	openWater(world, player, 150, -50, 150)
	local creature = place(world, player, "sunspot_damsel", 6)
	equal(world.call(player, "CollectSample", creature.id), false, "no kit")
	profile.owned.tool_kit, profile.equipped.tools[1] = true, "tool_kit"
	equal(world.call(player, "CollectSample", creature.id), false, "not scanned")
	scan(world, player, creature)
	expect(world.call(player, "CollectSample", creature.id))
	equal(world.call(player, "CollectSample", creature.id), false, "sampled twice")
	equal(world.shared("Logic", "Stats").load(profile), 1)
	local other = place(world, player, "sunspot_damsel", 6)
	profile.cargo["mineral:calcite"] = { kind = "mineral", id = "calcite", n = 29, q = 29, lock = false }
	equal(world.call(player, "CollectSample", other.id), false, "over capacity")
end)

test("creatures populate the water around players", function()
	local world, player = joined()
	openWater(world, player, 200, -55, 160)
	world.advance(10)
	local count = 0
	for _, creature in world.service("CreatureService").all() do
		local position = world.service("CreatureService").position(creature)
		expect(position.Y < 0, "creature above the surface")
		expect(-position.Y <= world.shared("Logic", "WorldMap").floorDepth(position.X, position.Z) + 0.1, "creature under the seabed")
		count += 1
	end
	expect(count >= 15, "only " .. count .. " creatures")
end)

test("registering enough species unlocks the next region for free", function()
	local world, player, profile = joined()
	local discovery = world.service("DiscoveryService")
	local list = world.shared("Config", "Species").ByRegion.coral
	for index = 1, world.shared("Logic", "WorldMap").RegionById.expanse.calibration.species do
		equal(profile.regions.expanse, nil, "unlocked too early")
		discovery.completeScan(player, profile, list[index], 0.6)
	end
	equal(profile.regions.expanse, true)
end)

print("Economy")

test("selling pays exactly what the terminal shows", function()
	local world, player, profile = joined()
	world.service("InventoryService").addCargo(player, "scan", "jade_turtle", 0.7, 5)
	local Valuation = world.shared("Logic", "Valuation")
	profile.species.jade_turtle = { scans = 5, photos = 0, samples = 0, sold = 0, best = 0.7, bestPhoto = 0, first = 1 }
	local expected = Valuation.stack(profile.cargo["scan:jade_turtle"], 2, 0, Valuation.placeMultiplier(1))
	local before = profile.credits
	local ok, result = world.call(player, "SellStack", "scan:jade_turtle", 2)
	expect(ok, tostring(result))
	equal(result.credits, expected)
	equal(profile.credits, before + expected)
	equal(profile.cargo["scan:jade_turtle"].n, 3)
	equal(profile.species.jade_turtle.sold, 2)
end)

test("impossible sales are refused", function()
	local world, player, profile = joined()
	world.service("InventoryService").addCargo(player, "scan", "jade_turtle", 0.7, 5)
	local before = profile.credits
	for _, count in { 6, 0, -5, 1.5, 0 / 0, math.huge } do
		equal(world.call(player, "SellStack", "scan:jade_turtle", count), false, "count " .. tostring(count))
	end
	equal(world.call(player, "SellStack", "scan:nothing", 1), false)
	equal(world.call(player, "SellStack", 5, "x"), false)
	equal(profile.credits, before)
	equal(profile.cargo["scan:jade_turtle"].n, 5)
	openWater(world, player, 200, -50, 200)
	equal(world.call(player, "SellStack", "scan:jade_turtle", 1), false, "selling away from a station")
end)

test("sell all keeps favourites", function()
	local world, player, profile = joined()
	local inventory = world.service("InventoryService")
	inventory.addCargo(player, "scan", "jade_turtle", 0.7, 5)
	inventory.addCargo(player, "photo", "jade_turtle", 0.7, 1)
	expect(world.call(player, "SetFavourite", "photo:jade_turtle", true))
	local ok, result = world.call(player, "SellAll", nil)
	expect(ok)
	equal(result.count, 5)
	equal(profile.cargo["photo:jade_turtle"].n, 1)
	equal(profile.cargo["scan:jade_turtle"], nil)
end)

test("splitting or batching a sale makes no difference", function()
	local world = Harness.new()
	local Valuation = world.shared("Logic", "Valuation")
	local stack = { kind = "scan", id = "colossal_squid", n = 40, q = 32 }
	local whole = Valuation.stack(stack, 40, 0, 1)
	local parts = 0
	for index = 0, 39 do
		parts += Valuation.stack({ kind = "scan", id = "colossal_squid", n = 1, q = 0.8 }, 1, index, 1)
	end
	expect(math.abs(whole - parts) <= 40, whole .. " vs " .. parts)
end)

test("purchases check price, rank, station and ownership", function()
	local world, player, profile = joined()
	equal(world.call(player, "BuyEquipment", "scanner_advanced"), false, "too poor")
	equal(profile.credits, 250)
	world.service("CurrencyService").add(player, 5_000_000)
	expect(world.call(player, "BuyEquipment", "scanner_advanced"))
	equal(profile.credits, 5_000_250 - 1400)
	equal(profile.equipped.scanner, "scanner_advanced", "auto-equip")
	equal(world.call(player, "BuyEquipment", "scanner_advanced"), false, "twice")
	equal(world.call(player, "BuyEquipment", "scanner_pro"), false, "rank")
	profile.xp = 3000
	equal(world.call(player, "BuyEquipment", "scanner_pro"), false, "station tier")
	equal(world.call(player, "BuyEquipment", "not_an_item"), false)
	equal(profile.credits, 5_000_250 - 1400)
end)

test("upgrades raise real statistics and stop at the cap", function()
	local world, player, profile = joined()
	world.service("CurrencyService").add(player, 5_000_000)
	local Stats = world.shared("Logic", "Stats")
	local base = Stats.item(profile, "suit_basic").depth
	for _ = 1, 6 do
		expect(world.call(player, "BuyUpgrade", "suit_basic", "depth"))
	end
	equal(world.call(player, "BuyUpgrade", "suit_basic", "depth"), false, "past the cap")
	expect(math.abs(Stats.item(profile, "suit_basic").depth - base * 1.42) < 0.01)
	equal(world.call(player, "BuyUpgrade", "suit_basic", "zoom"), false, "wrong track")
	equal(world.call(player, "BuyUpgrade", "suit_deep", "depth"), false, "unowned")
end)

test("equip requests cannot use unowned or mismatched items", function()
	local world, player, profile = joined()
	equal(world.call(player, "Equip", "suit_experimental"), false)
	equal(world.call(player, "EquipTool", "tool_drone", 1), false)
	equal(world.call(player, "EquipTool", "scanner_basic", 1), false)
	equal(world.call(player, "EquipTool", "", 9), false)
	equal(world.call(player, "EquipCosmetic", "title", "title_everything"), false)
	equal(world.call(player, "EquipCosmetic", "subSkin", "emote_wave"), false)
	equal(profile.equipped.suit, "suit_basic")
end)

test("loadouts save, apply and respect the pass", function()
	local world, player, profile = joined()
	profile.owned.tool_kit = true
	expect(world.call(player, "EquipTool", "tool_kit", 2))
	expect(world.call(player, "SaveLoadout", 1, "Sampling"))
	expect(world.call(player, "EquipTool", "", 2))
	expect(world.call(player, "ApplyLoadout", 1))
	equal(profile.equipped.tools[2], "tool_kit")
	equal(world.call(player, "SaveLoadout", 3, "Locked"), false)
	profile.passes.loadouts = true
	equal(world.call(player, "SaveLoadout", 3, "Open"), true)
end)

test("requests are rate limited", function()
	local world, player = joined()
	local remote = world.services.ReplicatedStorage.Abyssal.AbyssalRemotes.Focus
	local refused = 0
	for _ = 1, 200 do
		if not remote.OnServerInvoke(player, true) then
			refused += 1
		end
	end
	expect(refused > 150, "only " .. refused .. " refused")
end)

test("handlers never error on hostile arguments", function()
	local world, player, profile = joined()
	local Net = world.shared("Net")
	local hostile = { 0 / 0, math.huge, -1, 1e300, "", string.rep("x", 5000), "coral", {}, true, V3.new(), CF.new(0 / 0, 0, 0) }
	local before = profile.credits
	for name in Net.Requests do
		if name ~= "GetState" then
			for _, a in hostile do
				world.call(player, name, a, a, a)
				world.call(player, name, a, 1)
				world.advance(0.2)
			end
		end
	end
	expect(profile.credits <= before, "hostile calls produced Credits")
	for _, warning in Harness.warnings do
		error("Handler raised: " .. warning)
	end
end)

print("World")

test("oxygen drains outside, refills inside, and running out hurts", function()
	local world, player, profile = joined()
	openWater(world, player, 200, -50, 200)
	world.advance(10)
	local oxygen = player:GetAttribute("Oxygen")
	expect(oxygen < 125 and oxygen > 100, "oxygen " .. oxygen)
	world.advance(140)
	expect(player:GetAttribute("Oxygen") == 0 or profile.stats.rescues > 0, "oxygen never ran out")
	world.advance(20)
	expect(profile.stats.rescues >= 1, "no rescue")
	equal(player:GetAttribute("Station"), "harbour", "respawn station")
end)

test("going too deep hurts, and uncalibrated regions are capped", function()
	local world, player = joined()
	openWater(world, player, 1250, -300, 500)
	world.advance(1)
	equal(player:GetAttribute("Region"), "expanse")
	equal(player:GetAttribute("DepthLimit"), 110)
	expect(player.Character.Humanoid.Health < 100, "no pressure damage")
end)

test("teleporting clients are pulled back", function()
	local world, player = joined()
	openWater(world, player, 200, -50, 200)
	world.advance(5)
	local root = player.Character.HumanoidRootPart
	for _ = 1, 6 do
		root.CFrame = root.CFrame + V3.new(300, 0, 0)
		world.advance(0.5)
	end
	expect(root.Position.X < 1300, "player kept " .. root.Position.X)
end)

test("landmarks and map cells reward exploration once", function()
	local world, player, profile = joined()
	local map = world.shared("Logic", "WorldMap")
	openWater(world, player, 190, -map.floorDepth(190, 120) + 20, 120)
	world.advance(1)
	expect(profile.landmarks.old_anchor, "anchor not found")
	local found = profile.stats.landmarks
	world.advance(5)
	equal(profile.stats.landmarks, found)
	expect(profile.stats.cells >= 1)
end)

test("minerals respect capacity and the precious rule", function()
	local world, player, profile = joined()
	world.advance(1)
	local service = world.service("WorldService")
	local Minerals = world.shared("Config", "Minerals")
	local plain, precious
	for model, deposit in service.Deposits do
		if Minerals.ById[deposit.id].precious then
			precious = precious or model
		else
			plain = plain or model
		end
	end
	precious.PrimaryPart.ProximityPrompt.Triggered:fire(player)
	expect(service.Deposits[precious], "precious mineral taken without scanner")
	plain.PrimaryPart.ProximityPrompt.Triggered:fire(player)
	equal(service.Deposits[plain], nil)
	expect(profile.stats.minerals >= 1)
end)

test("submarines: buy, launch, board, drain, leave", function()
	local world, player, profile = joined()
	equal(world.call(player, "SpawnSubmarine", "sub_starter"), false, "unowned")
	world.service("CurrencyService").add(player, 10000)
	expect(world.call(player, "BuySubmarine", "sub_starter"))
	expect(world.call(player, "SpawnSubmarine", "sub_starter"))
	local service = world.service("SubmarineService")
	local craft = service.crafts()[player]
	expect(craft, "no craft")
	craft.root.ProximityPrompt.Triggered:fire(player)
	world.advance(1)
	local current, driving = service.current(player)
	equal(current, craft)
	equal(driving, true)
	craft.model:PivotTo(CF.new(300, -60, 300))
	world.teleport(player, V3.new(300, -60, 300))
	craft.root.AssemblyLinearVelocity = V3.new(0, 0, 40)
	world.advance(20)
	expect(craft.model:GetAttribute("Battery") < 0.97, "battery did not drain")
	equal(player:GetAttribute("Oxygen"), player:GetAttribute("OxygenMax"), "oxygen aboard")
	expect(world.call(player, "LeaveSubmarine"))
	equal(service.current(player), nil)
	expect(world.call(player, "StoreSubmarine"))
	equal(service.crafts()[player], nil)
end)

test("tools: sonar, tripod, drone and portable station", function()
	local world, player, profile = joined()
	openWater(world, player, 200, -55, 160)
	world.advance(4)
	equal(world.call(player, "UseTool", "tool_sonar"), false, "unowned")
	for index, tool in { "tool_sonar", "tool_drone", "tool_station" } do
		profile.owned[tool] = true
		profile.equipped.tools[index] = tool
	end
	expect(world.call(player, "UseTool", "tool_sonar"))
	equal(world.call(player, "UseTool", "tool_sonar"), false, "cooldown")
	local contacts = world.sent[#world.sent]
	for _, message in world.sent do
		if message.name == "Contacts" then
			contacts = message
		end
	end
	expect(#contacts.args[2] > 5, "sonar found nothing")
	expect(world.call(player, "UseTool", "tool_station"))
	world.service("InventoryService").addCargo(player, "scan", "jade_turtle", 0.7, 1)
	expect(world.call(player, "SellAll", nil), "portable sale")
	expect(world.call(player, "UseTool", "tool_drone"))
	world.advance(50)
	profile.equipped.tools[1], profile.owned.tool_tripod = "tool_tripod", true
	expect(world.call(player, "UseTool", "tool_tripod"))
	expect(world.service("ToolService").tripodBonus(player.Character.HumanoidRootPart.Position) > 0)
end)

test("transit only reaches visited stations", function()
	local world, player, profile = joined()
	equal(world.call(player, "Travel", "expanse"), false)
	profile.regions.expanse, profile.stations.expanse = true, true
	expect(world.call(player, "Travel", "expanse"))
	world.advance(1)
	equal(player:GetAttribute("Station"), "expanse")
end)

print("Missions")

test("contracts progress from real events and pay once", function()
	local world, player, profile = joined()
	profile.contracts.offers[1] = { title = "Test", text = "Scan 2", event = "scan", need = 2, have = 0, region = "coral", credits = 500, xp = 10 }
	expect(world.call(player, "AcceptContract", 1))
	local discovery = world.service("DiscoveryService")
	local Species = world.shared("Config", "Species")
	discovery.completeScan(player, profile, Species.ById.silver_runner, 0.5)
	equal(profile.contracts.active[1].have, 0, "wrong region counted")
	discovery.completeScan(player, profile, Species.ById.dusty_goby, 0.5)
	local before = profile.credits
	discovery.completeScan(player, profile, Species.ById.dusty_goby, 0.5)
	equal(#profile.contracts.active, 0)
	equal(profile.stats.contracts, 1)
	expect(profile.credits >= before + 500)
end)

test("expeditions run through every stage and give equipment", function()
	local world, player, profile = joined()
	equal(profile.expedition.id, "first_light", "new divers start on the tutorial")
	equal(world.call(player, "StartExpedition", "reef_census"), false, "two at once")
	equal(world.call(player, "StartExpedition", "last_descent"), false, "rank")
	local bus = world.service("Bus")
	for _ = 1, 3 do
		bus.fire("scan", player, { region = "coral", rarity = 1, quality = 0.5, time = "any" })
	end
	for _ = 1, 2 do
		bus.fire("photo", player, { region = "coral", rarity = 1, quality = 0.5, time = "any" })
	end
	equal(profile.expedition.stage, 3)
	bus.fire("sell", player, { value = 10 })
	equal(profile.expeditionsDone.first_light, 1)
	equal(profile.owned.tool_kit, true)
end)

test("expedition stages credit discoveries already made", function()
	local world, player, profile = joined()
	local list = world.shared("Config", "Species").ByRegion.coral
	for index = 1, 12 do
		profile.species[list[index].id] = { scans = 1, photos = 0, samples = 0, sold = 0, best = 0.5, bestPhoto = 0, first = 1 }
	end
	expect(world.call(player, "AbandonExpedition"))
	expect(world.call(player, "StartExpedition", "reef_census"))
	equal(profile.expedition.stage, 2)
end)

test("ranks and achievements pay out", function()
	local world, player, profile = joined()
	local before = profile.credits
	world.service("ProgressService").addXp(player, world.shared("Config", "Ranks")[2].xp)
	equal(world.shared("Logic", "Stats").rank(profile.xp), 2)
	equal(profile.credits, before + 300)
	world.service("ProgressService").stat(player, "species", 30, "set")
	expect(profile.achievements.species_30 and profile.cosmetics.owned.title_naturalist)
end)

print("Robux")

local function monetized(options)
	local world = Harness.new(options or {})
	local Monetization = world.shared("Config", "Monetization")
	local holder = world.shared("Logic", "Shop").holder()
	if not (options and options.products) then
		for index, pack in Monetization.Credits do
			holder:SetAttribute(pack.key, 100 + index)
		end
		holder:SetAttribute("skin_sub_orca", 301)
		holder:SetAttribute("tip_large", 401)
	end
	for index, pass in Monetization.Passes do
		holder:SetAttribute(pass.key, 200 + index)
	end
	world.shared("Logic", "WorldMap").Radius = 1
	world.start()
	world.advance(0.5)
	local player = world.join(1)
	world.advance(3)
	return world, player, world.service("DataService").get(player)
end
local function receipt(world, id, product, spent)
	local decision
	Harness.task.spawn(function()
		decision = world.services.MarketplaceService.ProcessReceipt({ PlayerId = 1, ProductId = product, PurchaseId = id, CurrencySpent = spent })
	end)
	world.advance(20)
	return decision
end
local Decision = roblox.Enum.ProductPurchaseDecision

test("a receipt grants once, even when Roblox retries it", function()
	local world, _, profile = monetized()
	equal(receipt(world, "r1", 102), Decision.PurchaseGranted)
	equal(profile.credits, 2750)
	equal(world.store.player_1.data.credits, 2750, "saved before being acknowledged")
	equal(receipt(world, "r1", 102), Decision.PurchaseGranted)
	equal(profile.credits, 2750, "after retry")
	equal(profile.stats.earned, 0, "bought Credits counted as earned")
end)

test("a receipt is not acknowledged until the save succeeds", function()
	local world, _, profile = monetized()
	world.storeFailures = 4
	equal(receipt(world, "r2", 101), Decision.NotProcessedYet)
	equal(receipt(world, "r2", 101), Decision.PurchaseGranted)
	equal(profile.credits, 750, "granted exactly once")
end)

test("receipts survive rejoining", function()
	local world, player = monetized()
	receipt(world, "r3", 101)
	world.leave(player)
	world.advance(2)
	equal(receipt(world, "r3", 101), Decision.NotProcessedYet, "player absent")
	local again = world.join(1)
	world.advance(3)
	equal(receipt(world, "r3", 101), Decision.PurchaseGranted)
	equal(world.service("DataService").get(again).credits, 750)
end)

test("cosmetic products unlock, and duplicates are compensated", function()
	local world, player, profile = monetized()
	equal(receipt(world, "c1", 301), Decision.PurchaseGranted)
	equal(profile.cosmetics.owned.skin_sub_orca, true)
	equal(world.call(player, "PromptProduct", "skin_sub_orca"), false, "prompt when owned")
	receipt(world, "c2", 301)
	equal(profile.credits, 250 + 7500)
end)

test("receipt products are found by name", function()
	local world, player, profile = monetized({ products = {
		{ { Name = "2500 credits", ProductId = 9001 }, { Name = "Unrelated", ProductId = 9002 }, { Name = "Broken" } },
		{ { Name = "ORCA Submarine Skin", ProductId = 9003 } },
	} })
	local Shop = world.shared("Logic", "Shop")
	equal(Shop.id("credits_2500"), 9001)
	equal(Shop.id("skin_sub_orca"), 9003, "second page")
	equal(Shop.id("credits_500"), 0)
	equal(world.call(player, "PromptProduct", "credits_500"), false, "not on sale")
	equal(world.call(player, "PromptProduct", "vip"), false, "a pass is not a product")
	equal(world.call(player, "PromptProduct", "credits_2500"), true)
	equal(world.prompts[1].id, 9001)
	equal(receipt(world, "n1", 9001), Decision.PurchaseGranted)
	equal(profile.credits, 2750)
	equal(receipt(world, "n2", 9002), Decision.NotProcessedYet, "unrelated product")
	equal(profile.credits, 2750)
	-- A product created while this server is running.
	table.insert(world.products, { { Name = "500 Credits", ProductId = 9004 } })
	equal(receipt(world, "n3", 9004), Decision.PurchaseGranted)
	equal(profile.credits, 3250)
end)

test("a receipt waits when Roblox cannot list the products", function()
	local world, _, profile = monetized({ products = {} })
	world.products = { { { Name = "500 Credits", ProductId = 9004 } } }
	world.productsOffline = true
	equal(receipt(world, "o1", 9004), Decision.NotProcessedYet)
	equal(profile.credits, 250)
	world.productsOffline = false
	equal(receipt(world, "o1", 9004), Decision.PurchaseGranted)
	equal(profile.credits, 750)
end)

test("tips give thanks and nothing else", function()
	local world, _, profile = monetized()
	equal(receipt(world, "t1", 401, 360), Decision.PurchaseGranted)
	equal(receipt(world, "t1", 401, 360), Decision.PurchaseGranted)
	equal(profile.tips.count, 1)
	equal(profile.tips.robux, 360, "what was really paid")
	equal(profile.cosmetics.owned.title_patron, true)
	equal(profile.cosmetics.equipped.title, "title_patron")
	equal(profile.credits, 250, "tips must not give Credits")
	profile.cosmetics.equipped.title = "title_naturalist"
	receipt(world, "t2", 401)
	equal(profile.tips.count, 2)
	equal(profile.cosmetics.equipped.title, "title_naturalist", "a chosen title was replaced")
end)

test("test purchases exist only in Studio", function()
	for _, studio in { true, false } do
		local world, player, profile = monetized({ studio = studio })
		local service = world.service("MonetizationService")
		Harness.task.spawn(service.simulate, player, "credits_500")
		Harness.task.spawn(service.simulate, player, "vip")
		world.advance(20)
		equal(profile.credits, if studio then 750 else 250)
		equal(profile.passes.vip == true, studio)
	end
end)

test("passes come from Roblox, not the client or the save", function()
	local world, player, profile = monetized({ store = { player_1 = { data = { passes = { vip = true }, cosmetics = { owned = {}, equipped = { title = "title_vip" } } } } } })
	equal(profile.passes.vip, nil, "revoked pass")
	equal(profile.cosmetics.equipped.title, nil, "revoked cosmetic")
	equal(world.shared("Logic", "Stats").capacity(profile), 30)
	world.services.MarketplaceService.PromptGamePassPurchaseFinished:fire(player, 202, true)
	equal(profile.passes.storage, true)
	equal(world.shared("Logic", "Stats").capacity(profile), 105)
end)

print("Client")
-- Client ---------------------------------------------------------------------------------------

local MENUS = { "Shop", "Sell", "Database", "Inventory", "Submarines", "Upgrades", "Missions", "Map", "Profile", "Wardrobe", "Robux", "TipJar", "Team" }

local function texts(root)
	local list = {}
	for _, object in root:GetDescendants() do
		if (object:IsA("TextLabel") or object:IsA("TextButton")) and object.Text ~= "" then
			table.insert(list, object.Text)
		end
	end
	return table.concat(list, "\n")
end
local function button(root, text)
	for _, object in root:GetDescendants() do
		if object:IsA("TextButton") and object.Text:find(text, 1, true) then
			return object
		end
	end
	error("No button: " .. text, 2)
end
-- Clicks every tab and card of the open window once.
local function explore(world, gui)
	local window = gui.AbyssalMenus:FindFirstChild("Window")
	local count = 0
	for _, object in window:GetDescendants() do
		if object:IsA("TextButton") and object.Parent and object:IsDescendantOf(window) and (object.Text == "" or object.Parent:IsA("ScrollingFrame")) then
			object.Activated:fire()
			count += 1
		end
	end
	world.advance(0.1)
	return count
end

test("client starts, shows the HUD and draws the world", function()
	local world, player, profile = joined()
	local gui = world.client(player)
	world.advance(3)
	equal(gui:FindFirstChild("AbyssalLoading"), nil, "loading screen")
	local hud = texts(gui.AbyssalHud)
	for _, wanted in { "Beginner Explorer", "Scanner", "Basic", "Scan 3 creatures", "HAVEN HARBOUR", tostring(profile.credits) } do
		expect(hud:find(wanted, 1, true), "HUD is missing " .. wanted)
	end
	openWater(world, player, 150, -50, 60)
	world.camera.CFrame = CF.new(150, -48, 70)
	world.advance(8)
	expect(#world.workspace.AbyssalDecor:GetChildren() > 20, "no scenery")
	expect(#world.workspace.AbyssalCreatures:GetChildren() > 5, "no creatures")
	equal(player.Character.Humanoid.PlatformStand, true, "swimming")
	world.keys.Space = true
	world.advance(1)
	expect(player.Character.HumanoidRootPart.LinearVelocity.VectorVelocity.Y > 10, "Space should rise")
end)

test("how to play shows every tip with real keys", function()
	local world, player = joined()
	local gui = world.client(player)
	world.press("H")
	world.advance(0.2)
	for _, section in world.shared("Config", "Tips") do
		button(gui.AbyssalMenus, section.name).Activated:fire()
		local shown = texts(gui.AbyssalMenus)
		for _, tip in section.list do
			expect(shown:find(tip[1], 1, true), section.name .. ": " .. tip[1])
		end
		expect(not shown:find("[{}]"), "unfilled key in " .. section.name)
	end
end)

test("every menu opens, and every tab and card works", function()
	local world, player, profile = joined()
	profile.credits = 1e6
	local gui = world.client(player)
	profile.equipped.tools = { "tool_kit", "", "" }
	for _, item in world.shared("Config", "Equipment").List do
		profile.owned[item.id] = true
	end
	for _, sub in world.shared("Config", "Submarines").List do
		profile.subs[sub.id] = true
	end
	profile.upgrades.scanner_basic = { range = 2 }
	profile.cargo["scan:clown_anemonefish"] = nil
	local species = world.shared("Config", "Species").List
	for index = 1, 12 do
		local id = species[index].id
		profile.cargo["scan:" .. id] = { kind = "scan", id = id, n = 2, q = 1.2 }
		profile.cargo["sample:" .. id] = { kind = "sample", id = id, n = 1, q = 0.6 }
		profile.species[id] = { scans = 2, photos = 1, samples = 1, sold = 0, best = 0.6, bestPhoto = 0.5, first = 1 }
	end
	local mineral = world.shared("Config", "Minerals").List[1].id
	profile.cargo["mineral:" .. mineral] = { kind = "mineral", id = mineral, n = 3, q = 3 }
	profile.relics[world.shared("Config", "Relics").List[1].id] = 1
	for _, passes in { false, true } do
		if passes then
			profile.passes.loadouts = true
		end
		for _, name in MENUS do
			world.interface("MenuHost").open(name)
			world.advance(0.1)
			equal(world.interface("MenuHost").current, name)
			expect(explore(world, gui) > 0 or name == "Sell" or name == "Missions" or name == "Profile" or name == "Map" or name == "Team", name .. " has nothing to click")
			expect(#Harness.errors == 0, name .. ": " .. tostring(Harness.errors[1]))
		end
	end
	world.press("M")
	equal(world.interface("MenuHost").current, "Map")
	world.press("M")
	equal(world.interface("MenuHost").current, nil)
end)

test("playing through the client: scan, photograph, sell, buy, upgrade", function()
	local world, player, profile = joined()
	local gui = world.client(player)
	openWater(world, player, 150, -50, 60)
	local creatures = world.service("CreatureService")
	local species = world.shared("Config", "Species").ByRegion.coral[1]
	local creature = creatures.spawn(species.id, V3.new(150, -50, 46))
	local motion = world.shared("Logic", "CreatureMotion")
	local function follow()
		local target = motion.position(creature, creatures.now())
		player.Character:PivotTo(CF.new(target + V3.new(0, 0, 8)))
		world.camera.CFrame = CF.lookAt(target + V3.new(0, 0, 8), target)
	end
	local tracking = world.heartbeat:Connect(follow)
	world.advance(3)
	local scanner = world.controller("Scanner")
	expect(scanner.target, "nothing targeted")
	world.controller("Creatures").entries[creature.id].scanned = false
	for id, entry in world.controller("Creatures").entries do
		entry.scanned = id ~= creature.id
	end
	world.advance(0.3)
	equal(scanner.target.record.id, creature.id)
	world.press("F")
	world.advance(3)
	equal(profile.species[species.id].scans, 1)
	expect(texts(gui.AbyssalPopups):find(species.name, 1, true), "no discovery card, only: " .. texts(gui.AbyssalPopups))
	world.press("Q")
	world.advance(2)
	expect(world.controller("Camera").quality, "nothing in the viewfinder")
	local predicted = world.controller("Camera").quality
	Harness.task.spawn(world.controller("Camera").shoot)
	world.advance(0.5)
	expect(profile.species[species.id].photos == 1, "photograph not taken")
	expect(math.abs(profile.species[species.id].bestPhoto - predicted) < 0.1, "viewfinder reading was wrong")
	world.press("Q")
	tracking.Disconnect()

	world.teleport(player, world.shared("Logic", "WorldMap").stationPosition("coral") + V3.new(0, 3, 0))
	world.advance(2)
	local before = profile.credits
	world.press("K")
	button(gui.AbyssalMenus, "Sell everything").Activated:fire()
	world.advance(1)
	expect(profile.credits > before, "nothing was sold")
	equal(next(profile.cargo), nil, "cargo")
	profile.credits = 5000
	world.service("DataService").mark(player, "credits")
	world.advance(0.5)
	world.interface("MenuHost").open("Shop", "scanner")
	for _, card in gui.AbyssalMenus:GetDescendants() do
		if card:IsA("TextLabel") and card.Text == "Advanced Scanner" and card.Parent:IsA("TextButton") then
			card.Parent.Activated:fire()
			break
		end
	end
	button(gui.AbyssalMenus, "Buy for").Activated:fire()
	world.advance(1)
	equal(profile.owned.scanner_advanced, true)
	button(gui.AbyssalMenus, "Equip").Activated:fire()
	world.advance(1)
	equal(profile.equipped.scanner, "scanner_advanced")
	expect(texts(gui.AbyssalHud):find("Advanced", 1, true), "HUD did not follow")
end)

test("driving a submarine from the client", function()
	local world, player, profile = joined()
	local gui = world.client(player)
	profile.subs.sub_starter = true
	openWater(world, player, 150, -50, 60)
	expect(world.call(player, "SpawnSubmarine", "sub_starter"))
	local craft = world.workspace.Submarines:GetChildren()[1]
	craft.Hull.ProximityPrompt.Triggered:fire(player)
	world.advance(1)
	local movement = world.controller("Movement")
	equal(movement.mode, "drive")
	world.view.globals._G.move = V3.new(0, 0, -1)
	world.advance(2)
	expect(craft.Hull.Drive.VectorVelocity.Magnitude > 10, "throttle does nothing")
	expect(texts(gui.AbyssalHud.Craft):find("Battery", 1, true), "no instruments")
	world.press("X")
	world.advance(1)
	equal(movement.mode, "swim")
end)

test("graphics detail and volume apply and are saved", function()
	local world, player, profile = joined()
	local gui = world.client(player)
	openWater(world, player, 150, -50, 60)
	world.camera.CFrame = CF.new(150, -48, 70)
	equal(world.controller("Settings").choice, 0, "automatic by default")
	world.controller("Settings").set("choice", 3)
	world.advance(10)
	local function parts()
		local count = 0
		for _, item in world.workspace.AbyssalDecor:GetDescendants() do
			count += if item:IsA("BasePart") then 1 else 0
		end
		return count
	end
	local high = parts()
	world.interface("MenuHost").open("Settings")
	button(gui.AbyssalMenus, "Low").Activated:fire()
	world.advance(8)
	expect(parts() < high * 0.4, "low detail should be much lighter")
	button(gui.AbyssalMenus, "Off").Activated:fire()
	world.advance(1)
	equal(profile.settings.detail, 1)
	equal(profile.settings.volume, 0)
	equal(world.controller("Sound").volume, 0)
	equal(world.call(player, "SaveSettings", 9, 1, 1), false, "bad detail")
	equal(world.call(player, "SaveSettings", 2, 0 / 0, 1), false, "bad volume")
	equal(world.call(player, "SaveSettings", 2, 1, 7), false, "bad music volume")
end)

test("audio config, ids and files agree", function()
	local world = Harness.new()
	local Audio, ids = world.shared("Config", "Audio"), world.shared("Config", "AudioIds")
	local count = 0
	for name in ids do
		count += 1
		expect(Audio.Effects[name] or Audio.Loops[name], name .. " is never used")
	end
	for name in Audio.Effects do
		expect(ids[name], name .. " has no file")
		count -= 1
	end
	for name in Audio.Loops do
		expect(ids[name], name .. " has no file")
		count -= 1
	end
	equal(count, 0)
	for _, region in world.shared("Config", "Regions") do
		expect(Audio.Loops["music_" .. region.id], region.name .. " has no music")
		for _, call in Audio.Calls[region.id] do
			expect(Audio.Effects[call], call)
		end
	end
end)

test("music follows the diver from place to place", function()
	local world, player, profile = joined()
	world.client(player)
	local sound, scape = world.controller("Sound"), world.controller("Soundscape")
	for name in sound.ids do
		sound.ids[name] = 1
	end
	world.advance(1)
	local function playing()
		local list = {}
		for _, item in world.services.SoundService:GetChildren() do
			if item:IsA("Sound") and item.Playing and item.Name:find("music_") then
				table.insert(list, (item.Name:gsub("Abyssal_music_", "")))
			end
		end
		table.sort(list)
		return table.concat(list, "+")
	end
	for id in profile.regions do
		profile.regions[id] = true
	end
	local map = world.shared("Logic", "WorldMap")
	local function visit(x, y, z)
		world.teleport(player, V3.new(x, y, z))
		world.advance(12)
	end
	visit(150, -50, 60)
	equal(playing(), "coral")
	equal(scape.place, "coral")
	for _, id in { "expanse", "forest", "trench", "hadal" } do
		local region = map.RegionById[id]
		local x, z = region.x + 200, region.z
		equal(scape.placeAt(V3.new(x, -map.floorDepth(x, z) + 20, z)), id)
	end
	equal(scape.placeAt(map.stationPosition("vents") + V3.new(0, 4, 0)), "station")
	-- Shallow water above a deep region belongs to the open ocean.
	local forest = map.RegionById.forest
	visit(forest.x + 200, -60, forest.z)
	equal(playing(), "expanse")
	-- A short visit across a border changes nothing.
	world.teleport(player, V3.new(150, -50, 60))
	world.advance(1)
	equal(scape.place, "expanse", "followed too eagerly")
	world.advance(3.5)
	equal(playing(), "coral+expanse", "crossfade")
	world.advance(6)
	equal(playing(), "coral")
	world.teleport(player, map.stationPosition("coral") + V3.new(0, 4, 0))
	world.advance(5)
	equal(playing(), "station")
end)

test("touch controls build", function()
	local world, player = joined({ touch = true })
	local gui = world.client(player)
	expect(gui.AbyssalHud:FindFirstChild("Touch"), "no touch buttons")
end)

print("Teams")

-- Joins `count` divers who have all left the harbour, and puts them in one team led by the first.
local function squad(count, options)
	local world, leader, profile = joined(options)
	local all = { leader }
	for id = 2, count do
		all[id] = world.join(id)
	end
	world.advance(3)
	for id = 2, count do
		expect(world.call(leader, "TeamInvite", id))
		expect(world.call(all[id], "TeamAnswer", 1, true))
	end
	return world, all, profile
end

test("teams: invite, join, promote, remove, leave and disband", function()
	local world, all = squad(3)
	local a, b, c = all[1], all[2], all[3]
	local slot = a:GetAttribute("Team")
	expect(slot and slot == b:GetAttribute("Team") and slot == c:GetAttribute("Team"), "not one team")
	expect(a:GetAttribute("TeamLead") and not b:GetAttribute("TeamLead"), "wrong leader")
	expect(a.Team ~= nil and a.Team == b.Team, "no shared chat team")
	expect(not world.call(b, "TeamKick", 3), "a member removed someone")
	expect(not world.call(b, "TeamLeader", 2), "a member promoted themselves")
	expect(world.call(a, "TeamLeader", 2))
	expect(b:GetAttribute("TeamLead") and not a:GetAttribute("TeamLead"), "leadership did not move")
	expect(not world.call(a, "TeamKick", 3), "the old leader kept their powers")
	expect(world.call(b, "TeamKick", 3))
	equal(c:GetAttribute("Team"), nil)
	equal(c.Team, nil)
	expect(world.call(b, "TeamLeave"))
	equal(a:GetAttribute("Team"), nil) -- nobody left to be a team with
	equal(#world.services.Teams:GetChildren(), 0)
	expect(not world.call(a, "TeamLeave"))
	-- The removed diver is not asked again straight away, and leaders hand over when they go.
	local world2, others = squad(3)
	expect(world2.call(others[1], "TeamLeave"))
	expect(others[2]:GetAttribute("TeamLead"), "no new leader")
	equal(others[3]:GetAttribute("Team"), others[2]:GetAttribute("Team"))
end)

test("team invitations expire, can be declined and cannot be forged or spammed", function()
	local world, a = joined()
	local b, c = world.join(2), world.join(3)
	world.advance(3)
	expect(not world.call(b, "TeamAnswer", 1, true), "joined without an invitation")
	expect(not world.call(a, "TeamInvite", 1), "invited themselves")
	expect(not world.call(a, "TeamInvite", 99), "invited nobody")
	expect(not world.call(a, "TeamInvite", 0 / 0), "accepted a broken number")
	expect(world.call(a, "TeamInvite", 2))
	expect(not world.call(a, "TeamInvite", 2), "no pause between invitations")
	expect(not world.call(c, "TeamAnswer", 1, true), "used someone else's invitation")
	world.advance(61)
	expect(not world.call(b, "TeamAnswer", 1, true), "an old invitation still worked")
	expect(world.call(a, "TeamInvite", 2))
	expect(world.call(b, "TeamAnswer", 1, false))
	equal(b:GetAttribute("Team"), nil)
	world.advance(30)
	expect(not world.call(a, "TeamInvite", 2), "asked again right after a no")
	-- Two people inviting each other are a team.
	expect(world.call(c, "TeamInvite", 1))
	expect(world.call(a, "TeamInvite", 3))
	expect(a:GetAttribute("Team") and a:GetAttribute("Team") == c:GetAttribute("Team"), "mutual invitations did not match")
end)

test("a team holds six, and every team has its own colour", function()
	local world, all = squad(6)
	local late, spare = world.join(7), world.join(8)
	world.advance(3)
	local ok, message = world.call(all[1], "TeamInvite", 7)
	expect(not ok and message:find("full"), "a seventh diver was invited")
	expect(world.call(late, "TeamInvite", 8))
	expect(world.call(spare, "TeamAnswer", 7, true))
	expect(late:GetAttribute("Team") ~= all[1]:GetAttribute("Team"), "two teams share a slot")
	local seen = {}
	for _, info in world.shared("Config", "Teams").List do
		local color = roblox.BrickColor.new(info.chat)
		equal(color.Name, info.chat)
		expect(not seen[info.chat], info.chat .. " twice")
		seen[info.chat] = true
	end
end)

test("a dropped teammate returns to the team; one who left does not", function()
	local world, all = squad(3)
	world.leave(all[1])
	expect(all[2]:GetAttribute("TeamLead"), "nobody took over")
	local back = world.join(1)
	world.advance(3)
	equal(back:GetAttribute("Team"), all[2]:GetAttribute("Team"))
	expect(not back:GetAttribute("TeamLead"), "came back as leader")
	expect(world.call(all[3], "TeamLeave"))
	world.leave(all[3])
	local again = world.join(3)
	world.advance(3)
	equal(again:GetAttribute("Team"), nil)
	-- A pair: the one who stayed is alone until the other returns.
	world.leave(back)
	equal(all[2]:GetAttribute("Team"), nil)
	local third = world.join(1)
	world.advance(3)
	expect(third:GetAttribute("Team") and third:GetAttribute("Team") == all[2]:GetAttribute("Team"), "the pair did not reform")
	world.leave(third)
	world.advance(400)
	local late = world.join(1)
	world.advance(3)
	equal(late:GetAttribute("Team"), nil)
end)

test("teammates share finds and progress only when close by and in the water", function()
	local world, all, profile = squad(3)
	local a, b, c = all[1], all[2], all[3]
	local data, presence = world.service("DataService"), world.service("PresenceService")
	local bus = world.service("Bus")
	local mate, far = data.get(b), data.get(c)
	openWater(world, a, 150, -20, 60)
	openWater(world, b, 170, -20, 60)
	openWater(world, c, 150, -20, 700)
	equal(#presence.teammates(a), 1)
	equal(presence.teamXp(a, 100), 125)
	equal(presence.teamXp(c, 100), 100)
	for _, save in { profile, mate, far } do
		save.contracts.active = { { event = "scan", text = "Scan", title = "Test", need = 5, have = 0, credits = 100, xp = 10 } }
		save.expedition = { id = "", stage = 1, have = 0 }
	end
	local species = world.shared("Config", "Species").List[1]
	local before = { mate.credits, far.credits }
	bus.fire("scan", a, { id = species.id, region = "coral", rarity = 1 })
	equal(profile.contracts.active[1].have, 1)
	equal(mate.contracts.active[1].have, 1)
	equal(far.contracts.active[1].have, 0)
	equal(mate.credits, before[1]) -- progress, not a second payment
	bus.fire("discover", a, { id = species.id, region = "coral", rarity = 1 })
	expect(mate.credits > before[1] and mate.credits <= before[1] + species.discoveryValue * 0.1 + 200, "wrong share of the find")
	equal(mate.stats.teamFinds, 1)
	equal(far.credits, before[2])
	equal(mate.species[species.id], nil) -- they still have to scan it themselves
	-- Standing on the harbour earns nothing, and neither does a stranger.
	world.teleport(b, world.shared("Logic", "WorldMap").stationPosition("harbour") + V3.new(0, 4, 30))
	world.advance(1)
	openWater(world, a, 10, -8, 210)
	bus.fire("scan", a, { id = species.id, region = "coral", rarity = 1 })
	equal(mate.contracts.active[1].have, 1)
end)

test("team pings, transit and submarines follow the rules", function()
	local world, all, profile = squad(3)
	local a, b, c = all[1], all[2], all[3]
	local stranger = world.join(9)
	world.advance(3)
	openWater(world, a, 150, -20, 60)
	expect(world.call(a, "TeamPing", V3.new(200, -30, 60)))
	expect(not world.call(a, "TeamPing", V3.new(201, -30, 60)), "pings are not limited")
	world.advance(2)
	expect(not world.call(a, "TeamPing", V3.new(3000, -30, 60)), "marked something out of reach")
	expect(not world.call(a, "TeamPing", V3.new(0 / 0, 0, 0)), "accepted a broken position")
	expect(not world.call(stranger, "TeamPing", stranger.Character.HumanoidRootPart.Position), "a stranger pinged")
	-- Transit: from a station only, and never into a region that is still locked.
	expect(not world.call(a, "TeamTravel", 2), "left from open water")
	local map = world.shared("Logic", "WorldMap")
	world.teleport(a, map.stationPosition("expanse") + V3.new(0, 4, 0))
	world.advance(1)
	local ok, message = world.call(b, "TeamTravel", 1)
	expect(not ok and message:find("Unlock"), "followed into a locked region")
	world.service("DataService").get(b).regions.expanse = true
	expect(world.call(b, "TeamTravel", 1))
	equal(map.stationAt(b.Character.HumanoidRootPart.Position), "expanse")
	expect(not world.call(stranger, "TeamTravel", 1), "a stranger followed")
	-- Submarine seats are kept for the team.
	profile.subs.sub_research = true
	openWater(world, a, 150, -40, 60)
	expect(world.call(a, "SpawnSubmarine", "sub_research"))
	local hatch = world.service("SubmarineService").crafts()[a].root.ProximityPrompt
	hatch.Triggered:fire(stranger)
	equal(stranger:GetAttribute("InSub"), nil)
	hatch.Triggered:fire(c)
	world.advance(0.3)
	expect(world.service("SubmarineService").current(c), "a teammate could not board")
end)

test("the client shows the team, answers invitations and invites friends", function()
	local world, player = joined()
	local mate = world.join(2, "Marlow")
	world.join(3, "Reef")
	world.advance(3)
	rawset(player, "IsFriendsWithAsync", function(_, id) return id == 3 end)
	local gui = world.client(player)
	local prompted
	local social = world.services.SocialService
	rawset(social, "CanSendGameInviteAsync", function() return true end)
	rawset(social, "PromptGameInvite", function(_, _who, options) prompted = options end)
	expect(texts(gui.AbyssalHud):find("Dive together", 1, true), "no team button")
	expect(world.call(mate, "TeamInvite", 1))
	world.advance(0.5)
	expect(texts(gui.AbyssalHud):find("Marlow wants to dive with you", 1, true), "no invitation shown")
	button(gui.AbyssalHud, "Join team").Activated:fire()
	world.advance(1)
	expect(player:GetAttribute("Team"), "did not join")
	expect(not gui.AbyssalHud.TeamInvitation.Visible, "the invitation stayed")
	openWater(world, mate, 150, -30, 60)
	world.advance(1)
	local shown = texts(gui.AbyssalHud)
	expect(shown:find("Marlow", 1, true) and shown:find("Coral Gardens  30 m", 1, true), "teammate not on the HUD")
	expect(texts(gui.AbyssalMarkers):find("Marlow", 1, true), "teammate has no marker")
	openWater(world, player, 150, -30, 90)
	world.press("R")
	world.advance(0.5)
	expect(texts(gui.AbyssalMarkers):find("look here", 1, true), "no ping")
	world.press("M")
	expect(texts(gui.AbyssalMenus):find("Marlow", 1, true), "teammate is not on the map")
	world.press("M")
	world.press("T")
	world.advance(0.5)
	local menu = texts(gui.AbyssalMenus)
	expect(menu:find("2 / 6", 1, true) and menu:find("Friend  /", 1, true), "team menu incomplete")
	button(gui.AbyssalMenus, "Invite friends from Roblox").Activated:fire()
	world.advance(0.2)
	equal(prompted and prompted.LaunchData, "team:1")
	button(gui.AbyssalMenus, "Leave team").Activated:fire()
	world.advance(1)
	equal(player:GetAttribute("Team"), nil)
	expect(texts(gui.AbyssalMenus):find("You are diving alone", 1, true), "menu did not follow")
	expect(not texts(gui.AbyssalMarkers):find("Marlow", 1, true), "marker stayed behind")
	expect(#Harness.errors == 0, tostring(Harness.errors[1]))
end)

test("a friend's invitation asks both divers to team up", function()
	local world, host = joined()
	local guest = world.join(2)
	rawset(guest, "GetJoinData", function() return { LaunchData = "team:1" } end)
	world.advance(3)
	equal(guest:GetAttribute("Team"), nil) -- the host decides
	expect(world.call(host, "TeamAnswer", 2, true))
	expect(guest:GetAttribute("Team") and guest:GetAttribute("Team") == host:GetAttribute("Team"), "not teamed up")
end)

print("Directions")

test("every objective that has a place gets one, and hunting objectives do not", function()
	local world, _, profile = joined()
	local guide = world.shared("Logic", "ObjectiveGuide")
	local map = world.shared("Logic", "WorldMap")
	local missions = world.shared("Config", "Missions")
	local sea = { position = V3.new(150, -40, 60), region = "coral" }
	local function find(objective, here) return guide.find(objective, profile, here or sea) end
	for _, region in world.shared("Config", "Regions") do
		profile.regions[region.id] = true
	end
	profile.cargo["scan:x"] = { kind = "scan", id = "x", n = 1, q = 1 }
	for _, expedition in missions.Expeditions do
		for _, stage in expedition.stages do
			local found = find(stage)
			local hunting = not stage.region and (stage.event == "scan" or stage.event == "photo" or stage.event == "discover")
			if hunting or (stage.region == "coral" and stage.event == "scan") then
				equal(found, nil, stage.text)
			else
				expect(found and found.position, "no place for: " .. stage.text)
				expect(map.insideWorld(found.position), stage.text .. " leads out of the world")
				expect(found.position.Y >= -map.floorDepth(found.position.X, found.position.Z), stage.text .. " leads into the ground")
				if stage.region then
					equal(map.columnRegion(found.position.X, found.position.Z).id, stage.region)
				end
			end
		end
	end
	-- In the region: hunt. Above it: dive. Somewhere else: go there, by transit when possible.
	local hunt = { event = "scan", need = 5, region = "caverns", text = "" }
	local above = map.stationPosition("caverns")
	equal(find(hunt, { position = above, region = "caverns" }), nil)
	expect(find(hunt, { position = V3.new(above.X, -20, above.Z), region = "expanse" }).text:find("Dive below 470", 1, true), "no hint to dive")
	expect(find(hunt).text:find("Go to the Crystal Caverns", 1, true), "no direction")
	profile.stations.caverns = true
	expect(find(hunt, { position = map.stationPosition("harbour"), region = "coral", station = "harbour" }).text:find("transit", 1, true), "transit not mentioned")
	profile.regions.caverns = nil
	local shut = find(hunt)
	expect(shut.text:find("unlock", 1, true) and not shut.position, "sent to a locked region")
	-- Selling: nothing to sell, away from a station, at one.
	local sell = { event = "sell", need = 1, text = "" }
	expect(find(sell).position, "no station to sell at")
	expect(not find(sell, { position = map.stationPosition("coral"), region = "coral", station = "coral" }).position, "sent away from the station")
	profile.cargo = {}
	equal(find(sell), nil)
end)

test("following the directions completes the objective", function()
	local world, player, profile = joined()
	local guide = world.shared("Logic", "ObjectiveGuide")
	local function go(objective)
		objective.have, objective.credits, objective.xp, objective.title = 0, 10, 1, "Test"
		profile.contracts.active = { objective }
		local position = player.Character.HumanoidRootPart.Position
		local found = guide.find(objective, profile, { position = position, region = "coral" })
		world.teleport(player, found.position)
		world.advance(2)
		equal(#profile.contracts.active, 0, objective.event .. " was not completed at the marker")
	end
	openWater(world, player, 150, -30, 60)
	go({ event = "landmark", need = 1, region = "coral", text = "" })
	go({ event = "landmark", need = 1, region = "coral", text = "" })
	go({ event = "map", need = 1, text = "" })
	profile.owned.suit_deep, profile.equipped.suit = true, "suit_deep"
	profile.regions.expanse, profile.regions.forest, profile.regions.caverns = true, true, true
	go({ event = "depth", need = 600, best = true, text = "" })
end)

test("the tracker shows directions and the marker can be moved or hidden", function()
	local world, player, profile = joined()
	profile.expedition = { id = "reef_census", stage = 2, have = 0 }
	profile.contracts.active = { { event = "map", text = "Chart 4 new map sectors", title = "Chart", need = 4, have = 0, credits = 1, xp = 1 }, { event = "scan", text = "Scan 9 creatures in the Coral Gardens", region = "coral", title = "Survey", need = 9, have = 0, credits = 1, xp = 1 } }
	openWater(world, player, 150, -30, 60)
	local gui = world.client(player)
	world.advance(1)
	local tracker = gui.AbyssalHud.Tracker
	local function shown()
		local count = 0
		for _, object in tracker:GetDescendants() do
			count += if object:IsA("TextButton") and object.Visible then 1 else 0
		end
		return count
	end
	equal(shown(), 2) -- not for the fish
	expect(texts(gui.AbyssalMarkers):find("Unexplored place", 1, true), "no marker")
	button(tracker, "uncharted sector").Activated:fire()
	world.advance(1)
	local marks = texts(gui.AbyssalMarkers)
	expect(marks:find("Uncharted sector", 1, true) and not marks:find("Unexplored place", 1, true), "marker did not move")
	world.press("M")
	expect(texts(gui.AbyssalMenus):find("Objective", 1, true), "not on the map")
	world.press("M")
	button(tracker, "uncharted sector").Activated:fire()
	world.advance(1)
	expect(not texts(gui.AbyssalMarkers):find("Uncharted sector", 1, true), "marker could not be hidden")
	expect(#Harness.errors == 0, tostring(Harness.errors[1]))
end)

print("Harbour")

test("the harbour is level dry land with nothing swimming in it", function()
	local world, player = joined()
	local map = world.shared("Logic", "WorldMap")
	local at = map.stationPosition("harbour")
	expect(at.Y > 5, "harbour is at sea level or below")
	local model = world.workspace.World:FindFirstChild("Haven Harbour")
	expect(model, "no harbour")
	-- Ground under the plaza never rises through the paving.
	for degrees = 0, 345, 15 do
		for _, distance in { 0, 25, 50 } do
			local x, z = at.X + math.sin(math.rad(degrees)) * distance, at.Z + math.cos(math.rad(degrees)) * distance
			local ground = -map.floorDepth(x, z)
			expect(ground > 5 and ground <= at.Y + 0.1, "ground at " .. ground)
		end
	end
	local creatures = world.service("CreatureService")
	world.advance(20)
	for _, creature in creatures.all() do
		local position = creatures.position(creature)
		expect(position.Y < -2 and position.Y > -map.floorDepth(position.X, position.Z) - 1, "stranded " .. creature.species .. " at " .. tostring(position.Y))
	end
	local movement = world.client(player) and world.controller("Movement")
	world.advance(1)
	equal(movement.mode, "walk")
	world.teleport(player, V3.new(at.X + 20, -14, at.Z + 215))
	world.advance(1)
	equal(movement.mode, "swim", "in the water off the pier")
	equal(player:GetAttribute("Dry"), false)
end)

test("ladders, travel and submarines work from the harbour", function()
	local world, player, profile = joined()
	local harbour = world.service("WorldService").Stations.harbour
	expect(#harbour.ladders > 0, "no ladders")
	local ladder = harbour.ladders[1]
	world.teleport(player, ladder.prompt.Parent.Position)
	world.advance(1)
	ladder.prompt.Triggered:fire(player)
	world.advance(1)
	expect(player.Character.HumanoidRootPart.Position.Y > 3, "ladder did not lift the diver out")
	world.teleport(player, harbour.spawn.Position)
	world.advance(1)
	profile.subs.sub_starter = true
	expect(world.call(player, "SpawnSubmarine", "sub_starter"))
	local craft = world.workspace.Submarines:GetChildren()[1]
	local hull = craft.Hull.Position
	expect(hull.Y < 0 and -world.shared("Logic", "WorldMap").floorDepth(hull.X, hull.Z) < hull.Y - 4, "submarine is aground")
	world.advance(1)
	expect(world.call(player, "Travel", "coral"))
	world.advance(2)
	equal(player:GetAttribute("Station"), "coral")
	expect(world.call(player, "Travel", "harbour"))
	world.advance(2)
	equal(player:GetAttribute("Station"), "harbour")
end)

test("no station deck is buried in the seabed", function()
	local world = Harness.new()
	local map = world.shared("Logic", "WorldMap")
	for _, region in world.shared("Config", "Regions") do
		local at = map.stationPosition(region.id)
		for dx = -110, 110, 10 do
			for dz = -110, 110, 10 do
				local dome, dock = math.sqrt(dx * dx + dz * dz) < 48, math.abs(dx) <= 20 and dz < 0
				if not dome and not dock then
					continue
				end
				local ground = -map.floorDepth(at.X + dx, at.Z + dz)
				expect(ground < at.Y - 2, string.format("%s: ground %.1f above deck at %d, %d", region.id, ground - at.Y, dx, dz))
			end
		end
	end
end)

test("divers can reach everything hidden inside the structures", function()
	local world = Harness.new()
	local Props, Landmarks = world.shared("Build", "PropBuilder"), world.shared("Config", "Landmarks")
	local map = world.shared("Logic", "WorldMap")
	local STEP, BODY = 2, 1.9 -- grid size, and the room a diver needs around them
	local seen = 0
	for _, entry in Landmarks.List do
		if Landmarks.Sites[entry.build] then
			seen += 1
			local model, spots = Props.landmark(entry, world.workspace)
			expect(#spots >= 3, entry.name .. " hides nothing")
			local region = map.RegionById[entry.region]
			local cx, cz = region.x + entry.x, region.z + entry.z
			local floor = -map.floorDepth(cx, cz)
			for degrees = 0, 330, 30 do
				local x, z = cx + math.sin(math.rad(degrees)) * 72, cz + math.cos(math.rad(degrees)) * 72
				expect(math.abs(-map.floorDepth(x, z) - floor) < 0.1, "uneven ground under " .. entry.name)
			end
			-- Mark every blocked grid point, then flood in from open water above.
			local blocked, size, tall = {}, 50, 34
			local function key(i, j, k)
				return (i + size) * 10000 + (k + size) * 100 + j
			end
			for _, part in model:GetDescendants() do
				if part:IsA("BasePart") and part.CanCollide then
					local half = part.Size / 2
					local reach = math.ceil((half.Magnitude + BODY) / STEP)
					local at = part.Position
					local pi, pj, pk = math.round((at.X - cx) / STEP), math.round((at.Y - floor) / STEP), math.round((at.Z - cz) / STEP)
					for i = pi - reach, pi + reach do
						for j = math.max(0, pj - reach), pj + reach do
							for k = pk - reach, pk + reach do
								local offset = part.CFrame:PointToObjectSpace(V3.new(cx + i * STEP, floor + j * STEP, cz + k * STEP))
								if math.abs(offset.X) < half.X + BODY and math.abs(offset.Y) < half.Y + BODY and math.abs(offset.Z) < half.Z + BODY then
									blocked[key(i, j, k)] = true
								end
							end
						end
					end
				end
			end
			local queue, open = { { 0, tall, 0 } }, { [key(0, tall, 0)] = true }
			local head = 1
			while queue[head] do
				local at = queue[head]
				head += 1
				for _, move in { { 1, 0, 0 }, { -1, 0, 0 }, { 0, 1, 0 }, { 0, -1, 0 }, { 0, 0, 1 }, { 0, 0, -1 } } do
					local i, j, k = at[1] + move[1], at[2] + move[2], at[3] + move[3]
					local id = key(i, j, k)
					if math.abs(i) < size and math.abs(k) < size and j > 0 and j <= tall and not open[id] and not blocked[id] then
						open[id] = true
						table.insert(queue, { i, j, k })
					end
				end
			end
			for index, spot in spots do
				local near = false
				for id in open do
					local i, k, j = id // 10000 - size, id // 100 % 100 - size, id % 100
					if (V3.new(cx + i * STEP, floor + j * STEP, cz + k * STEP) - spot).Magnitude < 6 then
						near = true
						break
					end
				end
				expect(near, entry.name .. ": spot " .. index .. " cannot be reached")
			end
		end
	end
	equal(seen, 3)
end)

print("Haggling")

local function trader(id: string, count: number?)
	local world, player, profile = joined()
	local list = world.shared("Config", "Species").ByRegion.coral
	for index = 1, count or 6 do
		local kind = if index % 2 == 0 then "scan" else "photo"
		profile.species[list[index].id] = { scans = 1, photos = 1, bestPhoto = 0.8, samples = 0, sold = 0, first = 1, variants = 0 }
		profile.cargo[kind .. ":" .. list[index].id] = { id = list[index].id, kind = kind, n = 4, q = 3.2 }
	end
	local lot = {}
	for key, stack in profile.cargo do
		lot[key] = stack.n
	end
	world.teleport(player, world.service("WorldService").Stations.harbour.buyers[id])
	world.advance(1)
	return world, player, profile, lot
end

test("a buyer pays exactly their offer, once", function()
	local world, player, profile, lot = trader("marlow")
	local before = profile.credits
	local ok, view = world.call(player, "HaggleStart", "marlow", lot)
	expect(ok, view)
	expect(view.offer < view.fair, "first offer should be low")
	for key in view do
		expect(key ~= "ceiling" and key ~= "limit", "the buyer's limit leaked")
	end
	world.advance(1)
	local agreed, done = world.call(player, "HaggleAccept")
	expect(agreed, done)
	-- The first deal also earns the "Shake On It" achievement.
	local after = before + done.offer + 100
	equal(profile.credits, after)
	equal(done.offer, view.offer)
	equal(next(profile.cargo), nil, "cargo")
	equal(profile.stats.deals, 1)
	world.advance(1)
	equal(world.call(player, "HaggleAccept"), false, "paid twice")
	equal(profile.credits, after)
end)

test("arguing raises the offer, but never past the buyer's limit", function()
	local Economy, best, worst, total, runs = nil, 0, math.huge, 0, 400
	local world = Harness.new()
	local Haggle, Buyers = world.shared("Logic", "Haggle"), world.shared("Config", "Buyers")
	Economy = world.shared("Config", "Economy")
	local random = world.server.globals.Random.new(5)
	for run = 1, runs do
		local buyer = Buyers.List[run % #Buyers.List + 1]
		local session = Haggle.open(buyer.id, {}, { quality = 0.8, rarity = 4, liked = run % 3 / 2, wanted = 0, count = 5 }, 1000, random)
		local opening = session.opening
		for _, tactic in Haggle.Tactics do
			if tactic.id ~= buyer.hates and not session.final then
				local was = session.offer
				Haggle.argue(session, tactic.id, random)
				expect(session.offer >= was and session.offer <= session.ceiling, "offer left its limits")
			end
		end
		expect(session.offer > opening, "arguments did nothing")
		expect(session.final or session.patience > 0, "patience")
		if session.final then
			equal(Haggle.argue(session, "story", random), "leave", "argued after the final offer")
		end
		best, worst, total = math.max(best, session.offer), math.min(worst, session.offer), total + session.offer
	end
	expect(best < 1450 and total / runs > 850 and total / runs < 1200, string.format("best %d, average %d", best, total / runs))
end)

test("naming a price: fair ones can succeed, silly ones never do", function()
	local world, player, profile, lot = trader("imani")
	local ok, view = world.call(player, "HaggleStart", "imani", lot)
	expect(ok, view)
	local before = profile.credits
	for _ = 1, 12 do
		world.advance(1)
		local _, reply = world.call(player, "HaggleCounter", view.fair * 10)
		if type(reply) == "string" or reply.closed then
			break
		end
		expect(reply.offer <= view.fair * 1.5, "gave in to a silly price")
	end
	equal(profile.credits, before, "sold at a silly price")
	world.advance(1)
	local again, message = world.call(player, "HaggleStart", "imani", lot)
	equal(again, false, "no cooldown after offending them")
	expect(message:find("busy", 1, true), message)
	-- Asking for less than the offer still pays the offer.
	world.teleport(player, world.service("WorldService").Stations.harbour.buyers.marlow)
	world.advance(1)
	local _, second = world.call(player, "HaggleStart", "marlow", lot)
	world.advance(1)
	local _, deal = world.call(player, "HaggleCounter", 1)
	equal(deal.mood, "deal")
	equal(deal.offer, second.offer)
end)

test("bad lots, distance and vanished cargo are refused", function()
	local world, player, profile, lot = trader("rusk")
	local key = next(lot)
	for _, bad in { {}, { nothing = 1 }, { [key] = 0 }, { [key] = 99 }, { [key] = 1.5 }, { [key] = -1 }, { [key] = 0 / 0 }, { [key] = "4" }, { 1, 2 } } do
		equal(world.call(player, "HaggleStart", "rusk", bad), false)
		world.advance(1)
	end
	equal(world.call(player, "HaggleStart", "nobody", lot), false)
	equal(world.call(player, "HaggleAccept"), false, "no talks open")
	world.advance(1)
	profile.cargo[key].lock = true
	equal(world.call(player, "HaggleStart", "rusk", lot), false, "sold a kept item")
	profile.cargo[key].lock = nil
	world.advance(1)
	expect(world.call(player, "HaggleStart", "rusk", lot))
	profile.cargo[key].n = 1
	local before = profile.credits
	world.advance(1)
	equal(world.call(player, "HaggleAccept"), false, "sold what was not there")
	equal(profile.credits, before)
	world.advance(1)
	lot[key] = 1
	expect(world.call(player, "HaggleStart", "rusk", lot))
	world.teleport(player, world.service("WorldService").Stations.harbour.spawn.Position)
	world.advance(1)
	equal(world.call(player, "HaggleAccept"), false, "sold from across town")
	equal(world.call(player, "HaggleStart", "marlow", lot), false, "started from across town")
	equal(profile.credits, before)
end)

test("the Trading Hall window sells after an argument", function()
	local world, player, profile = trader("marlow")
	local gui = world.client(player)
	world.advance(1)
	world.interface("MenuHost").open("Trade", "marlow")
	button(gui.AbyssalMenus, "Add everything").Activated:fire()
	button(gui.AbyssalMenus, "Ask for an offer").Activated:fire()
	world.advance(1)
	expect(texts(gui.AbyssalMenus):find("Their offer", 1, true), texts(gui.AbyssalMenus))
	button(gui.AbyssalMenus, "Tell the story").Activated:fire()
	world.advance(1)
	expect(texts(gui.AbyssalMenus):find("You: So there I was", 1, true), "argument not shown")
	local before = profile.credits
	button(gui.AbyssalMenus, "Shake hands").Activated:fire()
	world.advance(1)
	expect(profile.credits > before, "not paid")
	expect(texts(gui.AbyssalMenus):find("Sold for", 1, true), "no result")
end)

print("Ocean events")

test("every event finds deep open water in every region", function()
	local world = joined()
	local service, map, Events = world.service("EventService"), world.shared("Logic", "WorldMap"), world.shared("Config", "Events")
	for _, region in world.shared("Config", "Regions") do
		for _, event in Events.List do
			expect(service.begin(event.id, region.id), event.name .. " has no place in " .. region.name)
			local center = service.current.center
			if event.id == "leviathan" then
				for now = 0, 100, 4 do
					local at = Events.leviathan(center, now).Position
					local ground = -map.floorDepth(at.X, at.Z)
					expect(at.Y - ground > 14 and at.Y < -12, string.format("leviathan at %.0f above ground, depth %.0f in %s", at.Y - ground, -at.Y, region.name))
				end
			end
		end
		local found = false
		for _, species in world.shared("Config", "Species").ByRegion[region.id] do
			found = found or species.name == Events.Leviathans[region.id]
		end
		expect(found, "no leviathan for " .. region.name)
	end
end)

test("divers beside a leviathan survey it together and only helpers are paid", function()
	local world, player, profile = joined()
	world.client(player)
	local idle = world.join(2)
	world.advance(3)
	local service, Events = world.service("EventService"), world.shared("Config", "Events")
	expect(service.begin("leviathan", "coral"))
	local center = service.current.center
	local goal = service.current.goal
	expect(goal > Events.ById.leviathan.goal, "goal ignores the second diver")
	local before, others = profile.credits, world.service("DataService").get(idle).credits
	world.advance(3)
	equal(world.workspace:GetAttribute("EventProgress"), 0, "progress from the harbour")
	local tracking = world.heartbeat:Connect(function()
		local at = Events.leviathan(center, world.workspace:GetServerTimeNow()).Position
		player.Character:PivotTo(CF.new(at + V3.new(0, 22, 0)))
		world.camera.CFrame = CF.lookAt(at + V3.new(0, 24, 30), at)
	end)
	world.advance(5)
	expect(world.workspace:FindFirstChild("Leviathan"), "leviathan is not drawn")
	world.advance(goal + 8)
	tracking.Disconnect()
	equal(service.current, nil, "event did not finish")
	equal(profile.stats.events, 1)
	expect(profile.credits >= before + Events.Reward[1], "helper not paid")
	equal(world.service("DataService").get(idle).credits, others, "bystander paid")
	world.advance(1)
	equal(world.workspace:FindFirstChild("Leviathan"), nil, "leviathan stayed")
end)

test("herds appear, count towards the goal, and events end", function()
	local world, player, profile = joined()
	local service, creatures, Bus = world.service("EventService"), world.service("CreatureService"), world.service("Bus")
	for _, id in { "migration", "frenzy", "bloom" } do
		expect(service.begin(id, "coral"))
		local running = service.current
		world.teleport(player, running.center)
		world.advance(6)
		expect(#running.herd >= 4, id .. " herd is " .. #running.herd)
		local first = creatures.get(running.herd[1])
		if id == "bloom" then
			expect(first.variant, "not prismatic")
		end
		Bus.fire("sell", player, {})
		equal(running.progress, 0)
		local finds = profile.stats.events
		for _ = 1, running.goal do
			Bus.fire(if id == "bloom" then "variant" else "scan", player, { id = first.species, region = "coral", rarity = world.shared("Config", "Species").ById[first.species].rarity })
		end
		equal(profile.stats.events, finds + 1, id)
	end
	expect(service.begin("bloom", "coral"))
	Bus.fire("variant", player, { id = "x", region = "coral", rarity = 1 })
	world.teleport(player, world.shared("Logic", "WorldMap").stationPosition("coral"))
	world.advance(1)
	local progress = service.current.progress
	Bus.fire("variant", player, { id = "x", region = "coral", rarity = 1 })
	if (world.shared("Logic", "WorldMap").stationPosition("coral") - service.current.center).Magnitude > 280 then
		equal(service.current.progress, progress, "counted from too far away")
	end
	service.current.ends = 0
	world.advance(2)
	equal(service.current, nil, "event never ends")
	equal(world.workspace:GetAttribute("EventId"), nil)
end)

print("Performance")

test("scenery, creatures and markers stay within their budgets", function()
	local world, player = joined()
	world.client(player)
	world.controller("Settings").set("choice", 3)
	local x, z = 150, 60
	openWater(world, player, x, -40, z)
	world.camera.CFrame = CF.new(x, -40, z)
	local moved = 0
	rawset(world.workspace, "BulkMoveTo", function(_, parts)
		moved += #parts
	end)
	world.advance(14)
	local count = 0
	for _, item in world.workspace.AbyssalDecor:GetDescendants() do
		if item:IsA("BasePart") then
			count += 1
			equal(item.CastShadow, false, "scenery shadow")
		end
	end
	expect(count > 300 and count < 3200, count .. " scenery parts on high detail")
	moved = 0
	world.advance(2)
	local frames = 2 * 60
	expect(moved / frames < 450, moved / frames .. " parts moved per frame")
end)

test("automatic detail follows the frame rate", function()
	local world, player, profile = joined()
	world.client(player)
	local settings = world.controller("Settings")
	local function run(rate, seconds)
		for _ = 1, rate * seconds do
			settings.update(1 / rate)
		end
	end
	settings.set("choice", 0)
	equal(settings.detail, 2)
	run(60, 30)
	equal(settings.detail, 3, "fast computer")
	run(25, 40)
	equal(settings.detail, 1, "slow computer")
	run(60, 60)
	equal(settings.detail, 1, "keeps switching back to a level that was too slow")
	settings.set("choice", 3)
	run(25, 40)
	equal(settings.detail, 3, "overrode the player's choice")
	world.advance(1)
	equal(profile.settings.detail, 3)
end)

test("chimes fill in until the recorded tracks are uploaded", function()
	local world, player = joined()
	world.client(player)
	local sound, chimes, score = world.controller("Sound"), world.controller("Chimes"), world.shared("Config", "Score")
	world.advance(8)
	equal(sound.has("music_harbour"), false)
	equal(chimes.place, "harbour")
	expect(chimes.played > 5, "silence at the harbour")
	for _, region in world.shared("Config", "Regions") do
		expect(score.Themes[region.id], "no tune for " .. region.id)
	end
	for name in sound.ids do
		sound.ids[name] = 1
	end
	world.teleport(player, V3.new(150, -50, 60))
	world.advance(12)
	equal(chimes.place, nil, "chimes play over the recorded music")
	local played = chimes.played
	world.advance(4)
	equal(chimes.played, played)
end)

print(string.format("\n%d passed, %d failed", passed, failed))
process.exit(if failed > 0 then 1 else 0)
