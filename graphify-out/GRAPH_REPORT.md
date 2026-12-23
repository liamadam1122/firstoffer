# Graph Report - firstoffer  (2026-12-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1321 nodes · 3528 edges · 62 communities (46 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d95e226d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- paid-access.ts
- session.ts
- stack-screen.tsx
- download-screen.tsx
- useAppState
- lib/first-jobs.ts
- arbeitsagentur.ts
- store.ts
- LoginPanel.tsx
- Icons.tsx
- job.ts
- bundle
- local-places.ts
- lib.rs
- fetchRetry
- entitlements.ts
- find-public-email.ts
- account.ts
- DocsClient.tsx
- taste.ts
- next
- firstoffer
- settings-screen.tsx
- compilerOptions
- MainActivity.java
- env
- AppShell
- jooble.ts
- devDependencies
- careerjet.ts
- ExampleInstrumentedTest.java
- desktop
- with
- steps
- package.json
- apps.yml
- outputs
- on
- dependencies
- android
- Sign-in
- publish
- Job sources
- scripts
- eslint.config.mjs
- default.json
- capacitor.config.ts
- AGENTS.md
- sw.js
- firstoffer
- SwipeDeck.tsx
- .mcp.json
- CLAUDE.md
- @types/react@^19

## God Nodes (most connected - your core abstractions)
1. `next` - 52 edges
2. `fetchRetry()` - 50 edges
3. `StackScreen()` - 48 edges
4. `AccountPage()` - 39 edges
5. `AppShell()` - 39 edges
6. `react` - 36 edges
7. `loadFirstJobs()` - 33 edges
8. `useAppState()` - 30 edges
9. `useHasHydrated()` - 26 edges
10. `isFirstJobTitle()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `submit()` --calls--> `setBilling()`  [EXTRACTED]
  src/components/Paywall.tsx → src/lib/store.ts
- `pinFor()` --calls--> `closestPin()`  [EXTRACTED]
  src/lib/careerjet.ts → src/lib/nearby.ts
- `pinFor()` --calls--> `closestPin()`  [EXTRACTED]
  src/lib/sources/jooble.ts → src/lib/nearby.ts
- `pinFor()` --calls--> `closestPin()`  [EXTRACTED]
  src/lib/sources/meta-ads.ts → src/lib/nearby.ts
- `pinFor()` --calls--> `closestPin()`  [EXTRACTED]
  src/lib/sources/reed.ts → src/lib/nearby.ts

## Import Cycles
- None detected.

## Communities (62 total, 16 thin omitted)

### Community 0 - "paid-access.ts"
Cohesion: 0.06
Nodes (79): stripe, stopBilling(), ENDED, POST(), inflight, oneCharge(), Outcome, POST() (+71 more)

### Community 1 - "session.ts"
Cohesion: 0.08
Nodes (78): POST(), POST(), POST(), POST(), POST(), DELETE(), GET(), POST() (+70 more)

### Community 2 - "stack-screen.tsx"
Cohesion: 0.05
Nodes (96): AccountPage(), applyCoords(), approximateLocation(), hobbiesChangedAtFor(), identityReady(), pickPhoto(), saveAccount(), say() (+88 more)

### Community 3 - "download-screen.tsx"
Cohesion: 0.06
Nodes (55): DownloadScreen(), FILE_LABEL, FILE_NOTE, FileDownload(), IN_APP_MENU, IosSteps(), LeaveInAppBrowser(), NAMES (+47 more)

### Community 4 - "useAppState"
Cohesion: 0.19
Nodes (23): SignOutButton(), BillingInner(), cancelPlan(), lockDevice(), openPortal(), BillingPage(), formatDay(), SavedNote (+15 more)

### Community 6 - "lib/first-jobs.ts"
Cohesion: 0.10
Nodes (38): paidInternship(), StatedEffort, statedEffort(), ageDays(), asJob(), defined(), fresh(), GhDetail (+30 more)

### Community 7 - "arbeitsagentur.ts"
Cohesion: 0.10
Nodes (38): companyAccent(), firstJobRole(), Pin, arbeitsagenturCovers(), BaHit, effortOf(), loadArbeitsagentur(), search() (+30 more)

### Community 8 - "store.ts"
Cohesion: 0.05
Nodes (73): AccountSync(), schedule(), syncNow(), pull(), Pulled, push(), bulletsForJob(), extractSchoolish() (+65 more)

### Community 9 - "LoginPanel.tsx"
Cohesion: 0.14
Nodes (26): firebase, ConfirmIdentity(), confirm(), EASE, GoogleG(), LoginContext, LoginPanel(), finish() (+18 more)

### Community 10 - "Icons.tsx"
Cohesion: 0.14
Nodes (23): framer-motion, AppHandoffScreen(), AppLoginPage(), metadata, HomePage(), PROMISES, rise, ROLES (+15 more)

### Community 11 - "job.ts"
Cohesion: 0.13
Nodes (24): FIRST_JOB_FALLBACKS, AdzunaResult, CURRENCY, loadAdzuna(), money(), statedPay(), validDate(), WORDS (+16 more)

### Community 12 - "bundle"
Cohesion: 0.07
Nodes (29): app, security, windows, build, frontendDist, bundle, active, category (+21 more)

### Community 13 - "local-places.ts"
Cohesion: 0.11
Nodes (26): formatDistance(), labelDistance(), addressOf(), ALL_KINDS, EXTRA_KINDS, extraKindKeys(), Kind, kindOf() (+18 more)

### Community 14 - "lib.rs"
Cohesion: 0.13
Nodes (18): APP_SCHEME, auth_target(), decide(), handle_links(), init_script(), mail_and_marked_links_go_outside(), Nav, Allow (+10 more)

### Community 15 - "fetchRetry"
Cohesion: 0.14
Nodes (21): GET(), Hit, label(), fetchPage(), fetchJson(), closestPin(), fetchHits(), geoCache (+13 more)

### Community 16 - "entitlements.ts"
Cohesion: 0.15
Nodes (22): clampDistance(), GET(), maxDuration, clampDistance(), GET(), DistanceUnit, readUnit(), toKm() (+14 more)

### Community 17 - "find-public-email.ts"
Cohesion: 0.16
Nodes (23): addHits(), cache, concat(), findPublicEmails(), FoundAddress, hostRank(), isPublicHttps(), linkScore() (+15 more)

### Community 18 - "account.ts"
Cohesion: 0.16
Nodes (22): react, FinishScreen(), FinishPage(), metadata, LoginScreen(), exchange(), LoginPage(), metadata (+14 more)

### Community 20 - "DocsClient.tsx"
Cohesion: 0.20
Nodes (8): DocsClient(), Tab, DocsPage(), catalog, FALLBACK_JOBS, getJobById(), SEED_JOBS, updateApplicationDocs()

### Community 21 - "taste.ts"
Cohesion: 0.05
Nodes (59): ResumePage(), TastePicker(), toggle(), Heard(), Learned(), NOUN, TuneSheet(), save() (+51 more)

### Community 23 - "firstoffer"
Cohesion: 0.09
Nodes (19): Android signing key (do this before many people install it), App Store / Google Play later, firstoffer apps, How it's built, Make a release (the normal way), Warnings people will see (and how to remove them), apps, data rules (+11 more)

### Community 24 - "settings-screen.tsx"
Cohesion: 0.21
Nodes (17): metadata, SettingsPage(), accountCall(), DeleteSection(), cleanUp(), removeGoogle(), removeOwn(), EASE (+9 more)

### Community 25 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 27 - "env"
Cohesion: 0.12
Nodes (16): APPLE_CERTIFICATE, APPLE_CERTIFICATE_PASSWORD, APPLE_ID, APPLE_PASSWORD, APPLE_SIGNING_IDENTITY, APPLE_TEAM_ID, EVENT, GH_TOKEN (+8 more)

### Community 28 - "AppShell"
Cohesion: 0.19
Nodes (16): BillingSuccessPage(), SuccessInner(), OnboardingRedirectPage(), StackPage(), STATUSES, TrackerPage(), AppShell(), BottomNav() (+8 more)

### Community 29 - "jooble.ts"
Cohesion: 0.18
Nodes (13): GET(), ENGLISH, JbHit, joobleConfigured(), keyFor(), loadJooble(), pinFor(), RADII (+5 more)

### Community 32 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @capacitor/android@^9.1.1, tailwindcss@4.3.3, @tauri-apps/cli@^2.13.0, @types/node@^20, @types/react-dom@^19, typescript@^5, @capacitor/android (+5 more)

### Community 33 - "careerjet.ts"
Cohesion: 0.19
Nodes (9): CjJob, loadCareerjet(), pinFor(), MARKETS, PER, postedAt(), search(), statedPay() (+1 more)

### Community 35 - "desktop"
Cohesion: 0.17
Nodes (12): needs, runs-on, strategy, args, file, name, os, out (+4 more)

### Community 36 - "with"
Cohesion: 0.17
Nodes (12): with, cache, distribution, fetch-depth, if-no-files-found, java-version, merge-multiple, name (+4 more)

### Community 37 - "steps"
Cohesion: 0.31
Nodes (11): steps, steps, steps, steps, id, if, name, run (+3 more)

### Community 38 - "package.json"
Cohesion: 0.20
Nodes (9): @capacitor/core@^9.1.1, @tailwindcss/turbopack@4.3.3, name, overrides, tar, private, version, @capacitor/core (+1 more)

### Community 40 - "apps.yml"
Cohesion: 0.28
Nodes (4): concurrency, cancel-in-progress, group, name

### Community 41 - "outputs"
Cohesion: 0.22
Nodes (9): jobs, setup, code, publish, tag, url, version, outputs (+1 more)

### Community 42 - "on"
Cohesion: 0.22
Nodes (9): on, pull_request, push, release, workflow_dispatch, paths, branches, paths (+1 more)

### Community 43 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, firebase@^13.5.0, framer-motion@^14.14.0, jose@^6.3.1, next@16.5.0, react@19.3.1, react-dom@19.3.1, stripe@^23.2.0 (+2 more)

### Community 45 - "android"
Cohesion: 0.25
Nodes (8): env, needs, runs-on, env, APP_VERSION, APP_VERSION_CODE, FIRSTOFFER_URL, android

### Community 46 - "Sign-in"
Cohesion: 0.29
Nodes (6): Firebase setup (about 10 minutes), In the desktop and Android apps, Local testing, Optional: Google sign-in (Firebase), Setup (once, 2 minutes): add the store, Sign-in

### Community 47 - "publish"
Cohesion: 0.29
Nodes (7): publish, permissions, contents, if, needs, permissions, runs-on

### Community 48 - "Job sources"
Cohesion: 0.29
Nodes (6): Always on (no key), Free keys (add in Vercel → Settings → Environment Variables, then redeploy), How the deck is ordered, Instagram and Facebook hiring ads (Meta Ad Library), Job sources, Why not scrape Instagram, Facebook or X posts?

### Community 49 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, app:android, app:desktop, build, dev, lint, start

### Community 50 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.0, eslint, eslint-config-next

### Community 52 - "default.json"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 53 - "capacitor.config.ts"
Cohesion: 0.40
Nodes (4): config, site, @capacitor/cli@^9.1.1, @capacitor/cli

### Community 105 - "SwipeDeck.tsx"
Cohesion: 0.07
Nodes (45): GET(), BeyondNotice(), past(), EXAMPLES, HeroDeck(), heroExit, IconClock(), IconHeart() (+37 more)

### Community 136 - ".mcp.json"
Cohesion: 0.40
Nodes (5): npx, chrome-devtools, context7, sculta, sculta-mcp

## Knowledge Gaps
- **4 isolated node(s):** `sculta-mcp`, `Allow`, `Block`, `firstoffer`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 376 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `paid-access.ts`, `session.ts`, `stack-screen.tsx`, `download-screen.tsx`, `useAppState`, `LoginPanel.tsx`, `Icons.tsx`, `fetchRetry`, `entitlements.ts`, `account.ts`, `DocsClient.tsx`, `taste.ts`, `settings-screen.tsx`, `AppShell`, `jooble.ts`, `package.json`, `dependencies`, `SwipeDeck.tsx`?**
  _High betweenness centrality (0.225) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `StackScreen()` (e.g. with `deckShowSnapshot()` and `subscribeDeckShow()`) actually correct?**
  _`StackScreen()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `sculta-mcp`, `Allow`, `Block` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `paid-access.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.060626858842370165 - nodes in this community are weakly interconnected._
- **Why does `fetchRetry()` connect `fetchRetry` to `stack-screen.tsx`, `useAppState`, `lib/first-jobs.ts`, `arbeitsagentur.ts`, `Icons.tsx`, `job.ts`, `local-places.ts`, `AppShell`, `jooble.ts`, `careerjet.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `session.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0800976800976801 - nodes in this community are weakly interconnected._
- **Why does `react` connect `account.ts` to `stack-screen.tsx`, `download-screen.tsx`, `useAppState`, `store.ts`, `LoginPanel.tsx`, `Icons.tsx`, `DocsClient.tsx`, `taste.ts`, `settings-screen.tsx`, `AppShell`, `package.json`, `dependencies`, `SwipeDeck.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._