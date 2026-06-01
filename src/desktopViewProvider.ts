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
