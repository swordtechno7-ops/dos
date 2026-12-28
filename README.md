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
| Handbrake (cars) | Space |
| Map | G |

## Where things are

| File | What it does |
|---|---|
| `src/police.js` | wanted stars, patrol cars, roadblocks, helicopter, arrest |
| `src/economy.js` | coins, prices, garage shop, paint, drawing studio |
| `src/scooters.js`, `scooter-models.js`, `scooter-hud.js` | scooter handling, models, riding display |
| `src/real-car-data.js`, `real-cars.js` | outlines and graphics of the everyday cars |
| `src/vake-*.js`, `grounds.js`, `stadium.js` | the district and the stadium surroundings |
| `src/cinema.js` | time of day, lighting, colour, intro |
| `tools/fetch_overture.py`, `build_vake_data.py` | download and convert the map data |

See `CREDITS.md` for data sources.
