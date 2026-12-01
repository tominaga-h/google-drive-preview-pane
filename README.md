# Google Drive Preview Pane

English | [日本語](README.ja.md)

<img src="icons/icon128.png" width="64" align="right" alt="">

A Chrome extension that shows a preview of the selected file in a panel on the right side of Google Drive. Instead of double-clicking to open each file, just move the selection to browse through their contents.

![An HTML file selected in Google Drive, rendered in the panel on the right](images/screenshot.png)

## Features

- **Preview on selection** — Works with both clicks and ↑/↓ keyboard navigation. Selecting a folder closes the panel.
- **Everything Drive can preview** — PDFs, images, videos, Google Docs / Sheets / Slides, Office files, and more.
- **Rendered HTML files** — HTML files, which Drive's built-in preview does not render, are shown as web pages (see below).
- **Multiple accounts** — When you are using a second or later account (e.g. `drive.google.com/drive/u/1/`), files are fetched with that account.
- **Panel controls** — Drag the left edge to resize (the width is remembered), ↗ opens the file in a new tab, ✕ closes the panel.
- **On / off** — Click the extension icon in the toolbar to toggle. The icon shows an "OFF" badge while disabled.

## Installation

The extension is not published on the Chrome Web Store. Install it from the zip on the Releases page.

1. Download `google-drive-preview-pane-<version>.zip` from the [latest release](https://github.com/tominaga-h/google-drive-preview-pane/releases/latest).
2. Extract the zip and move the `google-drive-preview-pane` folder somewhere you will keep it. Chrome loads the extension from this folder, so do not delete it.
3. Open `chrome://extensions` in Chrome and turn on **Developer mode** in the top right.
4. Click **Load unpacked** and select the `google-drive-preview-pane` folder.
5. Open Google Drive (reload it if it was already open) and select a file.

### Updating

1. Download the zip for the new version and replace the contents of the `google-drive-preview-pane` folder with the extracted files.
2. On `chrome://extensions`, click the reload button (↻) for this extension, then reload the Drive tab.

## About HTML previews

For HTML files, the extension fetches the file from `drive.usercontent.google.com` and renders it in a sandboxed page inside the extension (`viewer.html`).

- The sandboxed page runs in its own origin, so scripts in the HTML cannot access your Google Drive session or the extension APIs.
- Scripts in the HTML (inline and external over https) do run.
- Images and stylesheets referenced by relative paths (e.g. `./style.css`) are not loaded. Only the HTML file itself is shown.
- HTML files larger than 10 MB are not shown.

## Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Saves the on/off state and the panel width |
| `https://drive.usercontent.google.com/*` | Fetches the contents of HTML files |
| `https://drive.google.com/*` (content script) | Detects the selection in the file list and shows the panel |

The extension does not send your files or browsing activity anywhere else.

## Limitations

- Selection is detected from the structure of the Google Drive page (HTML attributes and so on). Changes to Drive's UI may break the extension.
- When several files are selected, the focused one (or the last selected one) is shown.
- Grid view has not been tested.

## Files

```
manifest.json   Extension configuration (Manifest V3)
content.js      Selection detection and the preview panel
content.css     Panel styles; narrows Drive's own layout while the panel is open
background.js   On/off toggle and fetching HTML files
viewer.html     Sandboxed page that renders HTML files
icons/          Icons (icon.svg is the source)
images/         Images for the README
```

## License

[MIT License](LICENSE)
