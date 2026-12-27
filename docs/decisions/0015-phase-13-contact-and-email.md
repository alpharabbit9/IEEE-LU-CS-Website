# 0015 — Phase 13: Contact form and email

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 13 — Contact Form & Email Service (CON-01..03)

## 1. Spam protection

A hidden field and a minimum fill time of 3 seconds, without a third-party CAPTCHA. A filled hidden
field gets the normal answer and is dropped; a too-fast form is refused openly, so a person can
resend. Shared by every public form (`common/bot-check`).

## 2. Email and limits

- Resend, through `EmailService` only. Without `RESEND_API_KEY`, development writes each email as a
  JSON file to `EMAIL_SINK_DIR` (git-ignored). Production without a key fails to send and logs it.
- The message is stored first; its email follows separately, so a slow provider never delays or
  loses a message. It goes to `chapter.email`, with the visitor as reply address.
- Public forms: 5 submissions per 10 minutes per visitor and form.

## 3. The visitor's address

The API sees the Next server as its only client, so per-visitor limits need the real address. The
proxy sends it in `x-client-ip` together with `PROXY_SHARED_SECRET`; the API believes it only with
the right secret. The proxy takes the **last** `x-forwarded-for` entry, the one written by our own
host. Required in the production backend; without it all visitors share one limit.

**To confirm in Phase 45:** that the chosen host writes that last entry itself.

## 4. Inbox

`contact.manage` (Executive and Super Admin). Statuses New, Read, Resolved, Spam; opening a new
message marks it read. No delete. The audit log records status changes only, never message text.

## 5. Map

Loaded only on request, so no visitor address goes to Google before that. No API key. No FAQ: it is
optional and no copy exists.

New dependency: `resend` (approved stack).
