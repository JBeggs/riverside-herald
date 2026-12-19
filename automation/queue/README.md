# Article Queue

This directory contains queue files that define upcoming articles for Cursor Cloud Agents to research and draft.

## Queue File Format

Queue files are JSON files named with the date they should be processed (e.g., `2024-01-15.json`).

### Schema

```json
{
  "date": "2024-01-15",
  "items": [
    {
      "topic": "Brief topic description",
      "category": "category-uuid-here",
      "category_slug": "world-news",
      "angle": "Specific angle or focus for the article",
      "source_urls": [
        "https://reuters.com/...",
        "https://apnews.com/..."
      ],
      "notes": "Optional additional context or requirements"
    }
  ]
}
```

### Fields

| Field | Required | Description |
|-------|----------|-------------|
| `date` | Yes | ISO date string (YYYY-MM-DD) for when this queue should be processed |
| `items` | Yes | Array of article specifications |
| `items[].topic` | Yes | Brief description of the news topic |
| `items[].category` | Yes | UUID of the Riverside Herald category |
| `items[].category_slug` | Yes | Human-readable category slug for reference |
| `items[].angle` | Yes | Specific angle or focus for the article |
| `items[].source_urls` | Yes | Array of at least 2 reputable source URLs |
| `items[].notes` | No | Additional context, requirements, or instructions |

## Adding Daily Leads

1. Create a new JSON file named `YYYY-MM-DD.json` for the target date
2. Add news topics with at least 2 source URLs each
3. Commit and push to trigger the pipeline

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

See `example-queue.json` for a complete example.
