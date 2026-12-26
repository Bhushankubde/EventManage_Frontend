import React, { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User as UserIcon, Phone, Eye, EyeOff } from 'lucide-react';
import { formatAuthError } from '../utils/authErrors';
import { SweetAlert } from '../components/SweetAlert';

const SignupPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: ''
  });

  const clearAlert = useCallback(() => setAlert(null), []);

  const handleChange = (e) => {
    if (alert) setAlert(null);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    const payload = {
      ...formData,
      email: formData.email.trim(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim(),
    };

    if (payload.firstName.length < 2 || payload.lastName.length < 2) {
      setAlert({ type: 'error', title: 'Invalid Name', message: 'Please enter a valid first and last name.' });
      return;
    }
    const digitsOnly = payload.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      setAlert({ type: 'error', title: 'Invalid Phone', message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (payload.password.length < 6) {
      setAlert({ type: 'error', title: 'Weak Password', message: 'Use at least 6 characters for your password.' });
      return;
    }

    setLoading(true);
    const result = await register(payload);

    setLoading(false);

    if (result.success) {
      navigate('/login', {
        state: { message: 'Registration successful! You can sign in now.' }
      });
    } else {
      setAlert({ type: 'error', ...formatAuthError(result.error, 'signup') });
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
            Create new account
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Or{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              sign in to your existing account
            </Link>
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                <input
                  name="firstName"
                  type="text"
                  required
                  className="appearance-none rounded-xl relative block w-full pl-11 pr-4 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                />
              </div>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                <input
                  name="lastName"
                  type="text"
                  required
                  className="appearance-none rounded-xl relative block w-full pl-11 pr-4 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <input
                name="phone"
                type="tel"
                required
                className="appearance-none rounded-xl relative block w-full pl-11 pr-4 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>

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
                autoComplete="new-password"
                required
                minLength={6}
                className="appearance-none rounded-xl relative block w-full pl-11 pr-11 py-3 border border-border placeholder-muted-foreground text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm bg-input-background"
                placeholder="Password (min. 6 characters)"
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
              Register
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SignupPage;
