"""What readers used on izbornipodaci.rs, day by day, from the family's counter of uses (30 Nov 2026).

The counter (javni-uvid/zailiprotiv's `worker/`) adds one to a sum per day for a use's name, at most once per page
opened, and keeps nothing else: no device, no address, no words searched for, no place. Its public overview gives
the sums of the last two weeks; this prints this site's (the names begin with "izbori."), a sum under three left out,
as in the rest of the visits log. The uses are listed in site.js and on the about page ("What the site counts").

Run by the `visits` workflow; needs no token.
"""
import json
import urllib.request

OVERVIEW = "https://glasovi.zailiprotiv.rs/pregled"
AGENT = "izborni-podaci/0.1 (+https://github.com/javni-uvid/izborna-analiza)"
PREFIX = "izbori."
LEAST = 3


def main() -> None:
    req = urllib.request.Request(OVERVIEW, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as r:
        by_day = json.load(r).get("uses") or {}
    days = sorted(by_day)
    ours = {d: {k[len(PREFIX):]: n for k, n in by_day[d].items() if k.startswith(PREFIX)} for d in days}
    names = sorted({k for d in ours.values() for k in d}, key=lambda k: -sum(d.get(k, 0) for d in ours.values()))
    print("Uses counted on izbornipodaci.rs, a sum per day (the counter's last two weeks; sums under 3 left out)")
    if not names:
        print("  nothing counted yet")
        return
    print("  " + "use".ljust(20) + "".join(d[5:].rjust(7) for d in days) + "  all".rjust(7))
    for k in names:
        cells = [ours[d].get(k, 0) for d in days]
        if sum(cells) < LEAST:
            continue
        print("  " + k.ljust(20) + "".join((str(n) if n >= LEAST else "-").rjust(7) for n in cells)
              + str(sum(cells)).rjust(7))


if __name__ == "__main__":
    main()
