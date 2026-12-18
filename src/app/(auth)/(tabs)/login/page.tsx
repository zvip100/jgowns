import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your JGowns account to manage your listings.',
  robots: { index: false },
};

/** Metadata only: the card is rendered by the shared `(tabs)` layout. */
export default function LoginPage() {
  return null;
}
