'use client';

import { Suspense, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { flushSync } from 'react-dom';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import AuthTabPanels from './AuthTabPanels';
import AuthTabPanelsSkeleton from './AuthTabPanelsSkeleton';

export type AuthTab = 'register' | 'login';

type AuthTabContent = { label: string; subtitle: string; documentTitle: string };

const AUTH_TABS: Record<AuthTab, AuthTabContent> = {
  register: {
    label: 'Create account',
    subtitle: 'Sell your gown or save the ones you love',
    documentTitle: 'Create Account | JGowns',
  },
  login: {
    label: 'Sign in',
    subtitle: 'Sign in to manage your listings and saved gowns',
    documentTitle: 'Sign In | JGowns',
  },
};

const TAB_TRIGGER_CLASS =
  'h-full text-[0.9375rem] font-semibold text-(--muted-ink) disabled:opacity-100 hover:text-[#2f241b] data-active:text-[#2f241b] after:bg-(--accent) group-data-horizontal/tabs:after:-bottom-px';

/** Each tab's value is also its address: `/register` or `/login`. */
function authTabFor(pathname: string): AuthTab {
  return pathname === '/register' ? 'register' : 'login';
}

export default function AuthTabs() {
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<AuthTab>(() => authTabFor(pathname));
  const [loginEmail, setLoginEmail] = useState('');
  const [handoffCount, setHandoffCount] = useState(0);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const loginPasswordRef = useRef<HTMLInputElement>(null);
  const { label, subtitle } = AUTH_TABS[activeTab];

  // Next keeps a left page mounted but hidden, so a return visit has to pick its
  // tab and title from the address rather than from the last tab clicked.
  useLayoutEffect(() => {
    const tab = authTabFor(window.location.pathname);
    setActiveTab(tab);
    document.title = AUTH_TABS[tab].documentTitle;
  }, []);

  const selectTab = (tab: AuthTab): void => {
    setActiveTab(tab);
    // The hash can carry a Google sign-in error that AuthErrorBanner has not read yet.
    const { search, hash } = window.location;
    window.history.replaceState(null, '', `/${tab}${search}${hash}`);
    document.title = AUTH_TABS[tab].documentTitle;
  };

  const signInWithExistingEmail = (email: string): void => {
    // The password field can only take focus once its panel is visible.
    flushSync(() => {
      setLoginEmail(email);
      setHandoffCount((count) => count + 1);
      selectTab('login');
    });
    loginPasswordRef.current?.focus();
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => selectTab(value === 'register' ? 'register' : 'login')}
      className="gap-5"
    >
      <h1 className="sr-only">{label}</h1>
      <TabsList
        variant="line"
        aria-label="Account access"
        className="w-full gap-0 border-b border-[#e0d4c2] p-0 group-data-horizontal/tabs:h-12"
      >
        {/* Changing the address mid-redirect makes Next drop the trip to Google. */}
        <TabsTrigger value="register" disabled={isGooglePending} className={TAB_TRIGGER_CLASS}>
          {AUTH_TABS.register.label}
        </TabsTrigger>
        <TabsTrigger value="login" disabled={isGooglePending} className={TAB_TRIGGER_CLASS}>
          {AUTH_TABS.login.label}
        </TabsTrigger>
      </TabsList>
      <p className="py-0.5 text-center text-sm text-[#7d6652]">{subtitle}</p>
      <Suspense fallback={<AuthTabPanelsSkeleton activeTab={activeTab} />}>
        <AuthTabPanels
          activeTab={activeTab}
          loginEmail={loginEmail}
          onLoginEmailChange={setLoginEmail}
          loginPasswordRef={loginPasswordRef}
          onSignInInstead={signInWithExistingEmail}
          handoffCount={handoffCount}
          onGooglePendingChange={setIsGooglePending}
        />
      </Suspense>
    </Tabs>
  );
}
