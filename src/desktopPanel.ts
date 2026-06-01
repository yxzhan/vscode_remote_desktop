import * as vscode from 'vscode';
import { resolveDesktopUrl } from './urlResolver';
import { buildDesktopHtml } from './webviewContent';

/**
 * Manages the singleton webview *editor tab* that hosts the VNC desktop iframe.
 * Opening again reveals the existing tab instead of creating a second one.
 */
export class DesktopPanel {
  public static readonly viewType = 'vncDesktop.panel';

  private static current?: DesktopPanel;

  private readonly panel: vscode.WebviewPanel;
  private currentUrl?: string;
  private readonly disposables: vscode.Disposable[] = [];

  /** Open the desktop tab, or reveal it if it is already open. */
  static openOrReveal(extensionUri: vscode.Uri): void {
    const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;

    if (DesktopPanel.current) {
      DesktopPanel.current.panel.reveal(column);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      DesktopPanel.viewType,
      'Remote Desktop',
      column,
      { enableScripts: true, retainContextWhenHidden: true }
    );
    panel.iconPath = vscode.Uri.joinPath(extensionUri, 'media', 'desktop.svg');
    DesktopPanel.current = new DesktopPanel(panel);
  }

  /** Reload the iframe inside the active desktop tab. */
  static reload(): void {
    DesktopPanel.current?.panel.webview.postMessage({ type: 'reload' });
  }

  /** Open the resolved desktop URL in a real browser tab. */
  static openExternally(): void {
    const url = DesktopPanel.current?.currentUrl;
    if (url) {
      vscode.env.openExternal(vscode.Uri.parse(url));
    } else {
      vscode.window.showWarningMessage(
        'VNC desktop URL is not configured. Set "vncDesktop.url" in settings.'
      );
    }
  }

  private constructor(panel: vscode.WebviewPanel) {
    this.panel = panel;
    this.render();

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    vscode.workspace.onDidChangeConfiguration(
      (e) => {
        if (e.affectsConfiguration('vncDesktop.url')) {
          this.render();
        }
      },
      null,
      this.disposables
    );
  }

  private render(): void {
    const setting = vscode.workspace
      .getConfiguration('vncDesktop')
      .get<string>('url', '');
    this.currentUrl = resolveDesktopUrl(setting, process.env);
    this.panel.webview.html = buildDesktopHtml(this.currentUrl);
  }

  private dispose(): void {
    DesktopPanel.current = undefined;
    while (this.disposables.length) {
      this.disposables.pop()?.dispose();
    }
  }
}
