# VSCode Remote Desktop

A code-server / VS Code extension that opens the remote VNC desktop in an
**editor tab** (like opening a file), launched from an icon in the left
Activity Bar. The code-server equivalent of the JupyterLab Sidecar desktop view.

## How it works

- A **Remote Desktop** icon is added to the left Activity Bar.
- Clicking it opens the desktop as a webview **editor tab** (with the desktop
  icon on the tab, like a document). The tab persists when hidden and can be
  split/moved like any editor.
- The Activity Bar view also shows an **Open Remote Desktop** button as a
  fallback to reopen the tab if you close it.
- No proposed API and no special launch flags are required.

## Desktop URL resolution

The desktop URL is resolved in this order:

1. The `vncDesktop.url` setting, if set.
2. `VSCODE_PROXY_URI` with the `/vscode/proxy/...` tail replaced by `/desktop`.
3. `BINDER_LAUNCH_HOST` (with `binder` -> `jupyter`) + `/user/<JUPYTERHUB_USER>/desktop`.

If none resolve, the tab shows configuration instructions.

## Build

```bash
npm install
npm run compile
npm run package   # produces vscode-remote-desktop-0.1.0.vsix
```

## Install into code-server

Download the packaged `.vsix` from the GitHub release, then install it:

```bash
curl -LO https://github.com/yxzhan/vscode_remote_desktop/releases/download/v0.1.0/vscode-remote-desktop-0.1.0.vsix
code-server --install-extension vscode-remote-desktop-0.1.0.vsix
```

Then reload the window and click the **Remote Desktop** icon in the Activity Bar.

## Settings

| Setting          | Default | Description                                  |
| ---------------- | ------- | -------------------------------------------- |
| `vncDesktop.url` | `""`    | Explicit desktop URL; overrides auto-detect. |

## Commands

- **Open Remote Desktop** — opens (or reveals) the desktop editor tab.
- **Reload Desktop** — reloads the iframe (recovers a dropped VNC connection).
  Shown in the tab's toolbar when the desktop tab is active.
- **Open Desktop in Browser Tab** — opens the desktop in a real browser tab.
  Shown in the tab's toolbar when the desktop tab is active.
