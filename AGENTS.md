# Repository rules

## Identity

- Plugin id: `umarahzamy.files`
- Title: `Files host`
- Requires: `pi.coding`, `pi.environments`, `pi.files`, `pi.transcript`
- Public contract export: `./contract.web.ts` (hidden side entry token `umarahzamy.files.host`)
- Source: `git:github.com/umarahzamy/pi-roam-files`

## Files

- `contract.web.ts` — web contract token `FilesHost = filesWeb.sidePart<undefined>("host")`.
- `files-host.ts` — pure Files address parsing/rewriting (`filesPaneOf`, `filesPaneAt`).
- `test/files-host.test.ts` — pure address-helper tests.
- `web.tsx` — hidden side entry commands, header slot observer, portal host picker/menu, machine list and navigation.
- `messages.ts` — user-facing labels (English catalog).
- `plugin.ts` — plugin name factory; no imports from the plugin.
- `docs/files-host.md` — address, slot and interaction contract.

## Stable contracts

- Uses the built-in Files pane route; does not replace `pi.files`:
  - Address shape: `~side/pi.files.pane/<conversation?>/<machine>/<path…>`
  - `<conversation>` is present only when it matches `/^[1-9][0-9]*$/`.
  - `filesPaneOf(href)` returns `{ conversation?, machine }` or `undefined` for invalid URLs / missing pane or machine.
  - `filesPaneAt(href, machine, folder)` replaces only the Files pane path segments, preserving any conversation key, preceding path, query and hash; folder segments come from `pathSegments(folder)`.
- Hidden side entry:
  - `SessionParts` contribution with token `FilesHost`, title from messages, `ComputerIcon`, `component: () => null`, `placement: "beside"`, `opens: "open"`, `commands: FilesHostCommands`.
  - The commands component mounts the slot observer and renders a portal.
- DOM contracts (Pi Roam 1.12):
  - Session frame: `[data-coding-session]` with `dataset.codingSession === session` (falls back to document if frame not found while attaching).
  - Files pane: `[data-pane="side:pi.files.pane"]`.
  - Header anchor: the `parentElement` of `[data-files-crumbs]`.
  - Inserted slot: `<span data-umarahzamy-files-host-slot>` placed before the pane header's direct child `[data-files-folder-menu]` if present; removed on unmount.
  - Slot style: adopted stylesheet `[data-umarahzamy-files-host-slot] { display: contents; }`.
  - Portaled UI attributes: trigger `[data-umarahzamy-files-host]`, menu `[data-umarahzamy-files-host-menu]`, items `[data-umarahzamy-files-host-item="<machine>"]`.
- Eligibility and navigation:
  - Machine rows come from `useMachines(session)`; only rows with `access === "use"` are listed.
  - Current host is parsed from the Files address (`filesPaneOf(window.location.href)?.machine`) or, when absent, the session's own agent machine (`useSessionMachine`).
  - A machine's home comes from `useHeld(Files, { workspace: session, machine }, ["home"])` and is usable only when `home.kind === "found"`; unavailable machines and missing homes disable the item.
  - Selecting a machine computes `filesPaneAt(window.location.href, machine, home)` and calls `navigate(next)` once, then refreshes local address state.
  - Current host shows `CheckIcon`; other machines show `ComputerIcon`.
  - Address tracking subscribes to Navigation API `currententrychange` when present and `popstate`; cleans both up.

## Constraints

- Do not modify `pi.files` or other built-ins; work through DOM attributes, Pi public web APIs and the route shape above.
- Do not add inline styles or `<style>` elements; use adopted stylesheets only (CSP).
- Preserve the Files pane's conversation, query and hash when switching hosts.
- List only `use` machines; do not bypass access checks.
- Keep the slot cleanup and MutationObserver disconnect; no leaked DOM nodes on unmount.
- Keep pure address logic in `files-host.ts` with tests when behavior changes.

## Checks

Use Node >= 26.15.1 (the shell default may be older):

```sh
PATH="$HOME/.local/share/pi/install/current/node/bin:$PATH" npm test
PATH="$HOME/.local/share/pi/install/current/node/bin:$PATH" npm run check
```

`npm test` runs `test/files-host.test.ts`; `npm run check` runs TypeScript, Biome with warnings as errors, and `pi-roam plugin check .`. For UI changes, smoke test in a running Pi Roam: open Files, click the host picker, switch machines, verify the current check mark, and use browser/driver history back/forward while checking conversation/query/hash preservation.

## Changes and releases

- Commit subjects: one-line Conventional Commit, no scope.
- Behavior changes: bump `package.json` and `plugin.json` together (minor for new capability, patch for fixes), add `## [<version>]` to `CHANGELOG.md`, and update README/docs.
- Docs-only or repository-hygiene changes do not bump versions.
- After pushing:

```sh
pi-roam plugin update git:github.com/umarahzamy/pi-roam-files
```

Verify `~/.local/share/pi/pis/default/server/last-apply.json` has no `failed` entries, `stopped: null`, `restartNeeded: []`.

## Stop and ask

- Stop before changing the Files route shape, slot selectors, or side token name.
- Stop if Pi Roam changes Files pane header DOM, `useMachines`/`Files` schemas, or address folding behavior.
- Do not add access checks that diverge from the `access === "use"` rule without confirmation.
- Do not force-push or rewrite history.
