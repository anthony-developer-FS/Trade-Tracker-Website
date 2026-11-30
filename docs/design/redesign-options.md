# Pop Market redesign

The team chose the Pop Market direction, and it is now the site's only theme (`assets/css/themes/popmarket.css`). Blueprint, Nocturne, the old Daylight theme and the preview switcher were removed.

- **Look:** mint paper with halftone dots, ink outlines, hard offset shadows, cobalt / tangerine / lemon blocks, oversized wide display type, left-aligned landing hero.
- **Night mode:** same outlines on an ink-black sheet, with orange shadows. Toggle and saved choice work as before (`global.js`).
- **Fonts:** Unbounded (display), Schibsted Grotesk (text), DM Mono (figures), self-hosted in `assets/fonts/`. No requests go to Google.
- **Motion:** one CSS-only staggered entrance on page load; it is skipped when the visitor prefers reduced motion.
- **Structure:** HTML, IDs, JS and Supabase wiring are unchanged. All styling reads the tokens at the top of the theme file, so colors, fonts and radii change in one place.
