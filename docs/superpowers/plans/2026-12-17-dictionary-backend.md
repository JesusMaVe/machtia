# Dictionary Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Django endpoint `GET /api/diccionario/<palabra>/` that returns a normalized word card from the Free Dictionary API, cached in Mongo, plus a pre-fetch command and the frontend API client.

**Architecture:** New app `apps/diccionario`. Pure rules (`reglas.py`: validation, normalization, cache decision) have no Django/Mongo imports and are tested with plain `unittest`. `servicio.py` glues the cache model, the outside call and the rules; the view only maps its result to HTTP. Frontend gets `features/diccionario` with types + `diccionarioApi.buscar`.

**Tech Stack:** Django 4.2 + DRF 3.14, mongoengine 0.28, requests 2.31, `unittest` + `unittest.mock`; React/TS, vitest + msw.

**Spec:** `docs/superpowers/specs/2026-12-15-dictionary-design.md`

## Global Constraints

- Word pattern after `strip().lower()`: `^[a-z][a-z'-]{0,39}$`; anything else → 400, **no outbound call**.
- Outside URL: `https://api.dictionaryapi.dev/api/v2/entries/en/<palabra>`, timeout 5 s.
- Found entries never expire; not-found entries expire after 7 days.
- Timeout / connection error / 5xx / unparseable or non-list JSON → 503, nothing stored.
- Card limits: ≤ 3 meanings, ≤ 3 definitions per meaning, ≤ 5 synonyms.
- Endpoint uses `@api_view(['GET'])`, `@require_auth`, `@rate_limit_api` (existing decorators).
- Error bodies follow the existing shape: `{"status": "error", "message": "<texto en español>"}`.
- Spanish identifiers, matching the codebase; card JSON keys exactly as the spec: `palabra, fonetica, audio, audioLicencia, significados[{categoria, definiciones[{definicion, ejemplo}]}], sinonimos`.
- Backend tests run without a database: `cd machtia && python3 -m unittest apps.diccionario.test_reglas apps.diccionario.test_servicio`.

## Review Focus

1. **Messy user input** (`"  Coffee "`, `"COFFEE"`) → treated as `coffee`, one cache entry. Pinned in Task 1.
2. **Hostile / non-word input** (`"../admin"`, `"café"`, `"a b"`, 41 letters, `""`) → 400 and the outside API is never called. Pinned in Tasks 1 and 3.
3. **Upstream 200 with junk** (`{}`, `[]`, HTML) → 503, nothing cached (not a crash, not a cached empty card). Pinned in Task 2.
4. **Audio spread across entries** (first entry has no audio, second has `-us.mp3`; empty-string urls) → the US mp3 is picked; empty urls never returned. Pinned in Task 1.
5. **Two learners tapping the same new word at once** → no `NotUniqueError`; the save is an upsert. Pinned in Task 2.

---

### Task 1: Pure rules — validation, normalization, cache decision

**Files:**
- Create: `machtia/apps/diccionario/__init__.py` (empty)
- Create: `machtia/apps/diccionario/reglas.py`
- Test: `machtia/apps/diccionario/test_reglas.py`

**Interfaces:**
- Produces:
  - `limpiar_palabra(texto: str) -> str | None` — stripped+lowercased word, or `None` if it fails the pattern.
  - `normalizar(raw: list[dict]) -> dict` — the card dict (keys above).
  - `decidir_cache(encontrada: bool | None, actualizada: datetime | None, ahora: datetime) -> str` — `"encontrada"`, `"no_encontrada"` or `"consultar"`. `encontrada is None` means no cache entry.
  - Constants `DIAS_NO_ENCONTRADA = 7`.

- [ ] **Step 1: Write the failing tests** (`unittest.TestCase`, no Django imports)

```python
# limpiar_palabra
assert limpiar_palabra("  Coffee ") == "coffee"
assert limpiar_palabra("don't") == "don't"
assert limpiar_palabra("well-known") == "well-known"
for malo in ["", " ", "a b", "café", "../admin", "1st", "-ok", "a" * 41]:
    assert limpiar_palabra(malo) is None
assert limpiar_palabra("a" * 40) == "a" * 40

# normalizar — build RAW fixtures in the test file shaped like dictionaryapi.dev
# test_audio_prefiere_us: entry0 phonetics [{"audio": ""}, {"audio": ".../coffee-uk.mp3", "license": {...}}],
#   entry1 phonetics [{"audio": ".../coffee-us.mp3", "license": {"name": "BY-SA 3.0", "url": "u"}}]
assert card["audio"].endswith("-us.mp3")
assert card["audioLicencia"] == {"name": "BY-SA 3.0", "url": "u"}
# test_audio_sin_us_usa_el_primero_no_vacio -> uk url; test_sin_audio -> audio None, audioLicencia None
# test_fonetica: entry "phonetic" wins; else first non-empty phonetics[].text; else None
# test_limites: 5 meanings x 5 defs -> len(significados)==3, each len(definiciones)==3
# test_ejemplo_ausente -> {"definicion": "...", "ejemplo": None}
# test_sinonimos: meaning-level + definition-level, de-duplicated, order kept, len <= 5
assert set(card) == {"palabra", "fonetica", "audio", "audioLicencia", "significados", "sinonimos"}

# decidir_cache (ahora = datetime(2026, 12, 17, tzinfo=timezone.utc))
assert decidir_cache(None, None, ahora) == "consultar"
assert decidir_cache(True, ahora - timedelta(days=900), ahora) == "encontrada"
assert decidir_cache(False, ahora - timedelta(days=6), ahora) == "no_encontrada"
assert decidir_cache(False, ahora - timedelta(days=7), ahora) == "consultar"
```

- [ ] **Step 2: Run and confirm it fails**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_reglas`
Expected: `ModuleNotFoundError: No module named 'apps.diccionario.reglas'`

- [ ] **Step 3: Implement `reglas.py`**

Meanings are taken across all entries in order (first 3 overall); `palabra` is the first entry's `word`. Audio pick: scan all entries' phonetics, first non-empty url ending `-us.mp3`, else first non-empty url; licence is that phonetic's `license` or `None`.

- [ ] **Step 4: Run and confirm it passes**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_reglas`
Expected: `OK`

- [ ] **Step 5: Commit**

```bash
git add machtia/apps/diccionario/__init__.py machtia/apps/diccionario/reglas.py machtia/apps/diccionario/test_reglas.py
git commit -m "feat(diccionario): pure rules for word validation, card normalization and cache"
```

---

### Task 2: Cache model and lookup service

**Files:**
- Create: `machtia/apps/diccionario/apps.py` (`DiccionarioConfig`, `name = 'apps.diccionario'`)
- Create: `machtia/apps/diccionario/models.py`
- Create: `machtia/apps/diccionario/servicio.py`
- Modify: `machtia/config/settings.py` — add `'apps.diccionario'` to `INSTALLED_APPS` (needed for the management command in Task 4)
- Test: `machtia/apps/diccionario/test_servicio.py`

**Interfaces:**
- Consumes: Task 1 (`normalizar`, `decidir_cache`).
- Produces:
  - `EntradaDiccionario(Document)`: `palabra` (StringField, required, unique), `encontrada` (BooleanField), `datos` (DictField), `actualizada` (DateTimeField, UTC); `meta = {'collection': 'diccionario'}`.
  - `class ServicioNoDisponible(Exception)`
  - `consultar_api(palabra: str) -> list[dict] | None` — `None` on 404; raises `ServicioNoDisponible` on timeout, connection error, 5xx, bad JSON, or JSON that is not a non-empty list.
  - `buscar(palabra: str, ahora: datetime | None = None) -> dict | None` — expects an already-cleaned word; returns the card, `None` if not found; raises `ServicioNoDisponible`.

- [ ] **Step 1: Write the failing tests** (patch `apps.diccionario.servicio.requests.get` and `apps.diccionario.servicio.EntradaDiccionario`; no DB)

```python
# consultar_api
#   200 + RAW list          -> returns the list; requests.get called with
#                              "https://api.dictionaryapi.dev/api/v2/entries/en/coffee", timeout=5
#   404                     -> None
#   500                     -> raises ServicioNoDisponible
#   requests.Timeout        -> raises ServicioNoDisponible
#   200 + {} / [] / .json() raising ValueError -> raises ServicioNoDisponible
# buscar
#   cache found               -> returns stored datos, requests.get not called
#   cache not-found, 2 days   -> None, requests.get not called
#   cache not-found, 8 days   -> calls API again
#   miss + API list           -> returns normalizar(list); saved via
#        EntradaDiccionario.objects(palabra="coffee").update_one(upsert=True, set__encontrada=True,
#        set__datos=<card>, set__actualizada=ahora)
#   miss + API 404            -> None; update_one(upsert=True, set__encontrada=False, set__datos={}, ...)
#   miss + API down           -> raises ServicioNoDisponible; update_one NOT called
```

- [ ] **Step 2: Run and confirm it fails**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_servicio`
Expected: `ModuleNotFoundError` for `apps.diccionario.servicio`

- [ ] **Step 3: Implement `models.py` and `servicio.py`; register the app**

Read the cache with `EntradaDiccionario.objects(palabra=palabra).first()`. Save with `update_one(upsert=True, …)` so two simultaneous misses for the same word never raise `NotUniqueError`.

- [ ] **Step 4: Run both test modules**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_reglas apps.diccionario.test_servicio`
Expected: `OK`

- [ ] **Step 5: Commit**

```bash
git add machtia/apps/diccionario/apps.py machtia/apps/diccionario/models.py machtia/apps/diccionario/servicio.py machtia/apps/diccionario/test_servicio.py machtia/config/settings.py
git commit -m "feat(diccionario): Mongo cache and Free Dictionary lookup service"
```

---

### Task 3: Endpoint `GET /api/diccionario/<palabra>/`

**Files:**
- Create: `machtia/apps/diccionario/views.py`
- Create: `machtia/apps/diccionario/urls.py` — `path('<str:palabra>/', views.obtener_palabra, name='obtener_palabra')`
- Modify: `machtia/config/urls.py` — `path('api/diccionario/', include('apps.diccionario.urls'))`
- Test: `machtia/apps/diccionario/test_servicio.py` (add `VistaTests`)

**Interfaces:**
- Consumes: `limpiar_palabra` (Task 1), `buscar`, `ServicioNoDisponible` (Task 2).
- Produces: `obtener_palabra(request, palabra)` decorated `@api_view(['GET'])`, `@require_auth`, `@rate_limit_api`. Statuses and bodies:
  - 200 → the card dict
  - 400 → `{"status": "error", "message": "Solo se pueden buscar palabras sueltas en inglés"}`
  - 404 → `{"status": "error", "message": "Esa palabra no está en el diccionario"}`
  - 503 → `{"status": "error", "message": "El diccionario no está disponible, intenta de nuevo"}`

- [ ] **Step 1: Write the failing tests**

Put the logic in `_respuesta_palabra(palabra: str) -> Response` and test that, so tests skip auth and rate limiting; the decorated view only returns `_respuesta_palabra(palabra)`.

```python
# patch apps.diccionario.views.buscar
assert _respuesta_palabra("  Coffee ").status_code == 200   # buscar called with "coffee"
r = _respuesta_palabra("../admin"); assert r.status_code == 400; buscar.assert_not_called()
buscar.return_value = None          -> 404
buscar.side_effect = ServicioNoDisponible -> 503
```

Django `Response` needs settings: start the test module with `os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings"); django.setup()` inside `VistaTests.setUpClass` (settings requires `MONGODB_URI` in `.env`, already present locally; `mongoengine.connect` is lazy so no live DB is needed).

- [ ] **Step 2: Run and confirm it fails**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_servicio`
Expected: `ImportError` for `apps.diccionario.views`

- [ ] **Step 3: Implement the view, app urls and project url**

- [ ] **Step 4: Run tests, then a live smoke test**

Run: `cd machtia && python3 -m unittest apps.diccionario.test_reglas apps.diccionario.test_servicio` → `OK`
Then with the server running and a logged-in cookie/token: `curl -s -H "Authorization: Bearer $TOKEN" localhost:8000/api/diccionario/coffee/` → card with `"fonetica"`; `…/qwzx/` → 404; `…/a%20b/` → 400; no token → 401.

- [ ] **Step 5: Commit**

```bash
git add machtia/apps/diccionario/views.py machtia/apps/diccionario/urls.py machtia/apps/diccionario/test_servicio.py machtia/config/urls.py
git commit -m "feat(diccionario): authenticated word lookup endpoint"
```

---

### Task 4: `calentar_diccionario` management command

**Files:**
- Create: `machtia/apps/diccionario/management/__init__.py`, `management/commands/__init__.py`
- Create: `machtia/apps/diccionario/management/commands/calentar_diccionario.py`
- Test: `machtia/apps/diccionario/test_servicio.py` (add `CalentarTests`)

**Interfaces:**
- Consumes: `limpiar_palabra`, `buscar`, `ServicioNoDisponible`.
- Produces: `python manage.py calentar_diccionario <palabra> [<palabra> …]`. For each argument prints one line: `ok coffee`, `no encontrada qwzx`, `inválida a b`, `sin servicio latte`. Exit code 0 even if some words fail; continues past failures.

- [ ] **Step 1: Write the failing test** — `call_command("calentar_diccionario", "Coffee", "qwzx", "a b", stdout=out)` with `buscar` patched (`coffee` → card, `qwzx` → None); assert the output lines `ok coffee`, `no encontrada qwzx`, `inválida a b`, and `buscar` called twice.
- [ ] **Step 2: Run, expect `CommandError: Unknown command`.**
- [ ] **Step 3: Implement the command** (`nargs='+'`).
- [ ] **Step 4: Run tests → `OK`.**
- [ ] **Step 5: Commit** `feat(diccionario): command to pre-fetch dictionary words`

---

### Task 5: Frontend API client

**Files:**
- Create: `machita-front/src/features/diccionario/types/index.ts`
- Create: `machita-front/src/features/diccionario/api/diccionarioApi.ts`
- Create: `machita-front/src/features/diccionario/index.ts` (re-exports)
- Modify: `machita-front/src/test/mocks/handlers.ts` — handler for `${API_BASE_URL}/diccionario/:palabra/`
- Modify: `machita-front/src/test/mocks/data.ts` — `mockTarjetaPalabra`
- Test: `machita-front/src/features/diccionario/api/diccionarioApi.test.ts`

**Interfaces:**
- Produces:
  - `interface TarjetaPalabra { palabra: string; fonetica: string | null; audio: string | null; audioLicencia: { name: string; url: string } | null; significados: { categoria: string; definiciones: { definicion: string; ejemplo: string | null }[] }[]; sinonimos: string[] }`
  - `diccionarioApi.buscar(palabra: string): Promise<TarjetaPalabra>` — `fetchAPI(\`/diccionario/${encodeURIComponent(palabra)}/\`)`; errors surface as the existing `APIError` with `.status` 400/404/503.

- [ ] **Step 1: Write the failing tests** — mock handler returns `mockTarjetaPalabra` for `coffee`, 404 for `qwzx`, 503 for `latte`:

```ts
await expect(diccionarioApi.buscar("coffee")).resolves.toEqual(mockTarjetaPalabra);
await expect(diccionarioApi.buscar("qwzx")).rejects.toMatchObject({ status: 404 });
await expect(diccionarioApi.buscar("latte")).rejects.toMatchObject({ status: 503 });
```

- [ ] **Step 2: Run** `cd machita-front && npx vitest run src/features/diccionario` → fails (module not found).
- [ ] **Step 3: Implement types, client and index.**
- [ ] **Step 4: Run** the same command → pass; then `npx tsc --noEmit` → no errors.
- [ ] **Step 5: Commit** `feat(diccionario): frontend dictionary API client`

---

Not in this plan (per spec): the word card UI and tap-to-open behaviour (comes with the Lessons screens), and wiring `calentar_diccionario` to lesson words (comes with the English lessons rework).
