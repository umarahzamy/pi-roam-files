// Reads and rewrites a Files pane address (`~side/pi.files.pane/<conversation>/<machine>/<path…>`) to choose where
// the pane shows: the conversation (when named), the machine, and a full folder path.

import { pathSegments } from "@earendil-works/pi-roam/v1";

/** The side entry's path in an address. */
const PANE = "/~side/pi.files.pane";

/** A conversation's key in an address: positive digits. */
const CONVERSATION = /^[1-9][0-9]*$/;

/** The Files pane part of `pathname`: what precedes it and the segments after it. */
function paneOf(pathname: string): { readonly before: string; readonly rest: readonly string[] } | undefined {
	const at = pathname.indexOf(PANE);
	if (at < 0) return undefined;
	const end = at + PANE.length;
	if (end < pathname.length && pathname[end] !== "/") return undefined;
	return { before: pathname.slice(0, at), rest: pathname.slice(end).split("/").filter(Boolean) };
}

/** The conversation key and machine named in `href`'s Files pane address, if any. */
export function filesPaneOf(href: string): { readonly conversation?: string; readonly machine: string } | undefined {
	let url: URL;
	try {
		url = new URL(href);
	} catch {
		return undefined;
	}
	const pane = paneOf(url.pathname);
	if (pane === undefined) return undefined;
	const rest = [...pane.rest];
	const conversation = rest.length > 0 && CONVERSATION.test(rest[0]!) ? rest.shift() : undefined;
	const machine = rest[0];
	if (machine === undefined) return undefined;
	return { ...(conversation === undefined ? {} : { conversation }), machine };
}

/** `href` with its Files pane at `machine`'s `folder`, keeping its conversation, query and hash. */
export function filesPaneAt(href: string, machine: string, folder: string): string | undefined {
	let url: URL;
	try {
		url = new URL(href);
	} catch {
		return undefined;
	}
	const pane = paneOf(url.pathname);
	if (pane === undefined) return undefined;
	const rest = [...pane.rest];
	const conversation = rest.length > 0 && CONVERSATION.test(rest[0]!) ? rest.shift() : undefined;
	const piece = [...(conversation === undefined ? [] : [conversation]), machine, ...pathSegments(folder)];
	url.pathname = `${pane.before}${PANE}/${piece.join("/")}`;
	return `${url.pathname}${url.search}${url.hash}`;
}
