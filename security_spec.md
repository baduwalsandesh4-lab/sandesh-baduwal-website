# Security Specification — Sandesh Baduwal Personal Portfolio

## 1. Data Invariants

1. Only the verified owner account (`sandeshbaduwal18@gmail.com` with `email_verified == true`) can write to `siteConfig`, `education`, `skills`, `projects`, `gallery`, or `achievements`.
2. `siteConfig/published` is publicly readable; `siteConfig/draft` is strictly owner-only so unpublished edits stay private.
3. Visitors can submit messages to `contactMessages/{messageId}` (`read: false`, `createdAt == request.time`), with strict string length limits and no extra shadow keys.
4. `contactMessages` contain visitor PII (`email`, `name`, `message`), so `get`, `list`, `update`, and `delete` are strictly owner-only.
5. All document IDs are constrained by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. All bounded arrays (`tags`, `highlights`, `aboutHighlights`, `navItems`, `socialLinks`) enforce maximum lengths.
7. URL fields only permit `https://`, `http://`, or root-relative `/` paths (blocking `javascript:` and `data:` schemes).
8. Backend `/admin` password verification runs solely on the Express server using `scrypt` + `timingSafeEqual` and HMAC-signed Bearer session tokens held in React memory.

## 2. Dirty Dozen Attack Payloads

1. Unverified email spoof trying to overwrite `siteConfig/published`.
2. Non-owner Google account trying to create a `projects` item.
3. Unauthenticated visitor trying to read `siteConfig/draft`.
4. Unauthenticated visitor trying to list `contactMessages` (PII scraping).
5. Visitor submitting a `contactMessages` doc with `read: true` pre-set.
6. Visitor submitting a `contactMessages` doc with a shadow key (`isAdmin: true`).
7. Visitor submitting a forged client timestamp `createdAt` in `contactMessages`.
8. Oversized 10KB string injected into `contactMessages.message`.
9. Malformed document ID with path/control characters (`../admin`).
10. Invalid hex theme color (`"not-a-color"`) in `siteConfig/published`.
11. Unbounded tags array (`> 8` elements) on a `projects` document.
12. `javascript:alert(1)` URL injected into `projects.liveUrl`.
