# Claude Code skills for firstoffer

Claude loads only each skill's one-line description at startup and reads the
full file when a task matches, so these cost little until they're used.
Copied as plain files (no scripts, hooks or downloads) and checked on 2026-12-14.

| Skill | Use it for | Source |
| --- | --- | --- |
| frontend-design | New screens or a redesign that shouldn't look templated | anthropics/skills @ c82f95b (Apache-2.0, LICENSE.txt inside) |
| animate, choreograph, gestures, interrupt-ui | Building motion: swipe deck, sheets, staggered entrances, drag that tracks the finger | emilkowalski/skills @ 8660ace (MIT) |
| review-animations, improve-animations, find-animation-opportunities, animation-performance | Auditing motion, finding jank and dead spots | emilkowalski/skills |
| emil-design-eng, apple-design, mobile-native | Polish, press states, making the web app feel native on a phone | emilkowalski/skills |
| fix-layout-shift, break-ui, prototype, learn-taste | Layout jumps, worst-case data, several UI variants side by side, saving design corrections as rules | emilkowalski/skills |
| vercel-react-best-practices, vercel-react-view-transitions, web-design-guidelines | Next.js/React performance, page transitions, UI/accessibility audit | vercel-labs/agent-skills @ 18e8440 (MIT) |

Emil Kowalski's MIT license: `LICENSE-emilkowalski-MIT.txt`.

To update: re-copy the skill folders from the upstream repos and bump the commits above.

## ECC (skills here, agents in `.claude/agents`)

A hand-picked part of affaan-m/ECC @ e742e24 (v2.2.3, MIT, `LICENSE-ecc-MIT.txt`), added 2026-12-23.
The full plugin is 428 skills and commands, 72 agents and 31 hooks, and Claude Code estimates it adds about
35,000 tokens to every session. Most of it covers other stacks (Django, Kotlin, homelab networking).

| Part | Use it for |
| --- | --- |
| verification-loop | Build, types, lint, secrets and diff check before a PR |
| browser-qa | Clicking through the running app at phone, tablet and desktop size |
| click-path-audit | Buttons that "do nothing" because one state change undoes another |
| production-audit | "What would break in production?" before a launch |
| e2e-testing | Writing Playwright tests |
| error-handling | Typed errors, retries, error messages people see |
| seo | Titles, structured data, sitemap, search visibility |
| Agents: code-reviewer, security-reviewer, react-reviewer, silent-failure-hunter | Ask by name, e.g. "use the security-reviewer on the login code" |

Changed from upstream: agent descriptions say "when the user asks" (upstream says "MUST BE USED for all code
changes", which would start an extra paid agent on every edit), and links to ECC parts that aren't here were removed.
No hooks or scripts were copied. Everything not copied can be added the same way from the ECC repo.
Don't also install the full plugin on top, or these load twice.

## MCP servers (`.mcp.json`)

Claude Code asks once before using these.

- **chrome-devtools** (Google's official server, pinned to 1.16.0): lets Claude open the app in
  Chrome, take screenshots, read the console and network, and record performance traces to
  find dropped animation frames. Runs with `--isolated` (never touches your own Chrome profile) and with Google's usage statistics off.
- **context7** (Upstash): current docs for the exact library versions we use
  (Motion, Firebase, Stripe, Tauri, Capacitor). No key needed. Cloud sessions need
  `mcp.context7.com` allowed in the environment's network settings.

## Writing

| Skill | Use it for | Source |
| --- | --- | --- |
| humanizer | Making app copy, captions and release notes read like a person, not an AI | blader/humanizer @ a7d8ee0 (MIT, LICENSE.txt inside) |
| story-loop | Scripts and captions for Reels and promo videos: stakes, big question, head fake, re-hook | Written for firstoffer from a storytelling Reel liam sent (2026-12-14) |

## 3D (`sculta` in `.mcp.json`)

- **sculta** (wrong-nebula/sculta, GPL-3.0, pinned to npm `sculta-3d@0.4.7`): a tiny 3D modelling
  engine for AI. Claude writes a short shape script and gets back a watertight model plus a preview
  image. Exports `.glb` (web, Three.js, Remotion), `.stl`/`.3mf` (3D printing), `.step`, `.svg` blueprints.
  Checked on 2026-12-14: no install scripts, no dependencies, the engine is a WebAssembly file with no
  network or file access of its own, and the server makes no network calls. `--root .` limits reads and
  writes to the project folder (tested: a write to /tmp was refused). The GPL covers the tool,
  not the models you make with it. Only 1 week old when added, so keep the version pinned and
  re-check before bumping.
