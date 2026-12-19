import React, { useEffect, useState } from 'react';
import { Loader2, Mail, ShieldAlert } from 'lucide-react';
import { navigate, updatePageMeta } from '../lib/router';
import { AppLink } from '../components/Layout';
import { useApp } from '../components/AppContext';

export function AuthPage({ search }: { search: string }) {
  const { user, authReady, signInWithGoogle, workspaces } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const params = new URLSearchParams(search);
  const rawNext = params.get('next') || '';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';

  useEffect(() => {
    updatePageMeta('Sign in — ShipCheck', 'Sign in to access your ShipCheck workspaces, projects, and release reviews.');
  }, []);

  useEffect(() => {
    if (authReady && user) {
      if (safeNext) {
        navigate(safeNext, { replace: true });
      } else if (workspaces.length === 0) {
        navigate('/welcome', { replace: true });
      } else {
        navigate('/projects', { replace: true });
      }
    }
  }, [authReady, user, safeNext, workspaces.length]);

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setError(msg.includes('popup-closed') ? 'Sign-in popup was closed before completing.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[440px] mx-auto px-4 py-16 sm:py-24">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101128] dark:text-[#FAF9F5]">
          Sign in to ShipCheck
        </h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Access your workspaces, saved release reviews, and commit evidence across sessions.
        </p>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-6 w-full h-12 px-5 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Signing in…</span>
            </>
          ) : (
            <span>Continue with Google</span>
          )}
        </button>

        {error && (
          <p role="alert" className="mt-4 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
            {error}
          </p>
        )}

        <div className="mt-6 pt-5 border-t border-[#DCDAD0] dark:border-[#262947] text-xs text-[#46485E] dark:text-[#B6B9D1] space-y-2">
          <p>
            Google sign-in is active for this deployment. Additional providers (Email/Password and GitHub OAuth) can be enabled directly in your Firebase Console under Authentication &rarr; Sign-in method.
          </p>
          <p>
            Want to explore without an account?{' '}
            <AppLink href="/demo" className="text-[#3545E8] dark:text-[#8B96FF] font-medium hover:underline">
              Open the isolated sample review
            </AppLink>
            .
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[#46485E] dark:text-[#B6B9D1]">
          <AppLink href="/auth/recover" className="hover:underline">Recover access</AppLink>
          <AppLink href="/privacy" className="hover:underline">Privacy notice</AppLink>
        </div>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const { user } = useApp();
  useEffect(() => {
    updatePageMeta('Verify email — ShipCheck', 'Check email verification status for your ShipCheck account.');
  }, []);

  const maskedEmail = user?.email
    ? user.email.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => `${a}${'•'.repeat(Math.min(b.length, 5))}${c}`)
    : 'your account email';

  return (
    <div className="max-w-[440px] mx-auto px-4 py-16">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
        <Mail className="w-6 h-6 text-[#3545E8] dark:text-[#8B96FF] mb-3" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">Email verification</h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          Account address: <span className="font-mono text-[#101128] dark:text-[#FAF9F5]">{maskedEmail}</span>
        </p>
        <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          {user?.emailVerified
            ? 'Your email address is verified. All workspace actions are enabled.'
            : 'Google Sign-In accounts are verified automatically. If you enable Email/Password sign-in in Firebase Console, verification links will arrive directly at this address.'}
        </p>
        <div className="mt-6 flex gap-3">
          <AppLink href={user ? '/projects' : '/auth'} className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold inline-flex items-center">
            {user ? 'Continue to projects' : 'Back to sign in'}
          </AppLink>
        </div>
      </div>
    </div>
  );
}

export function RecoverAccessPage() {
  useEffect(() => {
    updatePageMeta('Recover access — ShipCheck', 'Account recovery guidance for ShipCheck.');
  }, []);

  return (
    <div className="max-w-[440px] mx-auto px-4 py-16">
      <div className="rounded-xl border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] p-6 sm:p-8">
        <ShieldAlert className="w-6 h-6 text-[#3545E8] dark:text-[#8B96FF] mb-3" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-[#101128] dark:text-[#FAF9F5]">Recover access</h1>
        <p className="mt-2 text-sm text-[#46485E] dark:text-[#B6B9D1] leading-relaxed">
          ShipCheck currently authenticates via Google Sign-In. Password recovery is managed directly through your Google account settings—ShipCheck never stores passwords.
        </p>
        <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">
          If you cannot access your workspace, send a note via our <AppLink href="/contact" className="text-[#3545E8] dark:text-[#8B96FF] hover:underline">Contact page</AppLink>.
        </p>
        <AppLink href="/auth" className="mt-6 h-10 px-4 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-semibold inline-flex items-center">
          Return to sign in
        </AppLink>
      </div>
    </div>
  );
}
