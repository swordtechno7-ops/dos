# Vake Rush (Alpine Rush V21)

Offline browser driving game set in Vake, Tbilisi. One HTML file, no install.

## Build

    node tools/build.mjs      # writes dist/Alpine-Rush-V21.html

Open the file in a browser with WebGL2. Older devices fall back to a simpler renderer without the lighting effects.

## Controls

| | Keyboard |
|---|---|
| Gas / brake / steer | W / S / A D |
| Wheelie (scooters) | hold Space, release near the red |
| Wheelie style (scooters) | F: auto, stand, sit low, foot up, one hand, no hands |
| Handbrake (cars) | Space |
| Map | G |

On a phone the first drive asks how to steer: arrows, tilt or the wheel. The pause menu changes it later and also switches vibration.

## Android app

    android/build.sh          # writes dist/Vake-Rush.apk

The script lists the packages it needs. It signs with your own key from `VAKE_KEYSTORE`. Keep that key safe and out of this repository, because Android only installs updates signed with the same key. Raise `VERSION_CODE` for every update. The app shows the same HTML file full screen and has no internet permission.

## iPhone app

    node tools/build.mjs --appstore

See `ios/README.md` for the App Store steps.

## Coins and real money

Game coins are earned by playing and cannot be bought. The Dualtron and the Lamborghini cost real money instead. `src/store.js` holds the shop. Put your payment page addresses in `storeFront.pay` there. `node tools/make-store-keys.mjs <folder outside this repository>` makes a new signing key and a private page that creates unlock codes for buyers. The game checks codes offline, so a determined person can still bypass them.

## Where things are

| File | What it does |
|---|---|
| `src/police.js` | wanted stars, patrol cars, roadblocks, helicopter, arrest |
| `src/economy.js` | coins, prices, garage shop, paint, drawing studio |
| `src/scooters.js`, `scooter-models.js`, `scooter-hud.js` | scooter handling, models, riding display |
| `src/tricks.js` | wheelie styles and when the rider uses them |
| `src/sounds.js` | motor, wheelie, street, police and menu sounds, all synthesised |
| `src/scooter-parts.js` | parts workshop: grips, bars, wheelie bar, wheels, lights, extras |
| `src/real-car-data.js`, `real-cars.js` | outlines and graphics of the everyday cars |
| `src/vake-*.js`, `grounds.js`, `stadium.js` | the district and the stadium surroundings |
| `src/cinema.js` | time of day, lighting, colour, intro |
| `src/vake-detail.js`, `detail.js` | bus stops, real trees, gates, street furniture, far city |
| `src/missions.js` | missions, player level, daily gift |
| `src/jobs.js` | delivery jobs between mapped shops and streets |
| `src/people.js` | people walking on the pavements |
| `src/phone.js` | touch and tilt steering, vibration, full screen |
| `src/turn.js` | plays sideways when a phone is held upright |
| `src/memory.js` | keeps phones within their memory, light mode after a crash |
| `src/pool.js` | shared buffers that keep the city to a few hundred draw calls |
| `src/free-camera.js` | camera around the player in Vake: drag, pinch, mouse wheel, first person |
| `src/vake-roofs.js` | roof material of each building, from satellite pictures (`tools/build_vake_roofs.py`) |
| `src/curb.js` | cars parked along the side streets, ground-floor windows |
| `tools/fetch_overture.py`, `build_vake_data.py`, `build_vake_detail.py`, `build_vake_roofs.py`, `build_vake_trees.py`, `build_vake_numbers.py`, `build_vake_art.py` | download and convert the map data |

See `CREDITS.md` for data sources.
