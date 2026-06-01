# VNC Desktop Sidebar Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a code-server (VS Code) extension that shows the remote VNC desktop in an `<iframe>` inside a left-sidebar Activity Bar view.

**Architecture:** A `WebviewViewProvider` registers a `webview`-type view into a custom Activity Bar container. The webview HTML hosts a full-size `<iframe>` pointing at a desktop URL that is resolved from the `vncDesktop.url` setting or, failing that, derived from JupyterHub/Binder environment variables. Two title-bar commands reload the iframe and open the desktop in a real browser tab.

**Tech Stack:** TypeScript, VS Code Extension API (`vscode` ^1.75), Node 22, vitest (unit test for the pure URL resolver), `@vscode/vsce` (packaging).

---

## File Structure

```
vscode_remote_desktop/            # extension root (lives at repo root)
  package.json                    # manifest + npm scripts + deps
  tsconfig.json                   # TS compiler config -> out/
  .vscodeignore                   # files excluded from the .vsix
  vitest.config.ts                # test config
  media/desktop.svg               # Activity Bar icon
  README.md                       # install + usage
  src/
    urlResolver.ts                # pure URL-resolution logic (unit tested)
    urlResolver.test.ts           # vitest unit tests
    desktopViewProvider.ts        # WebviewViewProvider + HTML generation
    extension.ts                  # activate(): register provider + commands
```

All paths below are relative to the repo root `/mnt/dev-tools/vscode_remote_deskotp`.

---

## Task 1: Scaffold the extension project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.vscodeignore`
- Create: `vitest.config.ts`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "vnc-desktop-sidebar",
  "displayName": "VNC Desktop Sidebar",
  "description": "Show the remote VNC desktop in a left-sidebar iframe view.",
  "version": "0.1.0",
  "publisher": "intel4coro",
  "engines": {
    "vscode": "^1.75.0"
  },
  "categories": ["Other"],
  "main": "./out/extension.js",
  "activationEvents": [
    "onView:vncDesktop.view"
  ],
  "contributes": {
    "viewsContainers": {
      "activitybar": [
        {
          "id": "vncDesktopContainer",
          "title": "Remote Desktop",
          "icon": "media/desktop.svg"
        }
      ]
    },
    "views": {
      "vncDesktopContainer": [
        {
          "type": "webview",
          "id": "vncDesktop.view",
          "name": "Remote Desktop"
        }
      ]
    },
    "configuration": {
      "title": "VNC Desktop",
      "properties": {
        "vncDesktop.url": {
          "type": "string",
          "default": "",
          "description": "Explicit URL of the VNC desktop. If empty, the URL is auto-detected from VSCODE_PROXY_URI or JUPYTERHUB_USER/BINDER_LAUNCH_HOST."
        }
      }
    },
    "commands": [
      {
        "command": "vncDesktop.reload",
        "title": "Reload Desktop",
        "category": "VNC Desktop",
        "icon": "$(refresh)"
      },
      {
        "command": "vncDesktop.openExternally",
        "title": "Open Desktop in Browser Tab",
        "category": "VNC Desktop",
        "icon": "$(link-external)"
      }
    ],
    "menus": {
      "view/title": [
        {
          "command": "vncDesktop.reload",
          "when": "view == vncDesktop.view",
          "group": "navigation@1"
        },
        {
          "command": "vncDesktop.openExternally",
          "when": "view == vncDesktop.view",
          "group": "navigation@2"
        }
      ]
    }
  },
  "scripts": {
    "compile": "tsc -p ./",
    "watch": "tsc -watch -p ./",
    "test": "vitest run",
    "package": "vsce package"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/vscode": "^1.75.0",
    "@vscode/vsce": "^3.0.0",
    "typescript": "^5.4.0",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2021",
    "lib": ["ES2021"],
    "outDir": "out",
    "rootDir": "src",
    "sourceMap": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "src/**/*.test.ts"]
}
```

- [ ] **Step 3: Create `.vscodeignore`**

```
.vscode/**
src/**
out/**/*.map
node_modules/**
docs/**
vitest.config.ts
tsconfig.json
**/*.test.*
.gitignore
.git/**
```

- [ ] **Step 4: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: `node_modules/` created, no error exit code. (Network access to the npm registry is required.)

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json .vscodeignore vitest.config.ts package-lock.json
git commit -m "chore: scaffold vnc-desktop-sidebar extension"
```

---

## Task 2: Pure URL-resolution logic (TDD)

This is the only non-trivial logic, so it is unit tested. `resolveDesktopUrl(settingUrl, env)` returns the desktop URL string, or `undefined` if nothing resolves.

**Files:**
- Test: `src/urlResolver.test.ts`
- Create: `src/urlResolver.ts`

- [ ] **Step 1: Write the failing test**

`src/urlResolver.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { resolveDesktopUrl } from './urlResolver';

describe('resolveDesktopUrl', () => {
  it('uses the setting verbatim when provided', () => {
    expect(resolveDesktopUrl('https://example.com/desk', {})).toBe(
      'https://example.com/desk'
    );
  });

  it('trims whitespace from the setting', () => {
    expect(resolveDesktopUrl('  https://example.com/desk  ', {})).toBe(
      'https://example.com/desk'
    );
  });

  it('derives from VSCODE_PROXY_URI by stripping the proxy tail', () => {
    const env = {
      VSCODE_PROXY_URI:
        'https://jupyter.dev.intel4coro.de/user/yxzhan-x/vscode/proxy/{{port}}/',
    };
    expect(resolveDesktopUrl('', env)).toBe(
      'https://jupyter.dev.intel4coro.de/user/yxzhan-x/desktop'
    );
  });

  it('prefers the setting over VSCODE_PROXY_URI', () => {
    const env = { VSCODE_PROXY_URI: 'https://h/user/u/vscode/proxy/{{port}}/' };
    expect(resolveDesktopUrl('https://override/d', env)).toBe('https://override/d');
  });

  it('falls back to BINDER_LAUNCH_HOST + JUPYTERHUB_USER, binder->jupyter', () => {
    const env = {
      BINDER_LAUNCH_HOST: 'https://binder.dev.intel4coro.de/',
      JUPYTERHUB_USER: 'yxzhan-x',
    };
    expect(resolveDesktopUrl('', env)).toBe(
      'https://jupyter.dev.intel4coro.de/user/yxzhan-x/desktop'
    );
  });

  it('returns undefined when nothing resolves', () => {
    expect(resolveDesktopUrl('', {})).toBeUndefined();
    expect(resolveDesktopUrl('   ', {})).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./urlResolver"` / module not found.

- [ ] **Step 3: Write minimal implementation**

`src/urlResolver.ts`:

```ts
export type Env = Record<string, string | undefined>;

/**
 * Resolve the VNC desktop URL.
 *
 * Priority:
 *   1. Explicit `settingUrl` (trimmed) if non-empty.
 *   2. `VSCODE_PROXY_URI` with the `/vscode/proxy/...` tail replaced by `/desktop`.
 *   3. `BINDER_LAUNCH_HOST` (binder->jupyter) + `/user/<JUPYTERHUB_USER>/desktop`.
 *   4. undefined.
 */
export function resolveDesktopUrl(settingUrl: string, env: Env): string | undefined {
  const fromSetting = (settingUrl ?? '').trim();
  if (fromSetting) {
    return fromSetting;
  }

  const proxyUri = env.VSCODE_PROXY_URI;
  if (proxyUri) {
    const marker = '/vscode/proxy/';
    const idx = proxyUri.indexOf(marker);
    const base = idx >= 0 ? proxyUri.slice(0, idx) : proxyUri.replace(/\/+$/, '');
    return `${base}/desktop`;
  }

  const launchHost = env.BINDER_LAUNCH_HOST;
  const user = env.JUPYTERHUB_USER;
  if (launchHost && user) {
    const domain = launchHost.replace('binder', 'jupyter').replace(/\/+$/, '');
    return `${domain}/user/${user}/desktop`;
  }

  return undefined;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS — all 6 tests green.

- [ ] **Step 5: Commit**

```bash
git add src/urlResolver.ts src/urlResolver.test.ts
git commit -m "feat: add desktop URL resolver with env fallbacks"
```

---

## Task 3: WebviewViewProvider + HTML generation

**Files:**
- Create: `src/desktopViewProvider.ts`

- [ ] **Step 1: Create the provider**

`src/desktopViewProvider.ts`:

```ts
import * as vscode from 'vscode';
import { resolveDesktopUrl } from './urlResolver';

export class DesktopViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'vncDesktop.view';

  private view?: vscode.WebviewView;
  private currentUrl?: string;

  constructor(private readonly disposables: vscode.Disposable[]) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    this.render();

    // Re-render when the user changes the configured URL.
    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('vncDesktop.url')) {
          this.render();
        }
      })
    );
  }

  /** Reload the iframe inside the webview. */
  reload(): void {
    this.view?.webview.postMessage({ type: 'reload' });
  }

  /** Open the resolved desktop URL in a real browser tab. */
  openExternally(): void {
    if (this.currentUrl) {
      vscode.env.openExternal(vscode.Uri.parse(this.currentUrl));
    } else {
      vscode.window.showWarningMessage(
        'VNC desktop URL is not configured. Set "vncDesktop.url" in settings.'
      );
    }
  }

  private render(): void {
    if (!this.view) {
      return;
    }
    const setting = vscode.workspace
      .getConfiguration('vncDesktop')
      .get<string>('url', '');
    this.currentUrl = resolveDesktopUrl(setting, process.env);
    this.view.webview.html = this.getHtml(this.currentUrl);
  }

  private getHtml(url: string | undefined): string {
    const nonce = getNonce();
    if (!url) {
      return this.placeholderHtml(nonce);
    }

    let origin = 'https:';
    try {
      origin = new URL(url).origin;
    } catch {
      // Fall back to allowing any https origin if the URL is unparsable.
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; frame-src ${origin} https:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <style>
    html, body { margin: 0; padding: 0; height: 100%; width: 100%; overflow: hidden; background: #1e1e1e; }
    iframe { border: 0; width: 100%; height: 100%; display: block; }
  </style>
</head>
<body>
  <iframe id="desktop" src="${url}" allow="fullscreen; clipboard-read; clipboard-write"></iframe>
  <script nonce="${nonce}">
    const iframe = document.getElementById('desktop');
    const base = ${JSON.stringify(url)};
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'reload') {
        iframe.src = base;
      }
    });
  </script>
</body>
</html>`;
  }

  private placeholderHtml(nonce: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <style>
    body { font-family: var(--vscode-font-family); color: var(--vscode-foreground);
           padding: 16px; line-height: 1.5; }
    code { background: var(--vscode-textCodeBlock-background); padding: 1px 4px; border-radius: 3px; }
  </style>
</head>
<body>
  <h3>Remote Desktop not configured</h3>
  <p>Could not auto-detect the desktop URL from the environment.</p>
  <p>Set <code>vncDesktop.url</code> in your settings to the desktop address, e.g.
     <code>https://host/user/&lt;user&gt;/desktop</code>.</p>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
```

- [ ] **Step 2: Commit** (compiles as part of Task 4's build; nothing to run standalone yet)

```bash
git add src/desktopViewProvider.ts
git commit -m "feat: add webview provider with iframe + placeholder HTML"
```

---

## Task 4: Extension entry point + commands + build

**Files:**
- Create: `src/extension.ts`

- [ ] **Step 1: Create the entry point**

`src/extension.ts`:

```ts
import * as vscode from 'vscode';
import { DesktopViewProvider } from './desktopViewProvider';

export function activate(context: vscode.ExtensionContext): void {
  const provider = new DesktopViewProvider(context.subscriptions);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      DesktopViewProvider.viewType,
      provider,
      { webviewOptions: { retainContextWhenHidden: true } }
    ),
    vscode.commands.registerCommand('vncDesktop.reload', () => provider.reload()),
    vscode.commands.registerCommand('vncDesktop.openExternally', () =>
      provider.openExternally()
    )
  );
}

export function deactivate(): void {
  // No teardown needed; disposables are handled by context.subscriptions.
}
```

- [ ] **Step 2: Compile the whole extension**

Run: `npm run compile`
Expected: exit 0, `out/extension.js`, `out/desktopViewProvider.js`, `out/urlResolver.js` produced, no TypeScript errors.

- [ ] **Step 3: Re-run unit tests to confirm nothing regressed**

Run: `npm test`
Expected: PASS — all resolver tests still green.

- [ ] **Step 4: Commit**

```bash
git add src/extension.ts
git commit -m "feat: register webview view provider and title-bar commands"
```

---

## Task 5: Activity Bar icon + README

**Files:**
- Create: `media/desktop.svg`
- Create: `README.md`

- [ ] **Step 1: Create the icon**

`media/desktop.svg` (monochrome monitor; VS Code recolors it for the Activity Bar):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <path fill="currentColor" d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3a1 1 0 1 1 0 2H7a1 1 0 1 1 0-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v9h16V6H4z"/>
</svg>
```

- [ ] **Step 2: Create `README.md`**

```markdown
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
```

- [ ] **Step 3: Commit**

```bash
git add media/desktop.svg README.md
git commit -m "docs: add icon and README"
```

---

## Task 6: Package the .vsix

**Files:** none (build artifact)

- [ ] **Step 1: Package**

Run: `npm run package`
Expected: exit 0, `vnc-desktop-sidebar-0.1.0.vsix` produced in the repo root. (`@vscode/vsce` may warn about a missing repository field or LICENSE — warnings are acceptable; an error exit is not.)

- [ ] **Step 2: Verify the package contents**

Run: `npx vsce ls`
Expected: lists `package.json`, `out/extension.js`, `out/desktopViewProvider.js`, `out/urlResolver.js`, `media/desktop.svg`, `README.md`. Confirm `src/` and `node_modules/` are NOT listed (excluded by `.vscodeignore`).

- [ ] **Step 3: Final commit**

The `.vsix` is gitignored (build artifact). Nothing to commit unless `package-lock.json` changed:

```bash
git add -A
git commit -m "build: package vnc-desktop-sidebar vsix" --allow-empty
```

---

## Manual Verification (after build)

1. `code-server --install-extension vnc-desktop-sidebar-0.1.0.vsix`, reload window.
2. Activity Bar shows the **Remote Desktop** monitor icon → click it → the VNC desktop renders in the iframe.
3. Switch to another sidebar (e.g. Explorer) and back → the desktop session persists (no reload), confirming `retainContextWhenHidden`.
4. Title bar: **Reload Desktop** reloads the frame; **Open Desktop in Browser Tab** opens a new browser tab at the desktop URL.
5. Set `vncDesktop.url` to a bogus value → view updates to that URL on the next render; clear it → auto-detect resumes.
6. In an environment with none of the env vars set and an empty setting → the placeholder instructions panel appears.

---

## Self-Review Notes

- **Spec coverage:** Activity Bar container + single webview view (Tasks 1, 3, 4); URL resolution 4-tier priority (Task 2 + provider in Task 3); CSP `frame-src` with desktop origin + `https:` (Task 3); `enableScripts` + `retainContextWhenHidden` (Tasks 3, 4); `reload` + `openExternally` commands (Tasks 1, 3, 4); placeholder on no-URL (Task 3); icon + README (Task 5); `.vsix` packaging (Task 6); unit test of resolver (Task 2). All spec sections mapped.
- **Type consistency:** `DesktopViewProvider.viewType` / `reload()` / `openExternally()` / `render()` / `getHtml()` / `placeholderHtml()` / `getNonce()` used consistently across Tasks 3–4. `resolveDesktopUrl(settingUrl, env)` signature identical in Tasks 2 and 3.
- **No placeholders:** every code block is complete and runnable.
