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
