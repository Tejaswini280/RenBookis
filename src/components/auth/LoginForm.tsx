import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../ui/NotificationSystem';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Building2, Mail, Lock } from 'lucide-react';
import { motion } from 'framer-motion';


export const LoginForm: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [isNavigating, setIsNavigating] = useState(false);
  const { login, isLoading } = useAuth();
  const { addNotification } = useNotifications();

  // Clear error when form fields change
  useEffect(() => {
    if (error) {
      setError('');
    }
  }, [email, password, error]);

  const emailError = useMemo(() => {
    if (!touched.email) return '';
    if (!email) return 'Email is required';
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    return ok ? '' : 'Enter a valid email address';
  }, [email, touched.email]);

  const passwordError = useMemo(() => {
    if (!touched.password) return '';
    if (!password) return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return '';
  }, [password, touched.password]);

  const formValid = useMemo(() => {
    return email && password && !emailError && !passwordError;
  }, [email, password, emailError, passwordError]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setError('');

    if (!formValid) return;

    try {
      const result = await login(email, password);
      if (result.success) {
        setIsNavigating(true);
        navigate('/app/dashboard', { replace: true });
      } else {
        // Show error notification with specific error message
        addNotification({
          type: 'error',
          title: 'Login Failed',
          message: result.error || 'Invalid email or password. Please check your credentials and try again.',
          duration: 7000
        });
      }
    } catch (err) {
      console.error('Login error:', err);
      // Show error notification for unexpected errors
      addNotification({
        type: 'error',
        title: 'Login Error',
        message: 'An unexpected error occurred during login. Please try again.',
        duration: 7000
      });
    }
  }, [login, email, password, formValid, navigate, addNotification]);

  const handleEmailChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError(''); // Clear error when user starts typing
  }, []);

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setError(''); // Clear error when user starts typing
  }, []);

  const handleEmailBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, email: true }));
  }, []);

  const handlePasswordBlur = useCallback(() => {
    setTouched((prev) => ({ ...prev, password: true }));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">

      
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-md">
        <Card className="w-full">
          {/* Logo and Title */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ duration: 0.4, type: 'spring' }}>
                <Building2 className="h-12 w-12 text-blue-600 dark:text-blue-400" />
              </motion.div>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Welcome to RenBooks</h1>
            <p className="text-gray-600 dark:text-gray-300">Sign in to your financial dashboard</p>
          </motion.div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
            <Input
              type="email"
              label="Email"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              icon={<Mail />}
              required
              error={emailError}
              data-testid="email-input"
            />

            <Input
              type="password"
              label="Password"
              value={password}
              onChange={handlePasswordChange}
              onBlur={handlePasswordBlur}
              icon={<Lock />}
              required
              error={passwordError}
              data-testid="password-input"
            />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isLoading || isNavigating}
              disabled={!formValid || isLoading || isNavigating}
              data-testid="login-submit"
            >
              {isNavigating ? 'Redirecting...' : 'Sign In'}
            </Button>
          </form>

          {/* Features */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-700">
            <p className="text-xs text-gray-600 dark:text-gray-400 text-center mb-4">Key Features</p>
            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 dark:text-gray-400">
              <div key="expense-management">✓ Expense Management</div>
              <div key="analytics">✓ Real-time Analytics</div>
              <div key="receipt-processing">✓ Receipt Processing</div>
              <div key="collaboration">✓ Team Collaboration</div>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};