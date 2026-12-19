# REKSA STIMI — Design & Brand Architecture Document

**Date:** 2026-12-15  
**Scope:** STIMI YAPMI Makassar Brand Unification (Light/Dark Only) & Executive Management Campus Landing Page  
**Design Read:** `"Reading this as: executive management campus RPL landing page for Indonesian working professionals, in an authoritative institutional blue-and-slate academic style, dial ENERGY 1 / RHYTHM 1 / MOTION 1"`

---

## 1. Architectural Decision Log (MADR)

| # | Decision | Status | Rationale |
|---|----------|--------|-----------|
| 1 | Remove 7-color theme selector; retain **Light / Dark mode toggle only** | Accepted | Multi-color themes diluted institutional brand identity. STIMI YAPMI's official web (`stimiyapmim.ac.id`) and social presence use a disciplined blue + crisp Light/Dark system. |
| 2 | Adopt **STIMI YAPMI Brand Blue** (`#0066CC` Light / `#2997FF` Dark + `#062B66` Deep Navy + `#D97706` Academic Gold accent) | Accepted | Verified directly from `stimiyapmim.ac.id` stylesheets (`#0066CC`, `#0071E3`, `#2997FF`) and `public/icon-logo-reksa.png` (`#062B66` + gold). |
| 3 | Redesign Landing Page to **Executive Campus Split-Hero + Worker Profiles** | Accepted | Replaces generic SaaS centered-glow hero and emojis with real management worker photography, STIMI campus heritage (`1968`/`1986`, BAN-PT *Baik Sekali*), and crisp SVG icons. |
| 4 | Stage local photorealistic assets in `public/images/*.jpg` | Accepted | Provides immediate realistic imagery for Indonesian management workers and STIMI campus while keeping `<img>` paths easy to swap with official campus photography later. |

---

## 2. Color Tokens

- **Light Mode:** Canvas `#f5f7fb`, Surface `#ffffff`, Secondary Surface `#eaf1fb`, Primary `#0066cc`, Hover `#0052a3`, Deep Navy `#062b66`, Text `#0b1f3a`, Muted `#3b5578`, Outline `#c4d7f2` / `#dce7f7`.
- **Dark Mode:** Canvas `#070d19`, Surface `#0e172a`, Secondary Surface `#16223b`, Primary `#2997ff`, Hover `#60a5fa`, Text `#f1f5f9`, Muted `#9fb7d6`, Outline `rgba(59,130,246,0.28)`.

---

## 3. Public Landing Page Visual Assets (`public/images/`)

- `hero-management-team.webp` — Indonesian management professionals collaborating in an office meeting.
- `campus-stimi-yapmi.webp` — Indonesian management campus courtyard & royal-blue *jas almamater* students.
- `worker-operations.webp` — Operations manager / supervisor in glass corporate office.
- `worker-hr-finance.webp` — HR & Finance specialist at desk with laptop and reports.
- `worker-entrepreneur.webp` — Indonesian UMKM business owner in modern batik with business analytics.
- `worker-asn-diploma.webp` — Indonesian ASN professional & diploma graduate reviewing academic documents in a modern office.
- `worker-flexible-study.webp` — Working professional taking evening online LMS course via laptop.
