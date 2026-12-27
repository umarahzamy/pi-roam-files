import assert from "node:assert/strict";
import test from "node:test";
import { filesPaneAt, filesPaneOf } from "../files-host.ts";

const PAGE = "http://127.0.0.1:8799/w/ws/session/child/-";

test("reads the machine and conversation from a Files pane address", () => {
	const href = `${PAGE}/~side/pi.files.pane/1/01a29c24-f605-77d2-9004-82f9d3be41aa/home/x270/projects?app=pi.coding.app`;
	assert.deepEqual(filesPaneOf(href), { conversation: "1", machine: "01a29c24-f605-77d2-9004-82f9d3be41aa" });
	assert.deepEqual(filesPaneOf(`${PAGE}/~side/pi.files.pane/01a29c24-f605-77d2-9004-82f9d3be41aa/home`), {
		machine: "01a29c24-f605-77d2-9004-82f9d3be41aa",
	});
	assert.equal(filesPaneOf(`${PAGE}/~side/pi.terminals.pane/1`), undefined);
	assert.equal(filesPaneOf("not a url"), undefined);
});

test("rewrites a Files pane address to a machine home, keeping conversation, query and hash", () => {
	const href = `${PAGE}/~side/pi.files.pane/1/old-machine/home/x270/projects?app=pi.coding.app#top`;
	assert.equal(
		filesPaneAt(href, "new-machine", "/home/x270"),
		"/w/ws/session/child/-/~side/pi.files.pane/1/new-machine/home/x270?app=pi.coding.app#top",
	);
	assert.equal(
		filesPaneAt(`${PAGE}/~side/pi.files.pane/old-machine/home/x270`, "new-machine", "/home/x270"),
		"/w/ws/session/child/-/~side/pi.files.pane/new-machine/home/x270",
	);
	assert.equal(filesPaneAt("not a url", "machine", "/home"), undefined);
	assert.equal(filesPaneAt(`${PAGE}/~side/pi.terminals.pane/1`, "machine", "/home"), undefined);
});
