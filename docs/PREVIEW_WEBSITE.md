# Website design and preview

The preview branch uses **AyurVani** (working title) as the identity for the Ayurvedic chanting collection.

## Deployment

- Production: GitHub Pages, `main`.
- Development: Cloudflare Pages, `preview`, project `ah-sloka-chanting-preview`.
- Framework: None; build command: `exit 0`; output directory: repository root.
- Merge to main only after approval. Do not deploy a preview subfolder to production.

## Site map

- `index.html` — homepage
- `collections.html` — chanting library
- `purpose.html` — project purpose and chanting practice
- `about.html` — Vaidya Jayagopal Parla and sources
- `guide.html` — reading guide
- `foundational.html`, `herbs.html`, `chapter-11.html`, `chapter-12.html` — original collections

Shared identity is in `brand.css`; existing collection layout, audio, search and data are managed by the original files. Do not alter Sanskrit or audio mappings during branding work.

## Regression checklist before merging

- Home, library, purpose, about, reading guide and all four collections open.
- Every page uses the same brand header, main navigation, search and footer.
- On desktop and phone, no horizontal page overflow; all links can be reached.
- Search for Sanskrit and Roman text; result opens the correct verse and highlights it.
- Chapter 11 normal and slow continuous recordings play and pause.
- Chapter 12 individual recordings play and pause, and verse index scrolls to the right verse.
- Check herbs and foundational recording controls.
- Confirm Devanagari, phonetic Roman and IAST remain unchanged.
- Review biography, project motivation, name and an approved portrait with the project owner.
- This documentation is for the preview; publishing is not considered verified until the new hosted pages are visible.
