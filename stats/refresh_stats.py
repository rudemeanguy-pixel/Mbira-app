#!/usr/bin/env python3
"""Refresh Mbira Bliss stats from the public GoatCounter dashboard.

Default: collect and validate data, then write a local JSON file only.
--publish: update only gh-pages/stats/geo.json through the GitHub API.
No repository clone is used. Python 3.9+ standard library; publishing uses gh.
"""
import argparse
import base64
import concurrent.futures
import datetime as dt
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from zoneinfo import ZoneInfo

BASE = Path(__file__).resolve().parent
REPO = "rudemeanguy-pixel/Mbira-app"
BRANCH = "gh-pages"
GC = "https://mbira-app.goatcounter.com/"
SITE = "https://rudemeanguy-pixel.github.io/Mbira-app/"
TZ = ZoneInfo("America/Denver")
CONTINENTS = ["North America", "Europe", "South America", "Africa", "Asia", "Oceania"]

GROUPS = {
 "Africa": "DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH RE YT SH",
 "Europe": "AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA AX FO GG GI IM JE SJ",
 "North America": "AG AI AW BS BB BZ BM BQ VG CA KY CR CU CW DM DO SV GL GD GP GT HT HN JM MQ MX MS NI PA PR BL KN LC MF PM VC SX TT TC US UM VI",
 "South America": "AR BO BR CL CO EC FK GF GY PY PE GS SR UY VE",
 "Asia": "AF AM AZ BH BD BT BN KH CN GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ YE IO",
 "Oceania": "AS AU CX CC CK FJ PF GU HM KI MH FM NR NC NZ NU NF MP PW PG PN WS SB TK TO TV VU WF",
 "Antarctica": "AQ BV TF",
}
CONTINENT = {code: continent for continent, codes in GROUPS.items() for code in codes.split()}


class Node:
    def __init__(self, tag="", attrs=None, parent=None):
        self.tag = tag
        self.attrs = dict(attrs or [])
        self.parent = parent
        self.children = []

    def walk(self):
        yield self
        for c in self.children:
            if isinstance(c, Node):
                yield from c.walk()

    def find(self, pred):
        return [n for n in self.walk() if pred(n)]

    def one(self, pred, description="element"):
        found = self.find(pred)
        if not found:
            raise ValueError("GoatCounter page is missing " + description)
        return found[0]

    def cls(self, name):
        return name in (self.attrs.get("class") or "").split()

    def text(self):
        return "".join(c.text() if isinstance(c, Node) else c for c in self.children)


class DOM(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Node()
        self.stack = [self.root]
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.stack[-1])
        self.stack[-1].children.append(n)
        if tag not in self.VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def parse(html):
    return DOM(html).root


def number(value):
    s = str(value).strip().replace(",", "")
    if not re.fullmatch(r"\d+", s):
        raise ValueError("Unexpected count: " + repr(value))
    return int(s)


def http(url):
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "MbiraStatsRefresh/1.0", "Accept-Language": "en"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            last = e
            if e.code not in (429, 500, 502, 503, 504):
                break
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last = e
        if attempt < 2:
            time.sleep(2 ** attempt)
    raise RuntimeError("Could not read " + url.split("?")[0] + ": " + str(last))


class GitHubError(RuntimeError):
    pass


def gh(path, method="GET", body=None):
    cmd = ["gh", "api", "--method", method, "repos/" + REPO + ("/" + path if path else "")]
    if body is not None:
        cmd += ["--input", "-"]
    p = subprocess.run(cmd, input=json.dumps(body) if body is not None else None,
                       text=True, capture_output=True, timeout=60)
    if p.returncode:
        raise GitHubError("GitHub " + method + " " + path + " failed: " + p.stderr.strip())
    return json.loads(p.stdout) if p.stdout.strip() else None


def snapshot_repo():
    head = gh("git/ref/heads/" + BRANCH)["object"]["sha"]
    commit = gh("git/commits/" + head)
    tree = gh("git/trees/" + commit["tree"]["sha"] + "?recursive=1")
    if tree.get("truncated"):
        raise RuntimeError("GitHub tree is truncated; refusing to continue")
    return head, commit["tree"]["sha"], {x["path"]: x for x in tree["tree"]}


def blob_text(entry):
    b = gh("git/blobs/" + entry["sha"])
    if b.get("encoding") != "base64":
        raise RuntimeError("Unexpected GitHub blob encoding")
    return base64.b64decode(b["content"]).decode("utf-8")


def ordered(items):
    return sorted(items, key=lambda x: (-x["count"], x["name"].lower()))


def total_of(items):
    return sum(x["count"] for x in items)


def denver(d):
    d = d.astimezone(TZ)
    return d.strftime("%b ") + str(d.day) + d.strftime(", %Y, ") + str(d.hour % 12 or 12) + d.strftime(":%M %p %Z")


def page_rows(root):
    out = []
    for tr in root.find(lambda n: n.tag == "tr" and "data-id" in n.attrs):
        if "event" in (tr.attrs.get("class") or "").lower():
            raise ValueError("GoatCounter contains event data; review before publishing")
        out.append({"id": tr.attrs["data-id"], "path": tr.attrs["id"], "count": number(tr.attrs["data-count"])})
    return out


def chart_rows(root):
    out = []
    for n in root.find(lambda n: n.tag == "div" and "data-key" in n.attrs):
        names = [c for c in n.children if isinstance(c, Node) and c.cls("col-name")]
        counts = [c for c in n.children if isinstance(c, Node) and c.cls("col-count") and not c.cls("col-perc")]
        if not names or len(counts) != 1:
            raise ValueError("Unexpected GoatCounter chart row")
        out.append({"key": n.attrs["data-key"], "name": names[0].text().strip(), "count": number(counts[0].text())})
    return out


def collect_goatcounter():
    now = dt.datetime.now(dt.timezone.utc)
    initial = parse(http(GC))
    settings = initial.one(lambda n: n.attrs.get("id") == "js-settings", "settings")
    first = dt.datetime.fromtimestamp(int(settings.attrs["data-first-hit-at"]), TZ).date()
    end = now.astimezone(TZ).date()
    period = {"period-start": first.isoformat(), "period-end": end.isoformat(), "filter": ""}
    dash = parse(http(GC + "?" + urllib.parse.urlencode(dict(period, group="day"))))
    for key, expected in (("period-start", first.isoformat()), ("period-end", end.isoformat())):
        actual = dash.one(lambda n, k=key: n.attrs.get("id") == k, key).attrs.get("value")
        if actual != expected:
            raise ValueError("GoatCounter returned an unexpected date range")
    total = number(dash.one(lambda n: n.cls("js-total-utc"), "total visits").text())

    widgets = {}
    for w in dash.find(lambda n: "data-widget" in n.attrs):
        hs = w.find(lambda n: n.tag == "h2")
        if hs:
            h = hs[0]
            title = "".join(c if isinstance(c, str) else "" for c in h.children).strip()
            widgets[title] = w.attrs["data-widget"]

    def widget(name, **params):
        if name not in widgets:
            raise ValueError("GoatCounter widget missing: " + name)
        q = dict(period, widget=widgets[name], total=total, **params)
        data = json.loads(http(GC + "load-widget?" + urllib.parse.urlencode(q)))
        if not isinstance(data, dict) or not isinstance(data.get("html"), str):
            raise ValueError("Unexpected GoatCounter response for " + name)
        return data

    pages = page_rows(dash.one(lambda n: n.cls("pages-list"), "pages"))
    for _ in range(200):
        if total_of(pages) >= total:
            break
        data = widget("Pages", group="day", exclude=",".join(p["id"] for p in pages), max=4)
        more = page_rows(parse(data["html"]))
        if not more:
            break
        seen = {p["id"] for p in pages}
        if any(p["id"] in seen for p in more):
            raise ValueError("GoatCounter repeated a page during pagination")
        pages.extend(more)
    if total_of(pages) != total:
        raise ValueError("Page visits do not add up to the GoatCounter total")

    def chart(name, expected=None, key=None):
        rows = []
        for _ in range(200):
            params = {}
            if key is not None:
                params["key"] = key
            if rows:
                params["offset"] = len(rows)
            data = widget(name, **params)
            root = parse(data["html"])
            batch = chart_rows(root)
            rows.extend(batch)
            if not data.get("more"):
                break
            if not batch:
                raise ValueError("GoatCounter pagination stalled for " + name)
        else:
            raise ValueError("Too many GoatCounter pages for " + name)
        keys = [r["key"] for r in rows]
        if len(keys) != len(set(keys)):
            raise ValueError("GoatCounter repeated rows for " + name)
        if expected is not None and total_of(rows) != expected:
            raise ValueError(name + " counts do not add up to expected total")
        return rows

    locations = chart("Locations", total)
    countries = []
    for r in locations:
        code = r["key"]
        if code in CONTINENT:
            continent = CONTINENT[code]
        elif code in ("", "(unknown)", "unknown"):
            continent = "Unknown location"
        else:
            # Preserve the visit without guessing its continent.
            continent = "Unclassified location"
        countries.append({"name": r["name"], "code": code, "count": r["count"], "continent": continent})

    def regions_for(c):
        if not c["code"] or c["code"] == "(unknown)":
            return []
        rows = chart("Locations", c["count"], key=c["code"])
        return [{"name": "Unknown region" if r["name"] == "(unknown)" else r["name"],
                 "country": c["name"], "count": r["count"]} for r in rows]

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        regions = [r for group in pool.map(regions_for, countries) for r in group]

    referrers = chart("Top referrers")
    systems = chart("Systems", total)
    sizes = chart("Sizes", total)

    names = CONTINENTS[:]
    for c in countries:
        if c["continent"] not in names:
            names.append(c["continent"])
    continents = [{"name": n, "count": sum(c["count"] for c in countries if c["continent"] == n)} for n in names]

    def simple(rows):
        return ordered([{"name": "Direct / unknown" if r["name"] == "(unknown)" else r["name"], "count": r["count"]} for r in rows])

    return {
        "totalVisits": total,
        "periodStart": first.isoformat(),
        "periodEnd": end.isoformat(),
        "pages": pages,
        "continents": continents,
        "countries": ordered(countries),
        "regions": ordered(regions),
        "referrers": simple(referrers),
        "systems": simple(systems),
        "devices": simple(sizes),
    }


def is_mix(path):
    query = urllib.parse.urlsplit(path).query
    return any(k == "mix" for k, _ in urllib.parse.parse_qsl(query, keep_blank_values=True))


def version_of(path):
    p = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
    if p in ("/Mbira-app", "/Mbira-app/", "/Mbira-app/index.html"):
        return ""
    if p.startswith("/Mbira-app/"):
        folder = p[len("/Mbira-app/"):].split("/")[0]
        if re.fullmatch(r"v\d+(?:\.\d+)*|preview-[^/]+", folder):
            return folder
    return None


def collect_versions(tree, pages):
    folders = [""]
    for p, entry in tree.items():
        if entry["type"] == "blob" and re.fullmatch(r"(?:v\d+(?:\.\d+)*|preview-[^/]+)/index\.html", p):
            folders.append(p.split("/")[0])

    def inspect(folder):
        rel = folder + "/" if folder else ""
        html = http(SITE + rel + "?stats-check=" + tree[rel + "index.html"]["sha"][:12])
        tracked = bool(re.search(r"goatcounter\.com/count|gc\.zgo\.at/count\.js|data-goatcounter", html, re.I))
        if not tracked:
            # Some builds may bundle analytics into local JavaScript.
            root = parse(html)
            for s in root.find(lambda n: n.tag == "script" and n.attrs.get("src")):
                src = urllib.parse.urljoin(SITE + rel, s.attrs["src"])
                if src.startswith(SITE):
                    js = http(src)
                    if re.search(r"goatcounter\.com/count|gc\.zgo\.at/count\.js|data-goatcounter", js, re.I):
                        tracked = True
                        break
        return folder, tracked

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        tracking = dict(pool.map(inspect, folders))

    versions = {}
    for folder in folders:
        versions[folder] = {
            "name": "Live app root (v5.4.0)" if folder == "" else folder,
            "path": "/Mbira-app/" + (folder + "/" if folder else ""),
            "count": 0, "mixOpens": 0, "tracked": tracking[folder],
        }
    for p in pages:
        folder = version_of(p["path"])
        key = folder if folder is not None else "__other__"
        if key not in versions:
            versions[key] = {
                "name": "Other recorded pages" if folder is None else folder,
                "path": None if folder is None else "/Mbira-app/" + folder + "/",
                "count": 0, "mixOpens": 0, "tracked": True,
            }
        versions[key]["count"] += p["count"]
        if is_mix(p["path"]):
            versions[key]["mixOpens"] += p["count"]

    def sort_key(v):
        folder = "" if v["path"] == "/Mbira-app/" else (v["path"] or "").strip("/").split("/")[-1]
        if folder == "":
            return (0, [], "")
        nums = [int(n) for n in re.findall(r"\d+", folder)]
        return (1, [-n for n in nums], folder)

    return sorted(versions.values(), key=sort_key)


def validate(d, previous=None, allow_decrease=False):
    if not isinstance(d, dict) or d.get("schema") != 1:
        raise ValueError("Invalid stats data schema")
    total = d.get("totalVisits")
    if type(total) is not int or total < 0:
        raise ValueError("Invalid total visits")
    for field in ("continents", "countries", "regions", "webVersions", "referrers", "systems", "devices"):
        rows = d.get(field)
        if not isinstance(rows, list):
            raise ValueError("Missing " + field)
        for r in rows:
            if not isinstance(r, dict) or not isinstance(r.get("name"), str) or type(r.get("count")) is not int or r["count"] < 0:
                raise ValueError("Invalid row in " + field)
    for field in ("continents", "countries", "webVersions", "systems", "devices"):
        if total_of(d[field]) != total:
            raise ValueError(field + " do not add up to total visits")
    if total_of(d["referrers"]) > total:
        raise ValueError("Referrer counts exceed total visits")
    if type(d.get("mixOpens")) is not int or d["mixOpens"] != sum(v["mixOpens"] for v in d["webVersions"]) or not 0 <= d["mixOpens"] <= total:
        raise ValueError("Invalid shared-link count")
    stamp = dt.datetime.fromisoformat(d["updatedAt"].replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("Timestamp has no timezone")
    if previous:
        old = dt.datetime.fromisoformat(previous["updatedAt"].replace("Z", "+00:00"))
        if stamp < old:
            raise ValueError("Refusing to replace newer published data")
        if not allow_decrease:
            if total < previous["totalVisits"] or d["mixOpens"] < previous["mixOpens"]:
                raise ValueError("All-time counts decreased; keeping previous data. Review before using --allow-decrease.")
            counts = {c["code"]: c["count"] for c in d["countries"]}
            for c in previous.get("countries", []):
                if counts.get(c["code"], 0) < c["count"]:
                    raise ValueError("Country count decreased for " + c["name"] + "; keeping previous data.")


def collect(tree, previous=None, allow_decrease=False):
    last = None
    for attempt in range(3):
        try:
            g = collect_goatcounter()
            break
        except (ValueError, RuntimeError, KeyError) as e:
            last = e
            if attempt == 2:
                raise
            print("Collection attempt failed; retrying: " + str(e), file=sys.stderr)
            time.sleep(3)
    pages = g.pop("pages")
    now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
    d = {
        "schema": 1,
        "source": "GoatCounter",
        "sourceUrl": GC,
        "updatedAt": now.isoformat().replace("+00:00", "Z"),
        "updatedAtDenver": denver(now),
        "timezone": "America/Denver",
        **g,
        "mixOpens": sum(p["count"] for p in pages if is_mix(p["path"])),
        "webVersions": collect_versions(tree, pages),
    }
    validate(d, previous, allow_decrease)
    return d


def encode(d):
    return json.dumps(d, ensure_ascii=False, indent=2) + "\n"


def atomic_write(path, content):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix="." + path.name + ".", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(content)
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def publish(d, initial_html=None, expected_html=None, allow_decrease=False):
    changes = {"stats/geo.json": encode(d)}
    if initial_html is not None:
        changes["stats/index.html"] = initial_html
    if set(changes) - {"stats/geo.json", "stats/index.html"}:
        raise RuntimeError("Refusing to write outside the allowed stats files")

    for attempt in range(4):
        head, tree_sha, tree = snapshot_repo()
        previous = json.loads(blob_text(tree["stats/geo.json"])) if "stats/geo.json" in tree else None
        validate(d, previous, allow_decrease)
        if initial_html is not None:
            if tree.get("stats/index.html", {}).get("sha") != expected_html:
                raise RuntimeError("The stats page changed since it was read; refusing to overwrite it")
        elif "stats/geo.json" not in tree:
            raise RuntimeError("Initial stats data is missing; publish the initial page first")

        entries = []
        for path, content in changes.items():
            blob = gh("git/blobs", "POST", {"content": base64.b64encode(content.encode()).decode(), "encoding": "base64"})
            entries.append({"path": path, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        new_tree = gh("git/trees", "POST", {"base_tree": tree_sha, "tree": entries})
        check = gh("git/trees/" + new_tree["sha"] + "?recursive=1")
        if check.get("truncated"):
            raise RuntimeError("Cannot verify new tree")
        after = {x["path"]: x for x in check["tree"]}
        changed = {p for p in set(tree) | set(after)
                   if (tree.get(p, {}).get("sha"), tree.get(p, {}).get("mode")) !=
                      (after.get(p, {}).get("sha"), after.get(p, {}).get("mode"))}
        unexpected = {p for p in changed if p not in changes and p != "stats"}
        if unexpected:
            raise RuntimeError("Unexpected changed paths: " + ", ".join(sorted(unexpected)))
        commit = gh("git/commits", "POST", {
            "message": "Update Mbira stats from GoatCounter (" + d["updatedAtDenver"] + ")",
            "tree": new_tree["sha"], "parents": [head],
        })
        try:
            gh("git/refs/heads/" + BRANCH, "PATCH", {"sha": commit["sha"], "force": False})
            return commit["sha"]
        except GitHubError:
            current = gh("git/ref/heads/" + BRANCH)["object"]["sha"]
            if current == commit["sha"]:
                return current
            if current == head or attempt == 3:
                raise
            print("gh-pages changed concurrently; retrying on the latest commit", file=sys.stderr)
    raise RuntimeError("Could not publish stats")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--publish", action="store_true", help="publish only stats/geo.json to gh-pages")
    ap.add_argument("--output", type=Path, default=BASE / "refresh-2026-12-27" / "geo.json", help="local output JSON")
    ap.add_argument("--initial-html", type=Path, help=argparse.SUPPRESS)
    ap.add_argument("--expected-html", help=argparse.SUPPRESS)
    ap.add_argument("--allow-decrease", action="store_true", help="allow reviewed decreases in all-time counts")
    args = ap.parse_args()
    if args.initial_html and (not args.publish or not args.expected_html):
        ap.error("--initial-html requires --publish and --expected-html")

    with open(BASE / ".refresh-stats.lock", "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise RuntimeError("Another stats refresh is already running")
        _, _, tree = snapshot_repo()
        previous = json.loads(blob_text(tree["stats/geo.json"])) if "stats/geo.json" in tree else None
        d = collect(tree, previous, args.allow_decrease)
        commit = None
        if args.publish:
            html = args.initial_html.read_text(encoding="utf-8") if args.initial_html else None
            if html is not None:
                embedded = json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
                html, n = re.subn(r"(?m)^  var SNAPSHOT = .*;$", lambda m: "  var SNAPSHOT = " + embedded + ";", html)
                if n != 1:
                    raise RuntimeError("Could not update embedded stats snapshot")
                html = re.sub(r'<b id="webTotal">.*?</b>', '<b id="webTotal">' + str(d["totalVisits"]) + '</b>', html)
                html = re.sub(r'<b id="webMix">.*?</b>', '<b id="webMix">' + str(d["mixOpens"]) + '</b>', html)
                html = re.sub(r'<strong id="webUpdated">.*?</strong>', '<strong id="webUpdated">Data retrieved ' + d["updatedAtDenver"] + '. Not live.</strong>', html)
                atomic_write(args.initial_html, html)
            commit = publish(d, html, args.expected_html, args.allow_decrease)
        atomic_write(args.output, encode(d))
        print(json.dumps({
            "published": bool(commit), "commit": commit,
            "updatedAt": d["updatedAtDenver"], "totalVisits": d["totalVisits"],
            "mixOpens": d["mixOpens"],
            "africa": [c for c in d["countries"] if c["continent"] == "Africa"],
            "output": str(args.output),
        }, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("Refresh failed: " + str(e), file=sys.stderr)
        sys.exit(1)
