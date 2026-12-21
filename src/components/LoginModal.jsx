import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { sendPhoneOtp, verifyPhoneOtp } from '../utils/auth';

/**
 * Zepto/Blinkit-style Phone + OTP login modal with a prominent "Skip / Continue as Guest" option.
 */
export default function LoginModal({ onSuccess, onSkip, onClose }) {
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = window.setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendTimer]);

  const cleanDigits = phone.replace(/\D/g, '');

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    if (cleanDigits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await sendPhoneOtp(cleanDigits);
      setStep('otp');
      setResendTimer(30);
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('provider') || msg.toLowerCase().includes('sms')) {
        setError(
          'SMS OTP is not enabled on the server yet. Tap "Continue as Guest" below to shop normally!'
        );
      } else {
        setError(msg || 'Could not send OTP right now. You can continue as Guest.');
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
      onSuccess?.(data?.session || null, cleanDigits);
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
                {step === 'phone' ? 'Login or Sign Up' : 'Verify OTP'}
              </h3>
              <p className="text-xs text-gray-500">
                {step === 'phone'
                  ? 'Save addresses & orders across phones'
                  : `Sent to +91 ${cleanDigits}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close login"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-3">
            <label htmlFor="otp-phone" className="block text-xs font-bold text-[#143D22]">
              Mobile Number
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAF7] focus-within:border-[#1B7F3B] focus-within:bg-white">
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
                }}
                placeholder="10-digit mobile number"
                className="min-h-[44px] w-full bg-transparent px-3 py-2 text-sm font-semibold text-gray-900 focus:outline-none"
              />
            </div>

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
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3">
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
                  <span>Verify &amp; Login</span>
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

        {/* Prominent Skip / Guest option */}
        <div className="mt-4 border-t border-gray-100 pt-3 text-center">
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-gray-200 bg-[#FAFAF7] px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
          >
            Skip for now · Continue as Guest
          </button>
          <p className="mt-2 inline-flex items-center gap-1 text-[10px] text-gray-400">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>Your details stay private on your device &amp; account</span>
          </p>
        </div>
      </div>
    </div>
  );
}
