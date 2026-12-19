# Riverside Herald Article Automation

This directory contains the automated article publishing pipeline for Riverside Herald, enabling Cursor Cloud Agents to draft articles in PRs and publish them when merged to `main`.

## Overview

```
automation/
├── scripts/           # Python scripts for the pipeline
│   ├── publish_article.py      # Publish articles to Riverside Herald API
│   ├── fetch_commons_photo.py  # Download CC/PD images from Wikimedia Commons
│   ├── cursor_research.py      # Trigger backend research pipeline
│   ├── validate_articles.py    # Validate article JSON for CI
│   └── test_pipeline.py        # Unit tests for the pipeline
├── queue/             # Queue files for upcoming articles
│   ├── README.md
│   └── example-queue.json
├── articles/          # Article JSON files ready for publishing
│   └── README.md
├── AGENT_BRIEF.md     # Editorial guidelines for Cursor Cloud Agents
└── README.md          # This file
```

## Setup Instructions

### GitHub Actions Secrets

To enable automated publishing, the repository owner needs to add these secrets in GitHub:

**Settings → Secrets and variables → Actions → New repository secret**

| Secret Name | Description |
|------------|-------------|
| `RIVERSIDE_HERALD_EMAIL` | Email/username for the Riverside Herald API |
| `RIVERSIDE_HERALD_PASSWORD` | Password for the Riverside Herald API |

### Local Development

For local testing, either:

1. Set environment variables:
   ```bash
   export RIVERSIDE_HERALD_EMAIL="your-email@example.com"
   export RIVERSIDE_HERALD_PASSWORD="your-password"
   ```

2. Or create a credentials file at `/home/box/.secrets/riverside-herald.env`:
   ```
   RIVERSIDE_HERALD_EMAIL=your-email@example.com
   RIVERSIDE_HERALD_PASSWORD=your-password
   ```

## Workflow

### 1. Drafting Articles (Cursor Cloud Agents)

1. Agent picks up a queue file from `automation/queue/`
2. Researches topic following `AGENT_BRIEF.md` guidelines
3. Creates article JSON in `automation/articles/<slug>.json`
4. Runs validation: `python3 automation/scripts/validate_articles.py automation/articles/*.json`
5. Opens PR against `main`

### 2. PR Validation (GitHub Actions)

When a PR touches `automation/**`:
- Runs Python syntax checks on all scripts
- Validates all article JSONs in `automation/articles/`
- Fails if any validation errors

### 3. Publishing (GitHub Actions)

When PR merges to `main` and touches `automation/articles/*.json`:
- Identifies new/changed article JSONs
- Runs `publish_article.py` for each
- Idempotent: already-published slugs are safely skipped

## Scripts Reference

### publish_article.py

```bash
# Publish an article
python3 automation/scripts/publish_article.py article.json

# Publish as draft
python3 automation/scripts/publish_article.py article.json --status draft

# Dry run (validate only)
python3 automation/scripts/publish_article.py article.json --dry-run

# Override category
python3 automation/scripts/publish_article.py article.json --category UUID
```

### fetch_commons_photo.py

```bash
# Search for images
python3 automation/scripts/fetch_commons_photo.py search "search terms"

# Get images from a Wikipedia page
python3 automation/scripts/fetch_commons_photo.py page "Page Title"

# Download a specific image
python3 automation/scripts/fetch_commons_photo.py get "File:Example.jpg" output.jpg
```

### validate_articles.py

```bash
# Validate specific files
python3 automation/scripts/validate_articles.py automation/articles/article1.json

# Validate all articles
python3 automation/scripts/validate_articles.py automation/articles/*.json
```

### cursor_research.py

```bash
# Start research on a topic
python3 automation/scripts/cursor_research.py start spec.json

# Poll research status
python3 automation/scripts/cursor_research.py poll ARTICLE_ID

# Inspect article
python3 automation/scripts/cursor_research.py inspect ARTICLE_ID
```

### test_pipeline.py

```bash
# Run all pipeline tests
python3 automation/scripts/test_pipeline.py
```

## Article JSON Schema

```json
{
  "title": "Article Title",
  "slug": "article-slug-2024-01-15",
  "subtitle": "Brief subtitle",
  "excerpt": "Article excerpt",
  "category": "category-uuid",
  "content": "<p>HTML content with <a href='https://source.com'>source links</a></p><h2>Sources</h2>",
  "hero_image": {
    "commons_file": "File:Example.jpg",
    "alt": "Alt text",
    "caption": "Photo by Author, CC BY-SA 4.0, via Wikimedia Commons"
  }
}
```

See `articles/README.md` for full schema documentation.

## Editorial Guidelines

See `AGENT_BRIEF.md` for complete editorial standards including:
- Factual reporting requirements
- Source citation standards
- Hero image requirements (CC/PD from Wikimedia Commons only)
- Allowed HTML tags
- Pre-PR validation checklist

## Troubleshooting

### Validation Fails

1. Check error messages from `validate_articles.py`
2. Common issues:
   - Missing required fields
   - Slug doesn't end with `-YYYY-MM-DD`
   - Less than 2 source links
   - Missing `<h2>Sources</h2>` section
   - Disallowed HTML tags
   - Invalid category UUID

### Publishing Fails

1. Check credentials are set correctly
2. Run with `--dry-run` first to validate
3. Check if slug already exists (idempotent skip)
4. Review API error messages in output

### Hero Image Issues

1. Ensure image is from Wikimedia Commons
2. Verify license is CC BY, CC BY-SA, CC0, or Public Domain
3. Check caption includes photographer + license + "via Wikimedia Commons"
