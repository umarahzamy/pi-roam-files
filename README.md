# Files host

Adds a **host picker** to the built-in **Files** pane: a computer icon in its header lists every machine you may use in the session (This device and any other), and choosing one opens that machine's home folder in the Files pane.

- Works with the built-in Files pane without modifying `pi.files`: the picker is a hidden side entry whose commands add a slot to the Files header and portal an Elanor menu into it.
- Keeps the Files pane's conversation, query and hash in the address; each choice is a normal history step (`~side/pi.files.pane/<conversation>/<machine>/<path…>`).
- Lists machines with **Use** access only (the same rule Terminal's "another machine" menu follows), since browsing a machine's home needs hands-on access.
- The current host is marked with a check; selecting another machine starts at that machine's home (`~`).

## Install

```sh
pi-roam plugin install git:github.com/umarahzamy/pi-roam-files
```

## Development

```sh
npm test
npm run check
```
