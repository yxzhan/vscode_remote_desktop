import * as vscode from 'vscode';
import { DesktopPanel } from './desktopPanel';

/**
 * Empty tree provider for the Activity Bar launcher view. The view stays empty
 * so its `viewsWelcome` "Open Remote Desktop" button is shown.
 */
class LauncherProvider implements vscode.TreeDataProvider<never> {
  getTreeItem(element: never): vscode.TreeItem {
    return element;
  }
  getChildren(): never[] {
    return [];
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const launcher = vscode.window.createTreeView('vncDesktop.launcher', {
    treeDataProvider: new LauncherProvider(),
  });

  context.subscriptions.push(
    launcher,
    // Clicking the Activity Bar icon reveals the view -> open/reveal the tab.
    launcher.onDidChangeVisibility((e) => {
      if (e.visible) {
        DesktopPanel.openOrReveal(context.extensionUri);
      }
    }),
    vscode.commands.registerCommand('vncDesktop.open', () =>
      DesktopPanel.openOrReveal(context.extensionUri)
    ),
    vscode.commands.registerCommand('vncDesktop.reload', () => DesktopPanel.reload()),
    vscode.commands.registerCommand('vncDesktop.openExternally', () =>
      DesktopPanel.openExternally()
    )
  );
}

export function deactivate(): void {
  // Disposables are handled by context.subscriptions / panel onDidDispose.
}
