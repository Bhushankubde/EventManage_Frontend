import React from 'react';
import { useCart } from '../context/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import {
  Minus,
  Plus,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Pencil,
  FileText,
  Receipt
} from 'lucide-react';
import { SEO } from '../components/SEO';

// Parse "2 Days" -> 2
const parseDays = (pkgLabel) => {
  if (!pkgLabel) return 1;
  const match = String(pkgLabel).match(/(\d+)\s*day/i);
  return match ? Math.max(1, parseInt(match[1], 10)) : 1;
};

// Parse "Time: 18:30 | Location: Grand Palace | Notes: ..."
const parseBookingDetails = (notes) => {
  if (!notes) return { time: null, location: null, extraNotes: null, raw: null };
  const timeMatch = notes.match(/Time:\s*([^|]+)/i);
  const locMatch = notes.match(/Location:\s*([^|]+)/i);
  const notesMatch = notes.match(/Notes:\s*(.+)/i);
  if (timeMatch || locMatch || notesMatch) {
    return {
      time: timeMatch ? timeMatch[1].trim() : null,
      location: locMatch ? locMatch[1].trim() : null,
      extraNotes: notesMatch ? notesMatch[1].trim() : null,
      raw: null
    };
  }
  return { time: null, location: null, extraNotes: null, raw: notes };
};

const CartPage = () => {
  const { cart, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const subtotal = cart.reduce((total, ci) => {
    const days = parseDays(ci.selectedPackage);
    return total + ((ci.price ?? ci.item.price) * ci.quantity * days);
  }, 0);
  const total = subtotal;

  if (cart.length === 0) {
    return (
      <div className="dark flex-1 flex flex-col bg-gradient-to-b from-[#090b16] via-[#0d1430] to-[#05060b] text-white pt-20 sm:pt-36 lg:pt-40 pb-12 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
        <SEO title="My Booking Cart" description="Your event booking cart is currently empty." />
        <div className="w-full max-w-7xl mx-auto py-20 text-center animate-in fade-in duration-500">
          <div className="glass-panel p-10 sm:p-12 rounded-2xl inline-block max-w-lg w-full border border-white/10 bg-gradient-to-br from-[#0d122b]/60 to-[#05060b]/90 shadow-2xl">
            <ShoppingBag className="w-16 h-16 text-amber-500 mx-auto mb-6 animate-bounce" />
            <h2 className="text-2xl font-bold mb-2 text-white">My booking cart is empty</h2>
            <p className="text-slate-400 mb-8 text-sm leading-relaxed">
              Select an item and enter your event date, time, and location to add it to your booking cart.
            </p>
            <Link
              to="/catalog"
              className="bg-amber-500 text-black px-6 py-3 rounded-full font-bold text-sm hover:bg-amber-400 hover:shadow-lg hover:shadow-amber-500/20 transition-all inline-flex items-center gap-2 active:scale-95 cursor-pointer"
            >
              Browse Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleWhatsAppInquiryAll = () => {
    let message = `Hello EventDeco! I am interested in inquiring about the following items in my Booking Cart:\n\n`;

    cart.forEach((ci, idx) => {
      const formattedDate = ci.eventDate ? new Date(ci.eventDate).toLocaleDateString() : 'Not selected';
      const days = parseDays(ci.selectedPackage);
      const unitPrice = ci.price ?? ci.item.price;
      message += `*${idx + 1}. ${ci.item.name}*\n` +
        `- *Event Date:* ${formattedDate}\n` +
        `- *Duration:* ${days} Day${days > 1 ? 's' : ''}\n` +
        `- *Quantity:* ${ci.quantity}\n` +
        (ci.notes ? `- *Details:* ${ci.notes}\n` : '') +
        `- *Price:* ₹${(unitPrice * ci.quantity * days).toLocaleString()}\n\n`;
    });

    message += `*Estimated Subtotal:* ₹${subtotal.toLocaleString()}\n` +
      `Could you please confirm availability for these items on the requested dates?`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
  };

  return (
    <div className="dark flex-1 flex flex-col bg-gradient-to-b from-[#090b16] via-[#0d1430] to-[#05060b] text-white pt-20 sm:pt-36 lg:pt-40 pb-12 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto">
        <SEO title="My Booking Cart" description="Review items in your event booking cart before checkout." />

        {/* Header with Back & Clear buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8 pb-4 border-b border-white/10">
          <div>
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-400 transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <span className="h-8 w-1 bg-amber-400 rounded-full"></span>
              My Booking Cart
            </h1>
            <p className="text-xs text-slate-400 mt-1">Review your rental slip before confirming</p>
          </div>

          <button
            onClick={clearCart}
            className="text-xs text-red-400 hover:text-red-300 font-bold border border-red-500/20 hover:bg-red-500/10 px-4 py-2 rounded-full transition-all cursor-pointer"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Printout / Receipt-style Rental Summary Cards */}
          <div className="lg:col-span-8 space-y-5">
            {cart.map((cartItem, index) => {
              const { id: cartItemId, item, quantity, eventDate, selectedPackage, notes, price: itemPrice } = cartItem;
              const displayPrice = itemPrice ?? item.price;
              const daysCount = parseDays(selectedPackage);
              const lineTotal = displayPrice * quantity * daysCount;
              const parsed = parseBookingDetails(notes);

              return (
                <div
                  key={cartItemId}
                  style={{ animationDelay: `${index * 60}ms` }}
                  className="group relative rounded-2xl border border-white/10 bg-gradient-to-br from-[#0e142e]/90 via-[#090d1f]/95 to-[#05060b] shadow-2xl overflow-hidden transition-all duration-300 hover:border-amber-400/30 animate-in fade-in slide-in-from-bottom-3 duration-300"
                >
                  {/* Top Printout Strip */}
                  <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 bg-white/[0.03] border-b border-dashed border-white/10 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
                      <Receipt className="w-3.5 h-3.5" /> Rental Summary #{index + 1}
                    </span>
                    <button
                      onClick={() => navigate(`/items/${item.id}`)}
                      className="inline-flex items-center gap-1 font-semibold text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Edit Details
                    </button>
                  </div>

                  <div className="p-4 sm:p-6 space-y-5">
                    {/* Item Header */}
                    <div className="flex items-center gap-4">
                      <div
                        onClick={() => navigate(`/items/${item.id}`)}
                        className="w-20 h-20 sm:w-24 sm:h-24 bg-[#090b16] rounded-xl overflow-hidden shrink-0 border border-white/10 cursor-pointer"
                      >
                        <img
                          src={item.imageUrl || 'https://images.unsplash.com/photo-1508215885820-4585e5610d32?w=300&q=80'}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3
                          onClick={() => navigate(`/items/${item.id}`)}
                          className="font-extrabold text-base sm:text-lg text-white group-hover:text-amber-400 transition-colors leading-snug cursor-pointer truncate"
                        >
                          {item.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                          Rate: <strong className="text-white">₹{displayPrice.toLocaleString()}</strong> / day
                        </p>
                        <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/20">
                          {daysCount} {daysCount === 1 ? 'Day' : 'Days'} Rental
                        </span>
                      </div>
                    </div>

                    {/* Dashed Receipt Divider */}
                    <div className="border-t border-dashed border-white/10" />

                    {/* Printout Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div className="flex items-center gap-3 bg-white/[0.03] px-3.5 py-2.5 rounded-xl border border-white/5">
                        <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Event Date</span>
                          <span className="text-white font-bold">
                            {eventDate ? new Date(eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 bg-white/[0.03] px-3.5 py-2.5 rounded-xl border border-white/5">
                        <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Event Time</span>
                          <span className="text-white font-bold">
                            {parsed.time || 'Not set'}
                          </span>
                        </div>
                      </div>

                      {parsed.location && (
                        <div className="flex items-center gap-3 bg-white/[0.03] px-3.5 py-2.5 rounded-xl border border-white/5 sm:col-span-2">
                          <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Event Location</span>
                            <span className="text-white font-bold break-words">{parsed.location}</span>
                          </div>
                        </div>
                      )}

                      {(parsed.extraNotes || parsed.raw) && (
                        <div className="flex items-start gap-3 bg-white/[0.03] px-3.5 py-2.5 rounded-xl border border-white/5 sm:col-span-2">
                          <FileText className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Special Requirements</span>
                            <span className="text-slate-200">{parsed.extraNotes || parsed.raw}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Dashed Receipt Divider */}
                    <div className="border-t border-dashed border-white/10" />

                    {/* Bottom Controls & Line Total */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center bg-slate-900/70 rounded-xl border border-white/10 px-1 py-1">
                        <button
                          onClick={() => updateQuantity(cartItemId, quantity - 1)}
                          disabled={quantity <= 1}
                          className="p-2 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-extrabold text-sm text-white">{quantity}</span>
                        <button
                          onClick={() => updateQuantity(cartItemId, quantity + 1)}
                          disabled={item.stock && item.stock <= quantity}
                          className="p-2 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">
                            {quantity} &times; {daysCount}d Total
                          </span>
                          <span className="font-extrabold text-lg text-amber-400">₹{lineTotal.toLocaleString()}</span>
                        </div>

                        <button
                          onClick={() => removeFromCart(cartItemId)}
                          className="p-2.5 text-red-400/70 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                          title="Remove Item"
                          aria-label="Remove Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Order Summary Card */}
          <div className="lg:col-span-4 flex-shrink-0">
            <div className="glass-panel p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-[#0d122b]/50 to-[#05060b]/95 shadow-2xl space-y-6 sticky top-28">
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Order Summary
              </h2>

              <div className="space-y-4 border-b border-white/5 pb-5 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Items Subtotal</span>
                  <span className="text-white font-bold">₹{subtotal.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-between font-black text-xl text-white">
                <span>Total Estimate</span>
                <span className="text-amber-400">₹{total.toLocaleString()}</span>
              </div>

              <div className="space-y-3 pt-2">
                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full py-3.5 px-4 border border-transparent text-sm font-bold rounded-full text-black bg-amber-400 hover:bg-amber-300 transition-all hover:shadow-lg hover:shadow-amber-500/15 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                >
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[10px] text-slate-500 text-center leading-normal">
                Availability and final pricing will be verified by EventDeco coordinators during booking validation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
