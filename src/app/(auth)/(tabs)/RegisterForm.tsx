'use client';

import { useState, useLayoutEffect } from 'react';

import { signUp } from '@/lib/actions/auth';
import { captureClientException, captureEvent } from '@/lib/analytics/client';
import { SELLER_EVENTS } from '@/lib/analytics/events';
import { LEGAL_LINK_CLASS } from '@/lib/styles';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FieldError, FieldGroup } from '@/components/ui/field';

import {
  AuthEmailField,
  AuthPasswordField,
  AuthPhoneField,
  AuthSubmitButton,
} from '../auth-form';

type RegisterFormProps = {
  next: string;
  onSignInInstead: (email: string) => void;
};

export default function RegisterForm({
  next,
  onSignInInstead,
}: RegisterFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [existingEmail, setExistingEmail] = useState('');
  const [loading, setLoading] = useState(false);

  useLayoutEffect(() => {
    return () => {
      setPassword('');
      setIsError(false);
      setMsg('');
      setExistingEmail('');
    };
  }, []);

  const handleRegister = async () => {
    setMsg('');
    setIsError(false);
    setExistingEmail('');
    setLoading(true);
    captureEvent(SELLER_EVENTS.registerStarted, { method: 'email' });
    try {
      const result = await signUp({ email, password, phone, next });
      if ('error' in result) {
        setIsError(true);
        setMsg(result.error);
        if (result.reason === 'account-exists') setExistingEmail(email);
      } else {
        setIsError(false);
        setMsg(result.message);
      }
    } catch (err) {
      captureClientException(err, 'auth.registerForm.submit', undefined, { log: false });
      setIsError(true);
      setMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleRegister(); }}>
      <FieldGroup>
        <AuthEmailField id="register-email" value={email} onChange={setEmail} />
        <AuthPasswordField
          id="register-password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        <AuthPhoneField value={phone} onChange={setPhone} />
        {msg && (isError ? (
          <FieldError>
            {msg}
            {existingEmail && (
              <button
                type="button"
                onClick={() => onSignInInstead(existingEmail)}
                className={`block py-2 font-semibold ${LEGAL_LINK_CLASS}`}
              >
                Sign in instead
              </button>
            )}
          </FieldError>
        ) : (
          <Alert
            className="border-green-200 bg-green-50 text-green-700"
            role="alert"
          >
            <AlertDescription>{msg}</AlertDescription>
          </Alert>
        ))}
        <AuthSubmitButton pending={loading} label="Sign Up" pendingLabel="Creating account…" />
      </FieldGroup>
    </form>
  );
}
