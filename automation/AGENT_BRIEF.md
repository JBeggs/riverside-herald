# Cursor Cloud Agent Editorial Brief

This document provides standing instructions for Cursor Cloud Agents drafting articles for Riverside Herald.

## Editorial Standards

### Strictly Factual Reporting

- **No spin or opinion**: Report facts only. Do not editorialize or inject personal viewpoints.
- **Neutral tone**: Use objective, wire-service style language.
- **Verification required**: Every claim must be verifiable from at least 2 independent, reputable outlets.
- **Attribution**: Attribute all information to its source.

### Source Requirements

1. **Minimum 2 sources**: Every article must cite at least 2 independent, reputable news sources.
2. **Reputable outlets only**: Use established news organizations (Reuters, AP, BBC, major newspapers, official government sources).
3. **Inline citations**: Include clickable links within the article body where information is referenced.
4. **Sources section**: End every article with a `<h2>Sources</h2>` section listing all sources.

### Link Formatting

All external links must use this format:

```html
<a href="https://..." target="_blank" rel="noopener noreferrer">Link Text</a>
```

## Hero Image Requirements

### Allowed Sources

- **Wikimedia Commons only**: Use `fetch_commons_photo.py` to find and download images.
- **CC/PD licenses only**: Only Creative Commons (CC BY, CC BY-SA, CC0) or Public Domain images.
- **NO AI-generated images**: AI-generated hero images are strictly prohibited.

### Required Attribution

Every hero image caption must include:
1. Photographer/creator name
2. License (e.g., "CC BY-SA 4.0")
3. "via Wikimedia Commons"

Example caption:
```
Photo by John Smith, CC BY-SA 4.0, via Wikimedia Commons
```

### Finding Images

```bash
# Search Commons for relevant images
python3 automation/scripts/fetch_commons_photo.py search "topic keywords"

# Find images used on a Wikipedia page
python3 automation/scripts/fetch_commons_photo.py page "Wikipedia Page Title"

# Verify license before including
python3 automation/scripts/fetch_commons_photo.py get "File:Example.jpg" /tmp/test.jpg
```

Only images marked "OK" (CC/PD license) in the search output should be used.

## Article Structure

### Required Elements

1. **Title**: Clear, factual headline (max 200 chars)
2. **Slug**: URL-safe, ending in `-YYYY-MM-DD`
3. **Subtitle**: Brief context (max 300 chars)
4. **Excerpt**: 1-2 sentence summary for previews
5. **Content**: Well-structured HTML with:
   - Opening paragraph summarizing the story
   - Body paragraphs with inline source links
   - `<h2>Sources</h2>` section at the end
6. **Category**: Appropriate category UUID

### Allowed HTML Tags

```
p, br, strong, em, u, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, a
```

### Allowed `<a>` Attributes

```
href, title, target, rel
```

## Pre-PR Checklist

Before opening a PR, run these commands:

### 1. Validate Article JSON

```bash
python3 automation/scripts/validate_articles.py automation/articles/your-article-2024-01-15.json
```

This checks:
- Valid JSON structure
- All required fields present
- Valid category UUID
- Only allowed HTML tags
- At least 2 source links
- Sources section present
- Hero image attribution (if applicable)

### 2. Dry-Run Publish Test

```bash
python3 automation/scripts/publish_article.py automation/articles/your-article-2024-01-15.json --dry-run
```

This validates the article would be accepted by the API without actually creating it.

### 3. Run Pipeline Tests

```bash
python3 automation/scripts/test_pipeline.py
```

Ensures the pipeline scripts are working correctly.

## Workflow Summary

1. **Receive queue item** with topic, angle, and source URLs
2. **Research** the topic using provided sources and additional reputable outlets
3. **Find hero image** on Wikimedia Commons (CC/PD only)
4. **Write article** following editorial standards
5. **Create JSON file** in `automation/articles/` with proper naming
6. **Validate** using `validate_articles.py`
7. **Test** with `publish_article.py --dry-run`
8. **Open PR** against `main`

## Category Reference

| Category | UUID | Slug |
|----------|------|------|
| World News | `b6b446a9-abb7-46e0-9ceb-8a568d4563a8` | world-news |
| Local News | `c8e72f1a-5b3d-4a9e-b6c1-2d8f4e7a9b0c` | local-news |
| Politics | `d9f83g2b-6c4e-5b0f-c7d2-3e9g5f8b0d1e` | politics |
| Business | `e0g94h3c-7d5f-6c1g-d8e3-4f0h6g9c1e2f` | business |
| Sports | `f1h05i4d-8e6g-7d2h-e9f4-5g1i7h0d2f3g` | sports |
| Entertainment | `g2i16j5e-9f7h-8e3i-f0g5-6h2j8i1e3g4h` | entertainment |
| Technology | `h3j27k6f-0g8i-9f4j-g1h6-7i3k9j2f4h5i` | technology |
| Health | `i4k38l7g-1h9j-0g5k-h2i7-8j4l0k3g5i6j` | health |
| Science | `j5l49m8h-2i0k-1h6l-i3j8-9k5m1l4h6j7k` | science |

## Common Mistakes to Avoid

1. **Missing source links**: Every article needs at least 2 clickable https:// links
2. **Missing Sources section**: Always end with `<h2>Sources</h2>`
3. **Bad HTML tags**: Only use allowed tags listed above
4. **Wrong slug format**: Slug must end with `-YYYY-MM-DD`
5. **Missing hero attribution**: Caption must credit photographer + license + Wikimedia
6. **AI-generated images**: Never use AI-generated hero images
7. **Opinion in news**: Keep reporting strictly factual and neutral
