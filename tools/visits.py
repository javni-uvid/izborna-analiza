"""What Cloudflare Web Analytics counted on izbornipodaci.rs: pages, where visitors came from, from which of our
pages to which, devices, hours.

Asked of Cloudflare's GraphQL analytics by the **visits** workflow, with a token that only reads the account's
analytics (taken from javni-uvid/zailiprotiv's, 22 Nov 2026). Only sums are printed, and a row seen fewer than three
times is left out: the run's log is public, and a sum of one can be a person. No address, no single request, nothing
about any one visitor is asked for at all. The account may hold other sites, so every question names this one."""
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

from vitals import kind

API = "https://api.cloudflare.com/client/v4/graphql"
HOSTS = ["izbornipodaci.rs", "www.izbornipodaci.rs"]
LEAST = 3


def ask(query: str, variables: dict) -> dict:
    req = urllib.request.Request(API, data=json.dumps({"query": query, "variables": variables}).encode(),
                                 headers={"Authorization": f"Bearer {os.environ['CLOUDFLARE_ANALYTICS_TOKEN']}",
                                          "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        got = json.load(r)
    if got.get("errors"):
        print("Cloudflare:", "; ".join(e.get("message", "?") for e in got["errors"])[:600])
        return {}
    accounts = (got.get("data") or {}).get("viewer", {}).get("accounts") or [{}]
    return accounts[0]


def groups(dimension: str, variables: dict, limit: int = 40, order: str = "count_DESC") -> list:
    query = """query($acc: String!, $since: Time!, $until: Time!, $hosts: [String!]) { viewer {
      accounts(filter: {accountTag: $acc}) {
        rows: rumPageloadEventsAdaptiveGroups(limit: %d, orderBy: [%s],
          filter: {datetime_geq: $since, datetime_lt: $until, bot: 0, requestHost_in: $hosts}) {
          count sum { visits } dimensions { %s } } } } }""" % (limit, order, dimension)
    return ask(query, variables).get("rows", [])


def came_from(variables: dict) -> None:
    """The day a visit came from another site and the page it came to: which day's post brought readers where (29 Nov
    2026, as javni-uvid/zailiprotiv's). Not the other site's page: browsers send only its host. Sums of three or more."""
    print("\nCame from, by day  (page views / visits; the other site -> our page)")
    shown = 0
    for r in groups("refererHost date requestPath", variables, 200):
        d = r["dimensions"]
        host = d["refererHost"] or ""
        if r["count"] < LEAST or not host or host in HOSTS:
            continue
        print(f"  {r['count']:>6} {r['sum']['visits']:>6}  {d['date']}  {host}  ->  {d['requestPath']}")
        shown += 1
        if shown == 40:
            break


def inside(variables: dict) -> None:
    """From which of our pages to which (29 Nov 2026, as javni-uvid/zailiprotiv's of 28 Nov): page views whose
    referrer is this site, summed by the page it came from and the page opened. A browser sends its own site's whole
    address as the referrer (only another site's is cut to the host), so this is what readers open next from a page,
    as sums: nothing about any one reader, and no row seen fewer than three times. While the pages say
    `<meta name="referrer" content="no-referrer">` a browser sends none even within the site, and this finds nothing:
    the total line says so (docs/decisions/site.md, 29 Nov 2026)."""
    print("\nFrom our page to our page  (page views; the page it came from -> the page opened)")
    shown = total = few = 0
    rows = groups("refererHost refererPath requestPath", variables, 400)
    for r in rows:
        d = r["dimensions"]
        if (d["refererHost"] or "") not in HOSTS or (d["refererPath"] or "/") == (d["requestPath"] or "/"):
            continue  # another site's, or the same page again (a reload, a link within it)
        total += r["count"]
        if r["count"] < LEAST:
            few += r["count"]
        elif shown < 60:
            print(f"  {r['count']:>6}  {d['refererPath'] or '/'}  ->  {d['requestPath']}")
            shown += 1
    print(f"  ({total} page views from one of our pages to another; {few} of them in pairs seen fewer than {LEAST} times)")


def by_kind(variables: dict, expected: int, limit: int = 5000) -> None:
    """Count even rarely opened pages. Split capped queries into disjoint UTC intervals."""
    totals = {}
    pending = [variables]
    for _ in range(63):
        if not pending:
            break
        window = pending.pop()
        rows = groups("requestPath", window, limit)
        if len(rows) >= limit:
            start, end = (datetime.fromisoformat(window[k].replace("Z", "+00:00")) for k in ("since", "until"))
            seconds = int((end - start).total_seconds())
            if seconds < 2:
                pending.append(window)
                break
            mid = (start + timedelta(seconds=seconds // 2)).strftime("%Y-%m-%dT%H:%M:%SZ")
            pending.extend([dict(window, until=mid), dict(window, since=mid)])
            continue
        for row in rows:
            path = row["dimensions"]["requestPath"]
            label = kind(path).rsplit(" (", 1)[0] if path else "unknown"
            counts = totals.setdefault(label, [0, 0])
            counts[0] += row["count"]
            counts[1] += row["sum"]["visits"]
    covered = sum(v[0] for v in totals.values())
    print("\nPage types, both scripts (page views / visits starting here)")
    if pending or covered != expected:
        print("  Warning: incomplete or sampled totals")
    if min(covered, expected) >= LEAST:
        print(f"  Coverage: {covered} grouped views / {expected} host views")
    for label, (views, visits) in sorted(totals.items(), key=lambda pair: -pair[1][0]):
        if views >= LEAST:
            print(f"  {views:>6} {visits:>6}  {label}")


def main(hours: int) -> None:
    until = datetime.now(timezone.utc)
    since = until - timedelta(hours=hours)
    variables = {"acc": os.environ["CLOUDFLARE_ACCOUNT_ID"], "hosts": HOSTS,
                 "since": since.strftime("%Y-%m-%dT%H:%M:%SZ"), "until": until.strftime("%Y-%m-%dT%H:%M:%SZ")}
    print(f"Web Analytics, last {hours} h, to {variables['until']} (browsers only; rows under {LEAST} left out)")
    hosts = groups("requestHost", variables)
    for r in hosts:
        if r["count"] >= LEAST:
            print(f"  {r['dimensions']['requestHost']}: {r['count']} page views, {r['sum']['visits']} visits")
    by_kind(variables, sum(r["count"] for r in hosts))
    for title, dim, limit in (("Pages", "requestPath", 60), ("Came from", "refererHost", 25),
                              ("Device", "deviceType", 5), ("Country", "countryName", 12),
                              ("Browser", "userAgentBrowser", 8)):
        print(f"\n{title}  (page views / visits)")
        for r in groups(dim, variables, limit):
            if r["count"] >= LEAST:
                print(f"  {r['count']:>6} {r['sum']['visits']:>6}  {r['dimensions'][dim] or '(none)'}")
    came_from(variables)
    inside(variables)
    print("\nBy hour, UTC  (page views / visits)")
    for r in groups("datetimeHour", variables, hours + 2, "datetimeHour_ASC"):
        if r["count"] >= LEAST:
            print(f"  {r['dimensions']['datetimeHour'][5:16]}  {r['count']:>5} {r['sum']['visits']:>5}")


if __name__ == "__main__":
    hours = int(sys.argv[1]) if len(sys.argv) > 1 else 24
    if not 1 <= hours <= 2160:
        sys.exit("hours: from 1 to 2160")
    main(hours)
