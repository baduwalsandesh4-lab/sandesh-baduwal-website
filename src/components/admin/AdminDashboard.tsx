import React, { useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  LayoutDashboard,
  Sparkles,
  UserCheck,
  GraduationCap,
  Wrench,
  FolderKanban,
  Images,
  Award,
  Palette,
  Navigation,
  Globe,
  MessageSquare,
  ShieldCheck,
  Save,
  Eye,
  UploadCloud,
  RotateCcw,
  ArrowLeft,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { auth, googleProvider, parseFirestoreErrorMessage } from '../../lib/firebase';
import {
  fetchDraftOrPublishedConfig,
  saveConfigDraft,
  publishConfig,
  seedDefaultPortfolioToFirestore,
  fetchContactMessages,
} from '../../lib/portfolioService';
import {
  PortfolioData,
  SiteConfig,
  ContactMessage,
} from '../../types/portfolio';
import { AUTHORIZED_OWNER_EMAIL } from '../../data/defaults';
import { ImageUploadField } from './ImageUploadField';
import {
  EducationEditor,
  SkillsEditor,
  ProjectsEditor,
  GalleryEditor,
  AchievementsEditor,
  MessagesViewer,
} from './AdminCollections';

type TabId =
  | 'overview'
  | 'brand'
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'gallery'
  | 'achievements'
  | 'theme'
  | 'navigation'
  | 'seo'
  | 'messages'
  | 'security';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'brand', label: 'Brand & Hero', icon: Sparkles },
  { id: 'about', label: 'About & Location', icon: UserCheck },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'My Skills', icon: Wrench },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'gallery', label: 'My Gallery', icon: Images },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'theme', label: 'Theme & Colors', icon: Palette },
  { id: 'navigation', label: 'Nav & Footer', icon: Navigation },
  { id: 'seo', label: 'SEO & Domain', icon: Globe },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'security', label: 'Security & Account', icon: ShieldCheck },
];

const THEME_PRESETS = [
  { name: 'Electric Cobalt', accent: '#2563eb', secondary: '#38bdf8' },
  { name: 'Deep Sapphire', accent: '#1d4ed8', secondary: '#60a5fa' },
  { name: 'Glacier Cyan', accent: '#0284c7', secondary: '#22d3ee' },
  { name: 'Royal Indigo', accent: '#4338ca', secondary: '#38bdf8' },
];

const inputCls =
  'w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelCls = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

interface AdminDashboardProps {
  portfolioData: PortfolioData;
  onUpdatePortfolioData: (next: PortfolioData) => void;
  onPreviewDraft: (draftData: PortfolioData) => void;
  onBackToSite: () => void;
}

export function AdminDashboard({
  portfolioData,
  onUpdatePortfolioData,
  onPreviewDraft,
  onBackToSite,
}: AdminDashboardProps) {
  // Backend password authentication state (Bearer token stored strictly in React memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    source: 'env' | 'store' | 'unclaimed';
  }>({ loaded: false, configured: true, source: 'store' });

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Firebase Google Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Dashboard editor state
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(portfolioData.config);
  const [baselineConfig, setBaselineConfig] = useState<SiteConfig>(portfolioData.config);
  const [highlightsText, setHighlightsText] = useState(
    portfolioData.config.aboutHighlights.join('\n')
  );
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Change password form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);

  const isVerifiedOwner =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === AUTHORIZED_OWNER_EMAIL;

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
  }, []);

  // Check backend admin auth configuration on mount
  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean; source?: 'env' | 'store' | 'unclaimed' }) => {
        if (!active) return;
        setAuthStatus({
          loaded: true,
          configured: Boolean(data.configured),
          source: data.source || 'unclaimed',
        });
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus({ loaded: true, configured: true, source: 'env' });
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return unsub;
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const list = await fetchContactMessages();
      setMessages(list);
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    }
  }, [notify]);

  // Load owner draft & messages once both backend session and verified Google owner are ready
  useEffect(() => {
    if (!adminToken || !isVerifiedOwner) return;
    let active = true;
    fetchDraftOrPublishedConfig().then(({ config }) => {
      if (!active) return;
      setDraftConfig(config);
      setBaselineConfig(config);
      setHighlightsText(config.aboutHighlights.join('\n'));
    });
    fetchContactMessages()
      .then((list) => {
        if (active) setMessages(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [adminToken, isVerifiedOwner]);

  const handleBackendLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const endpoint = authStatus.configured ? '/api/admin/login' : '/api/admin/bootstrap';
      if (!authStatus.configured && passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        setAuthBusy(false);
        return;
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        source?: 'env' | 'store';
      };
      if (!res.ok || !payload.token) {
        setAuthError(payload.error || 'Authentication failed.');
        return;
      }
      setAdminToken(payload.token);
      setAuthStatus((prev) => ({
        ...prev,
        configured: true,
        source: payload.source || prev.source,
      }));
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Unable to reach the authentication server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleBusy(true);
    setNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.email?.toLowerCase() !== AUTHORIZED_OWNER_EMAIL) {
        notify(
          'error',
          `Signed in as ${cred.user.email}. Only ${AUTHORIZED_OWNER_EMAIL} has write permissions in Firestore.`
        );
      } else {
        notify('success', 'Owner Google account verified. Live publishing is enabled.');
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    if (firebaseUser) {
      await signOut(auth).catch(() => {});
    }
    onBackToSite();
  };

  const mergedDraftConfig = (): SiteConfig => ({
    ...draftConfig,
    aboutHighlights: highlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8),
  });

  const handleSaveDraft = async () => {
    if (!isVerifiedOwner) {
      notify('error', `Sign in with ${AUTHORIZED_OWNER_EMAIL} via Google to save drafts to Firebase.`);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const next = mergedDraftConfig();
      await saveConfigDraft(next);
      setDraftConfig(next);
      setBaselineConfig(next);
      notify('success', 'Draft saved privately in Cloud Firestore.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!isVerifiedOwner) {
      notify('error', `Sign in with ${AUTHORIZED_OWNER_EMAIL} via Google to publish live updates.`);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const next = mergedDraftConfig();
      await publishConfig(next);
      setDraftConfig(next);
      setBaselineConfig(next);
      onUpdatePortfolioData({ ...portfolioData, config: next });
      notify('success', 'Published live! Visitors now see your updated website immediately.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelChanges = () => {
    setDraftConfig(baselineConfig);
    setHighlightsText(baselineConfig.aboutHighlights.join('\n'));
    notify('success', 'Unsaved edits discarded.');
  };

  const handleSeedDefaults = async () => {
    if (!isVerifiedOwner) {
      notify('error', `Sign in with ${AUTHORIZED_OWNER_EMAIL} via Google first.`);
      return;
    }
    setSeeding(true);
    try {
      await seedDefaultPortfolioToFirestore();
      notify('success', 'Default portfolio content initialized in Cloud Firestore.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPwdBusy(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        notify('error', payload.error || 'Could not update password.');
        return;
      }
      setCurrentPwd('');
      setNewPwd('');
      notify('success', 'Administrator password updated securely.');
    } catch {
      notify('error', 'Network error while updating password.');
    } finally {
      setPwdBusy(false);
    }
  };

  // ================= LOGIN / FIRST-RUN SETUP SCREEN =================
  if (!adminToken) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-[#050b18] text-slate-900 dark:text-slate-100">
        <div className="w-full max-w-md glass-panel rounded-2xl p-8 space-y-6 shadow-2xl shadow-blue-950/15 dark:shadow-black/50">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-blue-600/15 text-blue-600 dark:text-sky-400 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight pt-1">
              {authStatus.configured ? 'Admin Sign In' : 'Claim Admin Password'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {authStatus.configured
                ? 'Enter your administrator password to manage Sandesh Bdl Education.'
                : 'Set your initial administrator password to lock down /admin. It will be hashed securely on the server.'}
            </p>
          </div>

          {!authStatus.loaded ? (
            <div className="py-8 flex items-center justify-center text-sm text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Checking security status...
            </div>
          ) : (
            <form onSubmit={handleBackendLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className={labelCls}>
                  {authStatus.configured ? 'Administrator Password' : 'Create Initial Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete={authStatus.configured ? 'current-password' : 'new-password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password"
                  className={inputCls}
                />
              </div>

              {!authStatus.configured && (
                <div>
                  <label htmlFor="admin-password-confirm" className={labelCls}>
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter password"
                    className={inputCls}
                  />
                </div>
              )}

              {authError && (
                <div className="flex items-start gap-2 p-3 rounded-lg text-xs bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                {authStatus.configured ? 'Unlock Dashboard' : 'Set Password & Enter'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Website
            </button>
            <span className="text-slate-500">Protected Area</span>
          </div>
        </div>
      </div>
    );
  }

  // ================= AUTHENTICATED DASHBOARD =================
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050b18] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Sticky Top Action Bar */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0"
              aria-label="Return to public website"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="truncate">
              <p className="text-sm font-bold truncate">Admin Studio</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {draftConfig.siteName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelChanges}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onPreviewDraft({ ...portfolioData, config: mergedDraftConfig() })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:opacity-90 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              Publish
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 xl:col-span-2 lg:sticky lg:top-22 glass-panel rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 whitespace-nowrap shrink-0 text-left lg:mt-3 lg:border-t lg:border-slate-200 dark:lg:border-slate-800 lg:pt-3 lg:rounded-t-none"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Main Content Panel */}
        <main className="lg:col-span-9 xl:col-span-10 space-y-6">
          {/* Owner Google Verification Prompt Banner */}
          {!isVerifiedOwner && (
            <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-amber-500/30">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Verify owner Google account for live Firebase publishing
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Cloud Firestore writes and private contact messages require signing in with{' '}
                  <span className="font-mono-data font-medium">{AUTHORIZED_OWNER_EMAIL}</span>.
                  {firebaseUser && ` Currently signed in as ${firebaseUser.email}.`}
                </p>
              </div>
              <button
                type="button"
                disabled={googleBusy}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {googleBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Sign in with Google
              </button>
            </div>
          )}

          {/* Status Feedback Banner */}
          {notice && (
            <div
              role="status"
              className={`flex items-start justify-between gap-3 p-4 rounded-xl text-xs leading-relaxed border ${
                notice.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/25'
                  : 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/25'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {notice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{notice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Website Overview</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Changes saved here sync directly to Cloud Firestore and publish live without redeployment.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Projects</p>
                  <p className="text-2xl font-bold font-mono-data mt-1">{portfolioData.projects.length}</p>
                </div>
                <div className="glass-panel rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Gallery Photos</p>
                  <p className="text-2xl font-bold font-mono-data mt-1">{portfolioData.gallery.length}</p>
                </div>
                <div className="glass-panel rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Skills</p>
                  <p className="text-2xl font-bold font-mono-data mt-1">{portfolioData.skills.length}</p>
                </div>
                <div className="glass-panel rounded-xl p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Achievements</p>
                  <p className="text-2xl font-bold font-mono-data mt-1">{portfolioData.achievements.length}</p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold">Database Setup & Quick Actions</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  First time connecting Firebase? Push the starter content for Sandesh Baduwal into Cloud Firestore once, then customize everything from these tabs.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={seeding || !isVerifiedOwner}
                    onClick={handleSeedDefaults}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                  >
                    {seeding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Initialize Default Content in Firestore
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('brand')}
                    className="px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  >
                    Edit Hero & Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('seo')}
                    className="px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  >
                    Custom Domain Guide
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BRAND & HERO */}
          {activeTab === 'brand' && (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold">Brand & Homepage Hero</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update website name, logo, banner photo, profile portrait, and hero copy.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Website Name</label>
                  <input
                    className={inputCls}
                    value={draftConfig.siteName}
                    onChange={(e) => setDraftConfig({ ...draftConfig, siteName: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Short Logo Text</label>
                  <input
                    className={inputCls}
                    value={draftConfig.logoText}
                    onChange={(e) => setDraftConfig({ ...draftConfig, logoText: e.target.value })}
                  />
                </div>
              </div>

              <ImageUploadField
                label="Logo Image (optional)"
                value={draftConfig.logoUrl}
                folder="branding"
                adminToken={adminToken}
                onChange={(url) => setDraftConfig({ ...draftConfig, logoUrl: url })}
                aspectClass="aspect-square"
              />

              <ImageUploadField
                label="Homepage Welcome Banner"
                value={draftConfig.bannerUrl}
                folder="branding"
                adminToken={adminToken}
                onChange={(url) => setDraftConfig({ ...draftConfig, bannerUrl: url })}
                aspectClass="aspect-[16/9]"
              />

              <ImageUploadField
                label="Profile Photograph"
                value={draftConfig.profilePhotoUrl}
                folder="branding"
                adminToken={adminToken}
                onChange={(url) => setDraftConfig({ ...draftConfig, profilePhotoUrl: url })}
                aspectClass="aspect-[3/4]"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Hero Welcome Line</label>
                  <input
                    className={inputCls}
                    value={draftConfig.heroWelcome}
                    onChange={(e) => setDraftConfig({ ...draftConfig, heroWelcome: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Main Title</label>
                  <input
                    className={inputCls}
                    value={draftConfig.heroTitle}
                    onChange={(e) => setDraftConfig({ ...draftConfig, heroTitle: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Hero Role / Tagline</label>
                <input
                  className={inputCls}
                  value={draftConfig.heroSubtitle}
                  onChange={(e) => setDraftConfig({ ...draftConfig, heroSubtitle: e.target.value })}
                />
              </div>

              <div>
                <label className={labelCls}>Introduction Paragraph</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={draftConfig.heroIntro}
                  onChange={(e) => setDraftConfig({ ...draftConfig, heroIntro: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Primary Button Text</label>
                  <input
                    className={inputCls}
                    value={draftConfig.heroCtaPrimary}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, heroCtaPrimary: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Secondary Button Text</label>
                  <input
                    className={inputCls}
                    value={draftConfig.heroCtaSecondary}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, heroCtaSecondary: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* ABOUT & LOCATION */}
          {activeTab === 'about' && (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold">About Me & Location</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update personal biography, campus details, email, and map search query.
                </p>
              </div>

              <div>
                <label className={labelCls}>About Heading</label>
                <input
                  className={inputCls}
                  value={draftConfig.aboutTitle}
                  onChange={(e) => setDraftConfig({ ...draftConfig, aboutTitle: e.target.value })}
                />
              </div>

              <div>
                <label className={labelCls}>Biography</label>
                <textarea
                  rows={6}
                  className={inputCls}
                  value={draftConfig.aboutBio}
                  onChange={(e) => setDraftConfig({ ...draftConfig, aboutBio: e.target.value })}
                />
              </div>

              <div>
                <label className={labelCls}>Highlights (one per line, max 8)</label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Country</label>
                  <input
                    className={inputCls}
                    value={draftConfig.locationCountry}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, locationCountry: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Province</label>
                  <input
                    className={inputCls}
                    value={draftConfig.locationProvince}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, locationProvince: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>District</label>
                  <input
                    className={inputCls}
                    value={draftConfig.locationDistrict}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, locationDistrict: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Municipality</label>
                  <input
                    className={inputCls}
                    value={draftConfig.locationMunicipality}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, locationMunicipality: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>School / Campus</label>
                  <input
                    className={inputCls}
                    value={draftConfig.schoolName}
                    onChange={(e) => setDraftConfig({ ...draftConfig, schoolName: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Public Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={draftConfig.contactEmail}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, contactEmail: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Google Maps Location Search Query</label>
                <input
                  className={inputCls}
                  value={draftConfig.mapQuery}
                  onChange={(e) => setDraftConfig({ ...draftConfig, mapQuery: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* COLLECTIONS */}
          {activeTab === 'education' && (
            <EducationEditor
              items={portfolioData.education}
              onChange={(education) => onUpdatePortfolioData({ ...portfolioData, education })}
              notify={notify}
              canWrite={isVerifiedOwner}
            />
          )}
          {activeTab === 'skills' && (
            <SkillsEditor
              items={portfolioData.skills}
              onChange={(skills) => onUpdatePortfolioData({ ...portfolioData, skills })}
              notify={notify}
              canWrite={isVerifiedOwner}
            />
          )}
          {activeTab === 'projects' && (
            <ProjectsEditor
              items={portfolioData.projects}
              onChange={(projects) => onUpdatePortfolioData({ ...portfolioData, projects })}
              notify={notify}
              canWrite={isVerifiedOwner}
              adminToken={adminToken}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryEditor
              items={portfolioData.gallery}
              onChange={(gallery) => onUpdatePortfolioData({ ...portfolioData, gallery })}
              notify={notify}
              canWrite={isVerifiedOwner}
              adminToken={adminToken}
            />
          )}
          {activeTab === 'achievements' && (
            <AchievementsEditor
              items={portfolioData.achievements}
              onChange={(achievements) => onUpdatePortfolioData({ ...portfolioData, achievements })}
              notify={notify}
              canWrite={isVerifiedOwner}
            />
          )}

          {/* THEME & COLORS */}
          {activeTab === 'theme' && (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold">Theme & Colors</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose primary and secondary accents and default appearance mode.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setDraftConfig({
                        ...draftConfig,
                        themeAccent: preset.accent,
                        themeSecondary: preset.secondary,
                      })
                    }
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left space-y-2 transition-colors"
                  >
                    <div className="flex gap-1.5">
                      <span
                        className="w-6 h-6 rounded-full"
                        style={{ backgroundColor: preset.accent }}
                      />
                      <span
                        className="w-6 h-6 rounded-full"
                        style={{ backgroundColor: preset.secondary }}
                      />
                    </div>
                    <p className="text-xs font-medium">{preset.name}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Primary Accent (Hex)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draftConfig.themeAccent}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, themeAccent: e.target.value })
                      }
                      className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      className={`${inputCls} font-mono-data`}
                      value={draftConfig.themeAccent}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, themeAccent: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Secondary Accent (Hex)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draftConfig.themeSecondary}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, themeSecondary: e.target.value })
                      }
                      className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      className={`${inputCls} font-mono-data`}
                      value={draftConfig.themeSecondary}
                      onChange={(e) =>
                        setDraftConfig({ ...draftConfig, themeSecondary: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Default Mode</label>
                  <select
                    className={inputCls}
                    value={draftConfig.defaultTheme}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        defaultTheme: e.target.value === 'light' ? 'light' : 'dark',
                      })
                    }
                  >
                    <option value="dark">Dark Mode (Navy & Electric Blue)</option>
                    <option value="light">Light Mode</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* NAVIGATION & FOOTER */}
          {activeTab === 'navigation' && (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold">Navigation & Footer</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rename or toggle navigation links and manage footer links.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Header Navigation Pages
                </p>
                {draftConfig.navItems.map((nav, idx) => (
                  <div key={nav.id} className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={nav.visible}
                      onChange={(e) => {
                        const next = [...draftConfig.navItems];
                        next[idx] = { ...nav, visible: e.target.checked };
                        setDraftConfig({ ...draftConfig, navItems: next });
                      }}
                      className="accent-blue-600"
                    />
                    <input
                      className={inputCls}
                      value={nav.label}
                      onChange={(e) => {
                        const next = [...draftConfig.navItems];
                        next[idx] = { ...nav, label: e.target.value };
                        setDraftConfig({ ...draftConfig, navItems: next });
                      }}
                    />
                    <span className="text-xs font-mono-data text-slate-400 w-24 shrink-0">
                      #{nav.id}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className={labelCls}>Footer Note</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={draftConfig.footerNote}
                    onChange={(e) => setDraftConfig({ ...draftConfig, footerNote: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Copyright Line</label>
                  <input
                    className={inputCls}
                    value={draftConfig.copyrightText}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, copyrightText: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Footer Social & Website Links
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (draftConfig.socialLinks.length >= 8) return;
                      setDraftConfig({
                        ...draftConfig,
                        socialLinks: [...draftConfig.socialLinks, { label: '', url: '' }],
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-sky-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Link
                  </button>
                </div>
                {draftConfig.socialLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      className={`${inputCls} w-1/3`}
                      placeholder="Label"
                      value={link.label}
                      onChange={(e) => {
                        const next = [...draftConfig.socialLinks];
                        next[idx] = { ...link, label: e.target.value };
                        setDraftConfig({ ...draftConfig, socialLinks: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="https:// or mailto:"
                      value={link.url}
                      onChange={(e) => {
                        const next = [...draftConfig.socialLinks];
                        next[idx] = { ...link, url: e.target.value };
                        setDraftConfig({ ...draftConfig, socialLinks: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftConfig({
                          ...draftConfig,
                          socialLinks: draftConfig.socialLinks.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-500/15"
                      aria-label="Remove link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SEO & CUSTOM DOMAIN */}
          {activeTab === 'seo' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h2 className="text-lg font-bold">SEO Settings</h2>
                <div>
                  <label className={labelCls}>Page Title</label>
                  <input
                    className={inputCls}
                    value={draftConfig.seoTitle}
                    onChange={(e) => setDraftConfig({ ...draftConfig, seoTitle: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Meta Description</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draftConfig.seoDescription}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, seoDescription: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Keywords</label>
                  <input
                    className={inputCls}
                    value={draftConfig.seoKeywords}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, seoKeywords: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary Custom Domain</label>
                  <input
                    className={`${inputCls} font-mono-data`}
                    value={draftConfig.customDomain}
                    onChange={(e) =>
                      setDraftConfig({ ...draftConfig, customDomain: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-3 text-sm">
                <h3 className="text-base font-bold">
                  Custom Domain Setup ({draftConfig.customDomain || 'sandeshbaduwal.com.np'})
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  After publishing from AI Studio, attach both <span className="font-mono-data">sandeshbaduwal.com.np</span> and <span className="font-mono-data">www.sandeshbaduwal.com.np</span> in your hosting provider’s domain settings and point your DNS records from your `.com.np` DNS manager (such as Cloudflare):
                </p>
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-xs text-left font-mono-data border-t border-slate-200 dark:border-slate-800">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2 pr-4">Host</th>
                        <th className="py-2">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                      <tr>
                        <td className="py-2 pr-4">A / CNAME</td>
                        <td className="py-2 pr-4">@</td>
                        <td className="py-2">Provided by your Cloud Run / Publish domain screen</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">CNAME</td>
                        <td className="py-2 pr-4">www</td>
                        <td className="py-2">sandeshbaduwal.com.np</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {activeTab === 'messages' && (
            <MessagesViewer
              messages={messages}
              onChange={setMessages}
              onRefresh={loadMessages}
              notify={notify}
              canWrite={isVerifiedOwner}
            />
          )}

          {/* SECURITY & ACCOUNT */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h2 className="text-lg font-bold">Firebase Owner Google Sign-In</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Authorized owner email:{' '}
                  <span className="font-mono-data font-semibold text-slate-900 dark:text-white">
                    {AUTHORIZED_OWNER_EMAIL}
                  </span>
                </p>
                {firebaseUser ? (
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs space-y-0.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {firebaseUser.displayName || firebaseUser.email}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {firebaseUser.email} · {isVerifiedOwner ? 'Authorized Owner' : 'Read-Only Account'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => signOut(auth)}
                      className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      Disconnect Google
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={googleBusy}
                    onClick={handleGoogleSignIn}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
                  >
                    {googleBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Sign in with Google
                  </button>
                )}
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h2 className="text-lg font-bold">Administrator Password</h2>
                {authStatus.source === 'env' ? (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Your admin password is managed securely via the <span className="font-mono-data">ADMIN_PASSCODE</span> secret in AI Studio Settings. Normal website updates never reset it.
                  </p>
                ) : (
                  <form onSubmit={handleChangePassword} className="max-w-sm space-y-3">
                    <div>
                      <label className={labelCls}>Current Password</label>
                      <input
                        type="password"
                        required
                        className={inputCls}
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>New Password</label>
                      <input
                        type="password"
                        required
                        minLength={4}
                        className={inputCls}
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={pwdBusy}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
                    >
                      {pwdBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Update Password
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
