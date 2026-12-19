import { useEffect, useState } from 'react';

export interface RouteMatch {
  pathname: string;
  search: string;
  hash: string;
  params: Record<string, string>;
}

const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

export function navigate(to: string, opts?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (current === to) return;
  if (opts?.replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  notify();
  if (!to.includes('#')) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function useLocationState() {
  const [loc, setLoc] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    search: typeof window !== 'undefined' ? window.location.search : '',
    hash: typeof window !== 'undefined' ? window.location.hash : '',
  }));

  useEffect(() => {
    const update = () => {
      setLoc({
        pathname: window.location.pathname,
        search: window.location.search,
        hash: window.location.hash,
      });
    };
    listeners.add(update);
    window.addEventListener('popstate', update);
    return () => {
      listeners.delete(update);
      window.removeEventListener('popstate', update);
    };
  }, []);

  return loc;
}

export function matchPath(pattern: string, pathname: string): Record<string, string> | null {
  const cleanPattern = pattern === '/' ? '/' : pattern.replace(/\/+$/, '');
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  const pSegs = cleanPattern.split('/').filter(Boolean);
  const aSegs = cleanPath.split('/').filter(Boolean);
  if (pSegs.length !== aSegs.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    const a = aSegs[i];
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(a);
    } else if (p !== a) {
      return null;
    }
  }
  return params;
}

export function updatePageMeta(title: string, description: string) {
  if (typeof document === 'undefined') return;
  document.title = title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);
}
