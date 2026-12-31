# Systems

How the pieces connect:

- **Requests.** Clients only ask. Each action is a RemoteFunction listed in `Net.luau` and handled through `Requests.bind`, which checks argument types, finite numbers, rate limits and that the save is loaded.
- **Bus.** Services announce what happened (`scan`, `photo`, `sell`, ...). Missions, achievements, surveys and statistics listen, so a new system can hook in without editing old ones.
- **Shared logic.** Prices, statistics, creature positions and photo scores are pure functions in `src/shared/Logic`. The server decides with them and the client previews with them, so the interface shows what the server will pay.
- **State.** `DataService.mark(player, "credits")` sends that part of the save to its owner, and open menus redraw.

Paths below are relative to `src/`. Services are in `server/Services`, configuration in `shared/Config`, menus in `client/UI/Menus`. "Tests" gives a filter for `lune run tests/run <filter>`.

## 1. Currency

`CurrencyService` is the only module that changes a balance. It rejects negative, fractional and unaffordable amounts.
- **Depends on:** DataService
- **Configure:** `Economy.luau` (`StartingCredits`, `MaxCredits`)
- **Tests:** `purchases`, `impossible sales`

## 2. Species discovery

`CreatureService` spawns animals around players by region, depth, time of day and rarity. Only a spawn record is sent; `Logic/CreatureMotion` computes the same position on every machine. `DiscoveryService` runs scans over real time and checks range, visibility and equipment. It also rates photographs from the server's own positions and handles samples.
- **Rewards:** the first scan pays 3x research value at once. Samples are worth less than scans or photographs, one animal gives one sample, and sampling does not harm it.
- **Prismatic variants:** about 1 animal in 80 has a shimmering colour form that pays extra.
- **Models:** `Build/CreatureBuilder` has 33 body plans, coloured and proportioned per species.
- **Depends on:** Inventory, Progress, Presence, Tools, Submarines
- **Configure:** `Species/<region>.luau` (add a line for a new species), `Rarity.luau` (values, odds, XP, scan time), `Economy.luau` (multipliers, `VariantChance`)
- **Tests:** `scan`, `photographs`, `samples`, `variant`, `species`

## 3. Selling

`ShopService` (`SellStack`, `SellAll`) with prices from `Logic/Valuation`. Value depends on research quality. Repeat sales of one species fall gradually to 55%, and deeper stations pay more. Favourites are left out of Sell All.
- **Depends on:** Currency, Inventory, Presence (you must be at a station, a portable station or a suitable submarine)
- **Configure:** `Economy.luau` (`RepeatDecayPerSale`, `RepeatFloor`, `StationTierBonus`)
- **Tests:** `selling`, `sell all`, `splitting`

## 4. Equipment shop

Four tiers each of scanners, cameras, suits and lights, plus seven tools. The server checks price, rank, station tier and ownership.
- **Depends on:** Currency, Inventory, Presence
- **Configure:** `Equipment.luau`
- **Tests:** `purchases`

## 5. Inventory

`InventoryService` holds cargo, equipment slots, three tool slots, loadouts and cosmetics. Scans and photographs are digital and take no space; samples and minerals do.
- **Depends on:** Currency, Data
- **Configure:** `Economy.luau` (storage, loadouts), `Cosmetics.luau`
- **Tests:** `equip`, `loadouts`, `minerals`

## 6. Upgrades

Each item has upgrade tracks (range, speed, accuracy, zoom, depth, battery and others). The menu shows current value, next value and price.
- **Depends on:** Currency, `Logic/Stats`
- **Configure:** `Upgrades.luau`
- **Tests:** `upgrades`

## 7. Submarines

`SubmarineService` launches, boards, drains and stores craft. `Build/SubmarineBuilder` makes the hulls, skins and interiors. The driver's client simulates the craft and the server checks its speed.
- **Depends on:** Currency, Inventory, Progress
- **Configure:** `Submarines.luau`, `Cosmetics.luau`
- **Tests:** `submarine`

## 8. World, stations and regions

`WorldService` generates terrain, eight stations, 40 landmarks, relics and mineral deposits from `Logic/WorldMap`. `PresenceService` tracks depth, oxygen, pressure, map sectors and landmarks, and pulls back clients that move impossibly fast. A region opens by registering enough species in the previous one **or** by paying, so Credits are never the only way.
- **Depends on:** Data, Progress, Inventory
- **Configure:** `Regions.luau` (position, depth, look, `calibration`), `Landmarks.luau`, `Relics.luau`, `Minerals.luau`
- **Tests:** `ocean`, `oxygen`, `deep`, `landmarks`, `teleporting`, `transit`

## 9. Tools

`ToolService` runs sonar, drone, tripod and the portable station.
- **Depends on:** Presence, Creatures, World
- **Configure:** the tool entries in `Equipment.luau`
- **Tests:** `tools`

## 10. Progression, missions and research

- `ProgressService`: XP, 8 ranks, statistics and achievements.
- `MissionService`: contracts that refresh every 30 minutes and 10 staged expeditions, several of which award equipment. New divers start on the first one automatically.
- `ResearchService`: region surveys at 10, 20 and 30 species, species mastery, a daily grant that grows with rank and streak, and saved settings.
- **Depends on:** Bus, Currency, Data
- **Configure:** `Ranks.luau`, `Achievements.luau`, `Missions.luau`, `Economy.luau`
- **Tests:** `ranks`, `contracts`, `expedition`, `mastery`, `daily`

**Directions:** `Logic/ObjectiveGuide` works out where an objective can be completed: the nearest station for selling, the nearest unfound landmark or relic, a spot deep enough, the nearest uncharted sector, or the region it names. It returns nothing for objectives that are about finding animals, except directions to a named region while the diver is elsewhere. Locked regions say how to unlock them. `Controllers/Guidance` puts a pink marker on one objective at a time, in the water and on the map; clicking the directions in the tracker moves or hides it.
- **Tests:** `gets one`, `following the directions`, `tracker shows`

## 11. Robux shop, Tip Jar and tips

`MonetizationService`, in menus with their own colours. `ProcessReceipt` is the only code that grants a product. The purchase ID and the goods go into the same save, and `PurchaseGranted` is returned only after that save succeeds, so a crash or retry can neither lose nor repeat a purchase. Pass ownership is always asked of Roblox. No region, species or tool requires Robux.

IDs are attributes on `ReplicatedStorage/Abyssal/ShopIds` (`src/shared/ShopIds.model.json`), read through `Logic/Shop.luau`. Passes must be filled in. Developer Products may stay 0: the server lists this experience's products when it starts, and again when a receipt arrives for one it does not know, and matches them by name. An ID typed in by hand wins.

- **Tip Jar** (`UI/Menus/TipJar.luau`, and a jar on the harbour plaza): four repeatable products. The first tip unlocks the Patron title, each one is thanked in chat-style notices to the whole server, and `profile.tips` keeps the count and the Robux really paid. Tips never give Credits or anything that affects play.
- **How to Play** (`UI/Menus/Guide.luau`, key H): gameplay hints from `Config/Tips.luau`, also shown one at a time on the loading screen. `{Scan}` in a hint becomes the player's own control.
- **Depends on:** Data, Currency, Inventory, Progress
- **Configure:** `Monetization.luau` (what is sold, suggested prices, tips), `Cosmetics.luau`, `Tips.luau`. After changing a name, price or description, run `lune run tools/publish/catalog`; a new item also needs a slot in `ShopIds.model.json` and an icon in `publish/icons`.
- **Tests:** `receipt`, `passes`, `cosmetic`, `tips`, `test purchases`, `how to play`, and `tests/test_setup.py`

## 12. Saving

`DataService` uses `UpdateAsync` with a session lock, so two servers can never write the same save. A save that fails to load is never overwritten: the player is asked to rejoin. Autosave runs every 2 minutes, on leaving and on shutdown, with retries.
- **Depends on:** `ProfileTemplate.luau`. New keys are added to old saves automatically. For renames, raise `Version` and add a migration.
- **Configure:** constants at the top of `DataService.luau`. Changing `STORE_NAME` starts everyone from zero.
- **Tests:** `save`, `lock`, `rejoining`, `shutdown`

## 13. Client

`Main.client.luau` starts everything. `Controllers/` handles movement, scanning, camera, creatures, scenery and effects; `UI/` has the HUD, popups and menus. Graphics detail (automatic, low, medium, high) scales scenery, creature models, shoals, light shafts and post effects.
- **Configure:** `UI/Theme.luau` (colours), `Controllers/Input.luau` (keys), `Config/Audio.luau` (sound levels)
- **Tests:** `client`, `menu`, `touch`, `graphics`

## 14. Music and sound

`Controllers/Soundscape.luau` decides what should be heard from where the diver is, and `Controllers/Sound.luau` plays and crossfades it.

| Where | Music |
|---|---|
| Haven Harbour | A gentle shanty, with surf and gulls |
| Inside a station | Warm electric piano |
| Coral Gardens | Kalimba and flute, bright |
| Blue Expanse, and shallow water anywhere deep | Slow strings, harp and horn |
| Sunken Forest | Marimba and low flute |
| Crystal Caverns | Glass bells with long echoes |
| Lost City | Choir, harp and slow drums |
| Ember Vents | Driving pulse, drums and brass |
| Abyssal Trench | Dark drone and distant piano |
| Hadal Veil | Whole-tone choir and reversed bells |

- Until a track has an id, `Controllers/Chimes.luau` plays a simpler live version of it (`Config/Score.luau`) on a chime that ships with Roblox.
- Music follows after 2.5 seconds in a new region and crossfades over 5, so swimming along a border does not flip it. Each piece continues where it left off.
- Low oxygen or going past the depth limit adds a heartbeat layer over any track.
- Background ambience changes with depth, distant calls depend on the region, and breathing and engine sounds follow what the diver is doing. Fanfares briefly lower the music.
- Effects and music have separate volumes in Settings.
- **Depends on:** Movement, Scanner, `Logic/WorldMap`
- **Configure:** `Audio.luau` (levels, timing, calls) and `AudioIds.luau` (ids). To use your own piece, put its id in `AudioIds.luau`.
- **Change the compositions:** edit `tools/audio/music.py` or `effects.py`, then run `python3 tools/audio/compose.py coral` (needs numpy and ffmpeg).
- **Tests:** `music`, `audio`

## 15. Haven Harbour

The above-water island where every session starts. `Build/HarbourBuilder` makes the town, `Logic/WorldMap` shapes the island, and `Controllers/Harbour` animates the buyers and the lighthouse. It has every station service, a submarine berth, ladders out of the water, and free transit back to it.
- **Depends on:** World, Presence, Character
- **Configure:** `WorldMap.Harbour` (place and height)
- **Tests:** `harbour`, `dry land`

## 16. Trading Hall

`HaggleService` runs the talks and `Logic/Haggle` holds the rules. The player puts a lot on the counter, then argues (quality, rarity, a story, a compliment, a bluff) or names a price. Each of the six buyers likes different goods, loves one argument and hates another, and runs out of patience. What each is short of changes every 15 minutes.
- The offer and the buyer's limit exist only on the server. The limit is shown after the deal, never before.
- A skilled talker earns more than a terminal pays; taking the first offer earns less.
- **Depends on:** Currency, Inventory, `Logic/Valuation`
- **Configure:** `Buyers.luau`, `Economy.luau` (`Haggle`, `DemandSeconds`)
- **Tests:** `buyer`, `arguing`, `naming a price`, `bad lots`, `Trading Hall`

## 17. Ocean events

`EventService` starts one every few minutes in a region somebody online can enter. All divers share one goal, which grows with their number, and everyone who helped is paid.

| Event | Goal |
|---|---|
| Leviathan | Swim beside a 92 m animal to survey it |
| Great Migration | Scan or photograph the passing herd |
| Feeding Frenzy | Document Rare or better species |
| Prismatic Bloom | Scan prismatic animals |

- **Depends on:** Creatures, Presence, Progress, Bus
- **Configure:** `Events.luau` (timing, goals, rewards)
- **Tests:** `event`, `leviathan`, `herds`

## 18. Structures to explore inside

`Build/SiteBuilder` makes MV Halcyon (Blue Expanse), the Grand Temple (Lost City) and the Unlisted Wreck (Abyssal Trench). Each hides a relic and mineral salvage that returns over time. The seabed under them is levelled and kept clear of scenery.
- **Configure:** `Landmarks.Sites`, `site` in `Relics.luau`
- **Tests:** `hidden inside` (floods each model with a diver-sized probe to prove every hiding place can be reached)

## 19. Dive teams

Up to six players on one server. `TeamService` owns every team in memory; nothing is saved. Clients read membership from the player attributes `Team`, `TeamLead` and `TeamAt` (a rough position, because distant characters are not streamed in).
- **Files:** `TeamService` (rules), `Controllers/Team` (markers, pings, invitations), `UI/TeamPanel` (HUD), `Menus/Team` (window)
- **Joining:** needs an invitation from someone and the guest's own yes. Invitations last 60 s, and a refusal blocks new ones from that player for two minutes. The leader can remove members or hand over. A member who loses connection returns automatically within five minutes.
- **Shared play:** within 200 m and in the water, members earn +25% XP, and each other's scans, photographs, samples and minerals count for their contracts and expeditions. A first discovery pays every teammate present a tenth of its value; the discoverer loses nothing, and teammates still have to scan the species themselves.
- **Transit:** *Go to* uses the station transit to reach a teammate's station or region. The region must be unlocked, but not visited before.
- **Submarines:** while the owner is in a team, only teammates can board.
- **Chat:** each team is a Roblox `Team` with its own colour, which gives it Roblox's built-in `/team` chat.
- **Friends:** *Invite friends from Roblox* opens Roblox's invitation window. When the friend arrives, the host is asked whether to team up.
- **Configure:** `Config/Teams.luau`
- **Tests:** `team`, `dropped teammate`, `friend's invitation`

## 20. Performance

- Scenery is dense near the camera and thin further out, casts no shadows, and is built within 1.5 ms per frame.
- Creatures behind the camera or far away update less often. Colours and transparencies are written only when they change.
- Terrain far from divers is generated in small slices, nearest first.
- On Auto, detail drops below 42 frames per second and rises after 12 steady seconds above 56. A level that proved too slow is not tried again.
- **Configure:** the constants at the top of `Decor.luau`, `Creatures.luau` and `Settings.luau`
- **Tests:** `budgets`, `automatic detail`

# Balance

`lune run tests/economy` plays simulated careers with the real prices and odds. Current medians, for a focused player who never idles and ignores expedition rewards, haggling, ocean events and upgrade costs:

| Milestone | Hours |
|---|---|
| Blue Expanse | 0.2 |
| Crystal Caverns | 4 |
| Ember Vents | 7 |
| Abyssal Trench | 30 |
| The Hadal Veil | 60 |
| Legendary Discoverer rank | 265 |

These come from assumptions listed at the top of `tests/economy.luau`, so expect real players to be slower. Replace the assumptions with playtest data, then tune `Ranks.luau`, the `calibration` values and prices.

# Known limits

- Not yet played through in live Studio. Physics feel, swimming animation, lighting and frame rate need a human playtest.
- Models are made from primitive parts. To use your own meshes, replace a body plan in `Build/CreatureBuilder.luau`.
- The recorded music and custom sounds stay silent until their ids are filled in; the live chimes depend on a sound file that ships with Roblox. They were checked by measurement (loudness, clipping, loop seams), not by ear.
- Submarine movement is simulated by its driver, as is normal on Roblox. The server limits speed but does not re-simulate physics.
