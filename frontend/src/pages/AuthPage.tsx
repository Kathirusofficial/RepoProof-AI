import React, { useState } from 'react';
import { useNavigate, useSearchParams, NavLink } from 'react-router-dom';
import { ShieldCheck, Github, Lock, Mail, User, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const [isRegister, setIsRegister] = useState(initialTab === 'register');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login, register, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) throw new Error('Full name is required');
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = () => {
    loginAsDemo();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-obsidian-950 flex flex-col justify-center items-center px-4 py-12 text-slate-100">
      {/* Brand Header */}
      <div className="mb-8 text-center flex flex-col items-center">
        <NavLink to="/" className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald shadow-glow">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="font-bold tracking-tight text-white font-mono text-xl">RepoProof AI</span>
        </NavLink>
        <p className="text-xs font-mono text-slate-400">
          SECURE DEVELOPER SKILL VERIFICATION PLATFORM
        </p>
      </div>

      <div className="w-full max-w-md">
        <Card className="border-surface-border bg-surface-card p-6 shadow-2xl">
          {/* Tab Selector */}
          <div className="flex border-b border-surface-border mb-6">
            <button
              onClick={() => {
                setIsRegister(false);
                setError(null);
              }}
              className={`flex-1 pb-3 text-sm font-medium text-center transition-colors border-b-2 ${
                !isRegister
                  ? 'border-proof-emerald text-white font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setIsRegister(true);
                setError(null);
              }}
              className={`flex-1 pb-3 text-sm font-medium text-center transition-colors border-b-2 ${
                isRegister
                  ? 'border-proof-emerald text-white font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded bg-proof-rose/10 border border-proof-rose/30 flex items-start gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-proof-rose mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* GitHub Auth Option */}
          <Button
            type="button"
            variant="secondary"
            className="w-full mb-4 font-mono text-xs py-2.5"
            onClick={handleDemoLogin}
            icon={<Github className="w-4 h-4" />}
          >
            Continue with GitHub
          </Button>

          <div className="relative my-4 flex items-center justify-center">
            <div className="border-t border-surface-border w-full" />
            <span className="bg-surface-card px-2.5 text-[11px] font-mono text-slate-500 uppercase tracking-wider absolute">
              or continue with email
            </span>
          </div>

          {/* Standard Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <Input
                label="Full Name"
                placeholder="Alex Rivera"
                icon={<User className="w-4 h-4" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="alex@repoproof.ai"
              icon={<Mail className="w-4 h-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••••••"
              icon={<Lock className="w-4 h-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              className="w-full mt-2"
              isLoading={isLoading}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              {isRegister ? 'Create Verified Account' : 'Sign In'}
            </Button>
          </form>

          {/* Demo Login Quick Pass */}
          <div className="mt-6 pt-4 border-t border-surface-border space-y-2">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full p-2.5 rounded border border-dashed border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10 text-xs font-mono text-amber-400 flex items-center justify-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Instant Test Access (Simulated Demo Developer)</span>
            </button>
            <p className="text-[11px] text-center font-mono text-slate-500">
              Simulated session with pre-seeded baseline repositories for QA review.
            </p>
          </div>
        </Card>

        {/* Security Disclaimers */}
        <div className="mt-6 text-center text-xs text-slate-500 font-mono space-y-1">
          <p>Read-only repository inspection. We never execute code.</p>
          <p>Zero Gemini API keys are bundled or exposed on client browsers.</p>
        </div>
      </div>
    </div>
  );
};
