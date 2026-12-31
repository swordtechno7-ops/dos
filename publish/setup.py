#!/usr/bin/env python3
"""ABYSSAL setup: puts the Robux shop, the Tip Jar and the music on your Roblox account.

Needs Python 3.8 or newer and nothing else. Start it with a double-click, or: python setup.py
It asks for what it needs. Your API key is typed into this window only and is never saved.

  1. Creates the 5 passes and 17 Developer Products in shop.json, with prices and icons.
     Items that already exist with the same name are kept as they are, so running it again is safe.
  2. Uploads the music and sounds in the audio folder.
  3. Writes paste-into-studio.txt: one line that connects everything inside Roblox Studio.

Options: --game LINK   --shop or --audio (only that part)   --user ID or --group ID (owner of the audio)
         --yes (no questions)   --offline (only write the files again from ids.json)
"""
import argparse, getpass, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
AUDIO = HERE / "audio" if (HERE / "audio").is_dir() else HERE.parent / "audio"
SOURCE = HERE.parent / "src/shared"  # present in the repository, absent in the downloaded kit
STATE, PASTE = HERE / "ids.json", HERE / "paste-into-studio.txt"
API = os.environ.get("ROBLOX_API", "https://apis.roblox.com")
GAMES = os.environ.get("ROBLOX_GAMES_API", "https://games.roblox.com")
PASSES = ("game-passes/v1", "game-passes", "gamePassId", "gamePasses", 0.25)
PRODUCTS = ("developer-products/v2", "developer-products", "productId", "developerProducts", 0.4)


class Refused(Exception):
    def __init__(self, code, text):
        super().__init__(f"{code}: {text}")
        self.code = code


def plain(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


def call(method, url, key=None, form=None):
    """`form` is a list of (name, value) or (name, filename, type, bytes). Returns the decoded JSON."""
    headers, body = {"User-Agent": "abyssal-setup", "Accept": "application/json"}, None
    if key:
        headers["x-api-key"] = key
    if form is not None:
        mark, parts = uuid.uuid4().hex, []
        for field in form:
            if len(field) == 2:
                parts.append(f'--{mark}\r\nContent-Disposition: form-data; name="{field[0]}"\r\n\r\n{field[1]}\r\n'.encode())
            else:
                parts.append(f'--{mark}\r\nContent-Disposition: form-data; name="{field[0]}"; filename="{field[1]}"\r\nContent-Type: {field[2]}\r\n\r\n'.encode() + field[3] + b"\r\n")
        body = b"".join(parts) + f"--{mark}--\r\n".encode()
        headers["Content-Type"] = f"multipart/form-data; boundary={mark}"
    for attempt in range(7):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, method=method, headers=headers), timeout=60) as response:
                return json.loads(response.read() or b"{}")
        except urllib.error.HTTPError as error:
            # Only "too many requests" is known to have changed nothing, so nothing else is repeated.
            if error.code == 429 and attempt < 6:
                time.sleep(float(os.environ.get("ROBLOX_WAIT", 5)) * (attempt + 1))
                continue
            raise Refused(error.code, error.read().decode(errors="replace")[:300])
        except urllib.error.URLError as error:
            raise Refused(0, f"could not reach Roblox ({error.reason})")


def ask(question, options):
    if options.yes:
        sys.exit(f"Missing answer: {question}")
    return input(question + "\n> ").strip()


def find_universe(options):
    text = options.game or ask("Paste the link of your game (from your browser, on roblox.com or in Creator Dashboard):", options)
    dashboard, page = re.search(r"/experiences/(\d+)", text), re.search(r"/games/(\d+)", text)
    if dashboard:
        return int(dashboard.group(1))
    if page:
        return int(call("GET", f"{API}/universes/v1/places/{page.group(1)}/universe")["universeId"])
    if text.isdigit():
        return int(text)  # a Universe ID
    sys.exit("That is not a game link. It should contain /games/ or /experiences/ followed by a number.")


# Shop ----------------------------------------------------------------------------------------------

def existing(universe, kind, key):
    base, collection, id_field, list_field, _ = kind
    found, token = {}, None
    while True:
        query = "?pageSize=50" + (f"&pageToken={urllib.parse.quote(token)}" if token else "")
        page = call("GET", f"{API}/{base}/universes/{universe}/{collection}/creator{query}", key)
        for item in page.get(list_field) or []:
            found.setdefault(plain(item["name"]), item)
        token = page.get("nextPageToken")
        if not token:
            return {name: (int(item[id_field]), item) for name, item in found.items()}


def make_shop(universe, key, state, options):
    items = json.loads((HERE / "shop.json").read_text(encoding="utf-8"))
    have = {kind: existing(universe, kind, key) for kind in (PASSES, PRODUCTS)}
    waiting = []
    for item in items:
        kind = PASSES if item["kind"] == "pass" else PRODUCTS
        known = have[kind].get(plain(item["name"]))
        if known:
            state["shop"][item["key"]] = known[0]
            if known[1].get("isForSale") is False:
                print(f"  Note: {item['name']} exists but is not for sale. Turn it on in Creator Dashboard.")
        else:
            state["shop"].pop(item["key"], None)
            waiting.append((kind, item))
    print(f"\nRobux shop: {len(items) - len(waiting)} already exist, {len(waiting)} to create.")
    if not waiting:
        return save(state)
    for _, item in waiting:
        print(f"  {item['robux']:>5} Robux  {item['name']}")
    if not options.yes and input("Create these and put them on sale? [y/n] ").strip().lower() not in ("y", "yes"):
        return print("Skipped the shop.")
    for index, (kind, item) in enumerate(waiting, 1):
        base, collection, id_field, _, pause = kind
        icon = HERE / "icons" / f"{item['key']}.png"
        form = [("name", item["name"]), ("description", item["desc"]), ("price", item["robux"]), ("isForSale", "true")]
        if icon.exists():
            form.append(("imageFile", icon.name, "image/png", icon.read_bytes()))
        made = call("POST", f"{API}/{base}/universes/{universe}/{collection}", key, form)
        state["shop"][item["key"]] = int(made[id_field])
        save(state)  # after every item, so an interrupted run loses nothing
        print(f"  [{index}/{len(waiting)}] {item['name']} = {made[id_field]}")
        time.sleep(pause)


# Audio ---------------------------------------------------------------------------------------------

def upload(path, creator, key):
    details = {"assetType": "Audio", "displayName": f"ABYSSAL {path.stem}"[:50], "description": "Original audio for ABYSSAL.", "creationContext": {"creator": creator}}
    operation = call("POST", f"{API}/assets/v1/assets", key, [("request", json.dumps(details)), ("fileContent", path.name, "audio/ogg", path.read_bytes())])
    for _ in range(60):
        if operation.get("done"):
            if "error" in operation:
                raise Refused("rejected", operation["error"].get("message", operation["error"]))
            return int(operation["response"]["assetId"])
        time.sleep(1.5)
        operation = call("GET", f"{API}/assets/v1/operations/" + operation["path"].split("/")[-1], key)
    raise Refused("still processing", "look for it in Creator Dashboard and add its ID by hand")


def find_owner(universe, options):
    if options.user or options.group:
        return {"userId": str(options.user)} if options.user else {"groupId": str(options.group)}
    try:
        creator = call("GET", f"{GAMES}/v1/games?universeIds={universe}")["data"][0]["creator"]
        print(f"Owner of the game: {creator['name']} ({creator['type']})")
        return {"groupId" if creator["type"] == "Group" else "userId": str(creator["id"])}
    except (Refused, KeyError, IndexError):
        number = ask("Your Roblox user ID (the number in the link of your profile):", options)
        if not number.isdigit():
            sys.exit("That is not a number.")
        return {"userId": number}


def add_audio(universe, key, state, options):
    files = sorted(AUDIO.glob("*.ogg"))
    waiting = [path for path in files if not state["audio"].get(path.stem)]
    print(f"\nMusic and sounds: {len(files) - len(waiting)} already uploaded, {len(waiting)} to go.")
    if not waiting:
        return
    if not options.yes and input("Upload them now? [y/n] ").strip().lower() not in ("y", "yes"):
        return print("Skipped the audio. The game plays simpler built-in tunes until you do this.")
    creator, failed = find_owner(universe, options), []
    for index, path in enumerate(waiting, 1):
        try:
            state["audio"][path.stem] = upload(path, creator, key)
            save(state)
            print(f"  [{index}/{len(waiting)}] {path.stem}")
        except Refused as problem:
            print(f"  [{index}/{len(waiting)}] {path.stem} failed: {problem}")
            failed.append(path.stem)
            if problem.code in (401, 403) or len(failed) == 5 and len(failed) == index:
                print("  Stopping here. " + explain(problem))
                break
    if failed:
        print("Not uploaded: " + ", ".join(failed) + ". Run setup.py again later to retry them.")


# Results -------------------------------------------------------------------------------------------

def load():
    state = {"shop": {}, "audio": {}}
    if STATE.exists():
        state.update(json.loads(STATE.read_text()))
    known = SOURCE / "Config/AudioIds.luau"
    if known.exists():
        for name, value in re.findall(r"^\t(\w+) = (\d+),", known.read_text(encoding="utf-8"), re.M):
            if int(value):
                state["audio"].setdefault(name, int(value))
    return state


def save(state):
    temporary = STATE.with_suffix(".tmp")
    temporary.write_text(json.dumps(state, indent=1))
    temporary.replace(STATE)


def finish(state):
    save(state)
    sounds = {path.stem: state["audio"].get(path.stem, 0) for path in sorted(AUDIO.glob("*.ogg"))}
    line = "local a=game.ReplicatedStorage.Abyssal "
    if state["shop"]:
        line += "for k,v in {" + ",".join(f"{key}={value}" for key, value in state["shop"].items()) + "} do a.ShopIds:SetAttribute(k,v) end "
    if any(sounds.values()):
        table = ",".join(f"{name}={value}" for name, value in sounds.items())
        line += f'a.Config.AudioIds.Source="return {{{table}}} :: {{ [string]: number }}" '
    line += 'print("ABYSSAL: shop and sound IDs connected")'
    PASTE.write_text(line + "\n")
    if SOURCE.is_dir():
        slots = json.loads((SOURCE / "ShopIds.model.json").read_text())
        slots["attributes"].update(state["shop"])
        (SOURCE / "ShopIds.model.json").write_text(json.dumps(slots, indent=2) + "\n")
        if any(sounds.values()):
            head = "--!strict\n-- Roblox asset id of each file in audio/. publish/setup.py fills this in. Anything left at 0 stays silent or uses\n-- a sound that ships with Roblox.\nreturn {\n"
            (SOURCE / "Config/AudioIds.luau").write_text(head + "".join(f"\t{name} = {value},\n" for name, value in sounds.items()) + "} :: { [string]: number }\n")
    print(f"\nDone: {len(state['shop'])} shop items and {sum(1 for value in sounds.values() if value)} of {len(sounds)} sounds are connected to an ID.")
    print("Last step: open your game in Roblox Studio, choose View > Command Bar, paste the line from")
    print(f"  {PASTE}\npress Enter, then File > Publish to Roblox.")


def explain(problem):
    if problem.code == 401:
        return "Roblox did not accept the API key. Copy it again, or create a new one."
    if problem.code == 403:
        return "The API key is not allowed to do this. It needs Game Passes, Developer Products and Assets, each with read and write, and your game must be selected for it. Also check its accepted IP addresses."
    return "Run setup.py again to continue where it stopped."


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--game")
    parser.add_argument("--shop", action="store_true")
    parser.add_argument("--audio", action="store_true")
    parser.add_argument("--user", type=int)
    parser.add_argument("--group", type=int)
    parser.add_argument("--yes", action="store_true")
    parser.add_argument("--offline", action="store_true")
    options = parser.parse_args()
    state = load()
    if options.offline:
        return finish(state)
    print("ABYSSAL setup\n")
    try:
        universe = find_universe(options)
        key = os.environ.get("ROBLOX_API_KEY") or getpass.getpass("API key (it stays invisible while you paste; press Enter after): ").strip()
        if not key:
            sys.exit("No API key given. START-HERE explains how to create one.")
        if options.shop or not options.audio:
            make_shop(universe, key, state, options)
        if options.audio or not options.shop:
            add_audio(universe, key, state, options)
    except Refused as problem:
        print(f"\nRoblox refused a request ({problem}).\n{explain(problem)}")
        if state["shop"] or state["audio"]:
            finish(state)
        return 1
    except KeyboardInterrupt:
        print("\nStopped. Run setup.py again to continue.")
        return 1
    finish(state)


if __name__ == "__main__":
    code = main()
    if sys.stdin.isatty() and len(sys.argv) == 1:
        input("\nPress Enter to close.")
    sys.exit(code)
