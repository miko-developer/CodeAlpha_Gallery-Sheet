# APERTURE — Cinematic Image & Video Gallery

A premium, vanilla HTML/CSS/JS exhibition-style gallery. No frameworks, no build step — open `index.html` and it runs.

## Design concept

The whole piece borrows its structural language from photography itself: a **contact sheet / light table** aesthetic. The hero opens on a single "frame," a scrolling filmstrip anchors the bottom of the hero, and metadata reads like camera EXIF data (category · date · resolution) instead of generic tags.

- **Palette** — near-black charcoal (`#0b0b0d`) as the gallery wall, warm tungsten amber (`#e8a854`) as the spotlight accent, soft teal for motion/video content, warm paper (`#f5f0e8`) in light mode.
- **Type** — Fraunces (display serif) for titles, Inter for UI text, JetBrains Mono for metadata/labels — echoing camera-body typography.
- **Signature element** — the filmstrip ticker in the hero and the mono-set metadata tags on every card and lightbox panel.

## Features

- Cinematic hero with animated headline, scroll cue, and an auto-scrolling filmstrip
- Responsive masonry gallery (CSS columns) with staggered reveal-on-scroll
- Category filter chips + live search (title, category, tags) — no page reload
- Fullscreen lightbox: prev/next, keyboard arrows, swipe gestures, fullscreen, download, share, favorite
- 10 creative filters (B&W, vintage, sepia, warm, cool, contrast, dream, cinematic, neon…) applied live in the lightbox
- Native video playback with hover-preview autoplay on cards
- Favorites system persisted to `localStorage`
- Dark/light mode with persisted preference
- Animated stats dashboard, scroll progress bar, back-to-top, custom cursor (desktop), loading screen, empty state
- Fully responsive down to small mobile; keyboard-navigable; semantic HTML + ARIA labels

## Files

- `index.html` — structure
- `styles.css` — design system + all styling
- `script.js` — data, rendering, filtering/search, lightbox, and all interactions

## Notes

- Media is pulled from `picsum.photos` (stills) and MDN's public CC0 sample clips (video) purely as placeholder content — swap the `DATA` arrays in `script.js` for your own collection.
- No build tools or dependencies required.
