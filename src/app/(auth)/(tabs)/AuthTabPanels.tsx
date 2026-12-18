'use client';

import { useSearchParams } from 'next/navigation';

import { TabsContent } from '@/components/ui/tabs';
import { resolveAuthQuery } from '@/lib/auth-redirect';

import AuthErrorBanner from '../AuthErrorBanner';
import GoogleAuthButton from './GoogleAuthButton';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

import type { RefObject } from 'react';
import type { AuthTab } from './AuthTabs';

/** Both panels stay mounted so a switch keeps what was typed. */
const PANEL_CLASS = 'data-[state=inactive]:hidden';

type AuthTabPanelsProps = {
  activeTab: AuthTab;
  loginEmail: string;
  onLoginEmailChange: (email: string) => void;
  loginPasswordRef: RefObject<HTMLInputElement | null>;
  onSignInInstead: (email: string) => void;
  /** Changes on each handoff, so the sign-in form drops an older attempt. */
  handoffCount: number;
  onGooglePendingChange: (isPending: boolean) => void;
};

export default function AuthTabPanels({
  activeTab,
  loginEmail,
  onLoginEmailChange,
  loginPasswordRef,
  onSignInInstead,
  handoffCount,
  onGooglePendingChange,
}: AuthTabPanelsProps) {
  const searchParams = useSearchParams();
  const { next, errorMessage } = resolveAuthQuery({
    next: searchParams.get('next'),
    error: searchParams.get('error'),
  });

  return (
    <>
      {/* Every auth error lands on /login; hidden, not unmounted, so it can still read the hash. */}
      <div hidden={activeTab !== 'login'} className="empty:hidden">
        <AuthErrorBanner key={errorMessage} initialMessage={errorMessage} />
      </div>
      <GoogleAuthButton
        next={next}
        isRegistration={activeTab === 'register'}
        onPendingChange={onGooglePendingChange}
      />
      <div className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[#9a8369]">
        <span className="h-px flex-1 bg-[#e0d4c2]" />
        or
        <span className="h-px flex-1 bg-[#e0d4c2]" />
      </div>
      <TabsContent value="register" forceMount tabIndex={-1} className={PANEL_CLASS}>
        <RegisterForm next={next} onSignInInstead={onSignInInstead} />
      </TabsContent>
      <TabsContent value="login" forceMount tabIndex={-1} className={PANEL_CLASS}>
        <LoginForm
          key={handoffCount}
          next={next}
          email={loginEmail}
          onEmailChange={onLoginEmailChange}
          passwordRef={loginPasswordRef}
        />
      </TabsContent>
    </>
  );
}
