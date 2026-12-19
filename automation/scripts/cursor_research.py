#!/usr/bin/env python3
"""Trigger and poll the Riverside Herald backend's Cursor research + hero pipeline.

Flow: create a draft article with the target category (POST /api/news/articles/),
then POST /api/news/articles/{id}/research-start/ with a rich context, then poll
GET /api/news/articles/{id}/research/ until the research is finished/failed.
This script never publishes; review the result and publish separately.

Usage:
  python3 cursor_research.py start SPEC.json      # SPEC: title, slug, subtitle, category, context, writing_style, reference_density
  python3 cursor_research.py poll ARTICLE_ID [--max-seconds 360] [--interval 20]
  python3 cursor_research.py inspect ARTICLE_ID

Credentials:
  - Environment variables first: RIVERSIDE_HERALD_EMAIL / RIVERSIDE_HERALD_USERNAME, RIVERSIDE_HERALD_PASSWORD
  - Falls back to --env-file (default: /home/box/.secrets/riverside-herald.env) if env vars aren't set
  - Secrets are never printed
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = os.environ.get("RIVERSIDE_API_URL", "https://3pillars.pythonanywhere.com/api").rstrip("/")
ENV_FILE = "/home/box/.secrets/riverside-herald.env"


class Fail(Exception):
    pass


def load_env(path=ENV_FILE):
    """Load environment variables from a file if they aren't already set."""
    ident = os.environ.get("RIVERSIDE_HERALD_EMAIL") or os.environ.get("RIVERSIDE_HERALD_USERNAME")
    pw = os.environ.get("RIVERSIDE_HERALD_PASSWORD")
    if ident and pw:
        return
    if not os.path.exists(path):
        if not ident or not pw:
            raise Fail(f"credentials not in env and file not found: {path}")
        return
    with open(path) as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip().removeprefix("export ").strip()
            v = v.strip()
            if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
                v = v[1:-1]
            os.environ.setdefault(k, v)


def call(method, path, body=None, token=None, params=None, timeout=180):
    url = API + path + (("?" + urllib.parse.urlencode(params)) if params else "")
    h = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Company-Slug": "riverside-herald",
    }
    if token:
        h["Authorization"] = "Bearer " + token
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode() if body is not None else None,
        headers=h,
        method=method,
    )
    try:
        r = urllib.request.urlopen(req, timeout=timeout)
        raw = r.read()
        try:
            return r.status, json.loads(raw) if raw else None
        except Exception:
            return r.status, raw.decode(errors="replace")[:1500]
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw.decode(errors="replace")[:1500]
    except Exception as e:
        return 0, f"network error: {e}"


def login(env_file=ENV_FILE):
    load_env(env_file)
    ident = os.environ.get("RIVERSIDE_HERALD_EMAIL") or os.environ.get("RIVERSIDE_HERALD_USERNAME")
    pw = os.environ.get("RIVERSIDE_HERALD_PASSWORD")
    if not ident or not pw:
        raise Fail("RIVERSIDE_HERALD_EMAIL/USERNAME or RIVERSIDE_HERALD_PASSWORD missing")
    code, d = call(
        "POST",
        "/auth/login/",
        {"username": ident, "password": pw, "company_slug": "riverside-herald"},
    )
    if code != 200 or not isinstance(d, dict) or not d.get("access"):
        raise Fail(f"login failed: HTTP {code}: {d}")
    return d["access"]


def summarize_research(d):
    if not isinstance(d, dict):
        return d
    r = d.get("research") or {}
    return {
        k: r.get(k)
        for k in ("status", "applied_at", "error", "artifact_path", "hero_regen_error", "agent_url")
        if k in r
    }


def start(args):
    spec = json.load(open(args.spec))
    tok = login(args.env_file)
    code, ex = call("GET", "/news/articles/", token=tok, params={"slug": spec["slug"]})
    res = (ex.get("results", []) if isinstance(ex, dict) else ex) or []
    if any(a.get("slug") == spec["slug"] for a in res):
        print(
            f"EXISTS: slug {spec['slug']} already present: "
            f"{[a['id'] for a in res if a.get('slug') == spec['slug']]}"
        )
        return 1
    payload = {
        "title": spec["title"],
        "slug": spec["slug"],
        "subtitle": spec.get("subtitle", ""),
        "content": spec.get("placeholder_content", "<p></p>"),
        "status": "draft",
        "content_type": "article",
        "category": spec["category"],
    }
    code, art = call("POST", "/news/articles/", payload, token=tok)
    print(f"create draft: HTTP {code}")
    if code not in (200, 201):
        print(json.dumps(art)[:1500])
        return 1
    aid = art["id"]
    print(
        f"draft id {aid} slug {art.get('slug')} "
        f"category {(art.get('category') or {}).get('slug')}"
    )
    body = {
        "context": spec.get("context", ""),
        "apply_text_only": False,
        "writing_style": spec.get("writing_style", "wire"),
        "reference_density": spec.get("reference_density", "standard"),
    }
    t0 = time.time()
    code, d = call("POST", f"/news/articles/{aid}/research-start/", body, token=tok)
    print(f"research-start: HTTP {code} in {time.time()-t0:.1f}s")
    print(json.dumps(summarize_research(d)) if isinstance(d, dict) else str(d)[:1500])
    if code not in (200, 202) and isinstance(d, dict):
        print(json.dumps({k: v for k, v in d.items() if k not in ("article",)})[:1500])
    return 0 if code in (200, 202) else 2


def poll(args):
    tok = login(args.env_file)
    deadline = time.time() + args.max_seconds
    while True:
        code, d = call("GET", f"/news/articles/{args.article_id}/research/", token=tok)
        s = summarize_research(d)
        print(time.strftime("%H:%M:%S"), f"HTTP {code}", json.dumps(s)[:600], flush=True)
        st = s.get("status") if isinstance(s, dict) else None
        if code != 200 or st in ("finished", "failed", "cancelled"):
            return 0 if st == "finished" else 1
        if time.time() > deadline:
            print("TIMEOUT: still", st)
            return 3
        time.sleep(args.interval)


def inspect(args):
    tok = login(args.env_file)
    code, a = call("GET", f"/news/articles/{args.article_id}/", token=tok)
    if code != 200:
        print(code, a)
        return 1
    fm = a.get("featured_media") or {}
    print(
        json.dumps(
            {
                "id": a["id"],
                "title": a["title"],
                "slug": a["slug"],
                "status": a["status"],
                "subtitle": a.get("subtitle"),
                "excerpt": a.get("excerpt"),
                "author_name": a.get("author_name"),
                "category": (a.get("category") or {}).get("slug"),
                "featured_media_url": fm.get("file_url"),
                "research": {
                    k: (a.get("research") or {}).get(k)
                    for k in ("status", "applied_at", "error")
                },
            },
            indent=1,
        )
    )
    print("---- content ----")
    print(a.get("content"))
    return 0


def main():
    ap = argparse.ArgumentParser(
        description="Trigger and poll Riverside Herald backend's Cursor research pipeline."
    )
    ap.add_argument(
        "--env-file",
        default=ENV_FILE,
        help=f"Credentials file (default: {ENV_FILE}). Env vars take precedence.",
    )
    sp = ap.add_subparsers(dest="cmd", required=True)

    s = sp.add_parser("start", help="Create draft and start research")
    s.add_argument("spec", help="JSON spec file with title, slug, subtitle, category, context")

    p = sp.add_parser("poll", help="Poll research status until done")
    p.add_argument("article_id", help="Article ID to poll")
    p.add_argument("--max-seconds", type=int, default=360, help="Timeout in seconds")
    p.add_argument("--interval", type=int, default=20, help="Poll interval in seconds")

    i = sp.add_parser("inspect", help="Inspect an article")
    i.add_argument("article_id", help="Article ID to inspect")

    a = ap.parse_args()
    return {"start": start, "poll": poll, "inspect": inspect}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
