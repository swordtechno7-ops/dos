# ABYSSAL

A multiplayer deep-sea exploration RPG for Roblox: 240 species, 8 regions from 80 m to 2,300 m, 5 submarines, 23 pieces of equipment, a harbour town with a haggling hall, server-wide ocean events, and a server-authoritative economy. The world, models and interface are built from code. The only files to upload are the original music and sounds in `audio/`.

**Status:** tested against a simulated Roblox environment (77 automated tests), with only brief use so far in live Roblox Studio, so do the [first playtest](#first-playtest) before publishing.

## Open it

**Fastest:** open `build/ABYSSAL.rbxl` in Roblox Studio and press Play.

**With live sync** ([Rojo](https://rojo.space) 7.4 or newer and its Studio plugin):

```
rojo serve
```

Connect from the plugin in an empty place. To rebuild the place file, run `rojo build -o build/ABYSSAL.rbxl`.

**By hand:** recreate the tree below. Folders become `Folder` objects. `X.luau` is a ModuleScript named `X`, `X.server.luau` a Script, `X.client.luau` a LocalScript, and `Species/init.luau` a ModuleScript named `Species` with the other files inside it. Then copy the properties from `default.project.json`; `Players.CharacterAutoLoads = false` and `Workspace.StreamingEnabled = true` are required.

| Repository | Studio location |
|---|---|
| `src/shared` | `ReplicatedStorage/Abyssal` |
| `src/server` | `ServerScriptService/AbyssalServer` |
| `src/client` | `StarterPlayer/StarterPlayerScripts/AbyssalClient` |

No other objects are needed. Remotes, terrain, stations, creatures and all interfaces are created when the game starts.

## Before publishing

1. **Saving:** publish the place, then turn on *Game Settings > Security > Enable Studio Access to API Services*. Without it Studio uses temporary saves and says so in the output.
2. **Robux shop:** create the passes and Developer Products in Creator Dashboard, then replace each `0` in `src/shared/Config/Monetization.luau` with its ID. Items left at `0` show "Coming soon" and cannot be bought. The `robux` numbers are only a fallback display; Roblox charges the price set in the dashboard.
3. **Music and sounds:** Roblox only plays audio that has been uploaded, so the 55 files in `audio/` need asset ids. Until then a simpler live version of each tune plays on a chime sound that ships with Roblox, along with built-in effects.
   - *Automatic:* run `tools/audio/upload.py` (Python 3, nothing to install). Its first lines explain how to get the API key. It fills in `src/shared/Config/AudioIds.luau`; then rebuild with Rojo.
   - *By hand:* import the files with Studio's Asset Manager and paste each id into the `AudioIds` module under `ReplicatedStorage/Abyssal/Config`.
   - Upload them to the account or group that owns the game, or Roblox will not let the game play them.
4. **Server size:** 12 to 20 players is a sensible starting point. Measure it on a live server.

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | Walk on land, swim where you look | F | Scan |
| Space / C | Rise / sink | Q | Camera (click to shoot, scroll to zoom) |
| Shift | Sprint | L | Light mode |
| E | Use terminals, hatches, minerals | G | Tissue sample |
| 1 2 3 | Tools | X | Leave submarine |
| M V J N | Map, inventory, database, missions | B K U P | Shop, sell, submarines, statistics |

Gamepad and touch are supported. Bindings are in `src/client/Controllers/Input.luau`.

## First playtest

`/abyss` chat commands work only in Studio: `credits 5000`, `xp 3000`, `tp trench`, `unlock`, `spawn <species>`, `variant <species>`, `rarity 6`, `give <itemId>`, `time 22`, `event leviathan` (or `migration`, `frenzy`, `bloom`). `tp harbour` returns to town.

1. Press Play. You should be standing on the plaza at Haven Harbour, above water, with 250 Credits and the "First Light" expedition tracked.
2. Walk down the pier, jump in, scan a fish with F and photograph it with Q. Climb a ladder, then sell in the Trading Hall: argue with a buyer before you shake hands.
3. Check that the diver lies along the swimming direction. If the pose looks wrong, adjust `MOVE_PITCH` and `IDLE_PITCH` in `Movement.luau`.
4. `/abyss credits 9000`, buy the Starter Submarine, launch it, drive with WASD, and leave with X.
5. `/abyss unlock`, then `/abyss tp` to each region. Look at visibility, lighting and frame rate. Try each graphics detail in Settings; Auto follows the frame rate.
6. Stop, press Play again, and confirm progress was kept (needs API access).
7. *Test > Clients and Servers* with 2 players: both should see the same animal in the same place.
8. With IDs filled in, buy a Credits pack in Studio (test purchases are free) and check that it arrives once.

## Automated tests

Needs [Lune](https://github.com/lune-org/lune) 0.8 or newer.

```
tests/run-parallel.sh          whole suite, about 15 seconds
lune run tests/run receipt     only tests whose name contains "receipt"
lune run tests/economy         simulated careers: when regions, ranks and items are reached
```

The tests run the real server and client scripts, including requests an exploiter would send.

## More

[docs/SYSTEMS.md](docs/SYSTEMS.md) covers every system: what it does, its files, what it depends on, how to configure it, and how to test it.
