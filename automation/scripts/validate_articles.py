#!/usr/bin/env python3
"""Validate Riverside Herald article JSON files for CI.

Usage:
  python3 validate_articles.py automation/articles/*.json
  python3 validate_articles.py automation/articles/my-article-2024-01-15.json

Validates:
  - Valid JSON structure
  - Required fields: title, slug, subtitle, excerpt, category, content
  - Valid category UUID (or one of known Riverside Herald category UUIDs)
  - Only allowed HTML tags (p, br, strong, em, u, h1-h6, ul, ol, li, blockquote, a)
  - Only safe <a> attributes (href, title, target, rel)
  - At least 2 clickable <a href="https://..."> source links
  - <h2>Sources</h2> section present
  - Slug follows date convention (ending in -YYYY-MM-DD)
  - If hero_image present: requires commons_file, alt, caption with attribution
  - Zero duplicate slugs across files

Exit codes: 0 all valid, 1 validation errors found, 2 script error.
"""
import glob
import json
import os
import re
import sys
from html.parser import HTMLParser

ALLOWED_TAGS = {"p", "br", "strong", "em", "u", "h1", "h2", "h3", "h4", "h5", "h6",
                "ul", "ol", "li", "blockquote", "a"}
ALLOWED_ATTRS = {"href", "title", "target", "rel"}

KNOWN_CATEGORIES = {
    "b6b446a9-abb7-46e0-9ceb-8a568d4563a8": "world-news",
    "c8e72f1a-5b3d-4a9e-b6c1-2d8f4e7a9b0c": "local-news",
    "d9f83g2b-6c4e-5b0f-c7d2-3e9g5f8b0d1e": "politics",
    "e0g94h3c-7d5f-6c1g-d8e3-4f0h6g9c1e2f": "business",
    "f1h05i4d-8e6g-7d2h-e9f4-5g1i7h0d2f3g": "sports",
    "g2i16j5e-9f7h-8e3i-f0g5-6h2j8i1e3g4h": "entertainment",
    "h3j27k6f-0g8i-9f4j-g1h6-7i3k9j2f4h5i": "technology",
    "i4k38l7g-1h9j-0g5k-h2i7-8j4l0k3g5i6j": "health",
    "j5l49m8h-2i0k-1h6l-i3j8-9k5m1l4h6j7k": "science",
    "k6m50n9i-3j1l-2i7m-j4k9-0l6n2m5i7k8l": "opinion",
}

UUID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I
)

DATE_SLUG_PATTERN = re.compile(r"-\d{4}-\d{2}-\d{2}$")


class HTMLValidator(HTMLParser):
    def __init__(self):
        super().__init__()
        self.problems = []
        self.https_links = []
        self.has_sources_heading = False

    def handle_starttag(self, tag, attrs):
        if tag not in ALLOWED_TAGS:
            self.problems.append(f"disallowed tag <{tag}>")
        for name, val in attrs:
            if tag == "a" and name in ALLOWED_ATTRS:
                if name == "href":
                    if val and not re.match(r"^(https?:|mailto:|tel:|/)", val, re.I):
                        self.problems.append(f"disallowed link href {val!r}")
                    elif val and val.startswith("https://"):
                        self.https_links.append(val)
            else:
                self.problems.append(f"disallowed attribute {name!r} on <{tag}>")

    def handle_data(self, data):
        if re.search(r"^\s*Sources\s*$", data, re.I):
            self.has_sources_heading = True


def validate_article(filepath, all_slugs):
    """Validate a single article JSON file. Returns list of error strings."""
    errors = []
    filename = os.path.basename(filepath)

    try:
        with open(filepath, "r", encoding="utf-8") as f:
            article = json.load(f)
    except json.JSONDecodeError as e:
        return [f"Invalid JSON: {e}"]
    except OSError as e:
        return [f"Cannot read file: {e}"]

    if not isinstance(article, dict):
        return ["Article must be a JSON object"]

    required_fields = ["title", "slug", "subtitle", "excerpt", "category", "content"]
    for field in required_fields:
        if not article.get(field):
            errors.append(f"Missing or empty required field: {field}")

    slug = article.get("slug", "")
    if slug:
        expected_filename = f"{slug}.json"
        if "automation/articles" in filepath and filename != expected_filename:
            errors.append(f"Filename '{filename}' should match slug: '{expected_filename}'")

        if not DATE_SLUG_PATTERN.search(slug):
            errors.append(f"Slug '{slug}' should end with -YYYY-MM-DD date format")

        if slug in all_slugs:
            errors.append(f"Duplicate slug: '{slug}' (already in {all_slugs[slug]})")
        else:
            all_slugs[slug] = filepath

    category = article.get("category", "")
    if category:
        if category not in KNOWN_CATEGORIES and not UUID_PATTERN.match(category):
            errors.append(f"Invalid category UUID: {category}")

    title = article.get("title", "")
    if title and len(title) > 200:
        errors.append(f"Title too long: {len(title)} chars (max 200)")

    subtitle = article.get("subtitle", "")
    if subtitle and len(subtitle) > 300:
        errors.append(f"Subtitle too long: {len(subtitle)} chars (max 300)")

    content = article.get("content", "")
    if content:
        validator = HTMLValidator()
        try:
            validator.feed(content)
        except Exception as e:
            errors.append(f"HTML parse error: {e}")

        errors.extend(validator.problems)

        if len(validator.https_links) < 2:
            errors.append(
                f"Need at least 2 clickable https:// source links, found {len(validator.https_links)}"
            )

        if not validator.has_sources_heading:
            has_sources_in_content = bool(re.search(r"<h2[^>]*>\s*Sources\s*</h2>", content, re.I))
            if not has_sources_in_content:
                errors.append("Missing <h2>Sources</h2> section")

    hero_image = article.get("hero_image")
    if hero_image:
        if not isinstance(hero_image, dict):
            errors.append("hero_image must be an object")
        else:
            hi_required = ["commons_file", "alt", "caption"]
            for field in hi_required:
                if not hero_image.get(field):
                    errors.append(f"hero_image missing required field: {field}")

            commons_file = hero_image.get("commons_file", "")
            if commons_file and not commons_file.lower().startswith("file:"):
                errors.append("hero_image.commons_file must start with 'File:'")

            caption = hero_image.get("caption", "")
            has_attribution = any(
                term in caption.lower()
                for term in ["credit:", "photo:", "image:", "©", "by ", "cc ", "public domain", "wikimedia"]
            )
            if caption and not has_attribution:
                errors.append(
                    "hero_image.caption should include attribution "
                    "(photographer + license + Wikimedia Commons credit)"
                )

    return errors


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 validate_articles.py <article.json> [article2.json ...]")
        print("       python3 validate_articles.py automation/articles/*.json")
        return 2

    files = []
    for arg in sys.argv[1:]:
        expanded = glob.glob(arg) if "*" in arg else [arg]
        files.extend(expanded)

    if not files:
        print("No article JSON files found to validate.")
        return 0

    json_files = [f for f in files if f.endswith(".json") and os.path.isfile(f)]

    if not json_files:
        print("No .json files found to validate.")
        return 0

    all_slugs = {}
    total_errors = 0

    for filepath in sorted(json_files):
        filename = os.path.basename(filepath)
        errors = validate_article(filepath, all_slugs)

        if errors:
            print(f"\n❌ {filepath}:")
            for error in errors:
                print(f"   - {error}")
            total_errors += len(errors)
        else:
            print(f"✓ {filename}")

    print()
    if total_errors > 0:
        print(f"FAILED: {total_errors} error(s) in {len(json_files)} file(s)")
        return 1
    else:
        print(f"PASSED: {len(json_files)} file(s) validated successfully")
        return 0


if __name__ == "__main__":
    sys.exit(main())
