export function stripTrailingSlash(value: string | null | undefined): string {
  return String(value ?? '').trim().replace(/\/+$/, '');
}

function isAbsoluteHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(String(value ?? '').trim());
}

export function resolveApiBaseUrl(): string {
  const host = window.location.hostname;

  // In local web development, use same-origin paths and let ng serve proxy to backend.
  if (host === 'localhost' || host === '127.0.0.1') {
    return '';
  }

  // In desktop/file contexts, use injected API base when available.
  if (window.location.protocol === 'file:') {
    const desktopApi = stripTrailingSlash(window.desktopInfo?.apiBaseUrl);
    if (desktopApi && isAbsoluteHttpUrl(desktopApi)) {
      return desktopApi;
    }

    return 'http://localhost:3000';
  }

  const desktopApi = stripTrailingSlash(window.desktopInfo?.apiBaseUrl);
  if (desktopApi && isAbsoluteHttpUrl(desktopApi)) {
    return desktopApi;
  }

  return window.location.origin;
}

export function resolvePublicAppBaseUrl(apiBaseUrl: string): string {
  const desktopPublic = stripTrailingSlash(window.desktopInfo?.publicAppUrl);
  if (desktopPublic && isAbsoluteHttpUrl(desktopPublic)) {
    return desktopPublic;
  }

  const apiBase = stripTrailingSlash(apiBaseUrl);
  if (apiBase && isAbsoluteHttpUrl(apiBase)) {
    return apiBase;
  }

  return '';
}
