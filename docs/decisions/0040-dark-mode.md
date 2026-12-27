# 0040 — Dark mode (Phase 43)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **The system decides until the visitor does.** The choice is kept for a year in the cookie `theme`,
   which holds nothing else, so the server sends the right colours with the first byte.
2. **No script for the first paint.** Without a choice, plain CSS follows `prefers-color-scheme`. The
   dark values therefore stand twice in `tokens.css`; a test keeps them equal.
3. **The switch** is in the header from `lg` and in the menu below it. It shows both faces and lets CSS
   choose, because the server cannot know what the system prefers. Transitions are off for the moment of
   switching.
4. **Always light:** results of a certificate check (design.md §11) and the tile under a partner’s logo,
   since most logos are drawn for white paper.
