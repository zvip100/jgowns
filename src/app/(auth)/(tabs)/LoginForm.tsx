'use client';

import { useLayoutEffect, useState } from 'react';

import { signIn } from '@/lib/actions/auth';
import { captureClientException } from '@/lib/analytics/client';
import { FieldError, FieldGroup } from '@/components/ui/field';

import {
  AuthAltLink,
  AuthEmailField,
  AuthPasswordField,
  AuthSubmitButton,
} from '../auth-form';

import type { RefObject } from 'react';

type LoginFormProps = {
  next: string;
  email: string;
  onEmailChange: (email: string) => void;
  passwordRef: RefObject<HTMLInputElement | null>;
};

export default function LoginForm({
  next,
  email,
  onEmailChange,
  passwordRef,
}: LoginFormProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useLayoutEffect(() => {
    return () => {
      setError('');
      setPassword('');
    };
  }, []);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signIn({ email, password, next });
      if (result?.error) setError(result.error);
    } catch (err) {
      captureClientException(err, 'auth.loginForm.submit', undefined, { log: false });
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
      <FieldGroup>
        <AuthEmailField value={email} onChange={onEmailChange} />
        <AuthPasswordField
          ref={passwordRef}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <AuthAltLink
          prompt="Forgot your password?"
          linkText="Reset it"
          to="/forgot-password"
          next={next}
        />
        {error && <FieldError>{error}</FieldError>}
        <AuthSubmitButton pending={loading} label="Sign In" pendingLabel="Signing in…" />
      </FieldGroup>
    </form>
  );
}
