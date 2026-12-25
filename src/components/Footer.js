import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowUp,
  ChevronRight,
  X
} from 'lucide-react';

export const Footer = () => {
  const navigate = useNavigate();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);

  const handleSecretAdminTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      navigate('/admin/login');
      return;
    }

    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 2000);
  };

  // Scroll listener to toggle "Back to Top" visibility
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <footer className="relative bg-gradient-to-b from-[#0b0f19] to-[#04050a] text-slate-300 border-t border-white/10 mt-auto pt-6 sm:pt-8 pb-5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-6">

          {/* Column 1: Brand details */}
          <div className="space-y-2.5 sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-block transition-transform hover:scale-105 duration-300" onClick={scrollToTop}>
              <img
                src="/images/logo.png"
                alt="EventDeco Logo"
                className="h-10 sm:h-12 w-auto object-contain brightness-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]"
              />
            </Link>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              Premium event decor, DJ setups, and event supplies rented with reliability.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-3 relative pl-2.5">
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-full"></span>
              Quick Links
            </h3>
            <ul className="space-y-1.5">
              {[
                { label: 'Explore Catalog', path: '/catalog' },
                { label: 'Current Cart', path: '/cart' },
                { label: 'My Bookings', path: '/bookings' }
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    onClick={scrollToTop}
                    className="group flex items-center text-xs sm:text-sm text-slate-300 hover:text-amber-400 focus:outline-none focus-visible:text-amber-400 rounded-sm transition-all duration-200"
                  >
                    <ChevronRight className="w-3.5 h-3.5 opacity-70 sm:opacity-0 group-hover:opacity-100 sm:-ml-4 group-hover:ml-0 mr-1.5 transition-all duration-300 text-amber-400" />
                    <span className="transition-transform group-hover:translate-x-1 duration-200">
                      {link.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact & Info */}
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-3 relative pl-2.5">
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-full"></span>
              Contact Info
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>123 Event Street, New York, NY 10001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <a href="tel:+12125550199" className="hover:text-amber-400 focus:outline-none focus-visible:text-amber-400 focus-visible:underline transition-colors">
                  +1 (212) 555-0199
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <a href="mailto:support@eventdeco.com" className="hover:text-amber-400 focus:outline-none focus-visible:text-amber-400 focus-visible:underline transition-colors break-all">
                  support@eventdeco.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Mon-Sat: 9AM - 7PM | Sun: 10AM - 5PM</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Divider */}
        <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">

          {/* Copyright (5-tap opens Admin Login on mobile app) */}
          <div
            onClick={handleSecretAdminTap}
            className="text-xs sm:text-sm text-slate-400 text-center sm:text-left select-none cursor-default"
          >
            &copy; {new Date().getFullYear()} EventDeco Inc. All rights reserved.
          </div>

          {/* Policy Links */}
          <div className="flex items-center gap-6 text-xs sm:text-sm">
            <button
              onClick={() => setShowPrivacy(true)}
              className="text-slate-400 hover:text-amber-400 focus:outline-none focus-visible:text-amber-400 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => setShowTerms(true)}
              className="text-slate-400 hover:text-amber-400 focus:outline-none focus-visible:text-amber-400 transition-colors cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
          </div>

        </div>
      </div>

      {/* Floating Back to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 p-3 bg-amber-500 text-black rounded-full shadow-2xl transition-all duration-300 hover:bg-amber-400 hover:scale-110 active:scale-95 animate-in fade-in slide-in-from-bottom-5 cursor-pointer border border-amber-600/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0f19]"
          aria-label="Back to Top"
        >
          <ArrowUp className="w-5 h-5 font-bold" />
        </button>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#0d122b] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-white/10 bg-[#070914]/80">
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
                Privacy Policy
              </h2>
              <button
                onClick={() => setShowPrivacy(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
                aria-label="Close Privacy Policy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm text-slate-300 leading-relaxed scrollbar-hide">
              <p>Last updated: July 2026</p>
              <h3 className="text-white font-semibold mt-2">1. Information We Collect</h3>
              <p>We collect information you provide directly, such as when you create an account, make booking requests, or contact customer service. This includes name, email address, phone number, and rental booking choices.</p>

              <h3 className="text-white font-semibold mt-2">2. How We Use Your Information</h3>
              <p>We use your details to process orders, verify checkout security, improve catalog recommendations, and handle logistics for dropoff/pickup. We do not sell your personal data to third parties.</p>

              <h3 className="text-white font-semibold mt-2">3. Payment Security</h3>
              <p>All online transaction payments are handled via secure, industry-leading processors (such as Stripe). We do not store credit or debit card data on our internal servers.</p>

              <h3 className="text-white font-semibold mt-2">4. Cookies</h3>
              <p>We utilize essential functional cookies to persist your active cart state and keep you securely logged in as you browse our rental catalog.</p>
            </div>
            <div className="p-4 border-t border-white/10 bg-[#070914]/50 flex justify-end">
              <button
                onClick={() => setShowPrivacy(false)}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-all cursor-pointer text-sm"
              >
                Got It, Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms & Conditions Modal */}
      {showTerms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#0d122b] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-white/10 bg-[#070914]/80">
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
                Terms &amp; Conditions
              </h2>
              <button
                onClick={() => setShowTerms(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
                aria-label="Close Terms and Conditions"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm text-slate-300 leading-relaxed scrollbar-hide">
              <p>Last updated: July 2026</p>
              <h3 className="text-white font-semibold mt-2">1. Booking and Reservations</h3>
              <p>By placing a rental order, you authorize EventDeco Inc. to block inventory items for the scheduled date. Booking requests are pending confirmation until payment terms are fully satisfied.</p>

              <h3 className="text-white font-semibold mt-2">2. Security Deposit &amp; Damage</h3>
              <p>Clients are fully liable for decorations, seating, or audio equipment while on rental. Damage, breakage, or loss of items will incur charges up to the full replacement cost of the items.</p>

              <h3 className="text-white font-semibold mt-2">3. Rental Duration &amp; Late Returns</h3>
              <p>Standard rentals are calculated on a daily rate. Late returns will be subject to automatic extensions and additional billing matching our standard rate structure.</p>

              <h3 className="text-white font-semibold mt-2">4. Cancellation &amp; Refund Policy</h3>
              <p>Cancellations made more than 7 days prior to the event are eligible for a full refund. Cancellations made within 7 days are subject to a 50% reservation hold fee.</p>
            </div>
            <div className="p-4 border-t border-white/10 bg-[#070914]/50 flex justify-end">
              <button
                onClick={() => setShowTerms(false)}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-all cursor-pointer text-sm"
              >
                Accept &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}

    </footer>
  );
};
