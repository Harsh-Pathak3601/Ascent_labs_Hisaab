import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    const labels = ['Too short', 'Weak', 'Fair', 'Strong', 'Editorial-grade'];
    return { score, label: password ? labels[score] : 'Enter a password' };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      showToast('Missing details', 'Please enter your name and email.', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Weak password', 'Password must be at least 6 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match', 'Please confirm your password.', 'error');
      return;
    }
    if (!acceptedTerms) {
      showToast('Terms required', 'Please accept the terms to continue.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await signup(fullName.trim(), email.trim(), password);
      showToast('Account created', 'Welcome to HISAAB. Start your first squad!');
      navigate('/dashboard');
    } catch (err) {
      showToast(
        'Signup failed',
        err instanceof Error ? err.message : 'Unable to create account.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Split Visual */}
      <div className="lg:col-span-5 bg-[#E6D5BE] text-[#352A28] p-6 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#352A28]/15">
        <div className="space-y-3 sm:space-y-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#702C43] font-semibold">
            Begin Your Ledger
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.08]">
            One place for every trip, flat, and{' '}
            <span className="italic text-[#702C43]">table.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#352A28]/78 leading-relaxed">
            Set up your profile in under a minute and invite your squad with a
            clean code.
          </p>
        </div>

        <div className="mt-8 hidden sm:block aspect-[4/3] border border-[#352A28]/20 overflow-hidden shadow-editorial-sm">
          <img
            src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80"
            alt="Friends celebrating together"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Right Signup Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-[#F4EEE5]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md space-y-7"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold mb-1.5">
              Create Account
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#352A28]">
              Join HISAAB
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Harshvardhan Mehta"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="harsh@hisaab.in"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 pr-10 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#352A28]/60 hover:text-[#352A28]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Password Strength Indicator */}
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 transition-colors ${
                        strength.score >= level
                          ? level >= 3
                            ? 'bg-[#702C43]'
                            : 'bg-[#B8755A]'
                          : 'bg-[#352A28]/15'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#352A28]/65">
                  Strength: <span className="font-medium text-[#352A28]">{strength.label}</span>
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#352A28]/80 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[#702C43]"
              />
              <span>
                I agree to HISAAB’s Terms of Service and Privacy Policy.
              </span>
            </label>

            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create Account
            </Button>
          </form>

          <p className="text-sm text-[#352A28]/75 text-center pt-2 border-t border-[#352A28]/12">
            Already have a ledger?{' '}
            <Link to="/login" className="text-[#702C43] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};
