import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SEO } from '../components/SEO';
import { toast, Toaster } from 'sonner';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  User,
  FileText,
  PhoneCall,
  Clock,
  ShieldAlert,
  Copy,
  Check,
  Sparkles
} from 'lucide-react';

const parseDays = (pkgLabel) => {
  if (!pkgLabel) return 1;
  const match = String(pkgLabel).match(/(\d+)\s*day/i);
  return match ? Math.max(1, parseInt(match[1], 10)) : 1;
};

const parseCartNotes = (notes) => {
  if (!notes) return { time: '', location: '', extraNotes: '' };
  const timeMatch = notes.match(/Time:\s*([^|]+)/i);
  const locMatch = notes.match(/Location:\s*([^|]+)/i);
  const notesMatch = notes.match(/Notes:\s*(.+)/i);
  return {
    time: timeMatch ? timeMatch[1].trim() : '',
    location: locMatch ? locMatch[1].trim() : '',
    extraNotes: notesMatch ? notesMatch[1].trim() : (!timeMatch && !locMatch ? notes : ''),
  };
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const { register, handleSubmit, formState: { errors }, setValue } = useForm();
  const [loading, setLoading] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [copied, setCopied] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  const subtotal = cart.reduce((total, ci) => {
    const days = parseDays(ci.selectedPackage);
    return total + ((ci.price ?? ci.item.price) * ci.quantity * days);
  }, 0);
  const totalAmount = subtotal;

  // Auto-populate customer & event details from user profile + cart
  useEffect(() => {
    if (user) {
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      if (fullName) setValue('fullName', fullName);
      if (user.phone) setValue('whatsAppNumber', user.phone);
      if (user.email) setValue('email', user.email);
      if (user.address) setValue('eventLocation', user.address);
    }

    if (cart.length > 0) {
      const first = cart[0];
      if (first.eventDate) {
        const formatted = String(first.eventDate).split('T')[0];
        setValue('eventDate', formatted);
      }
      const parsed = parseCartNotes(first.notes);
      if (parsed.time) setValue('eventTime', parsed.time);
      if (parsed.location) setValue('eventLocation', parsed.location);
      if (parsed.extraNotes) setValue('additionalNotes', parsed.extraNotes);
    }
  }, [user, cart, setValue]);

  // Redirect to cart if empty and no booking was created
  useEffect(() => {
    if (cart.length === 0 && !createdBooking) {
      toast.error('Your cart is empty');
      navigate('/cart');
    }
  }, [cart, navigate, createdBooking]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const bookingPayload = {
        fullName: data.fullName.trim(),
        whatsAppNumber: data.whatsAppNumber.trim(),
        email: data.email.trim(),
        eventDate: data.eventDate,
        eventTime: data.eventTime,
        eventLocation: data.eventLocation.trim(),
        additionalNotes: data.additionalNotes?.trim() || '',
        items: cart.map(ci => ({ itemId: ci.item.id, quantity: ci.quantity }))
      };

      const bookingResponse = await api.createBooking(bookingPayload);

      // Update user profile on server if details changed
      const currentFullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
      const profileChanged =
        data.fullName.trim() !== currentFullName ||
        data.whatsAppNumber.trim() !== (user?.phone || '');

      if (profileChanged && user) {
        const nameParts = data.fullName.trim().split(/\s+/);
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';

        try {
          await api.updateCurrentUser({
            firstName,
            lastName,
            phone: data.whatsAppNumber.trim()
          });
        } catch (profileErr) {
          console.warn('Failed to update profile', profileErr);
        }
      }

      clearCart();

      setCreatedBooking({
        bookingNumber: bookingResponse.bookingNumber || 'EVT-PENDING',
        fullName: data.fullName.trim(),
        eventDate: data.eventDate,
        eventLocation: data.eventLocation.trim(),
      });

      toast.success('Booking request submitted successfully!');
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'An error occurred while submitting your booking request.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyId = () => {
    if (!createdBooking?.bookingNumber) return;
    navigator.clipboard?.writeText(createdBooking.bookingNumber);
    setCopied(true);
    toast.success('Booking ID copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (createdBooking) {
    return (
      <div className="dark flex-1 flex flex-col bg-gradient-to-b from-[#090b16] via-[#0d1430] to-[#05060b] text-white pt-20 sm:pt-32 lg:pt-36 pb-16 px-4 sm:px-6 lg:px-8 items-center justify-center overflow-x-hidden">
        <SEO title="Booking Request Submitted" description="Your rental booking request has been received." />
        <Toaster position="top-center" />

        <div className="max-w-xl w-full animate-in fade-in zoom-in-95 duration-300">
          <div className="relative bg-[#0f1224] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
            {/* Subtle Ambient Glow */}
            <div className="absolute -top-16 -left-16 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Success Header */}
            <div className="text-center relative z-10">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 flex items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping" />
                <CheckCircle2 className="relative w-9 h-9 sm:w-10 sm:h-10" />
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
                Booking Request Successfully Submitted!
              </h1>

              {/* Booking ID Badge */}
              <div className="mt-4 inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-4 py-2 rounded-full">
                <span className="text-sm sm:text-base font-mono font-black text-amber-400 tracking-wider">
                  #{createdBooking.bookingNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="text-amber-300 hover:text-white transition-colors cursor-pointer"
                  aria-label="Copy Booking ID"
                  title="Copy Booking ID"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <p className="text-slate-300 text-sm mt-3">
                Your booking request has been received.
              </p>
            </div>

            {/* What's Next Section */}
            <div className="mt-7 bg-white/[0.03] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 relative z-10">
              <h2 className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> What&apos;s Next?
              </h2>

              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Our shop owner will call you</p>
                    <p className="text-xs text-slate-400 mt-0.5">Within 2–3 hours to verify your booking.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Booking is not confirmed yet</p>
                    <p className="text-xs text-slate-400 mt-0.5">Your items will be reserved after availability confirmation.</p>
                  </div>
                </div>
              </div>

              {/* Status Footer Strip */}
              <div className="pt-3 border-t border-dashed border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 font-bold">
                  <Clock className="w-3.5 h-3.5 animate-pulse" /> Pending Admin Confirmation
                </span>
                <span className="text-slate-400 font-mono font-semibold">
                  Booking ID: <strong className="text-white">{createdBooking.bookingNumber}</strong>
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3 relative z-10">
              <button
                onClick={() => navigate('/bookings')}
                className="flex-1 flex items-center justify-center py-3.5 px-5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-full transition-all shadow-lg shadow-amber-500/20 active:scale-95 text-sm cursor-pointer"
              >
                Track Your Booking
                <ArrowRight className="w-4 h-4 ml-2" />
              </button>

              <button
                onClick={() => navigate('/catalog')}
                className="flex-1 flex items-center justify-center py-3.5 px-5 bg-white/5 hover:bg-white/10 text-white border border-white/15 font-bold rounded-full transition-all text-sm cursor-pointer"
              >
                Browse More Items
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dark flex-1 flex flex-col bg-gradient-to-b from-[#090b16] via-[#0d1430] to-[#05060b] text-white pt-20 sm:pt-32 lg:pt-36 pb-16 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="w-full max-w-6xl mx-auto animate-in fade-in duration-300">
        <SEO title="Customer Details & Confirm Booking" description="Enter your contact details and submit your booking request." />
        <Toaster position="top-center" />

        {/* Back to Cart */}
        <button
          onClick={() => navigate('/cart')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-400 transition-colors mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Cart
        </button>

        {/* Checkout Progress Stepper */}
        <div className="flex justify-center items-center space-x-2 sm:space-x-4 mb-6 sm:mb-8 text-xs sm:text-sm font-semibold text-slate-400">
          <span className="text-emerald-400">1. Cart</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-white border-b-2 border-amber-400 pb-1">2. Customer Details</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
          <span>3. Confirmation</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-white mb-6 sm:mb-8 tracking-tight">
          Enter Customer Details
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Checkout Form */}
          <div className="lg:col-span-7 bg-[#0f1224] border border-white/10 p-5 sm:p-8 rounded-3xl shadow-xl space-y-6">
            <div className="flex items-center space-x-2 pb-4 border-b border-white/5">
              <User className="w-5 h-5 text-amber-400" />
              <h2 className="text-base sm:text-lg font-bold text-white">Contact &amp; Delivery Details</h2>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  {...register('fullName', { required: 'Full Name is required' })}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                  placeholder="Enter your full name"
                />
                {errors.fullName && <p className="text-red-400 text-xs mt-1">{errors.fullName.message}</p>}
              </div>

              {/* Mobile Number & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Mobile Number <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="tel"
                    {...register('whatsAppNumber', {
                      required: 'Mobile number is required',
                      pattern: {
                        value: /^[0-9+()#&.\s-]{10,20}$/,
                        message: 'Please enter a valid 10-digit mobile number'
                      }
                    })}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                    placeholder="e.g. +91 9876543210"
                  />
                  {errors.whatsAppNumber && <p className="text-red-400 text-xs mt-1">{errors.whatsAppNumber.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email Address <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="email"
                    {...register('email', {
                      required: 'Email address is required',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Please enter a valid email address'
                      }
                    })}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                    placeholder="you@example.com"
                  />
                  {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
                </div>
              </div>

              {/* Complete Address / Event Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Complete Address / Event Location <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  {...register('eventLocation', {
                    required: 'Complete address is required',
                    minLength: { value: 6, message: 'Please enter a complete address' }
                  })}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                  placeholder="House/Venue, Street, Area, City"
                />
                {errors.eventLocation && <p className="text-red-400 text-xs mt-1">{errors.eventLocation.message}</p>}
              </div>

              {/* Date and Time Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Event Date <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    {...register('eventDate', {
                      required: 'Event Date is required',
                      validate: (v) => v >= todayStr || 'Event date cannot be in the past'
                    })}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                  />
                  {errors.eventDate && <p className="text-red-400 text-xs mt-1">{errors.eventDate.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Event / Delivery Time <span className="text-amber-400">*</span>
                  </label>
                  <input
                    type="time"
                    {...register('eventTime', { required: 'Event Time is required' })}
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm"
                  />
                  {errors.eventTime && <p className="text-red-400 text-xs mt-1">{errors.eventTime.message}</p>}
                </div>
              </div>

              {/* Special Requirements (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Special Requirements <span className="text-slate-500 font-normal normal-case">(Optional)</span>
                </label>
                <textarea
                  {...register('additionalNotes', {
                    maxLength: { value: 1000, message: 'Notes must not exceed 1000 characters' }
                  })}
                  rows="2"
                  maxLength={1000}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors text-sm resize-none"
                  placeholder="Any setup instructions or special requests..."
                ></textarea>
                {errors.additionalNotes && <p className="text-red-400 text-xs mt-1">{errors.additionalNotes.message}</p>}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center w-full py-3.5 px-6 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-full transition-all shadow-lg shadow-amber-500/20 active:scale-95 disabled:opacity-50 mt-4 cursor-pointer text-sm sm:text-base"
              >
                {loading ? 'Submitting Request...' : (
                  <>
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    Confirm Booking Request
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5 bg-[#0f1224] border border-white/10 p-5 sm:p-6 rounded-3xl shadow-xl h-fit">
            <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-white/5">
              <FileText className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold text-white">Booking Summary</h2>
            </div>

            {/* Cart Items List */}
            <div className="space-y-3 max-h-64 overflow-y-auto mb-5 pr-1">
              {cart.map((ci, idx) => {
                const days = parseDays(ci.selectedPackage);
                const unitPrice = ci.price ?? ci.item.price;
                return (
                  <div key={idx} className="flex justify-between items-center text-sm bg-white/[0.03] p-3 rounded-xl border border-white/5 gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white truncate">{ci.item.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        ₹{unitPrice.toLocaleString()} &times; {ci.quantity} &times; {days}d
                      </p>
                    </div>
                    <span className="font-bold text-white shrink-0">
                      ₹{(unitPrice * ci.quantity * days).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 text-sm text-slate-300 font-medium">
              <div className="flex justify-between border-b border-white/5 pb-3">
                <span>Items Subtotal</span>
                <span className="text-white">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-black text-lg text-white pt-1">
                <span>Total Estimated Amount</span>
                <span className="text-amber-400">₹{totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/5 space-y-2.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Our team will call you within 2–3 hours to confirm availability.</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Track live booking status anytime in My Bookings.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
