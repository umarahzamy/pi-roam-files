# Files host reference

## Overview

The plugin adds a host picker to the built-in Files pane header without modifying `pi.files`. A hidden side entry mounts a slot observer for each session and portals an Elanor menu into the Files header. Choosing a machine navigates the Files pane address to that machine's home folder.

## Address contract

Files pane addresses use the built-in side route:

```text
~side/pi.files.pane/<conversation?>/<machine>/<path…>
```

- The plugin looks for the literal `/~side/pi.files.pane` segment in `pathname`.
- The first segment after the pane route is treated as the conversation key only when it is positive digits (`/^[1-9][0-9]*$/`).
- The next segment is the machine id; if absent, parsing returns `undefined`.
- `filesPaneOf(href)` returns `{ conversation?, machine }`; malformed URLs or missing pane/machine return `undefined`.
- `filesPaneAt(href, machine, folder)`:
  - preserves everything before `/~side/pi.files.pane` and the URL query/hash;
  - keeps the conversation key if it was present;
  - replaces the machine and following path with `pathSegments(folder)` from Pi Roam;
  - returns `undefined` for malformed URLs or missing pane route.

## DOM and slot contract

- The hidden side entry is `FilesHost` (`umarahzamy.files.host`), contributed through `SessionParts` with `sidePart`:
  - `placement: "beside"`, `opens: "open"`, `component: () => null`, `commands: FilesHostCommands`.
- On mount, the component:
  1. adopts `[data-umarahzamy-files-host-slot] { display: contents; }` via `document.adoptedStyleSheets`;
  2. scans for `[data-coding-session]` where `dataset.codingSession === session`, then `[data-pane="side:pi.files.pane"]`;
  3. finds `[data-files-crumbs]`, takes its `parentElement` as the header, and inserts `<span data-umarahzamy-files-host-slot>` immediately before a direct `[data-files-folder-menu]` child (or appends before other children if absent);
  4. observes `document.body` child changes and re-attaches if the header/pane is replaced;
  5. removes the inserted slot and disconnects the observer on unmount.
- The React portal inside the slot renders the picker with:
  - trigger: `IconButton` with `data-umarahzamy-files-host`, `aria-label` naming the host;
  - popup: `[data-umarahzamy-files-host-menu]`;
  - items: `[data-umarahzamy-files-host-item="<machine id>"]`.

## Host list and navigation

- `useMachines(session)` supplies machine rows; the picker filters to `access === "use"` and hides the button when none are usable.
- Current host:
  - if the Files address has a machine, that machine is current;
  - otherwise, the session's own agent machine (`useSessionMachine`) is used.
- For each row, `useHeld(Files, { workspace: session, machine }, ["home"])` fetches the machine's home folder.
- An item is disabled when the machine status is `unavailable` or the home read is not `kind === "found"`.
- Clicking an enabled item:
  - builds the next address with `filesPaneAt(window.location.href, row.machine, home)`;
  - calls `navigate(next)` once;
  - refreshes local address state so the check mark updates immediately.
- Local address state listens to Navigation API `currententrychange` and `window.popstate`, so back/forward updates the current host.

## Security and CSP

- Only machines with `access === "use"` are listed, matching Terminal's hands-on access rule.
- No inline styles or style elements are used; the slot only uses an adopted stylesheet.
- No built-in plugin is patched.

## Tests and manual checks

`test/files-host.test.ts` covers address parsing and rewriting. Manual checks in a running Pi Roam:

1. Open Files on this device; verify the computer icon appears before the folder menu.
2. Open the menu; verify only usable machines are listed and the current host has a check.
3. Pick another machine; verify Files opens that machine's home.
4. Navigate history back/forward; verify Files address and host check update while conversation/query/hash survive.
5. Unmount/switch views and verify no duplicate slot or leaked menu remains.
