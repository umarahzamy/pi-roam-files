// The plugin's texts.

import { filesPlugin } from "./plugin.ts";

/** The plugin's messages, by key. */
export const messages = filesPlugin.messages({
	en: {
		title: "Files host",
		host: "Host",
		hostNamed: (name: string) => `Files host: ${name}`,
	},
});
