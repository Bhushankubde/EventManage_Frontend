import React, { useState, useCallback } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, Eye, EyeOff } from 'lucide-react';
import { formatAuthError } from '../utils/authErrors';
import { SweetAlert } from '../components/SweetAlert';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState(() => {
    if (location.state?.error) {
      return { type: 'error', ...formatAuthError(location.state.error, 'login') };
    }
    if (location.state?.message) {
      return { type: 'success', title: 'Account Created!', message: location.state.message };
    }
    return null;
  });

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const clearAlert = useCallback(() => setAlert(null), []);

  const handleChange = (e) => {
    if (alert) setAlert(null);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    const result = await login(formData.email.trim(), formData.password);

    setLoading(false);

    if (result.success) {
      const hasPendingCart = !!localStorage.getItem('eventdeco_pending_cart_item');
      const from = hasPendingCart ? '/cart' : (location.state?.from?.pathname || '/catalog');
      navigate(from);
    } else {
      setAlert({ type: 'error', ...formatAuthError(result.error, 'login') });
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center pt-20 sm:pt-32 lg:pt-36 pb-12 px-4 sm:px-6 lg:px-8">
      <SweetAlert alert={alert} onClose={clearAlert} duration={4000} />

      <div className="max-w-md w-full space-y-6 glass-panel p-6 sm:p-8 rounded-2xl">
        <div>
          <div className="mx-auto h-12 w-12 bg-primary rounded-xl flex items-center justify-center text-primary-foreground font-bold text-2xl">
            E
          </div>
          <h2 className="mt-5 text-center text-2xl sm:text-3xl font-extrabold text-foreground">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Or{' '}
            <Link to="/signup" className="font-medium text-primary hover:underline">
              register for a new account
            </Link>
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-xl relative block w-full pl-11 pr-4 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                placeholder="Email address"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="appearance-none rounded-xl relative block w-full pl-11 pr-11 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center items-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"></span>
              ) : null}
              Sign in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
