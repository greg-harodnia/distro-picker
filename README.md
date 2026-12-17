# Linux Distribution Picker

A modern Linux distribution picker built with SvelteKit to help users find the perfect Linux distribution for their needs based on gaming, development, user-friendliness, and other criteria.

![Linux Distro Picker](https://img.shields.io/badge/Svelte-5.50.1-orange) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue)

### Install dependencies

```bash
bun install
```

### Environment

Copy `.env.example` to `.env.local` and set `PUBLIC_SUPABASE_URL` to your
Supabase project URL. It is read at build time by the client (`$env/static/public`)
and by the CSP `connect-src` / preconnect tags in `src/app.html`. The same
variable must be set in the Vercel project settings, or the build fails.

### Start development server

```bash
bun --bun vite dev
```

### Create production build

```bash
bun --bun vite build
```

### Preview production build

```bash
bun --bun vite preview
```

## 🚀 Caching (Vercel)

`vercel.json` sets `Cache-Control` per path pattern. Two rules to keep in mind:

- **Order matters.** Vercel applies *every* matching rule and, for the same
  header key, the **last** match wins. The generic page rule
  (`/((?!api|be/api).*)`) therefore has to stay **above** the asset rules —
  otherwise it overwrites their longer TTLs. It covers the prerendered blog
  pages at both `/blog/...` and `/be/blog/...`, while API routes stay excluded.
- **Fonts are self-hosted** in `static/fonts/` and cached for a year
  (`max-age=31536000`). Their filenames are not content-hashed, so a font
  update only reaches returning visitors after the TTL expires.
- **Sitemap `lastmod`** comes from the last git commit of the files each page
  renders (`scripts/gen-sitemap.ts`). Vercel clones with limited history, so
  anything older than the clone depth reports the oldest fetched commit instead
  of its real date. Set `VERCEL_DEEP_CLONE=1` in the project's environment
  variables for accurate dates; Google ignores `lastmod` it cannot trust.
- **Like counts are baked at build time** (`scripts/gen-likes.ts`) into
  `src/lib/distro-likes.json`, so the prerendered grid ships real numbers
  instead of a row of zeros; a failed fetch keeps the previous snapshot and the
  build still succeeds. The client refreshes them after load through
  `/api/likes`, whose GET is CDN-cached for six hours and tagged; a successful
  like purges that tag, so the new count reaches everyone on their next request
  and the TTL is only a backstop. A liker never waits on the cache either: the
  click is applied optimistically and the `POST` returns the new count.

| Path | TTL |
|------|-----|
| `/internal/immutable/*` (JS/CSS) | 1 year, immutable (set by `adapter-vercel`) |
| `/fonts/*.woff2` | 1 year |
| `/screenshots/*/*`, `/*.webp`, `/*.svg`, `/*.png` | 7 days |
| HTML pages (including `/blog` and `/be/blog`) | 1 day, stale-while-revalidate 7 days |
| `/api/likes` (GET) | 6 hours, stale-while-revalidate 1 hour (set by the handler) |
| `/api/blog/stats` (GET) | 6 hours, stale-while-revalidate 1 hour (set by the handler) |
| Other `/api/*` | not cached |

## 📝 Blog

Blog posts live as Markdown files in `src/lib/blog/posts/`:

```
posts/
├── <slug>.<lang>.md     e.g. dont-use-obs.en.md
```

- Each file starts with a `---` frontmatter block: `title`, `date`, optional `description`, `pinned` and `updated`.
  - `date` is the publish date and is what the post header shows.
  - `updated` is the last meaningful edit; it becomes the schema.org `dateModified` of the `BlogPosting`. Leave it out (or stale) and search engines keep seeing the post as untouched since `date`.
- A post is served in the URL's locale; if no `<slug>.<lang>.md` exists, the English file is used as the default fallback.
- Post images live in `static/blog/images/` and are embedded with a root-absolute path, e.g. `![OpenGL](/blog/images/opengl.webp)`. The path has to start with `/blog/images/` because a post is reachable both as `/blog/<slug>` and `/be/blog/<slug>`, so a relative path would resolve against a different directory per locale. Vercel caches these files for 7 days (see `vercel.json`).
- Blog pages are **prerendered** (`prerender = true`): the markdown is read and rendered into static HTML at build time, so every post and the index keep canonical, hreflang and JSON-LD `BlogPosting` while loading from the edge with no serverless cold start. View/like counters are fetched in the browser after hydration through `/api/blog/stats` (on the index) or `/api/blog/<slug>/stats` (on a post).
- **Views & likes** are stored in Supabase. Apply the migrations in `supabase/migrations/` in order (`0001`–`0004`) in your Supabase project (SQL editor). Without them, the counters simply show 0 and the current visit/like is still tracked locally.

## 📁 Project Structure

```
distro-picker/
├── docs/
│   ├── SEO.png
│   └── SEO_mobile.png
├── scripts/
│   ├── check-quiz.ts         # `bun run check:quiz`
│   ├── gen-likes.ts          # `prebuild`: writes src/lib/distro-likes.json
│   └── gen-sitemap.ts        # `prebuild`: writes static/sitemap.xml
├── supabase/migrations/      # Apply in order in the Supabase SQL editor
├── src/
│   ├── app.css
│   ├── app.html
│   ├── hooks.server.ts           # Rewrites <html lang> per URL during prerender
│   ├── lib/
│   │   ├── actions/
│   │   │   └── dragScroll.ts
│   │   ├── blog/
│   │   │   ├── content.ts        # Frontmatter parsing + locale fallback
│   │   │   ├── markdown.ts
│   │   │   ├── posts/            # <slug>.<lang>.md
│   │   │   └── types.ts
│   │   ├── components/
│   │   │   ├── icons/
│   │   │   ├── modals/           # Modal.svelte + one component per dialog
│   │   │   ├── BackLink.svelte
│   │   │   ├── BlogLink.svelte
│   │   │   ├── Confetti.svelte
│   │   │   ├── DistroDetails.svelte
│   │   │   ├── DistroGrid.svelte
│   │   │   ├── DistroTierSection.svelte
│   │   │   ├── ErrorDisplay.svelte
│   │   │   ├── FilterGroup.svelte
│   │   │   ├── GalleryStage.svelte   # Interactive screenshot viewer (swipe, anchored pinch-zoom)
│   │   │   ├── LanguageToggle.svelte
│   │   │   ├── OptimizedImage.svelte
│   │   │   ├── PageTopBar.svelte
│   │   │   ├── Quiz.svelte
│   │   │   ├── ScreenshotGallery.svelte # Stage + filmstrip, shared by modal and distro page
│   │   │   ├── TagFilter.svelte
│   │   │   ├── ThemeToggle.svelte
│   │   │   └── galleryState.svelte.ts   # Shared index/preload state for both gallery surfaces
│   │   ├── i18n/
│   │   │   ├── locale.ts
│   │   │   └── translations.ts
│   │   ├── locales/
│   │   │   ├── types.ts      # Type definitions
│   │   │   ├── en.json       # English (bundled: default + fallback)
│   │   │   └── be.json       # Belarusian (fetched on demand for /be)
│   │   ├── stores/
│   │   │   ├── core/
│   │   │   │   └── filters.ts       # Pure filter engine (tiers, tag matching)
│   │   │   ├── state/
│   │   │   │   └── catalog.svelte.ts # Shared picker state (runes singleton)
│   │   │   └── theme.ts
│   │   ├── types/
│   │   │   └── quiz.ts
│   │   ├── utils/
│   │   │   ├── body.ts
│   │   │   ├── data.ts
│   │   │   ├── index.ts
│   │   │   ├── logoContrast.ts
│   │   │   ├── storage.ts
│   │   │   ├── validation.ts
│   │   │   └── warmup.ts
│   │   ├── distro-likes.json      # Generated by `prebuild`; like counts baked into the HTML
│   │   ├── distros.json
│   │   ├── distros.ts
│   │   ├── quiz-results.ts
│   │   ├── screenshots.ts        # Shared static/screenshots discovery
│   │   ├── seo.ts
│   │   ├── supabase.ts
│   │   ├── tagGroups.ts
│   │   └── types.ts
│   └── routes/
│       ├── +layout.server.js     # Returns the locale from the URL (`/` -> en, `/be` -> be)
│       ├── +layout.ts            # Loads the active locale's translations
│       ├── +layout.svelte        # Seeds the locale store, canonical + hreflang
│       └── [[lang]]/             # Optional locale segment
│           ├── +page.server.ts
│           ├── +page.svelte
│           ├── blog/             # Prerendered (prerender = true)
│           │   ├── +page.server.ts
│           │   ├── +page.svelte
│           │   └── [slug]/{+page.server.ts,+page.svelte}
│           └── distro/[id]/
│               ├── +page.server.ts   # entries() prerenders both /distro/x and /be/distro/x
│               └── +page.svelte
├── static/
│   ├── blog/images/          # Images embedded in blog posts
│   ├── fonts/                # Self-hosted Ubuntu / Geist Mono / Instrument Serif
│   ├── screenshots/          # Distro screenshots
│   ├── .nojekyll
│   ├── llms.txt, llms-full.txt
│   ├── robots.txt
│   ├── sitemap.xml           # Generated by `prebuild`; includes both language variants
│   └── *.webp/*.svg          # Distro logo images
├── vercel.json               # Security + cache headers (Vercel)
├── package.json
├── svelte.config.js
└── tsconfig.json
```

## 🗄️ Database Structure (Supabase)

Schemas live in `supabase/migrations/` and are applied by hand in the Supabase
SQL editor, in numeric order.

### `distros` table

| Column | Type | Description |
|--------|------|-------------|
| id | text | Primary key (same as `id` in distros.json) |
| likes | integer | Number of likes |

### `blog_posts` table

| Column | Type | Description |
|--------|------|-------------|
| slug | text | Primary key (post slug) |
| views | integer | View count |
| likes | integer | Like count |

### `messages` table

| Column | Type | Description |
|--------|------|-------------|
| id | bigint | Identity primary key |
| name / email / message | text | Contact form fields (length-checked) |
| created_at | timestamptz | Insert time |

RLS is enabled on all three tables. The `anon` role has **SELECT only** on
`distros`/`blog_posts`; counters are mutated through the `SECURITY DEFINER`
functions created in `0004_atomic_counters.sql`, which apply a delta in a
single atomic statement so concurrent likes/views cannot overwrite each other.
`messages` is insert-only — submissions are not readable with the anon key.

## 🌐 Supported Languages

The language is part of the URL, so every version is prerendered as static,
indexable HTML:

| Language | Code | Native Name | URL |
|----------|------|-------------|-----|
| English (default, `x-default`) | `en` | English | `/`, `/distro/{id}` |
| Belarusian | `be` | Беларуская | `/be`, `/be/distro/{id}` |

### How it works

1. **URL is the source of truth** - `/` serves English, `/be` serves
   Belarusian. The root layout reads `params.lang` and seeds the locale store
   *before* rendering, so the emitted HTML (title, description, content,
   JSON-LD, `<html lang>`) matches the URL. No JavaScript required to see the
   right language — search engines and AI crawlers get the full Belarusian
   content directly in the response body.
2. **Switching** - the language toggle renders real links between language
   variants (crawlers can discover `/be` from them), so the choice survives
   bookmarks and shared links. Choosing a language stores an explicit
   preference in `localStorage`, used only by the auto-redirect below — the
   URL remains the source of truth for what is rendered. There is no hash
   state.
3. **Auto-redirect (client-side only)** - after a full page load of an
   English page, visitors with a Belarusian preference — an explicit stored
   choice, `be`-family browser language, or the `Europe/Minsk` timezone — are
   redirected to the `/be` equivalent (e.g. `/distro/mint` → `/be/distro/mint`).
   Since this runs only in the browser *after* the English HTML is served,
   crawlers (which don't run the app's JavaScript) always see — and index —
   the English version; it never affects the prerendered output.
4. **SEO** - each page emits self-referencing canonical plus
   `hreflang="en"` / `hreflang="be"` / `hreflang="x-default"` alternates, and
   the sitemap lists both variants. `src/hooks.server.ts` rewrites
   `<html lang>` per URL at build time.

### Translations

English (`en`) is bundled statically — it is the default locale *and* the
fallback for every other one. Other locales are fetched on demand: the root
layout's `load` awaits the active locale before rendering (`be.json` is a
separate chunk, so an English page never downloads it). Missing keys fall back
to English.

### SEO

The app has a great SEO score (a11y is 96 due to tag color contrasts in the light theme).

![SEO Analysis](docs/SEO.png)

<br>**Find Your Perfect Linux Distribution Today! 🐧**
