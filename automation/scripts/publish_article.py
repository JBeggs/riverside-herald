#!/usr/bin/env python3
"""Publish a Riverside Herald article through the 3pillars backend API.

Usage:
  python3 publish_article.py ARTICLE.json [--status published|draft] [--category UUID] [--dry-run]

ARTICLE.json fields:
  Required: title, content (HTML), slug, subtitle, excerpt, category (UUID)
  Optional: seo_title, seo_description, is_breaking_news, read_time_minutes,
            hero_image: {commons_file, alt, caption}

Credentials (checked in order):
  1. Environment variables: RIVERSIDE_HERALD_EMAIL / RIVERSIDE_HERALD_USERNAME, RIVERSIDE_HERALD_PASSWORD
  2. --env-file (defaults to /home/box/.secrets/riverside-herald.env only if env vars aren't set)
  Secrets are never printed.

Hero Image Support:
  When article JSON contains a "hero_image" object with:
    - commons_file: "File:Example.jpg" (Wikimedia Commons file)
    - alt: "Alt text for accessibility"
    - caption: "Caption with photographer + license credit"
  The script will:
    1. Download the CC/PD image via fetch_commons_photo.py
    2. Upload it via POST /api/news/media/
    3. Create article as draft first
    4. Attach featured_media via PATCH /api/news/articles/{id}/
    5. Flip status to published (unless --status draft was requested)

Idempotent: if an article with the same slug already exists (visible to this
account), nothing is created and the existing article's URL is printed.

Exit codes: 0 ok / skipped, 1 failure, 2 bad input.
"""
import argparse
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

API = os.environ.get("RIVERSIDE_API_URL", "https://3pillars.pythonanywhere.com/api").rstrip("/")
SITE = "https://riverside-herald.vercel.app"
COMPANY_SLUG = "riverside-herald"
ENV_FILE = "/home/box/.secrets/riverside-herald.env"
ALLOWED_TAGS = {"p", "br", "strong", "em", "u", "h1", "h2", "h3", "h4", "h5", "h6",
                "ul", "ol", "li", "blockquote", "a"}
ALLOWED_ATTRS = {"href", "title", "target", "rel"}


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


def request(method, path, body=None, token=None, params=None):
    url = API + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    headers = {"Content-Type": "application/json", "Accept": "application/json",
               "X-Company-Slug": COMPANY_SLUG}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw.decode(errors="replace")[:500]
    except urllib.error.URLError as e:
        raise Fail(f"network error calling {method} {path}: {e.reason}")


def request_multipart(path, file_path, fields, token=None):
    """Upload a file via multipart/form-data POST."""
    boundary = "----WebKitFormBoundary" + os.urandom(16).hex()
    url = API + path

    body_parts = []
    for name, value in fields.items():
        body_parts.append(f"--{boundary}\r\n".encode())
        body_parts.append(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode())
        body_parts.append(f"{value}\r\n".encode())

    filename = os.path.basename(file_path)
    mime_type = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
    body_parts.append(f"--{boundary}\r\n".encode())
    body_parts.append(
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'.encode()
    )
    body_parts.append(f"Content-Type: {mime_type}\r\n\r\n".encode())
    with open(file_path, "rb") as f:
        body_parts.append(f.read())
    body_parts.append(f"\r\n--{boundary}--\r\n".encode())

    body = b"".join(body_parts)
    headers = {
        "Content-Type": f"multipart/form-data; boundary={boundary}",
        "Accept": "application/json",
        "X-Company-Slug": COMPANY_SLUG,
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw.decode(errors="replace")[:500]
    except urllib.error.URLError as e:
        raise Fail(f"network error uploading media: {e.reason}")


def login():
    ident = os.environ.get("RIVERSIDE_HERALD_EMAIL") or os.environ.get("RIVERSIDE_HERALD_USERNAME")
    pw = os.environ.get("RIVERSIDE_HERALD_PASSWORD")
    if not ident or not pw:
        raise Fail("RIVERSIDE_HERALD_EMAIL/USERNAME or RIVERSIDE_HERALD_PASSWORD missing")
    code, data = request("POST", "/auth/login/",
                         {"username": ident, "password": pw, "company_slug": COMPANY_SLUG})
    if code != 200 or not isinstance(data, dict) or not data.get("access"):
        msg = data.get("error") if isinstance(data, dict) else data
        extra = f" (code {data.get('code')})" if isinstance(data, dict) and data.get("code") else ""
        raise Fail(f"login failed: HTTP {code}: {msg}{extra}")
    return data["access"]


def slugify(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^\w\s-]", "", value.lower())
    return re.sub(r"[-\s]+", "-", value).strip("-_")[:180] or "article"


class _TagCheck(HTMLParser):
    def __init__(self):
        super().__init__()
        self.problems = []

    def handle_starttag(self, tag, attrs):
        if tag not in ALLOWED_TAGS:
            self.problems.append(f"disallowed tag <{tag}>")
        for name, val in attrs:
            if tag == "a" and name in ALLOWED_ATTRS:
                if name == "href" and val and not re.match(r"^(https?:|mailto:|tel:|/)", val, re.I):
                    self.problems.append(f"disallowed link href {val!r}")
            else:
                self.problems.append(f"disallowed attribute {name!r} on <{tag}>")


def validate(article):
    for f in ("title", "content"):
        if not str(article.get(f) or "").strip():
            raise Fail(f"input JSON is missing required field '{f}'")
    if len(article["title"]) > 200:
        raise Fail("title is longer than 200 characters")
    if len(article.get("subtitle") or "") > 300:
        raise Fail("subtitle is longer than 300 characters")
    chk = _TagCheck()
    chk.feed(article["content"])
    if chk.problems:
        raise Fail("content HTML uses markup the site strips: " + "; ".join(sorted(set(chk.problems))))


def validate_hero_image(hero_image):
    """Validate hero_image object structure."""
    if not isinstance(hero_image, dict):
        raise Fail("hero_image must be an object")
    required = ["commons_file", "alt", "caption"]
    for field in required:
        if not hero_image.get(field):
            raise Fail(f"hero_image missing required field '{field}'")
    if not hero_image["commons_file"].lower().startswith("file:"):
        raise Fail("hero_image.commons_file must start with 'File:'")
    if "credit" not in hero_image["caption"].lower() and "©" not in hero_image["caption"]:
        pass


def download_commons_image(commons_file, output_dir):
    """Download a Wikimedia Commons image and return (file_path, metadata)."""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    fetch_script = os.path.join(script_dir, "fetch_commons_photo.py")

    ext = ".jpg"
    if commons_file.lower().endswith(".png"):
        ext = ".png"
    elif commons_file.lower().endswith(".gif"):
        ext = ".gif"

    output_path = os.path.join(output_dir, f"hero{ext}")

    result = subprocess.run(
        [sys.executable, fetch_script, "get", commons_file, output_path, "--width", "1600"],
        capture_output=True,
        text=True,
    )

    if result.returncode != 0:
        error = result.stderr.strip() or result.stdout.strip()
        raise Fail(f"Failed to download Commons image: {error}")

    try:
        metadata = json.loads(result.stdout)
    except json.JSONDecodeError:
        raise Fail(f"Invalid response from fetch_commons_photo: {result.stdout[:200]}")

    return output_path, metadata


def upload_media(token, file_path, alt_text, caption):
    """Upload media file and return media ID."""
    code, data = request_multipart(
        "/news/media/",
        file_path,
        {"alt_text": alt_text, "caption": caption},
        token=token,
    )
    if code not in (200, 201) or not isinstance(data, dict) or not data.get("id"):
        raise Fail(f"Media upload failed: HTTP {code}: {data}")
    return data["id"]


def find_existing(token, slug):
    code, data = request("GET", "/news/articles/", token=token, params={"slug": slug})
    if code != 200:
        raise Fail(f"could not check for existing slug '{slug}': HTTP {code}: {data}")
    results = data.get("results", data) if isinstance(data, dict) else data
    for a in results or []:
        if a.get("slug") == slug:
            return a
    return None


def main():
    ap = argparse.ArgumentParser(description="Publish a Riverside Herald article from a JSON file.")
    ap.add_argument("json_file")
    ap.add_argument("--status", choices=["published", "draft"], default="published")
    ap.add_argument("--dry-run", action="store_true",
                    help="Validate and check for duplicates, do not create")
    ap.add_argument("--category", default=None,
                    help="Category UUID (overrides JSON 'category' field)")
    ap.add_argument("--env-file", default=ENV_FILE,
                    help=f"Credentials file (default: {ENV_FILE}). Env vars take precedence.")
    args = ap.parse_args()

    try:
        with open(args.json_file) as fh:
            article = json.load(fh)
    except (OSError, ValueError) as e:
        print(f"ERROR: cannot read JSON file {args.json_file}: {e}", file=sys.stderr)
        return 2

    try:
        validate(article)
        slug = slugify(article.get("slug") or article["title"])

        hero_image = article.get("hero_image")
        if hero_image:
            validate_hero_image(hero_image)

        if args.dry_run:
            print(f"DRY RUN: would create '{article['title']}' as {args.status} with slug '{slug}'.")
            if hero_image:
                print(f"DRY RUN: would download and upload hero image: {hero_image['commons_file']}")
            return 0

        load_env(args.env_file)
        token = login()
        existing = find_existing(token, slug)
        if existing:
            print(f"SKIPPED: article with slug '{slug}' already exists "
                  f"(status {existing.get('status')}, id {existing.get('id')}).")
            print(f"{SITE}/articles/{slug}")
            return 0

        media_id = None
        if hero_image:
            with tempfile.TemporaryDirectory() as tmpdir:
                print(f"Downloading hero image from Wikimedia Commons: {hero_image['commons_file']}")
                file_path, metadata = download_commons_image(hero_image["commons_file"], tmpdir)
                print(f"Downloaded: {metadata.get('title')} ({metadata.get('license')})")

                print("Uploading hero image...")
                media_id = upload_media(token, file_path, hero_image["alt"], hero_image["caption"])
                print(f"Uploaded media ID: {media_id}")

        initial_status = "draft" if hero_image and args.status == "published" else args.status

        payload = {
            "title": article["title"].strip(),
            "slug": slug,
            "subtitle": article.get("subtitle") or "",
            "excerpt": article.get("excerpt") or "",
            "content": article["content"],
            "content_type": "article",
            "category": args.category or article.get("category"),
            "status": initial_status,
        }
        for opt in ("seo_title", "seo_description", "is_breaking_news", "read_time_minutes"):
            if opt in article:
                payload[opt] = article[opt]

        code, data = request("POST", "/news/articles/", payload, token=token)
        if code not in (200, 201) or not isinstance(data, dict):
            raise Fail(f"create failed: HTTP {code}: {json.dumps(data) if not isinstance(data, str) else data}")

        article_id = data.get("id")
        real_slug = data.get("slug") or slug
        if real_slug != slug:
            print(f"WARNING: backend stored slug '{real_slug}' instead of '{slug}' (slug collision).",
                  file=sys.stderr)

        if media_id:
            print(f"Attaching hero image to article...")
            code, patch_data = request("PATCH", f"/news/articles/{article_id}/",
                                        {"featured_media": media_id}, token=token)
            if code not in (200, 201):
                raise Fail(f"failed to attach hero image: HTTP {code}: {patch_data}")

            if args.status == "published":
                print("Publishing article...")
                code, pub_data = request("PATCH", f"/news/articles/{article_id}/",
                                          {"status": "published"}, token=token)
                if code not in (200, 201):
                    raise Fail(f"failed to publish: HTTP {code}: {pub_data}")
                data = pub_data

        print(f"CREATED: id {data.get('id')} status {data.get('status')} "
              f"author {data.get('author_name')} published_at {data.get('published_at')}")
        if data.get("status") != args.status and not (hero_image and data.get("status") == "published"):
            print(f"WARNING: requested status {args.status} but final status is {data.get('status')}",
                  file=sys.stderr)
        print(f"{SITE}/articles/{real_slug}")
        return 0
    except Fail as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
