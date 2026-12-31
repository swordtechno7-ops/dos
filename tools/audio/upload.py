#!/usr/bin/env python3
"""Uploads audio/*.ogg to your Roblox account and writes the ids to src/shared/Config/AudioIds.luau.

Uses only the Python standard library. Safe to run again: files that already have an id are skipped.

1. https://create.roblox.com/dashboard/credentials > Create API Key.
   Access permissions: "Assets", with read and write. Accepted IP addresses: 0.0.0.0/0, or your own address.
2. Set the key and the owner of the game, then run the script from the repository folder:

   Windows PowerShell                     macOS / Linux
   $env:ROBLOX_API_KEY="paste key"        export ROBLOX_API_KEY="paste key"
   python tools/audio/upload.py --user 123456

   Use --group 123456 instead of --user when a group owns the game.
"""
import argparse, json, os, re, sys, time, urllib.error, urllib.request, uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIO, IDS = ROOT / "audio", ROOT / "src/shared/Config/AudioIds.luau"
API = os.environ.get("ROBLOX_ASSET_API", "https://apis.roblox.com/assets/v1/")
HEADER = """--!strict
-- Roblox asset id of each file in audio/. tools/audio/upload.py fills this in. By hand: import the files with
-- Studio's Asset Manager, then replace each 0 with that sound's id. Anything left at 0 stays silent or uses a
-- sound that ships with Roblox.
return {
"""


def read_ids():
    found = {}
    if IDS.exists():
        found = {name: int(value) for name, value in re.findall(r"^\t(\w+) = (\d+),", IDS.read_text(), re.M)}
    return {path.stem: found.get(path.stem, 0) for path in sorted(AUDIO.glob("*.ogg"))}


def write_ids(ids):
    text = HEADER + "".join(f"\t{name} = {value},\n" for name, value in ids.items()) + "} :: { [string]: number }\n"
    temporary = IDS.with_suffix(".tmp")
    temporary.write_text(text, newline="\n")
    temporary.replace(IDS)


def call(method, path, key, body=None, content=None):
    for attempt in range(6):
        request = urllib.request.Request(API + path, data=body, method=method, headers={"x-api-key": key})
        if content:
            request.add_header("Content-Type", content)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            # Only a refusal for speed is known not to have uploaded anything, so nothing else is repeated.
            if error.code == 429 and attempt < 5:
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"Roblox refused the request ({error.code}): {error.read().decode(errors='replace')[:400]}")
        except urllib.error.URLError as error:
            sys.exit(f"Could not reach Roblox: {error.reason}")


def upload(path, creator, key):
    details = {"assetType": "Audio", "displayName": f"ABYSSAL {path.stem}"[:50], "description": "Original audio for ABYSSAL.", "creationContext": {"creator": creator}}
    mark = uuid.uuid4().hex
    body = b"".join([
        f'--{mark}\r\nContent-Disposition: form-data; name="request"\r\nContent-Type: application/json\r\n\r\n{json.dumps(details)}\r\n'.encode(),
        f'--{mark}\r\nContent-Disposition: form-data; name="fileContent"; filename="{path.name}"\r\nContent-Type: audio/ogg\r\n\r\n'.encode(),
        path.read_bytes(), f"\r\n--{mark}--\r\n".encode()])
    operation = call("POST", "assets", key, body, f"multipart/form-data; boundary={mark}")
    for _ in range(60):
        if operation.get("done"):
            if "error" in operation:
                sys.exit(f"{path.name} was rejected: {operation['error'].get('message', operation['error'])}")
            return int(operation["response"]["assetId"])
        time.sleep(1.5)
        operation = call("GET", "operations/" + operation["path"].split("/")[-1], key)
    sys.exit(f"{path.name} is still processing. Look for it in Creator Dashboard and enter its id by hand.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    owner = parser.add_mutually_exclusive_group()
    owner.add_argument("--user", type=int, help="your Roblox user id")
    owner.add_argument("--group", type=int, help="id of the group that owns the game")
    parser.add_argument("--list", action="store_true", help="only add missing names to AudioIds.luau")
    options = parser.parse_args()
    ids = read_ids()
    if options.list:
        return write_ids(ids)
    key = os.environ.get("ROBLOX_API_KEY")
    if not key or not (options.user or options.group):
        sys.exit(__doc__)
    creator = {"userId": str(options.user)} if options.user else {"groupId": str(options.group)}
    waiting = [name for name, value in ids.items() if value == 0]
    print(f"{len(ids) - len(waiting)} already uploaded, {len(waiting)} to go")
    for index, name in enumerate(waiting, 1):
        ids[name] = upload(AUDIO / f"{name}.ogg", creator, key)
        write_ids(ids)  # after every file, so an interrupted run continues where it stopped
        print(f"[{index}/{len(waiting)}] {name} = {ids[name]}")
    print("Done. Rebuild the place (rojo build -o build/ABYSSAL.rbxl) or let rojo serve sync it.")


if __name__ == "__main__":
    main()
