# VNC Desktop Sidebar

A code-server / VS Code extension that shows the remote VNC desktop in an
`<iframe>` inside the **Secondary Side Bar** (the right-hand panel, where Copilot
Chat lives). The code-server equivalent of the JupyterLab Sidecar desktop view.

## Requirement: proposed API must be enabled

The view container is placed in the Secondary Side Bar via the
`contribSecondarySidebar` *proposed API*, so code-server must allow this
extension to use it. Pick **one** of:

**A. Whitelist in `product.json`** (recommended for an image build) — add to
`<code-server>/lib/vscode/product.json`:

```json
"extensionEnabledApiProposals": {
  "intel4coro.vnc-desktop-sidebar": ["contribSecondarySidebar"]
}
```

**B. Launch flag** — start code-server with:

```bash
code-server --enable-proposed-api intel4coro.vnc-desktop-sidebar ...
```

In a JupyterHub / jupyter-code-server setup, add the flag to `command_arguments`
in `jupyter_code_server/__init__.py`, or bake the `product.json` patch into the
Dockerfile. Without one of these, the contribution is silently dropped and no
view appears.

> Note: this cannot literally remove the Copilot Chat view (that belongs to
> another extension). The desktop appears alongside it in the same right panel;
> hide/collapse the chat to give the desktop the full width.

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
