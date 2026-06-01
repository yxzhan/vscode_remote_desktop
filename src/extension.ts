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
