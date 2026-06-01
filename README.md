# VNC Desktop Sidebar

A code-server / VS Code extension that shows the remote VNC desktop in an
`<iframe>` inside a left-sidebar Activity Bar view. The code-server equivalent of
the JupyterLab Sidecar desktop view.

## Desktop URL resolution

The desktop URL is resolved in this order:

1. The `vncDesktop.url` setting, if set.
2. `VSCODE_PROXY_URI` with the `/vscode/proxy/...` tail replaced by `/desktop`.
3. `BINDER_LAUNCH_HOST` (with `binder` -> `jupyter`) + `/user/<JUPYTERHUB_USER>/desktop`.

If none resolve, the view shows configuration instructions.

## Build

```bash
npm install
npm run compile
npm run package   # produces vnc-desktop-sidebar-0.1.0.vsix
```

## Install into code-server

```bash
code-server --install-extension vnc-desktop-sidebar-0.1.0.vsix
```

Then reload the window. Click the **Remote Desktop** icon in the Activity Bar.

## Settings

| Setting          | Default | Description                                  |
| ---------------- | ------- | -------------------------------------------- |
| `vncDesktop.url` | `""`    | Explicit desktop URL; overrides auto-detect. |

## Commands (view title bar)

- **Reload Desktop** — reloads the iframe (recovers a dropped VNC connection).
- **Open Desktop in Browser Tab** — opens the desktop in a real browser tab.
