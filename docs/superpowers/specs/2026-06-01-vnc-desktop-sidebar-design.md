# VNC Desktop Sidebar — code-server Extension Design

**Date:** 2026-06-01
**Status:** Approved

## Goal

A code-server (VS Code) extension that adds a view to the Activity Bar / left
sidebar showing the remote VNC desktop inside an `<iframe>`. This replaces the
JupyterLab Sidecar approach in `binder-template/notebooks/utils.py` for users
working in code-server instead of JupyterLab.

## Context

code-server runs inside JupyterHub, served under `/user/<user>/vscode/`. The VNC
desktop (noVNC) is reachable at `<domain>/user/<user>/desktop`. Relevant env vars
observed at runtime:

- `VSCODE_PROXY_URI = https://jupyter.dev.intel4coro.de/user/<user>/vscode/proxy/{{port}}/`
- `JUPYTERHUB_USER = yxzhan-isaacsim-template-ekfvchlv`
- `BINDER_LAUNCH_HOST = https://binder.dev.intel4coro.de/`

Target desktop URL for this environment:
`https://jupyter.dev.intel4coro.de/user/yxzhan-isaacsim-template-ekfvchlv/desktop`

## Approach

A `WebviewView` registered into a custom Activity Bar view container. The webview
HTML hosts a full-size `<iframe>` pointing at the desktop URL. This is the only
approach that gives a persistent left-panel view; editor-tab webviews and
`ExternalUriOpener` do not.

## Architecture

```
vscode_remote_desktop/
  package.json          # manifest: viewsContainers + views + setting + commands
  tsconfig.json
  src/extension.ts      # activate(): register WebviewViewProvider
  media/desktop.svg     # activity-bar icon
  README.md
  .vscodeignore
```

Build/package: `npm install` → `npm run compile` (tsc) → `vsce package` → `*.vsix`,
installable into code-server via `code-server --install-extension *.vsix` or the
Extensions UI.

## Components

### 1. Manifest contributions (`package.json`)

- `contributes.viewsContainers.activitybar`: one container `vncDesktopContainer`
  ("Remote Desktop") with `media/desktop.svg` icon.
- `contributes.views.vncDesktopContainer`: one view `vncDesktop.view`, `type: "webview"`.
- `contributes.configuration`: setting `vncDesktop.url` (string, default `""`).
- `contributes.commands`: `vncDesktop.reload`, `vncDesktop.openExternally`.
- `contributes.menus.view/title`: both commands bound to `view == vncDesktop.view`,
  shown as icon buttons (`group: navigation`).
- `activationEvents`: `onView:vncDesktop.view`.

### 2. `WebviewViewProvider` (`src/extension.ts`)

- `resolveWebviewView`: sets `enableScripts: true`, `retainContextWhenHidden: true`,
  renders HTML.
- Holds a reference to the active webview so commands can post messages to it.
- `reload` command → `postMessage({type:'reload'})`; webview JS reassigns
  `iframe.src` to bust the frame.
- `openExternally` command → `vscode.env.openExternal(Uri.parse(url))`.

### 3. URL resolution

Resolved fresh each render, in priority order:

1. `vncDesktop.url` setting if non-empty → verbatim.
2. `VSCODE_PROXY_URI`: take substring before `/vscode/proxy/`, append `/desktop`.
3. `BINDER_LAUNCH_HOST` with `binder`→`jupyter`, joined with
   `user/<JUPYTERHUB_USER>/desktop`.
4. None resolvable → render an instructions placeholder (no broken iframe).

### 4. Webview HTML + CSP

- CSP: `default-src 'none'; frame-src <desktop-origin> https:; style-src 'unsafe-inline'; script-src 'nonce-...'`.
  `frame-src` must include the desktop origin or the iframe is blocked.
- `<iframe>` sized to `100%`/`100%`, `border:0`, fills the view.
- Small inline script (nonce'd) listens for `reload` messages.

## Data Flow

activate → register provider → user opens view → `resolveWebviewView` resolves URL
→ inject HTML with iframe → noVNC loads over the existing JupyterHub-authenticated
session (same browser cookies, so no extra auth). Title-bar buttons post
reload / trigger external open.

## Error Handling

- No URL resolvable → placeholder panel explaining how to set `vncDesktop.url`.
- iframe load failures are surfaced by noVNC itself inside the frame; the extension
  does not intercept them. Reload button gives the user a manual recovery path.

## Testing

Primarily manual — the extension is a thin UI shell around an iframe:

1. Build + install the `.vsix` into code-server, reload window.
2. Confirm the Activity Bar shows the Remote Desktop icon and the desktop renders.
3. Toggle to another sidebar and back → session persists (`retainContextWhenHidden`).
4. Set/unset `vncDesktop.url` → override and auto-detect both work.
5. Empty all env + setting → placeholder shows.

A unit test covers the pure URL-resolution function (env map in → URL out) since
that is the only non-trivial logic.

## Out of Scope (YAGNI)

- Multiple desktops / tabs.
- Resolution / scaling controls (noVNC handles this in-frame).
- Auth handling (inherited from the JupyterHub browser session).
