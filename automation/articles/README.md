# Article JSON Files

This directory contains article JSON files ready for publishing to Riverside Herald.

## File Naming Convention

Files must be named `<slug>.json` where the slug ends with the publication date:

```
my-article-title-2024-01-15.json
climate-summit-agreement-2024-01-15.json
```

## Article JSON Schema

```json
{
  "title": "Article Title (max 200 chars)",
  "slug": "article-slug-2024-01-15",
  "subtitle": "Brief subtitle (max 300 chars)",
  "excerpt": "Article excerpt for previews and SEO",
  "category": "b6b446a9-abb7-46e0-9ceb-8a568d4563a8",
  "content": "<p>HTML content...</p>",
  "hero_image": {
    "commons_file": "File:Example.jpg",
    "alt": "Descriptive alt text",
    "caption": "Photo by Author Name, CC BY-SA 4.0, via Wikimedia Commons"
  },
  "seo_title": "Optional SEO title",
  "seo_description": "Optional SEO description",
  "is_breaking_news": false,
  "read_time_minutes": 5
}
```

### Required Fields

| Field | Description |
|-------|-------------|
| `title` | Article headline (max 200 characters) |
| `slug` | URL slug, must end with `-YYYY-MM-DD` |
| `subtitle` | Brief subtitle (max 300 characters) |
| `excerpt` | Short description for previews |
| `category` | Category UUID (see list below) |
| `content` | HTML content with allowed tags only |

### Optional Fields

| Field | Description |
|-------|-------------|
| `hero_image` | Object with `commons_file`, `alt`, `caption` |
| `seo_title` | Custom SEO title |
| `seo_description` | Custom meta description |
| `is_breaking_news` | Boolean for breaking news flag |
| `read_time_minutes` | Estimated reading time |

### Hero Image Requirements

When including a hero image:

- **`commons_file`**: Must be a Wikimedia Commons file (e.g., `File:Example.jpg`)
- **`alt`**: Descriptive alt text for accessibility
- **`caption`**: Must include photographer credit, license, and "via Wikimedia Commons"

**Important**: Only real Creative Commons (CC BY, CC BY-SA) or Public Domain photos from Wikimedia Commons are allowed. AI-generated images are strictly prohibited.

### Content HTML Requirements

Allowed tags:
- `p`, `br`
- `strong`, `em`, `u`
- `h1`, `h2`, `h3`, `h4`, `h5`, `h6`
- `ul`, `ol`, `li`
- `blockquote`
- `a` (with `href`, `title`, `target`, `rel` attributes only)

Requirements:
- At least 2 clickable `<a href="https://...">` source links
- Must include a `<h2>Sources</h2>` section
- All external links should have `target="_blank" rel="noopener noreferrer"`

## Category UUIDs

| Category | UUID |
|----------|------|
| World News | `b6b446a9-abb7-46e0-9ceb-8a568d4563a8` |
| Local News | `c8e72f1a-5b3d-4a9e-b6c1-2d8f4e7a9b0c` |
| Politics | `d9f83g2b-6c4e-5b0f-c7d2-3e9g5f8b0d1e` |
| Business | `e0g94h3c-7d5f-6c1g-d8e3-4f0h6g9c1e2f` |
| Sports | `f1h05i4d-8e6g-7d2h-e9f4-5g1i7h0d2f3g` |
| Entertainment | `g2i16j5e-9f7h-8e3i-f0g5-6h2j8i1e3g4h` |
| Technology | `h3j27k6f-0g8i-9f4j-g1h6-7i3k9j2f4h5i` |
| Health | `i4k38l7g-1h9j-0g5k-h2i7-8j4l0k3g5i6j` |
| Science | `j5l49m8h-2i0k-1h6l-i3j8-9k5m1l4h6j7k` |

## Validation

Before committing, validate your article:

```bash
python3 automation/scripts/validate_articles.py automation/articles/your-article.json
```

For dry-run publishing test:

```bash
python3 automation/scripts/publish_article.py automation/articles/your-article.json --dry-run
```
