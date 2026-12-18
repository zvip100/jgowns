import AuthCard from '../AuthCard';
import AuthTabs from './AuthTabs';

import type { ReactNode } from 'react';

type AuthTabsLayoutProps = { children: ReactNode };

/**
 * The card lives here rather than in each page because switching tabs changes
 * the address without navigating. Sign-up sets a cookie, so Next then refreshes
 * the page the address names; a card owned by the page would remount and lose
 * the typed values and the result.
 */
export default function AuthTabsLayout({ children }: AuthTabsLayoutProps) {
  return (
    <>
      <AuthCard>
        <AuthTabs />
      </AuthCard>
      {children}
    </>
  );
}
