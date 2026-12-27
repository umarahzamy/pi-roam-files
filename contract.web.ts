// The plugin's web contract: its hidden side entry's token. The entry's commands draw the host picker in the Files pane
// header; nothing opens the entry itself.

import { plugin } from "@earendil-works/pi-roam/v1/web";

/** The plugin's names on the page. */
const filesWeb = plugin("umarahzamy.files");

/** The hidden Files host entry, whose commands add the host picker to the built-in Files pane. */
export const FilesHost = filesWeb.sidePart<undefined>("host");
