import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BuildSelection,
  HardwarePart,
  PartCategory,
  SiteSettings,
  UserProfile,
} from '../types/hardware';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  path: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  parts: HardwarePart[];
  partsLoading: boolean;
  refreshParts: () => Promise<void>;
  settings: SiteSettings | null;
  refreshSettings: () => Promise<void>;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  authToken: string | null;
  setAuthToken: (t: string | null) => void;
  adminToken: string | null;
  setAdminToken: (t: string | null) => void;
  logout: () => Promise<void>;
  builderSelection: BuildSelection;
  setBuilderPart: (category: PartCategory, part: HardwarePart | null) => void;
  loadSystemToBuilder: (selection: BuildSelection) => void;
  clearBuilder: () => void;
  apiFetch: (url: string, options?: RequestInit & { useAdminToken?: boolean }) => Promise<Response>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const BUILDER_DRAFT_KEY = 'pccreate_builder_draft_v1';
const THEME_KEY = 'pccreate_theme';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locationState, setLocationState] = useState<{ path: string; search: string }>(() => ({
    path: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [parts, setParts] = useState<HardwarePart[]>([]);
  const [partsLoading, setPartsLoading] = useState<boolean>(true);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [builderSelection, setBuilderSelection] = useState<BuildSelection>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        path: window.location.pathname || '/',
        search: window.location.search || '',
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    if (url.pathname + url.search !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', url.pathname + url.search);
    }
    setLocationState({ path: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const apiFetch = useCallback(
    async (url: string, options: RequestInit & { useAdminToken?: boolean } = {}) => {
      const { useAdminToken, headers, ...rest } = options;
      const mergedHeaders = new Headers(headers);
      mergedHeaders.set('X-Requested-With', 'pccreate-spa');
      if (rest.body && !mergedHeaders.has('Content-Type')) {
        mergedHeaders.set('Content-Type', 'application/json');
      }
      const tokenToUse = useAdminToken ? adminToken : authToken;
      if (tokenToUse && !mergedHeaders.has('Authorization')) {
        mergedHeaders.set('Authorization', `Bearer ${tokenToUse}`);
      }
      return fetch(url, {
        ...rest,
        credentials: 'include',
        headers: mergedHeaders,
      });
    },
    [adminToken, authToken]
  );

  const refreshParts = useCallback(async () => {
    setPartsLoading(true);
    try {
      const res = await fetch('/api/parts?limit=200');
      if (res.ok) {
        const data = (await res.json()) as { parts: HardwarePart[] };
        setParts(data.parts);
      }
    } catch {
      // keep existing
    } finally {
      setPartsLoading(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = (await res.json()) as { settings: SiteSettings };
        setSettings(data.settings);
      }
    } catch {
      // ignore
    }
  }, []);

  // Hydrate initial parts, settings, auth session, and builder draft
  useEffect(() => {
    void refreshParts();
    void refreshSettings();
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((data: { user: UserProfile | null }) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => {});
  }, [refreshParts, refreshSettings]);

  // Hydrate builder draft from localStorage once parts load
  useEffect(() => {
    if (!parts.length) return;
    try {
      const raw = localStorage.getItem(BUILDER_DRAFT_KEY);
      if (!raw) return;
      const ids = JSON.parse(raw) as Partial<Record<PartCategory, number>>;
      const map = new Map(parts.map((p) => [p.id, p]));
      const next: BuildSelection = {};
      for (const [cat, id] of Object.entries(ids)) {
        if (typeof id === 'number' && map.has(id)) {
          next[cat as PartCategory] = map.get(id) ?? null;
        }
      }
      if (Object.keys(next).length > 0) {
        setBuilderSelection((prev) => (Object.keys(prev).length === 0 ? next : prev));
      }
    } catch {
      // ignore invalid draft
    }
  }, [parts]);

  const persistDraft = (selection: BuildSelection) => {
    try {
      const ids: Partial<Record<PartCategory, number>> = {};
      for (const [cat, part] of Object.entries(selection)) {
        if (part) ids[cat as PartCategory] = part.id;
      }
      localStorage.setItem(BUILDER_DRAFT_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  };

  const setBuilderPart = useCallback((category: PartCategory, part: HardwarePart | null) => {
    setBuilderSelection((prev) => {
      const next = { ...prev, [category]: part };
      persistDraft(next);
      return next;
    });
  }, []);

  const loadSystemToBuilder = useCallback(
    (selection: BuildSelection) => {
      setBuilderSelection(selection);
      persistDraft(selection);
      navigate('/builder');
    },
    [navigate]
  );

  const clearBuilder = useCallback(() => {
    setBuilderSelection({});
    try {
      localStorage.removeItem(BUILDER_DRAFT_KEY);
    } catch {
      // ignore
    }
  }, []);

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setAuthToken(null);
    setAdminToken(null);
    showToast('با موفقیت از حساب کاربری خارج شدید.', 'info');
    navigate('/');
  }, [apiFetch, navigate, showToast]);

  const toggleDarkMode = useCallback(() => setDarkMode((prev) => !prev), []);

  const searchParams = new URLSearchParams(locationState.search);

  return (
    <AppContext.Provider
      value={{
        path: locationState.path,
        searchParams,
        navigate,
        darkMode,
        toggleDarkMode,
        parts,
        partsLoading,
        refreshParts,
        settings,
        refreshSettings,
        user,
        setUser,
        authToken,
        setAuthToken,
        adminToken,
        setAdminToken,
        logout,
        builderSelection,
        setBuilderPart,
        loadSystemToBuilder,
        clearBuilder,
        apiFetch,
        showToast,
        toasts,
        dismissToast,
        searchOpen,
        setSearchOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
