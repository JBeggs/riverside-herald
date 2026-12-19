#!/usr/bin/env python3
"""Find / download real Creative Commons or Public Domain photos from Wikimedia Commons.

Usage:
  python3 fetch_commons_photo.py search "Crimean Bridge" [--limit 15]
  python3 fetch_commons_photo.py page "Crimean Bridge" [--limit 40]     # images used on an English Wikipedia page
  python3 fetch_commons_photo.py get "File:Example.jpg" OUT.jpg [--width 1600]

Only files whose licence is CC BY, CC BY-SA, CC0 or Public Domain are accepted by the get command.
get prints a JSON record with title, author, licence, licence URL, description URL and size.
"""
import argparse
import html
import json
import re
import sys
import urllib.parse
import urllib.request

UA = "RiversideHeraldBot/1.0 (https://riverside-herald.vercel.app)"
COMMONS = "https://commons.wikimedia.org/w/api.php"
WIKI = "https://en.wikipedia.org/w/api.php"


def api(base, params):
    params = dict(params, format="json")
    req = urllib.request.Request(
        base + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA}
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def info(titles, width=1600):
    d = api(
        COMMONS,
        {
            "action": "query",
            "titles": "|".join(titles),
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "iiurlwidth": width,
        },
    )
    out = []
    for p in (d.get("query", {}).get("pages", {}) or {}).values():
        ii = (p.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata", {})
        out.append(
            {
                "title": p.get("title"),
                "mime": ii.get("mime"),
                "width": ii.get("width"),
                "height": ii.get("height"),
                "url": ii.get("url"),
                "thumburl": ii.get("thumburl"),
                "thumbwidth": ii.get("thumbwidth"),
                "thumbheight": ii.get("thumbheight"),
                "descriptionurl": ii.get("descriptionurl"),
                "license": strip(em.get("LicenseShortName", {}).get("value")),
                "license_url": em.get("LicenseUrl", {}).get("value"),
                "artist": strip(em.get("Artist", {}).get("value")),
                "credit": strip(em.get("Credit", {}).get("value"))[:120],
                "description": strip(em.get("ImageDescription", {}).get("value"))[:160],
                "date": strip(em.get("DateTimeOriginal", {}).get("value"))[:40],
            }
        )
    return out


OK = re.compile(r"^(CC BY(-SA)?( \d\.\d)?|CC0|Public domain|PD)", re.I)


def show(rows):
    for r in rows:
        land = "L" if (r["width"] or 0) >= (r["height"] or 1) else "P"
        ok = "OK " if OK.match(r["license"] or "") else "---"
        print(
            f'{ok} {land} {r["width"]}x{r["height"]} {r["mime"]} | {r["license"]} | '
            f'{r["artist"][:40]} | {r["title"]} | {r["description"][:90]}'
        )


def is_acceptable_license(license_str):
    """Check if a license string is acceptable (CC/PD)."""
    return bool(OK.match(license_str or ""))


def main():
    ap = argparse.ArgumentParser(
        description="Find / download Creative Commons or Public Domain photos from Wikimedia Commons."
    )
    sp = ap.add_subparsers(dest="cmd", required=True)

    s = sp.add_parser("search", help="Search Commons for images matching a query")
    s.add_argument("q", help="Search query")
    s.add_argument("--limit", type=int, default=15, help="Max results")

    p = sp.add_parser("page", help="Get images used on an English Wikipedia page")
    p.add_argument("q", help="Wikipedia page title")
    p.add_argument("--limit", type=int, default=40, help="Max images")

    g = sp.add_parser("get", help="Download a specific Commons file")
    g.add_argument("title", help='File title (e.g. "File:Example.jpg")')
    g.add_argument("out", help="Output file path")
    g.add_argument("--width", type=int, default=1600, help="Max width for thumbnail")

    a = ap.parse_args()

    if a.cmd == "search":
        d = api(
            COMMONS,
            {
                "action": "query",
                "list": "search",
                "srnamespace": 6,
                "srsearch": a.q,
                "srlimit": a.limit,
            },
        )
        titles = [x["title"] for x in d["query"]["search"]]
        if titles:
            show(info(titles))

    elif a.cmd == "page":
        d = api(
            WIKI,
            {
                "action": "query",
                "titles": a.q,
                "prop": "images",
                "imlimit": a.limit,
                "redirects": 1,
            },
        )
        titles = []
        for pg in d["query"]["pages"].values():
            titles += [i["title"] for i in pg.get("images", [])]
        titles = [t for t in titles if t.lower().endswith((".jpg", ".jpeg", ".png"))]
        if titles:
            show(info(titles))

    elif a.cmd == "get":
        r = info([a.title], a.width)[0]
        if not OK.match(r["license"] or ""):
            print("REJECTED: licence not CC/PD:", r["license"])
            return 1
        url = r["thumburl"] if r["thumburl"] and (r["width"] or 0) > a.width else r["url"]
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=120) as resp, open(a.out, "wb") as fh:
            fh.write(resp.read())
        r["download_url"] = url
        r["saved"] = a.out
        print(json.dumps(r, indent=1, ensure_ascii=False))

    return 0


if __name__ == "__main__":
    sys.exit(main())
