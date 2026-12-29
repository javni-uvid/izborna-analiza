import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from izbori.rik import Client
from izbori.standing import scan


def read(item):
    key, doc = item
    try:
        return key, scan(Client().get_bytes(doc["u"]), doc["s"].split("/")[1])
    except Exception as exc:
        print(key, type(exc).__name__, flush=True)
        return key, None


docs = json.loads(Path("data/rounds/824732/boards.json").read_text(encoding="utf8"))["docs"]
items = [(key, d) for key,d in sorted(docs.items()) if d["k"] in
         ("standing", "standing_change", "extended_change", "extended_end") and d.get("s") and d.get("u")]
idx = int(sys.argv[1])
part = items[idx::12]
print(len(part), flush=True)
out = {}
with ThreadPoolExecutor(max_workers=2) as pool:
    for key, result in pool.map(read, part):
        out[key] = result
        if len(out) % 100 == 0:
            print(len(out), flush=True)
            Path(f"scan-{idx}.json").write_text(json.dumps(out))
Path(f"scan-{idx}.json").write_text(json.dumps(out))
