import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { checkPhoneRegistered, sendPhoneOtp, verifyPhoneOtp } from '../utils/auth';

/**
 * Zepto/Blinkit-style Phone + OTP Sign In / Sign Up modal.
 * Checks if a mobile number is already registered during Sign Up.
 */
export default function LoginModal({
  onSuccess,
  onSkip,
  onClose,
  allowSkip = true,
  promptReason = '',
}) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = window.setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendTimer]);

  const cleanDigits = phone.replace(/\D/g, '');

  const handleSendOtp = async (e) => {
    e?.preventDefault();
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

    setLoading(true);
    try {
      if (mode === 'signup') {
        const exists = await checkPhoneRegistered(cleanDigits);
        if (exists) {
          setMode('signin');
          setInfoNotice(
            'User already exists with this mobile number! Switched to Sign In — tap Continue with OTP.'
          );
          setLoading(false);
          return;
        }
      }

      await sendPhoneOtp(cleanDigits);
      setStep('otp');
      setResendTimer(30);
    } catch (err) {
      const msg = String(err?.message || '');
      const lower = msg.toLowerCase();
      if (lower.includes('rate limit') || lower.includes('too many') || err?.status === 429) {
        setError('Too many OTP requests right now. Please wait a minute and try again.');
      } else if (lower.includes('unsupported phone provider') || lower.includes('not enabled')) {
        setError('SMS OTP is not enabled on the server yet.');
      } else if (lower.includes('provider') || lower.includes('sms')) {
        setError('Could not send OTP to this number. Check your number or try again.');
      } else {
        setError(msg || 'Could not send OTP right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await verifyPhoneOtp(cleanDigits, otp.trim());
      onSuccess?.(data?.session || null, cleanDigits, fullName.trim());
    } catch (err) {
      setError(err?.message || 'Invalid OTP. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Phone OTP Login"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-heading text-lg font-extrabold text-[#143D22]">
                {step === 'otp'
                  ? 'Verify OTP'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
              </h3>
              <p className="text-xs text-gray-500">
                {step === 'otp'
                  ? `Sent to +91 ${cleanDigits}`
                  : promptReason || 'Save addresses & track your orders'}
              </p>
            </div>
          </div>

          {allowSkip && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Sign In / Sign Up Tabs */}
        {step === 'phone' && (
          <div className="mt-4 grid grid-cols-2 rounded-xl bg-[#FAFAF7] p-1 border border-gray-200">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
                setInfoNotice('');
              }}
              className={`rounded-lg py-2 text-xs font-extrabold transition ${
                mode === 'signin'
                  ? 'bg-[#1B7F3B] text-white shadow-xs'
                  : 'text-gray-600'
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
                mode === 'signup'
                  ? 'bg-[#1B7F3B] text-white shadow-xs'
                  : 'text-gray-600'
              }`}
            >
              New Sign Up
            </button>
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-4 space-y-3">
            {mode === 'signup' && (
              <div>
                <label htmlFor="otp-name" className="block text-xs font-bold text-[#143D22]">
                  Full Name *
                </label>
                <input
                  id="otp-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your name"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-sm font-medium text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="otp-phone" className="block text-xs font-bold text-[#143D22]">
                Mobile Number *
              </label>
              <div className="mt-1 flex items-center overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAF7] focus-within:border-[#1B7F3B] focus-within:bg-white">
                <span className="border-r border-gray-200 px-3 py-2.5 text-sm font-bold text-gray-700">
                  +91
                </span>
                <input
                  id="otp-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ''));
                    setError('');
                    setInfoNotice('');
                  }}
                  placeholder="10-digit mobile number"
                  className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm font-semibold text-gray-900 focus:outline-none"
                />
              </div>
            </div>

            {infoNotice && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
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
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 transition active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Continue with OTP</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3">
            <label htmlFor="otp-code" className="block text-xs font-bold text-[#143D22]">
              6-Digit OTP
            </label>
            <input
              id="otp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ''));
                setError('');
              }}
              placeholder="Enter 6-digit code"
              className="min-h-[46px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-4 py-2 text-center text-lg font-extrabold tracking-[0.35em] text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />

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
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Verify &amp; {mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtp('');
                  setError('');
                }}
                className="font-semibold text-gray-500 hover:text-[#1B7F3B]"
              >
                Change number
              </button>
              <button
                type="button"
                disabled={resendTimer > 0 || loading}
                onClick={handleSendOtp}
                className="font-bold text-[#1B7F3B] disabled:text-gray-400"
              >
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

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
