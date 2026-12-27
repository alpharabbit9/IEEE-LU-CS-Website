# 0035 — Gallery (Phases 37–38)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **Access:** the new permission `gallery.manage`; a Department Admin also needs the GALLERY section.
2. **Uploads take three steps**, because photos of up to 15 MB are too large for the website's server:
   the API gives out signed addresses in the private bucket, the browser sends the files there, and the
   API then checks, shrinks (2560 px) and strips each one before it becomes public.
3. **Videos** are only embedded from YouTube (its no-cookie player) or Vimeo. The tile is drawn by us; nothing is
   fetched from them until a visitor presses play.
4. **Not in schema.md:** `width` and `height` on `gallery_items`, so the page can keep the space of a
   picture that has not loaded yet.
5. **Limits:** one live album per event, 500 items per album. Empty albums are not public.
6. **Known limitation:** a file that was sent but never confirmed stays in the private bucket under
   `uploads/`. Nobody can see it, and nothing clears it automatically yet.
