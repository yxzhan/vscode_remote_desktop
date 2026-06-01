/** Build the webview HTML for the desktop, or a placeholder when no URL resolves. */
export function buildDesktopHtml(url: string | undefined): string {
  const nonce = getNonce();
  if (!url) {
    return placeholderHtml(nonce);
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

function placeholderHtml(nonce: string): string {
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

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
