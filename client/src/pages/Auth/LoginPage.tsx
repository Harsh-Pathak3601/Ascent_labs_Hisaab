import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('Credentials required', 'Please enter your email and password.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Welcome back', 'Your Hisaab ledger is ready.');
      navigate(from, { replace: true });
    } catch (err) {
      showToast(
        'Login failed',
        err instanceof Error ? err.message : 'Invalid email or password.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.forgotPassword(resetEmail || email);
      showToast('Reset link dispatched', res.message, 'info');
      setForgotOpen(false);
      setResetEmail('');
    } catch (err) {
      showToast(
        'Error',
        err instanceof Error ? err.message : 'Could not send reset link.',
        'error'
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Split with Photography */}
      <div className="lg:col-span-6 bg-[#352A28] text-[#F4EEE5] p-6 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="relative z-10 max-w-md space-y-3 sm:space-y-4">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C58F91] font-semibold">
            Member Ledger Access
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.08]">
            Welcome back to your shared{' '}
            <span className="italic text-[#E6D5BE]">Hisaab.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#E6D5BE]/78 leading-relaxed">
            Review squad balances, log last night’s dinner, or clear a pending
            settlement in seconds.
          </p>
        </div>

        {/* Editorial Photograph + Overlapping Ledger Card */}
        <div className="relative z-10 mt-6 sm:mt-8 hidden sm:block">
          <div className="aspect-[16/10] border border-[#E6D5BE]/25 overflow-hidden shadow-editorial">
            <img
              src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=80"
              alt="Friends sharing dinner and drinks together"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-4 sm:right-4 border border-[#E6D5BE]/25 bg-[#352A28]/95 p-4 max-w-xs shadow-[4px_4px_0px_0px_#702C43]">
            <p className="text-[10px] uppercase tracking-widest text-[#C58F91]">
              Goa Monsoon Escapade
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-4 text-xs">
              <span className="text-[#E6D5BE]/80">Your Net Position</span>
              <span className="font-ledger text-[#F4EEE5] font-semibold">
                +₹19,700
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-[#F4EEE5]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md space-y-8"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold mb-1.5">
              Sign In
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#352A28]">
              Open your ledger
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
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
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#352A28]/80">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#702C43]"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[#702C43] hover:underline font-medium cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Login to HISAAB
            </Button>
          </form>

          <p className="text-sm text-[#352A28]/75 text-center pt-2 border-t border-[#352A28]/12">
            New to HISAAB?{' '}
            <Link to="/signup" className="text-[#702C43] font-semibold hover:underline">
              Create your account
            </Link>
          </p>
        </motion.div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        subtitle="We’ll send recovery instructions to your registered email."
        maxWidth="sm"
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="harsh@hisaab.in"
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Send Reset Link</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
