import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Calendar,
  MapPin,
  Package,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Download
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { toast } from 'sonner';

const getTrackingSteps = (status) => {
  const s = (status || 'PENDING').toUpperCase();

  if (s === 'REJECTED' || s === 'CANCELLED') {
    return [
      {
        title: 'Booking Request Submitted',
        description: 'Your request has been received.',
        state: 'completed',
      },
      {
        title: 'Admin Verification',
        description: s === 'REJECTED'
          ? 'This booking request was declined by the shop owner.'
          : 'This booking request was cancelled.',
        state: 'rejected',
      },
    ];
  }

  // Determine highest completed step index (0-based)
  // Step 0: Booking Request Submitted
  // Step 1: Admin Verification
  // Step 2: Booking Confirmed
  // Step 3: Item Ready / Dispatched
  // Step 4: Event Completed
  // Step 5: Return Completed
  let completedUpTo = 0;
  let inProgressIndex = 1;

  if (s === 'APPROVED' || s === 'CONFIRMED') {
    completedUpTo = 2;
    inProgressIndex = 3;
  } else if (s === 'DISPATCHED') {
    completedUpTo = 3;
    inProgressIndex = 4;
  } else if (s === 'EVENT_COMPLETED') {
    completedUpTo = 4;
    inProgressIndex = 5;
  } else if (s === 'RETURN_COMPLETED' || s === 'COMPLETED') {
    completedUpTo = 5;
    inProgressIndex = -1;
  }

  const baseSteps = [
    {
      title: 'Booking Request Submitted',
      description: 'Your request has been received.',
    },
    {
      title: 'Admin Verification',
      description: 'Shop owner is checking availability and will contact you.',
    },
    {
      title: 'Booking Confirmed',
      description: completedUpTo >= 2
        ? 'Your booking has been approved and confirmed.'
        : 'Your booking will be confirmed after admin approval.',
    },
    {
      title: 'Item Ready / Dispatched',
      description: 'Your rental items are being prepared.',
    },
    {
      title: 'Event Completed',
      description: 'Rental items will be collected after the event.',
    },
    {
      title: 'Return Completed',
      description: 'Rental process completed successfully.',
    },
  ];

  return baseSteps.map((step, idx) => {
    if (idx <= completedUpTo) return { ...step, state: 'completed' };
    if (idx === inProgressIndex) return { ...step, state: 'in_progress' };
    return { ...step, state: 'pending' };
  });
};

const getStatusBadge = (status) => {
  const s = (status || 'PENDING').toUpperCase();
  switch (s) {
    case 'PENDING':
      return { label: 'Pending', cls: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25' };
    case 'APPROVED':
    case 'CONFIRMED':
      return { label: 'Confirmed', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' };
    case 'DISPATCHED':
      return { label: 'Dispatched', cls: 'bg-blue-500/10 text-blue-400 border-blue-500/25' };
    case 'EVENT_COMPLETED':
      return { label: 'Event Completed', cls: 'bg-purple-500/10 text-purple-400 border-purple-500/25' };
    case 'RETURN_COMPLETED':
    case 'COMPLETED':
      return { label: 'Completed', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
    case 'REJECTED':
      return { label: 'Rejected', cls: 'bg-red-500/10 text-red-400 border-red-500/25' };
    case 'CANCELLED':
      return { label: 'Cancelled', cls: 'bg-slate-500/10 text-slate-400 border-slate-500/25' };
    default:
      return { label: s, cls: 'bg-slate-500/10 text-slate-400 border-slate-500/25' };
  }
};

const BookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const data = await api.getBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = (booking) => {
    const bookingCode = booking.bookingNumber || `EVT-${booking.id?.substring(0, 6).toUpperCase()}`;
    const eventDateStr = booking.eventDate
      ? new Date(booking.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : 'N/A';

    const itemsRows = (booking.items || [])
      .map((bi) => {
        const name = bi.item?.name || 'Rental Item';
        const qty = bi.quantity || 1;
        const price = bi.price ?? bi.item?.price ?? 0;
        const lineTotal = price * qty;
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${name}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${qty}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">₹${Number(price).toLocaleString()}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;">₹${Number(lineTotal).toLocaleString()}</td>
          </tr>`;
      })
      .join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice - ${bookingCode}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f59e0b; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 800; color: #0f172a; }
    .meta { text-align: right; font-size: 13px; color: #475569; }
    .section { margin-bottom: 20px; font-size: 14px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th { background: #f8fafc; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; }
    .total { margin-top: 20px; text-align: right; font-size: 18px; font-weight: 800; }
    .footer { margin-top: 40px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">EventDeco Inc.</div>
      <div style="font-size:12px;color:#64748b;">Event Decor &amp; Rental Services</div>
    </div>
    <div class="meta">
      <div><strong>Booking ID:</strong> ${bookingCode}</div>
      <div><strong>Status:</strong> ${getStatusBadge(booking.status).label}</div>
      <div><strong>Date:</strong> ${new Date(booking.createdAt || Date.now()).toLocaleDateString()}</div>
    </div>
  </div>

  <div class="section">
    <strong>Customer:</strong> ${booking.fullName || 'Customer'}<br/>
    <strong>Phone:</strong> ${booking.whatsAppNumber || 'N/A'}<br/>
    <strong>Event Date &amp; Time:</strong> ${eventDateStr}${booking.eventTime ? ` at ${booking.eventTime}` : ''}<br/>
    <strong>Event Location:</strong> ${booking.eventLocation || 'N/A'}
  </div>

  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Rate</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="total">Total Estimate: ₹${Number(booking.totalAmount || 0).toLocaleString()}</div>

  <div class="footer">
    Thank you for choosing EventDeco Inc. For support, call +1 (212) 555-0199 or email support@eventdeco.com.
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-${bookingCode}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Invoice ${bookingCode} downloaded!`);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="dark flex-1 flex flex-col bg-gradient-to-b from-[#090b16] via-[#0d1430] to-[#05060b] text-white pt-20 sm:pt-36 lg:pt-40 pb-16 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto animate-in fade-in duration-300">
        <SEO title="My Bookings" description="Track your rental bookings and download invoices." />

        <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">My Bookings</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">Track live progress of your rental requests</p>
          </div>
          {user?.role === 'ADMIN' && (
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
              Admin Mode - Showing All
            </span>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 text-red-400 border border-red-500/20 p-4 rounded-xl mb-8 flex items-center text-sm">
            <AlertCircle className="w-5 h-5 mr-2 shrink-0" />
            {error}
          </div>
        )}

        {bookings.length === 0 && !error ? (
          <div className="bg-[#0f1224] border border-white/10 p-10 sm:p-12 text-center rounded-3xl shadow-xl">
            <Calendar className="w-16 h-16 text-slate-500 mx-auto mb-4 opacity-50" />
            <h2 className="text-xl font-bold text-white mb-2">No bookings found</h2>
            <p className="text-slate-400 text-sm mb-6 max-w-xs mx-auto">
              You haven&apos;t made any booking requests yet. Browse the catalog to get started!
            </p>
            <Link
              to="/catalog"
              className="inline-block bg-amber-500 text-black px-6 py-2.5 rounded-full font-bold hover:bg-amber-400 transition-colors text-sm"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {bookings.map((booking) => {
              const badge = getStatusBadge(booking.status);
              const steps = getTrackingSteps(booking.status);
              const primaryItemName = booking.items?.[0]?.item?.name || 'Event Rental';
              const formattedEventDate = booking.eventDate
                ? new Date(booking.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                : 'Date TBD';

              return (
                <div
                  key={booking.id}
                  className="bg-[#0f1224] border border-white/10 p-5 sm:p-6 rounded-3xl flex flex-col lg:flex-row gap-6 hover:border-white/15 transition-all shadow-xl"
                >
                  {/* Left: Header + Event Info + 6-Step Tracking Timeline */}
                  <div className="flex-1 space-y-5 min-w-0">
                    {/* Card Header */}
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg sm:text-xl font-black text-white tracking-wide">
                          Booking #{booking.bookingNumber || booking.id.substring(0, 8)}
                        </h3>
                        <p className="text-xs sm:text-sm text-amber-400 font-semibold mt-1">
                          {primaryItemName} &middot; {formattedEventDate}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>

                    {/* Event Quick Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/5 text-xs sm:text-sm text-slate-300">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>Time: <strong className="text-white">{booking.eventTime || 'TBD'}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="truncate">Location: <strong className="text-white">{booking.eventLocation || 'TBD'}</strong></span>
                      </div>
                    </div>

                    {/* Vertical Booking Tracking Timeline */}
                    <div className="pt-4 border-t border-white/5">
                      <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-4">
                        Booking Tracking
                      </p>

                      <div className="space-y-4">
                        {steps.map((step, idx) => {
                          const isLast = idx === steps.length - 1;
                          const isCompleted = step.state === 'completed';
                          const isInProgress = step.state === 'in_progress';
                          const isRejected = step.state === 'rejected';

                          return (
                            <div key={step.title} className="relative flex gap-3.5">
                              {/* Vertical Connector Line */}
                              {!isLast && (
                                <span
                                  className={`absolute left-[13px] top-7 bottom-[-16px] w-0.5 ${
                                    isCompleted ? 'bg-emerald-500/40' : 'bg-white/10'
                                  }`}
                                />
                              )}

                              {/* Status Dot / Icon */}
                              <div className="relative z-10 shrink-0 mt-0.5">
                                {isCompleted ? (
                                  <div className="w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                                    <CheckCircle2 className="w-4 h-4" />
                                  </div>
                                ) : isInProgress ? (
                                  <div className="w-7 h-7 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-400 flex items-center justify-center animate-pulse">
                                    <Clock className="w-4 h-4" />
                                  </div>
                                ) : isRejected ? (
                                  <div className="w-7 h-7 rounded-full bg-red-500/15 border border-red-500/40 text-red-400 flex items-center justify-center">
                                    <XCircle className="w-4 h-4" />
                                  </div>
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-white/5 border border-white/15 text-slate-500 flex items-center justify-center text-[11px] font-bold">
                                    {idx + 1}
                                  </div>
                                )}
                              </div>

                              {/* Step Text */}
                              <div className="flex-1 min-w-0 pb-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p
                                    className={`text-sm font-bold leading-snug ${
                                      isCompleted
                                        ? 'text-emerald-400'
                                        : isInProgress
                                        ? 'text-amber-400'
                                        : isRejected
                                        ? 'text-red-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {step.title}
                                  </p>
                                  <span
                                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                      isCompleted
                                        ? 'bg-emerald-500/10 text-emerald-300'
                                        : isInProgress
                                        ? 'bg-amber-500/10 text-amber-300'
                                        : isRejected
                                        ? 'bg-red-500/10 text-red-300'
                                        : 'bg-white/5 text-slate-500'
                                    }`}
                                  >
                                    {isCompleted
                                      ? 'Completed'
                                      : isInProgress
                                      ? 'In Progress'
                                      : isRejected
                                      ? 'Declined'
                                      : 'Pending'}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                  {step.description}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right Sidebar: Items Summary & Invoice Download */}
                  <div className="lg:w-72 bg-white/[0.02] border border-white/10 p-4 rounded-2xl flex flex-col justify-between h-fit space-y-4">
                    <div>
                      <h4 className="font-extrabold text-xs text-white uppercase tracking-wider mb-3 flex items-center">
                        <Package className="w-3.5 h-3.5 mr-2 text-amber-400" /> Items List ({booking.items?.length || 0})
                      </h4>
                      <ul className="space-y-2">
                        {booking.items?.slice(0, 4).map((item, idx) => (
                          <li key={idx} className="text-xs text-slate-300 flex justify-between bg-white/[0.03] px-2.5 py-2 rounded-lg border border-white/5">
                            <span className="truncate pr-2 font-medium text-slate-200">{item.item?.name || 'Rental item'}</span>
                            <span className="font-bold text-white shrink-0">x{item.quantity}</span>
                          </li>
                        ))}
                        {booking.items?.length > 4 && (
                          <li className="text-[10px] text-amber-500 font-bold text-center pt-1">
                            +{booking.items.length - 4} more items
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-400 font-medium">Est. Price Total</span>
                        <span className="text-base font-black text-amber-400">
                          ₹{Number(booking.totalAmount || 0).toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(booking)}
                        className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md shadow-amber-500/10"
                      >
                        <Download className="w-4 h-4" /> Download Invoice
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingsPage;
