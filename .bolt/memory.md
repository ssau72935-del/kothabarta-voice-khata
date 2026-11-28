# Project memory

## Product intent & audience

- **Kothabarta**: voice-first digital ledger (Khata) app for Indian small shopkeepers.
- Theme: Livelihoods & Small Businesses.
- Core flow: recording a customer credit (Udhar) or cash sale entry entirely by voice.
- Single-tenant prototype (no auth/sign-in); data persists across reloads via Supabase.
- Language support: Bengali (bn-IN), Hindi (hi-IN), English (en-IN).

## Brand personality & voice

- Trustworthy, practical, accessible to non-tech-savvy shopkeepers.
- Indian fintech feel; bilingual/multilingual UX with locale-aware voice feedback.
- Confirmation phrasing examples: "Added 600 rupees credit for Rahim Chacha."

## Visual design & UX direction

- Mobile-first layout; large bottom-positioned mic button is the primary CTA.
- Deep green / ocean blue high-contrast fintech palette; white/light surfaces for readability.
- Top summary cards: "Total Credit Given" and "Today's Sales".
- Pulse-ring animation on mic during active listening.
- Bottom-sheet confirmation flow for reviewing parsed entry before saving.
- Clean visual "Recent Transactions" ledger list below summary.
- Language selector dropdown exposed on home screen.
- Tailwind CSS with custom design tokens (green/ocean palette) in tailwind config.
- Lucide React icons only; no extra UI/icon packages.
- Google Fonts imported via index.css.

## Decisions, constraints & rationale

- Persistence via Supabase; RLS policies use `anon, authenticated` (single-tenant prototype).
- Voice input uses Web Speech API (SpeechRecognition); works best in Chrome — "Try Sample Voice" button provided as fallback for testing on all browsers.
- Voice feedback uses SpeechSynthesis API with locale selected from language dropdown.
- Smart parser extracts: customer name, item+amount pairs, total, transaction type (credit/cash) from free-form spoken sentences.
- Path alias `@/` → `src/` for imports.
- Avoid undefined Tailwind color tokens (e.g., `error-500`) — keep references aligned to config tokens.
- Typecheck and build must pass; remove unused state/vars.

## Open questions & assumptions

- Browser support for live speech recognition is limited (Chrome preferred); assumed acceptable for a prototype.
- Parser logic is heuristic/regex-based; complex or ambiguous sentences may not parse correctly — no NLP backend.
- Single-tenant model assumed; no multi-user or shop-level partitioning yet.
- Currency hardcoded to ₹ (INR).
- No editing/deleting of transactions in current flow.
- Voice feedback language mapping tied to dropdown selection; assumes available TTS voices per locale.