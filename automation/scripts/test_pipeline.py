#!/usr/bin/env python3
"""Unit tests for the article publishing pipeline.

Usage:
  python3 test_pipeline.py

Runs validation tests with temporary fixtures to verify:
  - validate_articles.py correctly accepts valid articles
  - validate_articles.py correctly rejects invalid articles
  - publish_article.py --dry-run validates without network calls
"""
import json
import os
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
VALIDATE_SCRIPT = os.path.join(SCRIPT_DIR, "validate_articles.py")
PUBLISH_SCRIPT = os.path.join(SCRIPT_DIR, "publish_article.py")


def run_validate(files):
    """Run validate_articles.py on given files, return (exit_code, stdout, stderr)."""
    result = subprocess.run(
        [sys.executable, VALIDATE_SCRIPT] + files,
        capture_output=True,
        text=True,
    )
    return result.returncode, result.stdout, result.stderr


def run_publish_dry(filepath):
    """Run publish_article.py --dry-run on a file, return (exit_code, stdout, stderr)."""
    result = subprocess.run(
        [sys.executable, PUBLISH_SCRIPT, filepath, "--dry-run"],
        capture_output=True,
        text=True,
        env={**os.environ, "RIVERSIDE_HERALD_EMAIL": "test@example.com",
             "RIVERSIDE_HERALD_PASSWORD": "testpass"},
    )
    return result.returncode, result.stdout, result.stderr


VALID_ARTICLE = {
    "title": "Test Article About Local News",
    "slug": "test-article-about-local-news-2024-01-15",
    "subtitle": "A test subtitle for the article",
    "excerpt": "This is a test excerpt for the article about local news events.",
    "category": "b6b446a9-abb7-46e0-9ceb-8a568d4563a8",
    "content": """<p>This is the first paragraph of the article with 
<a href="https://example.com/source1" target="_blank" rel="noopener noreferrer">a source link</a>.</p>
<p>This is another paragraph with important information and 
<a href="https://reuters.com/article/123" target="_blank" rel="noopener noreferrer">another source</a>.</p>
<h2>Sources</h2>
<ul>
<li><a href="https://example.com/source1" target="_blank" rel="noopener noreferrer">Example Source</a></li>
<li><a href="https://reuters.com/article/123" target="_blank" rel="noopener noreferrer">Reuters</a></li>
</ul>""",
}

VALID_ARTICLE_WITH_HERO = {
    **VALID_ARTICLE,
    "slug": "test-article-with-hero-2024-01-15",
    "hero_image": {
        "commons_file": "File:Example_photo.jpg",
        "alt": "A descriptive alt text for accessibility",
        "caption": "Photo by John Doe, CC BY-SA 4.0, via Wikimedia Commons",
    },
}

INVALID_MISSING_FIELDS = {
    "title": "Missing Fields Article",
}

INVALID_BAD_HTML = {
    "title": "Bad HTML Article",
    "slug": "bad-html-article-2024-01-15",
    "subtitle": "Test",
    "excerpt": "Test excerpt",
    "category": "b6b446a9-abb7-46e0-9ceb-8a568d4563a8",
    "content": """<p>Content with <script>alert('bad')</script> and 
<a href="https://source1.com">link1</a> <a href="https://source2.com">link2</a></p>
<h2>Sources</h2>""",
}

INVALID_NO_SOURCES = {
    "title": "No Sources Article",
    "slug": "no-sources-article-2024-01-15",
    "subtitle": "Test",
    "excerpt": "Test excerpt",
    "category": "b6b446a9-abb7-46e0-9ceb-8a568d4563a8",
    "content": "<p>Content without any source links or sources section.</p>",
}

INVALID_BAD_CATEGORY = {
    "title": "Bad Category Article",
    "slug": "bad-category-article-2024-01-15",
    "subtitle": "Test",
    "excerpt": "Test excerpt",
    "category": "not-a-valid-uuid",
    "content": """<p>Content with <a href="https://source1.com">link1</a> and 
<a href="https://source2.com">link2</a></p><h2>Sources</h2>""",
}

INVALID_HERO_NO_ATTRIBUTION = {
    **VALID_ARTICLE,
    "slug": "hero-no-attribution-2024-01-15",
    "hero_image": {
        "commons_file": "File:Example.jpg",
        "alt": "Alt text",
        "caption": "Just a caption without proper attribution",
    },
}

INVALID_SLUG_NO_DATE = {
    **VALID_ARTICLE,
    "slug": "article-without-date-suffix",
}


def test_valid_article():
    """Test that a valid article passes validation."""
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".json", prefix="test-article-about-local-news-2024-01-15",
        delete=False
    ) as f:
        json.dump(VALID_ARTICLE, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code != 0:
                print(f"FAIL: Valid article should pass validation")
                print(f"  stdout: {stdout}")
                print(f"  stderr: {stderr}")
                return False
            print("PASS: Valid article passes validation")
            return True
        finally:
            os.unlink(f.name)


def test_valid_article_with_hero():
    """Test that a valid article with hero image passes validation."""
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".json", prefix="test-article-with-hero-2024-01-15",
        delete=False
    ) as f:
        json.dump(VALID_ARTICLE_WITH_HERO, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code != 0:
                print(f"FAIL: Valid article with hero should pass validation")
                print(f"  stdout: {stdout}")
                print(f"  stderr: {stderr}")
                return False
            print("PASS: Valid article with hero image passes validation")
            return True
        finally:
            os.unlink(f.name)


def test_missing_fields():
    """Test that article missing required fields fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_MISSING_FIELDS, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Article missing fields should fail validation")
                return False
            if "Missing or empty required field" not in stdout:
                print(f"FAIL: Expected 'Missing or empty required field' error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Missing fields correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_bad_html():
    """Test that article with disallowed HTML tags fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_BAD_HTML, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Article with bad HTML should fail validation")
                return False
            if "disallowed tag <script>" not in stdout:
                print(f"FAIL: Expected 'disallowed tag <script>' error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Bad HTML correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_no_sources():
    """Test that article without sources fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_NO_SOURCES, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Article without sources should fail validation")
                return False
            if "source links" not in stdout.lower() or "sources" not in stdout.lower():
                print(f"FAIL: Expected source-related errors")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Missing sources correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_bad_category():
    """Test that article with invalid category UUID fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_BAD_CATEGORY, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Article with bad category should fail validation")
                return False
            if "Invalid category UUID" not in stdout:
                print(f"FAIL: Expected 'Invalid category UUID' error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Bad category UUID correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_hero_no_attribution():
    """Test that hero image without attribution fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_HERO_NO_ATTRIBUTION, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Hero image without attribution should fail validation")
                return False
            if "attribution" not in stdout.lower():
                print(f"FAIL: Expected attribution error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Hero image without attribution correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_slug_no_date():
    """Test that slug without date suffix fails validation."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(INVALID_SLUG_NO_DATE, f)
        f.flush()
        try:
            code, stdout, stderr = run_validate([f.name])
            if code == 0:
                print("FAIL: Slug without date should fail validation")
                return False
            if "YYYY-MM-DD" not in stdout:
                print(f"FAIL: Expected date format error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Slug without date correctly rejected")
            return True
        finally:
            os.unlink(f.name)


def test_duplicate_slugs():
    """Test that duplicate slugs across files fail validation."""
    article1 = {**VALID_ARTICLE, "slug": "duplicate-slug-2024-01-15"}
    article2 = {**VALID_ARTICLE, "slug": "duplicate-slug-2024-01-15"}

    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f1, \
         tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f2:
        json.dump(article1, f1)
        json.dump(article2, f2)
        f1.flush()
        f2.flush()
        try:
            code, stdout, stderr = run_validate([f1.name, f2.name])
            if code == 0:
                print("FAIL: Duplicate slugs should fail validation")
                return False
            if "Duplicate slug" not in stdout:
                print(f"FAIL: Expected 'Duplicate slug' error")
                print(f"  stdout: {stdout}")
                return False
            print("PASS: Duplicate slugs correctly rejected")
            return True
        finally:
            os.unlink(f1.name)
            os.unlink(f2.name)


def test_publish_dry_run():
    """Test that publish_article.py --dry-run works with valid article."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump(VALID_ARTICLE, f)
        f.flush()
        try:
            code, stdout, stderr = run_publish_dry(f.name)
            if "DRY RUN" not in stdout:
                print(f"FAIL: Expected 'DRY RUN' output from publish --dry-run")
                print(f"  stdout: {stdout}")
                print(f"  stderr: {stderr}")
                return False
            print("PASS: publish_article.py --dry-run works correctly")
            return True
        finally:
            os.unlink(f.name)


def test_no_files():
    """Test that validation succeeds cleanly when no files are provided."""
    with tempfile.TemporaryDirectory() as tmpdir:
        empty_glob = os.path.join(tmpdir, "*.json")
        code, stdout, stderr = run_validate([empty_glob])
        if code != 0:
            print(f"FAIL: Validation should succeed with no files")
            print(f"  stdout: {stdout}")
            return False
        print("PASS: No files validation succeeds cleanly")
        return True


def main():
    print("=" * 60)
    print("Running article pipeline tests")
    print("=" * 60)
    print()

    tests = [
        test_valid_article,
        test_valid_article_with_hero,
        test_missing_fields,
        test_bad_html,
        test_no_sources,
        test_bad_category,
        test_hero_no_attribution,
        test_slug_no_date,
        test_duplicate_slugs,
        test_publish_dry_run,
        test_no_files,
    ]

    passed = 0
    failed = 0

    for test in tests:
        try:
            if test():
                passed += 1
            else:
                failed += 1
        except Exception as e:
            print(f"ERROR in {test.__name__}: {e}")
            failed += 1

    print()
    print("=" * 60)
    print(f"Results: {passed} passed, {failed} failed")
    print("=" * 60)

    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
