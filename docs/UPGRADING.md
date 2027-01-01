# Automated Blood upgrades

SerumUI components are built on Blood's `pkg/ui`, `pkg/ui/tokens`, `pkg/ui/authority`, and `pkg/motion`.
Blood is pre-1.0 and ships breaking changes often, so the repo tracks a pinned Blood release in
`package.lock` and ports itself forward automatically.

## How it works

[`.github/workflows/blood-upgrade.yml`](../.github/workflows/blood-upgrade.yml) runs:

- **Daily** at 06:17 UTC (cron).
- **On demand**: Actions → **Blood Upgrade** → *Run workflow* (optional target version, agent repair toggle).
- **On release event**: `repository_dispatch` with `{"event_type":"blood-release"}` (wire this to a
  webhook/relay on `anomalyco/blood` releases if you want same-minute upgrades instead of daily polling).

The job:

1. Asks `scripts/blood_upgrade.py --check` for the latest stable `anomalyco/blood` release and compares
   it to the tag pinned in `package.lock`. If they match, the job stops.
2. Downloads that release's Linux x86_64 toolchain from GitHub Releases, verifies it against the
   release `SHA256SUMS.txt`, and puts it on `PATH` (`.github/actions/install-blood`).
3. Runs `scripts/blood_upgrade.py --to <version> --blood <blood>`, which:
   - runs `blood pkg update` to rewrite `package.lock` to `refs/tags/v<version>`;
   - runs Blood's bundled migrations with `blood rewrite --to <new> --from <old> --apply`
     (plus `migrations/to-<version>.blood` if the repo has local rules);
   - rewrites the old Blood version across docs, registry, gallery, template, site and skills, bumps
     `registry.json`'s `blood` field, then regenerates `llms-full.txt` from source;
   - runs `blood lint --fix`, `blood check` (root, gallery, particle-hero template), `blood test`, and
     `scripts/build_llms.py --check`.
4. If the deterministic port fails (a breaking change that Blood's bundled `blood rewrite` rules do not
   cover), the **Agent repair loop** gives the compiler/test output plus the release's `UPGRADE.md` and
   `api-diff.txt` to `opencode run` (up to 3 attempts), re-running `--verify-only` after each attempt.
   The step is skipped with a warning when no agent API key secret is configured.
5. Pushes branch `chore/blood-v<version>`, opens/updates a PR, and when verification is green merges it
   (direct squash merge, or enables auto-merge if branch protection requires checks). If verification
   still fails it leaves a **draft PR** and opens an issue with pointers to the uploaded log artifact.

`ci.yml` runs the same `--verify-only` checks on every push/PR using the Blood version pinned in
`package.lock`.

## One-time repo setup

In GitHub **Settings → Actions → General**:

- Workflow permissions: allow **Read and write permissions** (or keep the workflow's `permissions:` block).
- Enable **Allow auto-merge** (recommended, so protected branches can queue the PR).

Secrets / variables (all optional except where noted):

| Name | Type | Purpose |
|---|---|---|
| `UPGRADE_PAT` | secret | A PAT with `repo` + `workflow` scope. Use it if you want CI checks to run on bot-created PRs and want auto-merge on protected `main`. Without it the workflow uses `GITHUB_TOKEN` and verifies/merges itself. |
| `OPENCODE_API_KEY` (or `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`) | secret | Enables the automated agent repair loop when a migration needs semantic porting. Without a key, failed deterministic ports become draft PRs + issues. |
| `BLOOD_UPGRADE_MODEL` | variable | Optional `provider/model` passed to `opencode run --model` (for example an OpenCode-hosted model). |

`UPGRADE_PAT` needs `contents: write`, `pull_requests: write`, `issues: write`, `workflows: write`.

## Local usage

Run from the repo root. `--blood` must point at the **target** Blood binary; `blood pkg update` locks
`.Blood` dependencies to the local compiler's release tag.

```sh
# Is there a newer release?
python3 scripts/blood_upgrade.py --check

# Preview the planned upgrade
python3 scripts/blood_upgrade.py --to latest --blood /path/to/blood --dry-run

# Port everything and verify (Linux/macOS: runs blood rewrite; Windows: skips it)
python3 scripts/blood_upgrade.py --to latest --blood /path/to/blood

# Re-run only verification (used by CI and after editing)
python3 scripts/blood_upgrade.py --verify-only --to <version> --blood /path/to/blood

# If Clang is not available, skip native tests (blood check still runs)
python3 scripts/blood_upgrade.py --verify-only --to <version> --blood /path/to/blood --skip-tests
```

Installing a specific Blood release locally:

```sh
# macOS / Linux (or `blood update` to get the latest and set it as default)
curl -fsSL https://blood-lang.org/install.sh | sh
blood toolchain use 0.0.29   # POSIX; on Windows download blood-<version>-windows-x86_64.zip
```

**Windows note:** Blood's `blood rewrite --to ... --apply` command is POSIX-only. The script skips
that step on Windows with a warning and still updates the lockfile, docs, and runs `blood check`.
The GitHub workflow runs on `ubuntu-latest`, so official upgrades always run the rewrite pass.

## Adding Serum-specific migration rules

If an upstream Blood change needs a rename/replacement that Blood's own migration bundle misses, add a
migration file at `migrations/to-<version>.blood` (or edit `migrations/RULES.blood`). The upgrade script
automatically applies `blood rewrite migrations/to-<version>.blood --from <old> --allow-dirty --apply`
after the bundled rewrite pass. Keep component public signatures stable; if a signature must change,
update `CONTRACT*.md`, the component source, registry manifests, gallery/template call sites, then run
`python3 scripts/build_llms.py`.

## Files updated on every bump

The script scans text/source files for the old version and rewrites it to the new version, excluding
historical `CONTRACT*.md` / `V04-*.md` specs and `package.lock` (handled by `blood pkg update`).
Notably:

- `package.lock` (`blood pkg update`) and optional `toolchain:` in `package.blood` / `workspace.blood`
- `registry.json` (`"blood"`) and `registry/openapi.json`
- `README.md`, `llms.txt`, `llms-full.txt` (regenerated by `scripts/build_llms.py`), `preview.html`
- `skills/serumui/SKILL.md`
- `gallery/src/main.blood`, `templates/particle-hero/main.blood`
- `site/app.js`, `site/catalog.js`, `site/v05/demos-particles.js`
