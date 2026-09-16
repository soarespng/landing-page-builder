# Studio architecture

This document is the living specification for the incremental renderer migration. It describes the target flow and records what is actually active at each gate. A target described here is not considered implemented until its phase is marked approved.

## Current state

Migration status: **Phase 4 implemented and technically validated, awaiting human visual and functional review**.

- `@puckeditor/core` is installed; the deprecated predecessor is absent.
- `src/puck/config.ts` contains all 24 registered components after five incremental batches.
- `?studio=1` now opens Puck as the primary visual editor; the former Studio remains temporarily available at `?studio=legacy` for project-data migration and comparison until Phase 5 is approved.
- Generated preview and SSR export use the same `PuckPage` component and Puck `<Render>` call.
- `?engine=puck` remains only as a temporary Phase 1–3 regression fixture and will be removed in Phase 5.
- No legacy renderer, registry, alias, CSS file or test has been removed.

Package decision: the deprecated `@measured/puck` package was removed before closing Phase 0. The migration uses its maintained successor, `@puckeditor/core`.

## Target flow

```text
RawBusiness
    │
    ▼
Normalizer ───────────────► NormalizedBusiness
    │                              │
    ├────────► Availability ───────┤
    ├────────► Compliance ─────────┤
    └────────► PagePlan ───────────┤
                                   ▼
                         Puck config + Puck data
                                   │
                    ┌──────────────┴──────────────┐
                    ▼                             ▼
             Editor: <Puck>               Output: <Render>
                                                  │
                                      ┌───────────┴───────────┐
                                      ▼                       ▼
                                   Preview                  Export
                              (browser render)       (SSR/build-time render)
```

The target has one component dispatch authority: the component key in Puck data selects `config.components[componentId]`. Preview and export consume the same config, data and `<Render>` call.

## Ownership boundaries

The existing domain layer remains authoritative for:

- raw-business normalization;
- content availability;
- compliance and trust constraints;
- copy and art-direction decisions;
- page planning and rhythm;
- selection of data supported by evidence.

Puck will be responsible for:

- the component catalog exposed to the editor;
- component fields and edit permissions;
- dispatch from component ID to renderer;
- editable page data;
- the shared preview/export render path.

Puck must not infer legal claims, read crawler JSON inside component renderers, or replace normalization, compliance, availability, trust, art direction or page planning.

## Migration gates

| Phase | Scope | State |
|---|---|---|
| 0 | Dependency, inert config, living architecture specification | Approved and validated |
| 1 | Two real components rendered in parallel behind `?engine=puck` | Approved and validated |
| 2 | Three identity root configs and semantic token wrappers | Approved and validated |
| 3 | Complete catalog migrated incrementally | 24/24 implemented and tested; final human gate pending |
| 4 | Puck becomes editor and shared preview/export runtime | Implemented and tested; human gate pending |
| 5 | Proven legacy paths and temporary migration code removed | Not started |
| 6 | Final architecture and extension contracts documented | Not started |

No phase advances until its tests pass and its human-review gate is approved. Legacy code is removed only after its replacement is active and proven in parallel.

## Naming direction

New architectural identifiers will use identity names rather than names inherited from the original reference sites:

- `warm-burgundy`
- `editorial-forest`
- `navy-mint`

New component IDs follow `namespace.role.variant`, for example `practice.editorial-accordion` and `hero.split-media`. Historical family names may exist only as documented compatibility aliases during migration and must be removed or converted by a data migration before final cleanup.

## Phase log

### Phase 0

Added `@puckeditor/core` and the empty configuration. There is deliberately no route, feature flag, editor integration, renderer integration or runtime import yet. Build and current-runtime validation are the Phase 0 gate evidence.

### Phase 1

The parallel route `?engine=puck` renders `hero.full-bleed-editorial` and `practice.editorial-accordion` with Puck `<Render>`. Both component definitions resolve their display props from `NormalizedBusiness` supplied as resolver metadata; their render functions do not access crawler JSON.

The proof deliberately reuses the current visual components through a temporary structural adapter. The legacy renderer remains the default and no old implementation was removed. Automated QA stores a legacy document whose practice section has a different historical variant but selects `practice.editorial-accordion`; the resulting DOM contains the editorial accordion and not the source variant markup. Comparative screenshots are stored under `exports/puck-phase-1/`.

### Phase 2

Three Puck configs share the proven Phase 1 component definitions and provide identity-specific root configs: `warm-burgundy`, `editorial-forest` and `navy-mint`. Each root owns semantic colors and the `data-identity`, `data-geometry`, `data-motion`, `data-surface-usage`, `data-imagery` and `data-mood` attributes consumed by the existing token CSS.

During the parallel migration the root also emits the historical `data-family` value through the pre-existing `familyForIdentity` compatibility boundary. This is temporary because family-specific polish selectors still depend on that attribute; no new Puck identifier uses the historical names. The alias must remain until the equivalent selectors are migrated and is removed in the cleanup gate.

Phase 2 QA renders all three roots through `?engine=puck&identity=…`, changes geometry and motion through Puck root data, and checks computed styles for button, card and image. Visual references for the current runtime and Puck roots are stored under `exports/puck-phase-2/`.

### Phase 3 — batch 1

The first batch adds `navigation.inline-editorial`, `content.editorial-profile`, `process.split-sequence` and `social-proof.editorial-grid`. Together with the two Phase 1 components, the isolated Puck route now renders six catalog components. Their display data is resolved from `NormalizedBusiness`; no renderer reads crawler JSON.

The profile image and review fields use availability-aware `resolveFields`. Reputation fields are evidence-derived and read-only, and `resolvePermissions` prevents editing an empty review component. The identity root now preserves the structural `.ja-site` wrapper needed by the existing editorial CSS variables; this is a visual compatibility adapter, not a second dispatch path.

Automated QA imports the same rich business into the legacy and Puck paths, requires exactly one instance of each new component and three normalized reviews, checks the identity and engine markers, and fails on console errors. Component-level before/Puck screenshots are stored under `exports/puck-phase-3/batch-1/`. This batch was approved before batch 2 began.

### Phase 3 — batch 2

The second batch completes the Editorial Forest page boundary with `location.editorial-map` and `footer.editorial-columns`, then starts Warm Burgundy with `navigation.inline-warm` and `hero.split-portrait`. Location rendering derives the Maps embed only from normalized coordinates, address or city; the hero exposes media and reputation controls only when availability supports them.

Warm navigation and hero live behind structural names and do not introduce historical model names into the Puck API. Their temporary CSS classes preserve the existing visual implementation until the cleanup phase. The proof route accepts `proof=warm` to render this isolated batch without changing the active Studio runtime.

Batch 2 QA compares the four components against the legacy renderer using the same imported business, requires a real map iframe in the editorial location, verifies non-empty brand/headline/introduction content, and fails on console or page errors. Comparative screenshots are stored under `exports/puck-phase-3/batch-2/`. This batch was approved before batch 3 began.

### Phase 3 — batch 3

The third batch adds the remaining Warm Burgundy content core: `practice.interactive-topic-selector`, `process.horizontal-timeline`, `social-proof.rating-summary` and `location.warm-map`. Practice areas, process copy, reputation, review tags and location data are all selected from `NormalizedBusiness`; availability and permissions suppress unsupported editing states instead of manufacturing content.

The QA fixture explicitly makes the optional practice section visible in its saved legacy document because the current page planner hides that section for the selected lead. This is test-only state equivalent to a Studio visibility edit and does not change domain planning. The comparison records the legacy editorial selection of one area and the normalized Puck selection of two supported areas. It additionally exercises the interactive topic change, requires four process steps, three real reviews and one Maps embed, and fails on empty or duplicated renderers and console errors.

Comparative screenshots are stored under `exports/puck-phase-3/batch-3/`. This batch was approved before the five-component batch 4 began.

### Phase 3 — batch 4

By explicit review agreement, the remaining catalog work is split into two five-component sessions. Batch 4 completes Warm Burgundy with `footer.compact-brand` and starts Navy Mint with `navigation.inline-structured`, `hero.split-media`, `content.structured-statement` and `practice.editorial-list`.

Navy Mint components receive a local structural compatibility scope so their current CSS variables remain isolated from the already migrated identities. Puck-facing names remain structural. Hero media and reputation fields are availability-aware; practice areas come from normalized supported signals and the renderer is disabled when no area exists.

QA compares all five components against the legacy runtime with the same imported business, explicitly exposes the optional practice section in the fixture, verifies non-empty business name, headline and statement, requires two supported practice areas, exercises the first practice accordion and fails on console errors. Comparative screenshots are stored under `exports/puck-phase-3/batch-4/`. This batch was approved before batch 5 began.

### Phase 3 — batch 5

The final catalog batch completes Navy Mint with `process.numbered-grid`, `social-proof.compact-grid`, `faq.wide-accordion`, `location.structured-map` and `footer.structured-columns`. Process, reviews, location, map links and footer identity resolve from `NormalizedBusiness`; review and location fields use availability-aware field visibility and permissions. The FAQ uses a small, editable set of safe questions derived from normalized category context and does not invoke the legacy copy engine inside the renderer.

QA compares each component with the legacy runtime, requires three process steps, three real reviews, an interactive FAQ, a real Maps iframe, the final contact action and the business identity in the footer. The Puck proof intentionally exposes three FAQ entries while the legacy page currently exposes four; this is a bounded content difference, while the visual component and interaction remain equivalent. Comparative screenshots are stored under `exports/puck-phase-3/batch-5/`.

The catalog coverage test compares the 24 IDs in `component-registry.ts` with `config.components`, rejects missing, duplicate or unexpected implementations, and currently reports 24/24. This completed catalog became the input to Phase 4 only after the Phase 3 human gate was approved.

### Phase 4

The primary `?studio=1` route now mounts `<Puck config={config}>`. `src/puck/runtime.tsx` is the shared conversion and rendering boundary: it converts visible `BuilderDocument` sections to Puck data, resolves normalized business data, applies identity root tokens and exposes `PuckPage`, whose implementation is the single Puck `<Render>` call used by both browser preview and SSR export.

Puck changes are persisted as `puckData` inside the existing `advocacia-builder-preview` payload. Opening a generated preview reads that exact data, so component field edits no longer pass through or get reconstructed by the historical `section.kind + variant` renderer. A requested preview identity retargets each component by semantic registry role, preserves compatible editorial props such as headline and introduction, and omits roles unsupported by the requested identity.

`generateStaticHtml` renders `PuckPage` with `react-dom/server`. The Puck Studio export action inlines the active stylesheets for an independent HTML download. The parity test changes a Puck hero headline and compares the preview markup with the markup inside the SSR export; they are identical. Browser QA additionally edits the headline through the real Puck field UI, verifies persistence in preview, forces Editorial Forest and confirms the edit remains visible.

Visual QA covers rich, medium and poor data across 390, 820 and 1440 pixels for all three identities (27 screenshots), checking the active Puck engine, correct identity root, horizontal overflow and browser errors. Artifacts and the machine-readable report are stored under `exports/puck-phase-4/`.

The historical Studio and legacy renderer files have not been deleted. They are inactive on the primary Studio/preview/export paths and remain only for the required human gate and Phase 5 cleanup. Phase 5 must not begin until this Phase 4 result is approved.
