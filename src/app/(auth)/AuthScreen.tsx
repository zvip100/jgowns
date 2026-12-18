import { Suspense } from 'react';

import { resolveAuthQuery } from '@/lib/auth-redirect';

import AuthCard from './AuthCard';
import AuthErrorBanner from './AuthErrorBanner';

import type { ReactNode } from 'react';

type AuthSearchParams = { next?: string; error?: string };

type AuthScreenBodyProps = {
  searchParams: Promise<AuthSearchParams>;
  renderForm: (next: string) => ReactNode;
};

async function AuthScreenBody({
  searchParams,
  renderForm,
}: AuthScreenBodyProps) {
  const { next, errorMessage } = resolveAuthQuery(await searchParams);

  return (
    <>
      <AuthErrorBanner initialMessage={errorMessage} />
      {renderForm(next)}
    </>
  );
}

type AuthScreenProps = {
  title: string;
  subtitle: string;
  searchParams: Promise<AuthSearchParams>;
  renderForm: (next: string) => ReactNode;
};

/** Single-form auth page (password reset). Sign-in and registration share `(tabs)/layout.tsx`. */
export default function AuthScreen({
  title,
  subtitle,
  searchParams,
  renderForm,
}: AuthScreenProps) {
  return (
    <AuthCard>
      <div className="mb-7 text-center">
        <h1 className="text-[2rem] text-[#2f241b]">{title}</h1>
        <p className="mt-2 text-sm text-[#7d6652]">{subtitle}</p>
      </div>
      <div className="flex flex-col gap-5">
        <Suspense fallback={null}>
          <AuthScreenBody searchParams={searchParams} renderForm={renderForm} />
        </Suspense>
      </div>
    </AuthCard>
  );
}
