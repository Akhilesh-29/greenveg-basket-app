import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { checkPhoneRegistered, signInWithPhonePin, signUpWithPhonePin } from '../utils/auth';

/**
 * Simple Phone + 6-Digit PIN Sign In / Create Account modal.
 * Zero SMS cost, instant authentication via Supabase Auth.
 */
export default function LoginModal({
  onSuccess,
  onSkip,
  onClose,
  allowSkip = true,
  promptReason = '',
}) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  const cleanDigits = phone.replace(/\D/g, '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoNotice('');

    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanDigits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(pin.trim())) {
      setError('Please enter a 6-digit numeric PIN.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const exists = await checkPhoneRegistered(cleanDigits);
        if (exists) {
          setMode('signin');
          setInfoNotice(
            'Account already exists with this mobile number! Switched to Sign In — enter your 6-digit PIN.'
          );
          setLoading(false);
          return;
        }
        const data = await signUpWithPhonePin(cleanDigits, pin.trim(), fullName.trim());
        onSuccess?.(data?.session || null, cleanDigits, fullName.trim());
      } else {
        const data = await signInWithPhonePin(cleanDigits, pin.trim());
        onSuccess?.(data?.session || null, cleanDigits, '');
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Phone and PIN Login"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-heading text-lg font-extrabold text-[#143D22]">
                {mode === 'signup' ? 'Create Account' : 'Sign In'}
              </h3>
              <p className="text-xs text-gray-500">
                {promptReason || 'Save addresses & track your orders'}
              </p>
            </div>
          </div>

          {allowSkip && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 rounded-xl bg-[#F2F5F2] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
              setInfoNotice('');
            }}
            className={`rounded-lg py-2 text-xs font-extrabold transition ${
              mode === 'signin' ? 'bg-white text-[#143D22] shadow-xs' : 'text-gray-500'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
              setInfoNotice('');
            }}
            className={`rounded-lg py-2 text-xs font-extrabold transition ${
              mode === 'signup' ? 'bg-white text-[#143D22] shadow-xs' : 'text-gray-500'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="login-name" className="mb-1 block text-xs font-bold text-[#143D22]">
                Full Name
              </label>
              <input
                id="login-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Rekha Sharma"
                className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-phone" className="mb-1 block text-xs font-bold text-[#143D22]">
              Mobile Number
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAF7] focus-within:border-[#1B7F3B] focus-within:bg-white">
              <span className="border-r border-gray-200 px-3 py-2.5 text-sm font-extrabold text-[#143D22]">
                +91
              </span>
              <input
                id="login-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setError('');
                  setInfoNotice('');
                }}
                placeholder="10-digit mobile number"
                className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-pin" className="mb-1 block text-xs font-bold text-[#143D22]">
              6-Digit PIN
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                id="login-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
                placeholder="Enter 6-digit PIN"
                className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] pr-11 pl-10 text-sm font-bold tracking-[0.2em] text-gray-900 placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {infoNotice && (
            <p className="rounded-xl border border-emerald-200 bg-[#E8F5EC] px-3 py-2 text-xs font-semibold text-[#143D22]">
              {infoNotice}
            </p>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{mode === 'signup' ? 'Creating Account...' : 'Signing In...'}</span>
              </>
            ) : (
              <>
                <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {allowSkip && (
          <div className="mt-4 border-t border-gray-100 pt-3 text-center">
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-gray-200 bg-[#FAFAF7] px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
            >
              Skip &amp; Browse Catalog
            </button>
            <p className="mt-2 inline-flex items-center gap-1 text-[10px] text-gray-400">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span>Login is required only when placing an order</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
