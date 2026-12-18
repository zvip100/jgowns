import AuthScreen from '../AuthScreen';
import ResetPasswordForm from './ResetPasswordForm';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Choose a new password for your account.',
  robots: { index: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  return (
    <AuthScreen
      title="Reset Password"
      subtitle="Choose a new password for your account"
      searchParams={searchParams}
      renderForm={(next) => <ResetPasswordForm next={next} />}
    />
  );
}
