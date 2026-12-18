import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a free JGowns account to list and sell your modest gowns.',
};

/** Metadata only: the card is rendered by the shared `(tabs)` layout. */
export default function RegisterPage() {
  return null;
}
