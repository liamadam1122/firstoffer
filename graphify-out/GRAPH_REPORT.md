# Graph Report - fo-main  (2026-12-14)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1332 nodes · 3534 edges · 72 communities (53 shown, 19 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72cd8cf2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 71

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
- `openPortal()` --calls--> `fetchRetry()`  [EXTRACTED]
  src/app/billing/page.tsx → src/lib/net.ts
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

## Communities (72 total, 19 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (79): stripe@^23.2.0, stripe, stopBilling(), ENDED, POST(), inflight, oneCharge(), Outcome (+71 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (80): POST(), POST(), POST(), POST(), POST(), DELETE(), GET(), POST() (+72 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (65): StackPage(), cityName(), DeckSkeleton(), emailBoxHeight(), EmailForm(), emptyFields(), likeDocs(), LockedDeck() (+57 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (52): DownloadScreen(), FILE_LABEL, FILE_NOTE, FileDownload(), IN_APP_MENU, IosSteps(), LeaveInAppBrowser(), NAMES (+44 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (51): AccountPage(), applyCoords(), approximateLocation(), hobbiesChangedAtFor(), identityReady(), pickPhoto(), saveAccount(), say() (+43 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (43): GET(), useNavItems(), BeyondNotice(), past(), EXAMPLES, HeroDeck(), heroExit, IconBookmark() (+35 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (38): paidInternship(), StatedEffort, statedEffort(), ageDays(), asJob(), defined(), fresh(), GhDetail (+30 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (38): companyAccent(), firstJobRole(), Pin, arbeitsagenturCovers(), BaHit, effortOf(), loadArbeitsagentur(), search() (+30 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (36): asDistance(), asFoundOn(), asPhoto(), asSentAt(), asString(), asUnit(), cleanAvailability(), cleanEmail() (+28 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (27): firebase, ConfirmIdentity(), confirm(), EASE, GoogleG(), LoginContext, LoginPanel(), finish() (+19 more)

### Community 10 - "Community 10"
Cohesion: 0.17
Nodes (25): SignOutButton(), BillingInner(), cancelPlan(), lockDevice(), openPortal(), BillingPage(), formatDay(), BottomNav() (+17 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (24): FIRST_JOB_FALLBACKS, AdzunaResult, CURRENCY, loadAdzuna(), money(), statedPay(), validDate(), WORDS (+16 more)

### Community 12 - "Community 12"
Cohesion: 0.07
Nodes (29): app, security, windows, build, frontendDist, bundle, active, category (+21 more)

### Community 13 - "Community 13"
Cohesion: 0.11
Nodes (26): formatDistance(), labelDistance(), addressOf(), ALL_KINDS, EXTRA_KINDS, extraKindKeys(), Kind, kindOf() (+18 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (18): APP_SCHEME, auth_target(), decide(), handle_links(), init_script(), mail_and_marked_links_go_outside(), Nav, Allow (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (21): GET(), Hit, label(), fetchPage(), fetchJson(), closestPin(), fetchHits(), geoCache (+13 more)

### Community 16 - "Community 16"
Cohesion: 0.15
Nodes (21): clampDistance(), GET(), maxDuration, clampDistance(), GET(), DistanceUnit, readUnit(), toKm() (+13 more)

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (23): addHits(), cache, concat(), findPublicEmails(), FoundAddress, hostRank(), isPublicHttps(), linkScore() (+15 more)

### Community 18 - "Community 18"
Cohesion: 0.17
Nodes (20): FinishScreen(), FinishPage(), metadata, LoginScreen(), exchange(), LoginPage(), metadata, Account (+12 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (23): AccountSync(), schedule(), syncNow(), pull(), Pulled, push(), applySyncBlob(), cleanCatalog() (+15 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (16): DocsClient(), Tab, DocsPage(), STATUSES, TrackerPage(), catalog, FALLBACK_JOBS, getJobById() (+8 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (20): CardScore, askedLanguages(), BY_ID, cap(), FACET_IDS, FacetDef, firstMatch(), jobFacets() (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.14
Nodes (11): nextConfig, next, react, BillingSuccessPage(), SuccessInner(), AppHandoffScreen(), AppLoginPage(), metadata (+3 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (19): Android signing key (do this before many people install it), App Store / Google Play later, firstoffer apps, How it's built, Make a release (the normal way), Warnings people will see (and how to remove them), apps, data rules (+11 more)

### Community 24 - "Community 24"
Cohesion: 0.22
Nodes (16): metadata, SettingsPage(), accountCall(), DeleteSection(), cleanUp(), removeGoogle(), removeOwn(), EASE (+8 more)

### Community 25 - "Community 25"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 27 - "Community 27"
Cohesion: 0.12
Nodes (16): APPLE_CERTIFICATE, APPLE_CERTIFICATE_PASSWORD, APPLE_ID, APPLE_PASSWORD, APPLE_SIGNING_IDENTITY, APPLE_TEAM_ID, EVENT, GH_TOKEN (+8 more)

### Community 28 - "Community 28"
Cohesion: 0.23
Nodes (14): framer-motion, HomePage(), PROMISES, rise, ROLES, STEPS, IconArrowRight(), IconCheck() (+6 more)

### Community 29 - "Community 29"
Cohesion: 0.18
Nodes (13): GET(), ENGLISH, JbHit, joobleConfigured(), keyFor(), loadJooble(), pinFor(), RADII (+5 more)

### Community 30 - "Community 30"
Cohesion: 0.23
Nodes (15): JobKind, cardScore(), clamp(), distanceScore(), helpLine(), hourlyFromPay(), hoursAdjust(), laneHits() (+7 more)

### Community 31 - "Community 31"
Cohesion: 0.23
Nodes (13): TastePicker(), toggle(), Heard(), Learned(), NOUN, TuneSheet(), save(), setTaste() (+5 more)

### Community 32 - "Community 32"
Cohesion: 0.15
Nodes (13): devDependencies, @capacitor/android@^9.1.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @tauri-apps/cli@^2.13.0, @types/node@^20, @types/react-dom@^19, @capacitor/android (+5 more)

### Community 33 - "Community 33"
Cohesion: 0.19
Nodes (9): CjJob, loadCareerjet(), pinFor(), MARKETS, PER, postedAt(), search(), statedPay() (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.17
Nodes (12): needs, runs-on, strategy, args, file, name, os, out (+4 more)

### Community 36 - "Community 36"
Cohesion: 0.17
Nodes (12): with, cache, distribution, fetch-depth, if-no-files-found, java-version, merge-multiple, name (+4 more)

### Community 37 - "Community 37"
Cohesion: 0.31
Nodes (11): steps, steps, steps, steps, id, if, name, run (+3 more)

### Community 38 - "Community 38"
Cohesion: 0.20
Nodes (9): @types/react@^19, typescript@^5, name, overrides, tar, private, version, @types/react (+1 more)

### Community 39 - "Community 39"
Cohesion: 0.20
Nodes (9): ApplicationStatus, BillingState, HOUR_OPTIONS, HoursWanted, Interest, INTEREST_OPTIONS, Lane, LANE_OPTIONS (+1 more)

### Community 40 - "Community 40"
Cohesion: 0.28
Nodes (4): concurrency, cancel-in-progress, group, name

### Community 41 - "Community 41"
Cohesion: 0.22
Nodes (9): jobs, setup, code, publish, tag, url, version, outputs (+1 more)

### Community 42 - "Community 42"
Cohesion: 0.22
Nodes (9): on, pull_request, push, release, workflow_dispatch, paths, branches, paths (+1 more)

### Community 43 - "Community 43"
Cohesion: 0.22
Nodes (9): dependencies, firebase@^13.5.0, framer-motion@^14.14.0, jose@^6.3.1, next@16.5.0, react@19.3.1, react-dom@19.3.1, jose (+1 more)

### Community 44 - "Community 44"
Cohesion: 0.42
Nodes (8): bulletsForJob(), extractSchoolish(), extractSkills(), firstName(), generateTailoredDocs(), roleSummary(), workStyleLine(), TailoredDocs

### Community 45 - "Community 45"
Cohesion: 0.25
Nodes (8): env, needs, runs-on, env, APP_VERSION, APP_VERSION_CODE, FIRSTOFFER_URL, android

### Community 46 - "Community 46"
Cohesion: 0.29
Nodes (6): Firebase setup (about 10 minutes), In the desktop and Android apps, Local testing, Optional: Google sign-in (Firebase), Setup (once, 2 minutes): add the store, Sign-in

### Community 47 - "Community 47"
Cohesion: 0.29
Nodes (7): publish, permissions, contents, if, needs, permissions, runs-on

### Community 48 - "Community 48"
Cohesion: 0.29
Nodes (6): Always on (no key), Free keys (add in Vercel → Settings → Environment Variables, then redeploy), How the deck is ordered, Instagram and Facebook hiring ads (Meta Ad Library), Job sources, Why not scrape Instagram, Facebook or X posts?

### Community 49 - "Community 49"
Cohesion: 0.29
Nodes (7): scripts, app:android, app:desktop, build, dev, lint, start

### Community 50 - "Community 50"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.0, eslint, eslint-config-next

### Community 51 - "Community 51"
Cohesion: 0.33
Nodes (5): Check, Done, Handoff, Next, Objective

### Community 52 - "Community 52"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 53 - "Community 53"
Cohesion: 0.40
Nodes (4): config, site, @capacitor/cli@^9.1.1, @capacitor/cli

### Community 54 - "Community 54"
Cohesion: 0.40
Nodes (4): Blocked, Current state, Pending, Working

## Knowledge Gaps
- **3 isolated node(s):** `firstoffer`, `Allow`, `Block`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 389 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Community 22` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 38`, `Community 9`, `Community 10`, `Community 43`, `Community 15`, `Community 16`, `Community 18`, `Community 20`, `Community 24`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.195) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `StackScreen()` (e.g. with `deckShowSnapshot()` and `subscribeDeckShow()`) actually correct?**
  _`StackScreen()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `firstoffer`, `Allow`, `Block` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05742393045069778 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 22` to `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 38`, `Community 8`, `Community 9`, `Community 10`, `Community 43`, `Community 18`, `Community 19`, `Community 20`, `Community 24`, `Community 28`, `Community 31`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08017765310892941 - nodes in this community are weakly interconnected._
- **Why does `fetchRetry()` connect `Community 15` to `Community 33`, `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 10`, `Community 11`, `Community 13`, `Community 22`, `Community 28`, `Community 29`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._