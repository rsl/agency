---
status: active
summary: Design direction for locally sandboxing agentic work on Apple silicon — lanes by domain, secrets-by-reference via egress proxy, cross-scanning host sessions; candidate tools compared.
---

# Agent isolation lanes (local, macOS)

## Goal

Real isolation (VM-class, not just policy profiles) for agentic work across the dev tree, without breaking the cross-project scanning that makes the current setup good. Constraints from the developer: local only, macOS only, no Anthropic tooling, Microsoft tooling acceptable but not preferred.

## Threat model — what the walls are for

The boundary is **credentials and egress, not source code**. Sessions already read across every repo (codegraph indexes, skills, shared AGENTS.md culture) and that is a feature. The risks worth walls:

- Agents reading credential material (key files, cert bundles, backup archives in the client-work tree).
- Agents exfiltrating anything via network egress — the published incident record across agent sandboxes traces to egress, credential scope, and secret handling, not kernel escapes.
- Blast radius of unattended/yolo execution (deletions, infra mutation).

Consequence: designing walls against *code reading* would break cross-scanning for no safety gain. Walls target reads of secret paths, execution scope, and network egress.

Corollary: **deny-by-default egress is the single highest-value control.** An agent that greps env inside a lane with no outbound path has exposed nothing. Secret-hiding schemes reduce blast radius; egress denial prevents the leak.

## Lanes (by domain, not per-repo)

- **Client-work lane** — the tree holding key/cert material, billing, finance. Own container/VM. Secrets never baked or mounted; egress allowlisted to only what the work needs. Highest containment priority.
- **App lane** — the Rails apps plus the large TS monorepo (which already has Docker/compose). One or few containers; Postgres per app inside the lane.
- **Services lane** — shared long-running services that are code *and* infrastructure: the search service (one Rails app already depends on it) and the ComfyUI instance. ComfyUI wants GPU and has model weights/venv — Apple Containerization does no GPU passthrough, so it realistically stays host-side as a network service. Formalizes coupling that already exists.
- **Swift lane** — the Xcode app. Linux containers cannot build it. Options: stays host-side with a Seatbelt policy, or a macOS VM (Tart) if it ever needs containment. Proves segmentation cannot be "everything in Apple containers."
- **Infra lane** — caddy/DNS/launchd config. Machine-wide blast radius; read-only by default, mutate only with explicit session intent.
- **Meta lane** — the agency tooling and notes. Low sensitivity but it is the control plane; keep other lanes from writing into it.

## Architectures for cross-scanning

1. **Host agent, exec into lanes.** Sessions run on the host; file/exec work routes into the matching container. Reads still span everything (acceptable under the threat model, with a mechanical deny on secret paths as backstop). Simplest; keeps all skills/MCP/codegraph host-side.
2. **OpenCode server per lane, host session coordinates.** True per-domain isolation — the client-work session cannot see the monorepo's filesystem at all. Cost: skills/MCP/indexes must exist inside each lane; cross-domain research gets clunky; viability of OpenCode server mode unverified.
3. **Hybrid (recommended):** host sessions own *understanding* — scanning, codegraph, planning, everything reads everything — while *execution* routes into the lane matching the domain. The agent sees the whole map; its hands are lane-scoped. This is the existing subagent pattern (scout, triage, tool-denied duet) made physical. Residual risk: a compromised host agent can still read client-work *source* (not keys), and cannot execute or exfiltrate from inside the lane.

## fa topology (2026-11-29 peek)

- **Shared gem layer:** `poodle-2` and `unifractured` are local gems every Rails app depends on via `github: fracturedatlas/...` refs. No app boots alone; the minimum lane unit is app + both gems.
- **Identity is HTTP, not DB:** the unifractured gem talks to identity via `FA_IDENTITY_BASE_URL` + `FA_IDENTITY_API_TOKEN` (SSO redirects, navbar fetch, token-authenticated client). This is the proxy-friendly credential class.
- **Solo-app daily reality:** apps connect to identity and sibling staging environments on remote servers (`FA_STAGING_*_HOST` Heroku apps); the developer does not run all apps locally together — most work is one app at a time. A solo app lane's runtime egress allowlist is therefore a short list of staging hostnames.
- **Warehouse is the outlier:** its `database.yml` opens seven simultaneous database connections (billing, finance, fs, fundraising, identity, visas + own) via `DATABASE_URL_*`. Per-repo lanes are impossible for it; it gets special treatment when it comes up.
- **Polyglot:** `statamic` is PHP/Laravel inside the same tree.
- **Staging data is low-sensitivity:** per the review-apps/staging design doc, staging runs fake data with sandbox keys on a TTL — the staging credentials lanes hold are a different, milder class than prod material.

## Visibility principle (developer requirement)

The developer must be able to see and point agent editors across apps and repos — hard walls between repos are explicitly rejected. Architecture 3 delivers this by construction: host sessions own all understanding (cross-repo reads, codegraph, planning), while walls bind only lane *execution and egress*. The agent sees the whole map; its hands and packets are lane-scoped. Visibility walls would be architecture 2 (OpenCode per lane), which is decided against. The protection for keys comes from never mounting them into any lane, not from hiding source.

## Secrets by reference — the concrete mechanism (OpenShell, researched 2026-11-29)

OpenShell's actual design, confirmed from its docs: credentials live in **provider instances on the gateway control plane**, never in the sandbox. Plain `--env` injection is explicitly NOT the hiding mechanism — the docs state the agent reads plain env values directly; providers are the only hidden path. The agent's environment receives an **opaque placeholder** in the well-known env var (`openshell:resolve:env:...`). All sandbox egress is forced through a **supervisor** on the trusted side — "the mediated channel to the supervisor is the workload's only allowed egress path." When a request arrives, the supervisor checks calling binary, destination host/port/path, and the credential's declared placement (header, query, path slot); if all match policy, it **resolves the placeholder into the real credential at forwarding time**. Anything else fails closed (HTTP 403 `credential_endpoint_mismatch`, logged without the secret). Resolution requires HTTP inspection — raw TLS passthrough and non-HTTP tunnels stay opaque. OAuth refresh is minted gateway-side; refresh material never enters the sandbox. Value retrieval (`GetProviderCredentials`) is mTLS-operator-only — agents and ordinary users have no path to values. The human operator's own shell is where secrets legitimately live: `provider create --credential GITHUB_TOKEN` reads the token from the human's environment once, at creation.

The vendor-neutral adoption, full-mediation form: **the broker holds every credential — including LLM provider keys — and every agent process, host or lane, holds at most placeholders.** The OpenCode service's provider config points at the broker (the documented `inference.local` pattern: the workload talks to a local endpoint and never receives the real API key), so the service env contains no secrets and neither does anything it spawns. Lane env carries `FA_IDENTITY_API_TOKEN=<opaque-ref>`; the broker substitutes the real token only for requests to the identity staging host carrying the declared header. An agent can grep its entire environment — host or lane — and exfiltrate nothing but opaque strings. File-shaped secrets (SSH keys, Rails master key, signing certs) stay on the developer's side under OS permissions the agent user cannot cross; where work genuinely needs one, it transits the guest with short TTL and egress denial as the backstop.

## Tool candidates

- **Apple Containerization (`container` CLI)** — primary lane runtime. Per-container lightweight Linux micro-VM via Virtualization.framework, native on Apple silicon, no Docker Desktop. Limit: Linux guests only (Swift lane), no GPU passthrough (ComfyUI).
- **NVIDIA OpenShell** — strongest secret-handling story (references, not copies) and policy layering on top of container or microVM backends. Pre-1.0 (v0.1.5, Oct 2026), Linux-first; macOS maturity and its MXC integration both partially "coming soon." Second spike, not the foundation. Developer is unenthusiastic about the vendor; the *pattern* (egress proxy holding credentials) is adoptable without the product.
- **Anthropic `srt` / Microsoft MXC** — OS-primitive policy tier; excluded as primary by developer preference. Worth skimming srt's network-proxy design as prior art for the egress proxy, since the mechanism is vendor-neutral.
- **Tart / Lima** — macOS or full Linux VMs for the Swift lane or hard-walled unattended automations, if ever needed.
- Deprecated-API caveat: the whole Seatbelt policy tier leans on `sandbox-exec`, deprecated by Apple since 10.13. Fine as backstop, not as the plan.

## Design principle (2026-11-29 grill, revised after OpenShell doc research)

Enforcement lives outside the agent's decision space, and the trust line is **agent-versus-non-agent, not host-versus-lane**. Nothing that takes instructions from an agent holds a credential value — that includes the OpenCode service itself, since sessions steer everything it loads and executes. The trusted set is exactly two things: the developer's own shells, and the broker (secret store + egress proxy) running in its own permission domain with no agent-reachable path to values. Corollary rules:

- **The trusted side constructs the agent's environment; agents never inherit one.** No credential values in any agent env, host or lane. Shell startup files count as an env-injection path (`.zshrc` → `exports.zsh` would silently undo a scrub) and must be excluded from agent shells.
- **All agent egress is mediated.** The broker is the only door; fail-closed on mismatch. On the host this requires distinguishing agent processes from human processes: agent processes run as a dedicated user, and pf rules by uid allow that user only the broker.
- **File secrets are structurally unreachable:** owned by the developer, mode 0600, so the agent user gets DAC denial. Not rules — OS permissions.

OpenCode facts established this session: no native exec-routing exists, but plugin hooks can rewrite tool calls (the exec-routing path); `policies` provide server-enforced denies (footnote only, not a lane); `opencode serve` + HTTP API make architecture 2 viable if ever needed. Open fact: whether the OpenCode shell tool can hand child processes a constructed environment, or a plugin wrapper must.

## Decisions (2026-11-29 grill)

- **Agent identity: dedicated agent user on the host** — OpenCode service and everything it spawns run as a dedicated user; secrets stay owned by the developer (0600, DAC denial); pf rules by uid let the agent user talk only to the broker. Structural on both axes for host sessions and lanes alike.
- **Broker holds all credentials, including LLM keys** — the OpenCode service's provider config points at the broker (`inference.local` pattern); service env contains no secrets; sessions can ask the service for anything and get placeholders at most. Nothing that takes instructions from an agent holds a value.
- **First spike: fa-first, scoped** — REVISED same day: the standard lane is **fs**, not identity. Rationale: lanes must be proven against the app with the most active daily development; identity is the most stable and least active, the weakest test of the shape. fs lane scope: fs + poodle-2 + unifractured + in-lane PG, init script running puma + good_job (fs's Procfile.dev is two processes — every lane needs the multi-process init shape). Runtime egress allowlist is short: `fa-identity-staging.herokuapp.com` (token via provider placeholder); everything else in fs's env surface (visas staging, S3, Stripe, Zendesk, HubSpot, SendGrid, BigQuery, Google) is denied until a workflow needs it, so default-deny is the correct daily posture. `_keys`, `_certs`, `backups.zip` never mounted into any lane, regardless of scope.
- **Lane unit: solo-app by default** — one app + gem layer + local PG per lane, each with a staging-hosts egress allowlist and proxy-held identity tokens. The full fa cluster lane is an occasional special case (all apps running together); warehouse is a genuine outlier needing its own treatment (seven simultaneous DB connections).
- **Lane state: ephemeral** — nothing survives teardown by default. Mitigated by seed snapshots (post-seed state captured as an image so cold starts are fast) and **hourly host-pulled full `pg_dump`s with 7-day self-deletion** (no WAL machinery; dev-size DBs dump in seconds). Dumps are pulled by a host-side launchd job — the lane has no write path out, so an agent inside cannot touch its own backups. Client-work lane dumps get encrypted or skipped (host-readable otherwise).
- **Working tree: read-write mount** — exec-routed work lands where host sessions see it. Accepted cost: the guest can mutate host source; lanes protect secrets and egress, not files.
- **Egress: open at build time, denied at runtime** — bundle install and apt happen in the image; runtime has no route except the proxy.
- **No OpenCode inside lanes** — architecture 3 only: host sessions own understanding, exec routed in. Kills lane-side LLM egress entirely.
- **Dev ports: tailnet-bound** — the developer works from an iPad daily, so forwards bind to the tailnet interface, not loopback. Inbound only; egress story untouched. The client-work lane never gets a tailnet forward (loopback or nothing).
- **Postgres: per-lane** — container inside the lane, internal network only. No shared services instance (permanent egress holes, credential distribution, domain mixing). Cross-lane dependency, if one appears, gets a pgbouncer-style credential-holding front (the proxy pattern for TCP).
- **Lane lifecycle: human-only** — agents exec inside existing lanes but never create, destroy, or rebuild them.
- **Lane definitions: split** — REVISED same day into the staged-migration decision below.
- **Staged migration to `atlas` (2026-11-29):** all fa tooling, shared docs, and eventually every app moves to a new tree, `/Users/rsl/dev/atlas` (repo `fracturedatlas/atlas`). Naming: **atlas** — the map of the world (host sessions read it all) and the routes drawn on it (**lanes** — where execution is allowed, each with its boundaries); the titan reading (the tree holds up the apps) comes free. Structure: `lanes/<domain>/` holds lane definitions (Containerfile, init script, egress policy template) — kept together rather than scattered across app repos, so egress policy gets reviewed as PRs in one place; `bin/atlas` is the CLI (`atlas up fs`, `atlas stop fs`, `atlas bootstrap`); **`legend.toml`** is the per-machine config (paths, which lanes are active) — gitignored, generated by `atlas bootstrap`, never tracked. Apps keep plain names as subdirectories, independent repos riding untracked in the tree. Migration rules: one app at a time, **move-not-copy with hard cut-over** (old path deleted or reduced to a signpost immediately — never two truths); git is path-agnostic so cost per app is re-pointing agent config and rebuilding codegraph indexes; fs first (most active app, the honest lane test — its lane and its migration are the same event); the shared layer (AGENTS.md, cross-app notes) moves last; the old fa root retires at the end. Secrets (`_keys`, `_certs`, `backups.zip`) never move into atlas — they get a decided, non-repo home or stay put until retirement; atlas is born never-having-had them. The fa root itself stays a plain workspace folder, not a repo — no new secrets-adjacent surface.
- **Infra lane: read-default, intent-gated writes** — stays host-side; sessions read it for understanding, writes require declared intent. No full lane treatment.
- **Swift lane: host-side, no wall** — containers can't build it; Tart VM too heavy for uncertain benefit. Revisit if it ever handles credential material.
- **ComfyUI/GPU: deferred** — stays a host service today; containerization question revisited later.
- **Dotenv exit path** — end state is real values out of `.env` files entirely, into the broker's provider store; repos keep only example/placeholder files. Until then, lane env construction strips/overrides credential-looking keys so mounted dotenv files cannot bypass placeholders.
- **Broker source: spike OpenShell first** — its supervisor/provider machinery could replace the biggest build item on the lane side (macOS gateway runs on Docker Desktop or the libkrun MicroVM runtime). Host-side mediation stays our own pf/DAC layer regardless: OpenShell's kernel enforcement is Linux-only and cannot reach native macOS processes. If the spike holds, lanes become OpenShell sandboxes instead of hand-rolled Apple Containerization plumbing; if not, build small. Known frictions to weigh in the spike: pre-1.0 churn, gateway ops surface, single-main-process model vs in-lane Postgres.

## Spike 0 results (2026-11-29, same day) — ADOPT is the working answer

Ran on this machine (OrbStack Docker runtime, OpenShell v0.1.10 core brew formula, local gateway with mTLS + gateway-minted sandbox JWTs). All three load-bearing probes passed:

- **Placeholder resolution:** provider profile (`spike-echo`, dummy credential, bearer/Authorization bound to `httpbin.org/get` path `/get`), sandbox env held only `openshell:resolve:env:v<revision>_SPIKE_TOKEN`; the on-the-wire request carried the real value, substituted by the supervisor. The grep-the-env test exfiltrates nothing.
- **Fail-closed:** with network policy widened to a second host (no credential binding), the same placeholder sent there got HTTP 403 `credential_endpoint_mismatch` — "Credential is not authorized for this request endpoint". The value never left the supervisor.
- **Default-deny egress:** a sandbox with no provider and no endpoints cannot connect anywhere (ECONNREFUSED at the mediation layer, `NET:OPEN DENIED ... transparent_tcp_policy_denied` in the OCSF log). Policy DNS resolves only what policy allows, to synthetic 198.18.x.x addresses.

Bonus finding: **OrbStack passes the sandbox boundary qualification** (Landlock ABI 3 + nested seccomp user-notify inside its VM kernel) — Docker Desktop is not required. Also confirmed live: full OCSF audit trail per connection (calling binary from kernel-resolved `/proc/<pid>/exe`, policy engine, L7 decision), and per-sandbox policy can be updated live with `policy set/update` (versioned, hashed, polled into the running supervisor).

**LLM-key path proven with the real production credential (same day):** a custom `particle` profile (bearer auth, bound to `api.particle.ai:443` `/v1/**`) imported; the provider created `--from-existing` in the developer's own shell so the key transited developer-env → gateway store directly, never through an agent session. Inside the sandbox the env var held only the placeholder; a real `POST /v1/chat/completions` returned 200 with a generated completion at `service_tier: flex`. The `inference.local` invariant — agent processes hold placeholders, real model calls flow through the broker — works with the actual provider, not just a toy credential.

Frictions found (all ergonomic, none architectural): the core brew formula has no service block — manual gateway runs need `generate-certs` + `OPENSHELL_LOCAL_TLS_DIR` + explicit TLS/mTLS flags, and `gateway add --local` (not plain add, which walks a browser-OIDC path); policy endpoint rules with no `binaries` list allow nothing (silent ECONNREFUSED at the workload, reason visible only in `openshell logs <sandbox>`); the `--add-endpoint` shorthand cannot attach a path, so L7-enforced endpoints need a full policy file. Spike artifacts live in `agency/tmp/openshell-spike/` (gateway.toml, profile YAML, policy YAML, Dockerfile for the curl-bearing runtime image).

Remaining spike items, moved to spike 1's runway: the identity stack inside a sandbox (Rails + in-lane PG against OpenShell's single-main-process model — the one untested architectural question), a real `FA_IDENTITY_API_TOKEN` round, and the OpenCode child-env question. The adopt-vs-build gate now leans adopt: everything the design needs is shipping behavior, not roadmap.

## Sequencing (updated 2026-11-29, fa-first, full mediation; staged atlas migration)

0. ~~Spike OpenShell as the lane-side broker~~ **DONE — see Spike 0 results above; gate resolved to adopt, pending the multi-process/in-lane-PG confirmation in step 1.**
1. **Stand up atlas + the fs lane** (revised from identity — fs is the most active app, the honest test of the shape): create the `atlas` repo and tree (`/Users/rsl/dev/atlas`, `lanes/`, `bin/atlas`, `legend.toml` bootstrap), then the fs lane inside it — image built per-repo (fs + poodle-2 + unifractured + Postgres), init script booting PG → puma → good_job (fs's Procfile.dev is two processes — every lane needs the multi-process init shape), fs **moved** into atlas with a hard cut-over (old `/Users/rsl/dev/fa/fs` retired immediately), runtime egress denied except the identity staging host. Prove: outbound attempts fail from any command, the suite runs green inside, puma + good_job run under the boundary, cold start is tolerable. Spike-1a facts to verify: whether the Docker driver supports arbitrary host bind mounts into sandboxes (the load-bearing unknown — if not, re-weigh OpenShell vs Apple Containerization); policy expression for the process tree (postgres/puma/bundle binaries); dev access from the tailnet via OpenShell SSH relay or service forwarding. Spike-1 checklist: inventory which fa repos carry real values in `.env` files (fs's `.env.development` does — the first bypass to strip); lane env construction must strip or override credential-looking keys so dotenv cannot bypass the placeholder scheme — `.env*` joins the never-mounted set, the lane gets a generated placeholder-only env file, filesystem policy deny as backstop. Interim→end-state framing: the real `.env.development` stays host-side for daily non-lane work until the broker holds the values AND host-side OpenCode env is broker-backed; only then does the file die, repo by repo. Scoped exception to record: the in-lane PG password is a plain value in lane env — OpenShell resolves HTTP credentials only, and the DB is unreachable from outside the sandbox, so its blast radius is the protected thing itself. Named exception, not precedent.
2. Wire credentials through the chosen mediator (OpenShell providers or the small broker): `FA_IDENTITY_API_TOKEN` first, placeholder in lane env, resolution on the wire for the identity staging host, fail-closed elsewhere. Confirm by grep the guest never sees the real token.
3. Build the exec-routing plugin (OpenCode hook rewriting lane-scoped shell into `container exec`). Prove a host session runs the suite inside the lane.
4. Add the host-side backup job (hourly dumps, 7-day prune).
5. Extend to the other solo-app lanes (billing, fundraising, fs, visas) as work demands; warehouse and the full-cluster lane are special cases decided when they come up.

## Open questions

- Does Apple Containerization support per-container network policy, or does runtime egress denial need host-side pf rules on the bridge? (Spike-1 fact, not a preference.)
- Can the OpenCode shell tool hand child processes a constructed (scrubbed) environment, or does a plugin wrapper need to do it? And how does the service get launched as the agent user day-to-day?
- Broker shape: one daemon serving both the placeholder-resolution proxy and the LLM-key injection endpoint, or two small processes? What the placeholder format looks like.
- Seeding: deferred — lanes start with whatever the repo already has; revisit if seeding becomes the pain point.
- Warehouse treatment: host-side, its own lane, or a read-only mirror pattern — decided when warehouse work actually demands it.
