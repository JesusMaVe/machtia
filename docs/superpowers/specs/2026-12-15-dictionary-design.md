# Dictionary (Free Dictionary API) — design

## Why
Lessons need real pronunciation, IPA, definitions and examples without hand-writing them,
and learners can tap any word (in a lesson) to open its word card.

## Goals / non-goals
- Goal: one backend endpoint that returns a normalized word card for any single English word.
- Goal: lesson words are pre-fetched so lessons never wait on the outside service.
- Non-goal: phrases/sentences (the API only knows single words), translations, user word lists.
- Anti-goal: the frontend calling dictionaryapi.dev directly.

## Approaches
- **A. Django proxy + Mongo cache — chosen.** One data shape we own, fetched once per word,
  outside service off the critical path, fits "Django owns the rules".
- B. Frontend calls the API directly + backend enriches at seed: two code paths and shapes,
  every tap hits a free service with no SLA.
- C. Copy dictionary data into each lesson + live taps: duplicates data and still needs A or B.

## Design
- New Django app `apps/diccionario`, mounted at `/api/diccionario/`.
- `GET /api/diccionario/<palabra>/` — `require_auth` + `rate_limit_api`.
  - Input: trimmed, lowercased, must match `^[a-z][a-z'-]{0,39}$`; otherwise 400.
  - Cache hit (found) → 200 card. Cache hit (not found, < 7 days old) → 404.
  - Miss → call `https://api.dictionaryapi.dev/api/v2/entries/en/<palabra>` (5 s timeout).
    200 → normalize, store, return 200. 404 → store "not found", return 404.
    Timeout / 5xx / bad JSON → 503, nothing stored.
- Mongo collection `diccionario` (mongoengine `EntradaDiccionario`): `palabra` (unique),
  `encontrada`, `datos` (normalized card), `actualizada`. Found entries never expire.
- Normalized card (pure function `normalizar(raw)`):
  `palabra, fonetica, audio (US mp3 preferred, else first available, else null),
   audioLicencia, significados[{categoria, definiciones[{definicion, ejemplo|null}] ≤ 3}] ≤ 3,
   sinonimos ≤ 5`.
- Management command `calentar_diccionario <palabras…>` to pre-fetch words; wiring it to
  lesson words happens with the English lessons rework.
- Frontend: `features/diccionario` with `diccionarioApi.buscar(palabra)` and its types.
  The word card UI is designed in Paper with the Lessons screens.
- During an exercise, taps are disabled on the word being tested until "Check".

## Tests
- Python `unittest`, pure: `normalizar`, word validation, cache decision (hit/expired/miss).
- Frontend: `diccionarioApi` with msw (200 / 404 / 503).

## Left to the builder
Exact file split inside the app, error message copy, Spanish/English naming per existing style.
