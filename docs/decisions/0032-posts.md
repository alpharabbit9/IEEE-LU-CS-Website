# 0032 — Member posts (Phases 33–34)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **One review.** Posts register a `ContentAdapter` with the workflow of ADR 0028. There is no second
   state machine, queue or permission model.
2. **New package:** Tiptap (editor) in the frontend. The backend keeps using `sanitize-html`.
3. **Articles are a small, sanitised HTML subset**: the rich text of ADR 0012 plus code, rules and
   pictures. It is cleaned on write and again on read. A picture stays only if it is one of our own
   uploads, so a post cannot track readers or lose its pictures. The editor offers only what the API keeps.
4. **Reading time and excerpt** are worked out from the text when it is saved, at 200 words a minute.
5. **Bylines outlive a membership.** An author whose profile is closed is still named, without a link
   or a photo: published work is part of the archive.
