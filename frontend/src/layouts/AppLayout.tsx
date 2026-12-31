import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutGrid,
  FolderGit2,
  Cpu,
  Award,
  ClipboardCheck,
  User,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Search,
  FileText,
  Download,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRepo } from '../context/RepoContext';
import { api } from '../services/api';

interface NavGroup {
  label: string;
  items: Array<{
    name: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: (pathname: string) => boolean;
  }>;
}

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { activeRepo, repositories, selectRepository } = useRepo();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [repoDropdownOpen, setRepoDropdownOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [engineReady, setEngineReady] = useState<boolean | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const repoRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    api
      .health()
      .then((res) => {
        if (!mounted) return;
        setEngineReady(Boolean(res.data?.aiEngine?.configured));
      })
      .catch(() => {
        if (mounted) setEngineReady(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (repoRef.current && !repoRef.current.contains(e.target as Node)) {
        setRepoDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setRepoDropdownOpen(false);
        setProfileMenuOpen(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        {
          name: 'Overview',
          path: '/dashboard',
          icon: LayoutGrid,
          isActive: (p) => p === '/dashboard',
        },
        {
          name: 'Repositories',
          path: '/repositories',
          icon: FolderGit2,
          isActive: (p) => p === '/repositories',
        },
        {
          name: 'Code Intelligence',
          path: activeRepo ? `/repositories/${activeRepo._id}/analysis` : '/repositories',
          icon: Cpu,
          isActive: (p) => p.includes('/analysis'),
        },
      ],
    },
    {
      label: 'Evaluation',
      items: [
        {
          name: 'Assessments',
          path: '/interview',
          icon: ClipboardCheck,
          isActive: (p) => p.startsWith('/interview'),
        },
        {
          name: 'Verified Skills',
          path: '/skills',
          icon: Award,
          isActive: (p) => p.startsWith('/skills'),
        },
        {
          name: 'Reports',
          path: '/reports',
          icon: FileText,
          isActive: (p) => p.startsWith('/reports'),
        },
      ],
    },
    {
      label: 'System',
      items: [
        {
          name: 'Settings',
          path: '/settings',
          icon: Settings,
          isActive: (p) => p.startsWith('/settings'),
        },
      ],
    },
  ];

  // Dynamic breadcrumb label from current route
  const getBreadcrumb = () => {
    const p = location.pathname;
    if (p === '/dashboard') return { section: 'Overview', detail: null };
    if (p === '/repositories') return { section: 'Repositories', detail: null };
    if (p.includes('/analysis')) {
      return { section: 'Code Intelligence', detail: activeRepo?.name || null };
    }
    if (p.startsWith('/skills')) return { section: 'Verified Skills', detail: activeRepo?.name || null };
    if (p.startsWith('/interview')) return { section: 'Assessments', detail: activeRepo?.name || null };
    if (p.startsWith('/reports/')) return { section: 'Reports', detail: 'Report Detail' };
    if (p.startsWith('/reports')) return { section: 'Reports', detail: null };
    if (p.startsWith('/profile')) return { section: 'Developer Profile', detail: null };
    if (p.startsWith('/settings')) return { section: 'Settings', detail: null };
    return { section: 'Overview', detail: null };
  };

  const breadcrumb = getBreadcrumb();

  const searchResults = searchQuery.trim()
    ? repositories
        .filter(
          (r) =>
            r.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (r.primaryLanguage || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (r.description || '').toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 6)
    : [];

  const userInitials = (user?.name || user?.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-obsidian-950 text-zinc-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Full-Height Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-surface-base border-r border-surface-border flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Brand + Nav Groups */}
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
          {/* Brand Header */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-surface-border shrink-0">
            <NavLink
              to="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-950 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="font-semibold tracking-tight text-white text-sm truncate">
                RepoProof
              </span>
            </NavLink>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded hover:bg-surface-elevated text-zinc-400 hover:text-zinc-100"
              aria-label="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav className="px-3 py-4 space-y-5 flex-1" aria-label="Primary Navigation">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-medium text-zinc-500">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.isActive(location.pathname);

                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors ${
                        active
                          ? 'bg-surface-elevated text-white font-medium'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-surface-elevated/50'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-white' : 'text-zinc-500'
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Status & User Menu */}
        <div className="border-t border-surface-border p-3 space-y-2 shrink-0">
          {/* Minimal System Status Indicator */}
          <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  engineReady === null
                    ? 'bg-zinc-500'
                    : engineReady
                    ? 'bg-proof-emerald'
                    : 'bg-proof-amber'
                }`}
              />
              Analysis engine
            </span>
            <span className="text-zinc-400 font-medium">
              {engineReady === null ? 'Checking' : engineReady ? 'Ready' : 'Offline'}
            </span>
          </div>

          {/* User Profile Dropdown Trigger */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md hover:bg-surface-elevated transition-colors text-left"
              aria-expanded={profileMenuOpen}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-7 h-7 rounded-full border border-surface-border object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-surface-elevated border border-surface-border-light text-zinc-200 flex items-center justify-center text-[11px] font-semibold shrink-0">
                    {userInitials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-200 truncate leading-tight">
                    {user?.name || 'Developer'}
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate leading-tight mt-0.5">
                    {user?.email || ''}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform ${
                  profileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-1.5 bg-surface-card border border-surface-border rounded-lg shadow-2xl py-1 z-50">
                <NavLink
                  to="/profile"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setSidebarOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-surface-elevated hover:text-white transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-zinc-500" />
                  Developer Profile
                </NavLink>
                <NavLink
                  to="/settings"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setSidebarOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-surface-elevated hover:text-white transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-zinc-500" />
                  Settings
                </NavLink>
                <div className="my-1 border-t border-surface-border" />
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:bg-surface-elevated hover:text-rose-400 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Utility Header */}
        <header className="h-14 sticky top-0 z-30 bg-obsidian-950/90 backdrop-blur border-b border-surface-border px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          {/* Left: Hamburger + Breadcrumbs */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md hover:bg-surface-elevated text-zinc-400 hover:text-zinc-100 shrink-0"
              aria-label="Toggle Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav className="flex items-center gap-1.5 text-[13px] min-w-0" aria-label="Breadcrumb">
              <NavLink
                to="/dashboard"
                className="text-zinc-500 hover:text-zinc-300 transition-colors hidden sm:inline shrink-0"
              >
                RepoProof
              </NavLink>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600 hidden sm:inline shrink-0" />
              <span className="text-zinc-200 font-medium truncate">
                {breadcrumb.section}
              </span>
              {breadcrumb.detail && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600 hidden md:inline shrink-0" />
                  <span className="text-zinc-400 truncate hidden md:inline max-w-[180px] font-mono text-xs">
                    {breadcrumb.detail}
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Right: Search + Repo Switcher + Quick Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Search Input with Live Dropdown */}
            <div className="relative hidden md:block" ref={searchRef}>
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search repositories..."
                aria-label="Search repositories"
                className="w-52 lg:w-64 pl-8 pr-3 py-1.5 bg-surface-card border border-surface-border rounded-md text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-surface-border-light transition-colors"
              />
              {searchOpen && searchQuery.trim() && (
                <div className="absolute right-0 top-full mt-1.5 w-80 bg-surface-card border border-surface-border rounded-lg shadow-2xl py-1.5 z-50">
                  <div className="px-3 py-1 text-[11px] font-medium text-zinc-500 border-b border-surface-border">
                    Matching repositories ({searchResults.length})
                  </div>
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-zinc-400">
                      No imported repositories match "{searchQuery}".
                    </div>
                  ) : (
                    searchResults.map((repo) => (
                      <button
                        key={repo._id}
                        type="button"
                        onClick={() => {
                          selectRepository(repo._id);
                          setSearchOpen(false);
                          setSearchQuery('');
                          navigate(`/repositories/${repo._id}/analysis`);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-surface-elevated flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-zinc-200 truncate font-mono">
                            {repo.fullName}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {repo.primaryLanguage || 'Unknown'} · {repo.analysisStatus === 'completed' ? 'Analyzed' : 'Pending'}
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Active Repository Selector */}
            <div className="relative hidden sm:block" ref={repoRef}>
              <button
                type="button"
                onClick={() => setRepoDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-surface-card border border-surface-border hover:border-surface-border-light text-xs text-zinc-300 transition-colors"
                title="Switch active repository"
              >
                <FolderGit2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate max-w-[140px] lg:max-w-[170px] font-mono text-[11px]">
                  {activeRepo ? activeRepo.fullName : 'Select repo'}
                </span>
                <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
              </button>

              {repoDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-72 bg-surface-card border border-surface-border rounded-lg shadow-2xl py-1.5 z-50">
                  <div className="px-3 py-1.5 text-[11px] font-medium text-zinc-500 border-b border-surface-border flex items-center justify-between">
                    <span>Active Repository</span>
                    <span className="tabular-nums">{repositories.length}</span>
                  </div>
                  {repositories.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-zinc-400">
                      No repositories imported yet.
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto">
                      {repositories.map((repo) => (
                        <button
                          key={repo._id}
                          type="button"
                          onClick={() => {
                            selectRepository(repo._id);
                            setRepoDropdownOpen(false);
                            if (location.pathname.includes('/analysis')) {
                              navigate(`/repositories/${repo._id}/analysis`);
                            }
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 hover:bg-surface-elevated transition-colors ${
                            activeRepo?._id === repo._id
                              ? 'text-white bg-surface-elevated/70'
                              : 'text-zinc-400'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                activeRepo?._id === repo._id
                                  ? 'bg-proof-emerald'
                                  : 'bg-zinc-700'
                              }`}
                            />
                            <span className="truncate font-mono text-[11px]">{repo.fullName}</span>
                          </span>
                          <span className="text-[10px] text-zinc-500 shrink-0">
                            {repo.primaryLanguage || 'Code'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="px-3 pt-2 mt-1 border-t border-surface-border">
                    <NavLink
                      to="/repositories"
                      onClick={() => setRepoDropdownOpen(false)}
                      className="text-xs text-zinc-300 hover:text-white flex items-center gap-1"
                    >
                      Manage repositories <ExternalLink className="w-3 h-3" />
                    </NavLink>
                  </div>
                </div>
              )}
            </div>

            {/* Primary Topbar Shortcut (matches Windframe right CTA) */}
            <NavLink
              to="/reports"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-medium transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Reports</span>
            </NavLink>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-obsidian-950">
          <div className="max-w-[1360px] mx-auto space-y-6">
            <Outlet />
          </div>
        </main>

        {/* Minimal Enterprise Footer */}
        <footer className="border-t border-surface-border px-4 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500 shrink-0">
          <span>RepoProof — Repository Intelligence &amp; Developer Assessment Platform</span>
          <div className="flex items-center gap-5">
            <NavLink to="/repositories" className="hover:text-zinc-300 transition-colors">
              Repositories
            </NavLink>
            <NavLink to="/reports" className="hover:text-zinc-300 transition-colors">
              Reports
            </NavLink>
            <NavLink to="/settings" className="hover:text-zinc-300 transition-colors">
              Settings
            </NavLink>
          </div>
        </footer>
      </div>
    </div>
  );
};
