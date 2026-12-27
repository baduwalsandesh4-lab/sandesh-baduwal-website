import { useEffect, useState, useCallback } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioView } from './components/PortfolioView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PortfolioData } from './types/portfolio';
import { DEFAULT_PORTFOLIO_DATA } from './data/defaults';
import {
  fetchPublicPortfolioData,
  subscribeToPublishedConfig,
  fetchCollectionList,
} from './lib/portfolioService';
import { testConnection } from './lib/firebase';

type RouteMode = 'public' | 'admin' | 'preview';

function getInitialRoute(): RouteMode {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'public';
}

function getInitialTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem('sb_theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [route, setRoute] = useState<RouteMode>(getInitialRoute);
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [portfolioData, setPortfolioData] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [previewData, setPreviewData] = useState<PortfolioData | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Listen for browser back/forward SPA navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'public');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Listen for Google Maps Platform quota events
  useEffect(() => {
    const handler = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sb_theme', theme);
    } catch {}
  }, [theme]);

  // Apply active brand accent variables and live SEO document tags
  const activeConfig = route === 'preview' && previewData ? previewData.config : portfolioData.config;
  useEffect(() => {
    const root = document.documentElement;
    if (activeConfig.themeAccent) {
      root.style.setProperty('--accent-primary', activeConfig.themeAccent);
    }
    if (activeConfig.themeSecondary) {
      root.style.setProperty('--accent-secondary', activeConfig.themeSecondary);
    }
    if (activeConfig.seoTitle) {
      document.title = activeConfig.seoTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && activeConfig.seoDescription) {
      metaDesc.setAttribute('content', activeConfig.seoDescription);
    }
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords && activeConfig.seoKeywords) {
      metaKeywords.setAttribute('content', activeConfig.seoKeywords);
    }
  }, [activeConfig]);

  // Startup connection check + initial public fetch + single-doc live publish listener
  useEffect(() => {
    let active = true;
    testConnection().catch(() => {});

    fetchPublicPortfolioData().then((loaded) => {
      if (!active) return;
      setPortfolioData(loaded);
    });

    const unsub = subscribeToPublishedConfig(async (nextConfig) => {
      if (!active) return;
      setPortfolioData((prev) => ({ ...prev, config: nextConfig }));
      // Refresh public collections when a publish event lands
      const [education, skills, projects, gallery, achievements] = await Promise.all([
        fetchCollectionList('education', DEFAULT_PORTFOLIO_DATA.education),
        fetchCollectionList('skills', DEFAULT_PORTFOLIO_DATA.skills),
        fetchCollectionList('projects', DEFAULT_PORTFOLIO_DATA.projects),
        fetchCollectionList('gallery', DEFAULT_PORTFOLIO_DATA.gallery),
        fetchCollectionList('achievements', DEFAULT_PORTFOLIO_DATA.achievements),
      ]);
      if (!active) return;
      setPortfolioData({ config: nextConfig, education, skills, projects, gallery, achievements });
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const navigateTo = useCallback((nextPath: string, nextMode: RouteMode) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextMode);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ErrorBoundary>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {route === 'admin' ? (
        <AdminDashboard
          portfolioData={portfolioData}
          onUpdatePortfolioData={setPortfolioData}
          onPreviewDraft={(draft) => {
            setPreviewData(draft);
            setRoute('preview');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onBackToSite={() => navigateTo('/', 'public')}
        />
      ) : route === 'preview' && previewData ? (
        <PortfolioView
          data={previewData}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigateAdmin={() => setRoute('admin')}
          previewMode
          onExitPreview={() => setRoute('admin')}
        />
      ) : (
        <PortfolioView
          data={portfolioData}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigateAdmin={() => navigateTo('/admin', 'admin')}
        />
      )}
    </ErrorBoundary>
  );
}
