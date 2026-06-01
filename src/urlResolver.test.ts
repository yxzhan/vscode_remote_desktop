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
