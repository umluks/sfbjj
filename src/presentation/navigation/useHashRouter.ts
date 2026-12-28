import { useState, useEffect, useCallback } from 'react';

const TAB_STORAGE_KEY = 'sfbjj_current_tab';

function parseHashTab(): string | null {
  try {
    const hash = window.location.hash.replace(/^#\/?/, '').trim();
    if (!hash || hash.includes('=')) return null;
    return hash;
  } catch {
    return null;
  }
}

export function useHashRouter(defaultTab: string) {
  const [currentTab, setCurrentTabState] = useState<string>(() => {
    const fromHash = parseHashTab();
    if (fromHash) return fromHash;
    try {
      return sessionStorage.getItem(TAB_STORAGE_KEY) || defaultTab;
    } catch {
      return defaultTab;
    }
  });

  const navigate = useCallback((tabId: string) => {
    setCurrentTabState(tabId);
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, tabId);
      if (window.location.hash !== `#/${tabId}`) {
        window.history.pushState(null, '', `#/${tabId}`);
      }
    } catch {
      // Ignora erro de storage/history em ambientes restritos
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashTab();
      if (next) {
        setCurrentTabState(next);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  return { currentTab, setCurrentTab: navigate, TAB_STORAGE_KEY };
}
