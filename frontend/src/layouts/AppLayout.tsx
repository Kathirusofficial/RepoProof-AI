import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  FolderGit2,
  Cpu,
  Award,
  Terminal,
  User,
  Settings,
  Github,
  LogOut,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  Sparkles,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRepo } from '../context/RepoContext';
import { api } from '../services/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const AppLayout: React.FC = () => {
  const { user, isGitHubConnected, logout } = useAuth();
  const { activeRepo, repositories, selectRepository } = useRepo();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [repoDropdownOpen, setRepoDropdownOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model?: string } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    api
      .health()
      .then((res) => {
        if (!mounted) return;
        const ai = res.data?.aiEngine;
        setAiStatus({
          configured: Boolean(ai?.configured),
          model: ai?.model,
        });
      })
      .catch(() => {
        if (mounted) setAiStatus({ configured: false });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const navigationItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Repository Explorer', path: '/repositories', icon: FolderGit2 },
    {
      name: 'Analysis Details',
      path: activeRepo ? `/repositories/${activeRepo._id}/analysis` : '/repositories',
      icon: Cpu,
    },
    { name: 'Verified Skills', path: '/skills', icon: Award },
    { name: 'Technical Interview', path: '/interview', icon: Terminal },
    { name: 'Proof Report', path: '/reports', icon: FileText },
    { name: 'Developer Profile', path: '/profile', icon: User },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const userInitials = (user?.name || user?.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-obsidian-950 flex flex-col text-slate-100">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-surface-border bg-surface-base/90 backdrop-blur sticky top-0 z-40 px-4 lg:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-md hover:bg-surface-elevated text-slate-400 hover:text-slate-100"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald shadow-glow">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-white font-mono text-base">RepoProof</span>
                <span className="text-proof-emerald text-xs font-semibold px-1 py-0.2 bg-proof-emerald/10 border border-proof-emerald/30 rounded">
                  AI
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tracking-wider">SKILL VERIFICATION ENGINE</span>
            </div>
          </NavLink>

          {/* Active Repository Selector */}
          <div className="hidden md:flex items-center ml-6 relative">
            <button
              onClick={() => setRepoDropdownOpen(!repoDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-card border border-surface-border hover:border-slate-700 text-xs font-mono text-slate-300 transition-colors"
            >
              <FolderGit2 className="w-3.5 h-3.5 text-proof-cyan" />
              <span className="truncate max-w-[200px]">
                {activeRepo ? activeRepo.fullName : 'No Repository Selected'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {repoDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-surface-card border border-surface-border rounded-lg shadow-2xl py-2 z-50">
                <div className="px-3 py-1.5 text-[11px] font-mono text-slate-500 uppercase tracking-wider border-b border-surface-border mb-1">
                  Your Repositories ({repositories.length})
                </div>
                {repositories.length === 0 ? (
                  <div className="px-3 py-3 text-xs font-mono text-slate-400">
                    No repositories imported yet.
                  </div>
                ) : (
                  repositories.map((repo) => (
                    <button
                      key={repo._id}
                      onClick={() => {
                        selectRepository(repo._id);
                        setRepoDropdownOpen(false);
                        if (location.pathname.includes('/analysis')) {
                          navigate(`/repositories/${repo._id}/analysis`);
                        }
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between hover:bg-surface-elevated transition-colors ${
                        activeRepo?._id === repo._id ? 'text-proof-emerald bg-surface-elevated/60' : 'text-slate-300'
                      }`}
                    >
                      <span className="truncate">{repo.fullName}</span>
                      <Badge variant="neutral" size="sm">
                        {repo.primaryLanguage || 'Code'}
                      </Badge>
                    </button>
                  ))
                )}
                <div className="px-3 pt-2 mt-1 border-t border-surface-border">
                  <NavLink
                    to="/repositories"
                    onClick={() => setRepoDropdownOpen(false)}
                    className="text-xs text-proof-cyan hover:underline flex items-center gap-1"
                  >
                    Manage / Import Repositories <ExternalLink className="w-3 h-3" />
                  </NavLink>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: GitHub Status & User Menu */}
        <div className="flex items-center gap-3">
          <NavLink
            to="/settings"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-surface-border text-xs font-mono transition-colors bg-surface-card hover:bg-surface-elevated"
            title="View GitHub integration settings"
          >
            <Github className="w-3.5 h-3.5" />
            {isGitHubConnected ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-proof-emerald" />
                @{user?.githubUsername}
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                Public URL Mode
              </span>
            )}
          </NavLink>

          {/* User Profile Pill */}
          <div className="flex items-center gap-3 pl-2 border-l border-surface-border">
            <NavLink to="/profile" className="flex items-center gap-2 group">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-8 h-8 rounded-full border border-surface-border object-cover group-hover:border-proof-emerald transition-colors"
                />
              ) : (
                <div className="w-8 h-8 rounded-full border border-proof-emerald/40 bg-proof-emerald/10 text-proof-emerald flex items-center justify-center text-xs font-bold font-mono group-hover:border-proof-emerald transition-colors">
                  {userInitials}
                </div>
              )}
              <div className="hidden xl:flex flex-col text-left">
                <span className="text-xs font-semibold text-slate-200 group-hover:text-white leading-none">
                  {user?.name}
                </span>
                <span className="text-[11px] font-mono mt-0.5 text-slate-500">
                  {user?.email}
                </span>
              </div>
            </NavLink>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign Out"
              className="p-1.5 rounded-md hover:bg-surface-elevated text-slate-400 hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Collapsible Sidebar */}
        <aside
          className={`fixed inset-y-16 left-0 z-30 w-64 bg-surface-base border-r border-surface-border flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 space-y-1">
            <div className="px-3 py-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider font-semibold">
              Platform Modules
            </div>
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.name === 'Analysis Details'
                  ? location.pathname.includes('/analysis')
                  : location.pathname === item.path;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-surface-elevated text-white border-l-2 border-proof-emerald font-semibold shadow-subtle'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-surface-elevated/50'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-proof-emerald' : 'text-slate-500'
                    }`}
                  />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Live AI Engine Health Status Card */}
          <div className="p-4 border-t border-surface-border">
            <div className="p-3 rounded-lg bg-surface-card border border-surface-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-proof-cyan" />
                  Gemini Engine
                </span>
                {aiStatus === null ? (
                  <span className="text-[10px] font-mono text-slate-400 bg-surface-elevated px-1.5 py-0.5 rounded">
                    Checking
                  </span>
                ) : aiStatus.configured ? (
                  <span className="text-[10px] font-mono text-proof-emerald bg-proof-emerald/10 px-1.5 py-0.5 rounded border border-proof-emerald/20">
                    Configured
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                {aiStatus?.configured
                  ? `Live model: ${aiStatus.model || 'configured'}. All evidence requires exact source citations.`
                  : 'GEMINI_API_KEY is not configured on the backend. Static analysis remains available.'}
              </p>
              <NavLink to="/repositories">
                <Button size="sm" variant="outline" className="w-full text-xs">
                  Import Repository
                </Button>
              </NavLink>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-obsidian-950">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
