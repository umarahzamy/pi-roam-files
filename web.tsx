// The Files host plugin's web facet: a host picker in the built-in Files pane's header. A hidden side entry's commands
// component stays mounted with the session, inserts a slot in the Files pane header, and portals an Elanor menu into
// it: each machine the person may use opens its home folder on that machine, in the Files pane's own address.

import { IconButton } from "@earendil-works/elanor-react";
import { defineFacet, type FolderPath, idOf, type SessionId, type Static } from "@earendil-works/pi-roam/v1";
import type { MachineId, MachineRow as MachineRowSchema } from "@earendil-works/pi-roam/v1/environments";
import { Files } from "@earendil-works/pi-roam/v1/files";
import { AgentKind } from "@earendil-works/pi-roam/v1/sessions";
import {
	CheckIcon,
	ComputerIcon,
	createPortal,
	Menu,
	navigate,
	useHeld,
	useMessages,
	usePopup,
	useThing,
	useThings,
} from "@earendil-works/pi-roam/v1/web";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { SessionParts, type SideCommandsProps, sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { useCallback, useEffect, useState } from "react";
import { FilesHost } from "./contract.web.ts";
import { filesPaneAt, filesPaneOf } from "./files-host.ts";
import { messages } from "./messages.ts";

/** What the home read of a machine's `Files` asks for. */
const HOME = ["home"] as const;

/** A machine row as the picker shows it. */
type MachineRow = Static<typeof MachineRowSchema>;

/** The session's own agent thing's location keys. */
const LOCATION = ["location"] as const;

/** The host picker's slot in the Files pane header. */
const SLOT = "data-umarahzamy-files-host-slot";

/** A host slot's adopted sheet: the slot takes no box, so its button sits directly in the Files header row. */
const SLOT_STYLE = `[${SLOT}] { display: contents; }`;

/** The slot sheet, added once to the page's adopted stylesheets while mounted. */
function adoptSlotStyle(): () => void {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(SLOT_STYLE);
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
	return () => {
		document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
	};
}

/** The page's address and a refresh after a step of our own, following history changes (Navigation API or popstate). */
function useAddress(): readonly [string, () => void] {
	const [address, setAddress] = useState(() => window.location.href);
	const sync = useCallback(() => setAddress(window.location.href), []);
	useEffect(() => {
		const navigation = (window as Window & { readonly navigation?: EventTarget }).navigation;
		navigation?.addEventListener("currententrychange", sync);
		window.addEventListener("popstate", sync);
		return () => {
			navigation?.removeEventListener("currententrychange", sync);
			window.removeEventListener("popstate", sync);
		};
	}, [sync]);
	return [address, sync];
}

/** Where session `session` works (its own agent thing's machine), if it works somewhere. */
function useSessionMachine(session: SessionId): MachineId | undefined {
	const agents = useThings(session, { kind: AgentKind });
	const nearest = agents.kind === "ready" ? agents.rows.at(-1) : undefined;
	const own = nearest?.from === null ? idOf(AgentKind, nearest) : undefined;
	const agent = useThing(AgentKind, session, own, LOCATION);
	const location = agent.kind === "ready" ? agent.held.data.location : undefined;
	return location?.machine;
}

/** A machine's home folder, once its `Files` read answers one. */
function homeOf(
	data: { readonly home?: { readonly kind: string; readonly home?: FolderPath } } | undefined,
): FolderPath | undefined {
	const home = data?.home;
	return home?.kind === "found" ? home.home : undefined;
}

/** The host picker, drawn into its slot in the Files pane header. */
function FilesHostPicker({ session }: { readonly session: SessionId }) {
	const [slot, setSlot] = useState<HTMLElement>();
	const [address, sync] = useAddress();
	const machines = useMachines(session);
	const sessionMachine = useSessionMachine(session);
	const found = filesPaneOf(address);
	const current = found?.machine ?? sessionMachine;

	useEffect(adoptSlotStyle, []);

	useEffect(() => {
		let shown: HTMLElement | undefined;
		const attach = () => {
			const frame = [...document.querySelectorAll<HTMLElement>("[data-coding-session]")].find(
				(element) => element.dataset.codingSession === session,
			);
			const pane = (frame ?? document).querySelector<HTMLElement>('[data-pane="side:pi.files.pane"]');
			const crumbs = pane?.querySelector<HTMLElement>("[data-files-crumbs]");
			const head = crumbs?.parentElement;
			if (head === undefined || head === null) {
				setSlot(undefined);
				return;
			}
			let next = head.querySelector<HTMLElement>(`:scope > [${SLOT}]`);
			if (next === null) {
				next = document.createElement("span");
				next.setAttribute(SLOT, "");
				const menu = head.querySelector<HTMLElement>(":scope > [data-files-folder-menu]");
				head.insertBefore(next, menu);
			}
			shown = next;
			setSlot((held) => (held === next ? held : next));
		};
		attach();
		const observer = new MutationObserver(attach);
		observer.observe(document.body, { childList: true, subtree: true });
		return () => {
			observer.disconnect();
			shown?.remove();
		};
	}, [session]);

	if (slot === undefined || machines.kind !== "ready") return null;
	return createPortal(
		<HostControl session={session} machines={machines.rows} current={current} onMoved={sync} />,
		slot,
	);
}

/** The icon button and menu of the Files pane host picker. */
function HostControl({
	session,
	machines,
	current,
	onMoved,
}: {
	readonly session: SessionId;
	readonly machines: readonly MachineRow[];
	readonly current: string | undefined;
	readonly onMoved: () => void;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const usable = machines.filter((row) => row.access === "use");
	if (usable.length === 0) return null;
	const name = machines.find((row) => row.machine === current)?.name;
	const label = name === undefined ? t("host") : t("hostNamed", name);
	return (
		<Menu.Root popup={popup}>
			<Menu.Trigger render={<IconButton aria-label={label} data-umarahzamy-files-host="" hierarchy="tertiary" />}>
				<ComputerIcon />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup data-umarahzamy-files-host-menu="">
						<Menu.Group>
							<Menu.GroupLabel>{t("host")}</Menu.GroupLabel>
							{usable.map((row) => (
								<HostItem
									key={row.machine}
									session={session}
									row={row}
									current={row.machine === current}
									onMoved={onMoved}
								/>
							))}
						</Menu.Group>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** One machine's menu item: its name, checked when it is the host shown; opens its home in the Files pane. */
function HostItem({
	session,
	row,
	current,
	onMoved,
}: {
	readonly session: SessionId;
	readonly row: MachineRow;
	readonly current: boolean;
	readonly onMoved: () => void;
}) {
	const hold = useHeld(Files, { workspace: session, machine: row.machine }, HOME);
	const home = hold.kind === "ready" ? homeOf(hold.held.data) : undefined;
	const disabled = row.status === "unavailable" || home === undefined;
	return (
		<Menu.Item
			data-umarahzamy-files-host-item={row.machine}
			disabled={disabled}
			icon={current ? <CheckIcon /> : <ComputerIcon />}
			onClick={() => {
				if (home === undefined) return;
				const next = filesPaneAt(window.location.href, row.machine, home);
				if (next === undefined) return;
				navigate(next);
				onMoved();
			}}
			title={row.name}
		>
			{row.name}
		</Menu.Item>
	);
}

/** The hidden entry's commands: the host picker, mounted whenever a session area is. */
export function FilesHostCommands({ session }: SideCommandsProps<undefined>) {
	return <FilesHostPicker session={session} />;
}

export default defineFacet((_host, self) => {
	self.contribute(SessionParts, [
		sidePart({
			token: FilesHost,
			title: messages.message("title"),
			icon: ComputerIcon,
			component: () => null,
			placement: "beside",
			opens: "open",
			commands: FilesHostCommands,
		}),
	]);
});
