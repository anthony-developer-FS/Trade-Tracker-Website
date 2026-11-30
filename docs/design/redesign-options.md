# Redesign options (team review)

Three visual directions, all driven by theme files in `assets/css/themes/`. HTML structure, IDs, JS and Supabase wiring are unchanged. Fonts are self-hosted in `assets/fonts/` (no requests to Google).

| Design | Theme file | Home mode | Feel |
| --- | --- | --- | --- |
| Blueprint | `blueprint.css` | Day | Graph-paper drafting table, cobalt ink, monospaced figures, left-aligned. Night mode is a true blueprint. |
| Nocturne | `nocturne.css` | Night | Pine-black with brass hairlines and glow, serif headlines, centered. Day mode is pale sage. |
| Pop Market | `popmarket.css` | Day | Mint paper, ink outlines, hard shadows, cobalt/tangerine/lemon, oversized wide type. |

## Preview

`assets/js/design-preview.js` (temporary) adds a floating picker and `?design=blueprint|nocturne|popmarket|original`. Serve the repo root with any static server (for example `python3 -m http.server`) and open `index.html`.

## Shipping one

1. In every page, point the theme `<link>` at the chosen file (replace `daylight.css`).
2. For Nocturne, set `data-theme-lock="dark"` on `index.html` so the landing page opens dark.
3. Delete `assets/js/design-preview.js` and its `<script>` line from every page, and delete unused fonts and theme files.
