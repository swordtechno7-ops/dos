"""python3 tests/test_setup.py: runs publish/setup.py against a pretend Roblox."""
import http.server, json, os, re, shutil, subprocess, sys, tempfile, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
items, uploads, busy, calls = {"game-passes": [], "developer-products": []}, [], [2], []
FIELD = {"game-passes": ("gamePassId", "gamePasses"), "developer-products": ("productId", "developerProducts")}


class Roblox(http.server.BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/universes/v1/places/55/universe":
            return self.reply(200, {"universeId": 77})
        if self.path.startswith("/v1/games?universeIds=77"):
            return self.reply(200, {"data": [{"creator": {"id": 9, "name": "Crew", "type": "Group"}}]})
        if self.headers.get("x-api-key") != "good":
            return self.reply(401, {"message": "bad key"})
        if self.path.startswith("/assets/v1/operations/"):
            return self.reply(200, {"done": True, "response": {"assetId": str(5000 + int(self.path.split("/")[-1]))}})
        kind = re.match(r"/[\w-]+/v\d/universes/77/([\w-]+)/creator", self.path).group(1)
        start = int((re.search(r"pageToken=(\d+)", self.path) or [0, 0])[1])
        page = {FIELD[kind][1]: items[kind][start:start + 10]}
        if start + 10 < len(items[kind]):
            page["nextPageToken"] = str(start + 10)
        self.reply(200, page)

    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        calls.append(self.path)
        if busy[0]:
            busy[0] -= 1
            return self.reply(429, {})
        if self.path == "/assets/v1/assets":
            assert b'"groupId": "9"' in body and b"OggS" in body
            uploads.append(body)
            return self.reply(200, {"path": f"operations/{len(uploads)}", "done": False})
        kind = self.path.split("/")[-1]
        fields = dict(re.findall(rb'name="(\w+)"\r\n\r\n(.*?)\r\n', body))
        assert b'name="imageFile"; filename=' in body and b"\x89PNG" in body, "icon"
        item = {FIELD[kind][0]: 1000 + len(items[kind]) + (500 if kind == "game-passes" else 0), "name": fields[b"name"].decode(), "price": int(fields[b"price"]), "isForSale": fields[b"isForSale"] == b"true"}
        items[kind].append(item)
        self.reply(200, item)


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Roblox)
threading.Thread(target=server.serve_forever, daemon=True).start()
address = f"http://127.0.0.1:{server.server_port}"

with tempfile.TemporaryDirectory() as folder:
    kit = Path(folder) / "kit"
    shutil.copytree(ROOT / "publish", kit, ignore=shutil.ignore_patterns("ids.json", "paste-into-studio.txt"))
    (kit / "audio").mkdir()
    for name in ("music_coral", "scan"):
        shutil.copy(ROOT / "audio" / f"{name}.ogg", kit / "audio")

    def run(key, *extra):
        result = subprocess.run([sys.executable, "-B", str(kit / "setup.py"), "--yes", "--game", "https://www.roblox.com/games/55/ABYSSAL", *extra], capture_output=True, text=True, timeout=60,
                                env={**os.environ, "ROBLOX_API": address, "ROBLOX_GAMES_API": address, "ROBLOX_API_KEY": key, "ROBLOX_WAIT": "0", "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"})
        return result.returncode, result.stdout + result.stderr

    code, text = run("bad")
    assert code == 1 and "did not accept the API key" in text, text
    items["developer-products"].append({"productId": 42, "name": "2500 credits", "isForSale": True})  # made by hand earlier
    code, text = run("good")
    assert code == 0 and "Traceback" not in text, text
    shop = json.loads((kit / "shop.json").read_text())
    ids = json.loads((kit / "ids.json").read_text())
    assert set(ids["shop"]) == {item["key"] for item in shop} and ids["shop"]["credits_2500"] == 42
    assert len(items["game-passes"]) == 5 and len(items["developer-products"]) == 17
    assert all(item["isForSale"] for item in items["game-passes"])
    assert {item["name"]: item["price"] for item in items["game-passes"]}["VIP Explorer"] == 499
    assert ids["audio"] == {"music_coral": 5001, "scan": 5002}
    line = (kit / "paste-into-studio.txt").read_text()
    assert line.count("\n") == 1 and f"vip={ids['shop']['vip']}" in line and "scan=5002" in line and "good" not in line
    Path(os.environ.get("PASTE_COPY", os.devnull)).write_text(line)
    before = len(calls)
    code, text = run("good")
    assert code == 0 and len(calls) == before, "a second run must create nothing\n" + text
print("setup.py: all checks passed")
