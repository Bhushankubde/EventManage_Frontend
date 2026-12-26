import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SEO } from '../components/SEO';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { InventoryManager } from '../components/admin/InventoryManager';
import { CategoryManager } from '../components/admin/CategoryManager';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SafeImage } from '../components/SafeImage';
import {
  Users,
  DollarSign,
  TrendingUp,
  Calendar,
  Box,
  Tag,
  LayoutDashboard,
  ShoppingBag,
  Bell,
  Menu,
  X,
  RefreshCw,
  AlertTriangle,
  Eye,
  Phone,
  MessageCircle,
  Search,
  LogOut,
  Trash2,
  CheckCheck,
  Clock,
  CheckCircle2,
  Wallet,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending Confirmation' },
  { value: 'CONFIRMED', label: 'Booking Confirmed' },
  { value: 'DISPATCHED', label: 'Item Ready / Dispatched' },
  { value: 'EVENT_COMPLETED', label: 'Event Completed' },
  { value: 'RETURN_COMPLETED', label: 'Return Completed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const TRACKING_STAGES = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'EVENT_COMPLETED', label: 'Event Completed' },
  { value: 'RETURN_COMPLETED', label: 'Return Completed' },
];

const getBookingBadge = (status) => {
  const s = (status || 'PENDING').toUpperCase();
  switch (s) {
    case 'PENDING':
      return { label: 'Pending', cls: 'bg-red-500/15 text-red-400 border-red-500/35' };
    case 'APPROVED':
    case 'CONFIRMED':
      return { label: 'Confirmed', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
    case 'DISPATCHED':
      return { label: 'Dispatched', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30' };
    case 'EVENT_COMPLETED':
      return { label: 'Event Completed', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' };
    case 'RETURN_COMPLETED':
    case 'COMPLETED':
      return { label: 'Return Completed', cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30' };
    case 'REJECTED':
      return { label: 'Rejected', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
    case 'CANCELLED':
      return { label: 'Cancelled', cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' };
    default:
      return { label: s, cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' };
  }
};

const getPaymentSummary = (booking) => {
  const total = Number(booking.totalAmount || 0);
  const paid = Number(booking.paidAmount || 0);
  const due = Math.max(0, total - paid);
  if (total > 0 && paid >= total) {
    return { label: 'Fully Paid', cls: 'text-emerald-400', total, paid, due: 0 };
  }
  if (paid > 0) {
    return { label: `Paid ₹${paid.toLocaleString()} · Due ₹${due.toLocaleString()}`, cls: 'text-amber-400', total, paid, due };
  }
  return { label: `Unpaid · Due ₹${due.toLocaleString()}`, cls: 'text-slate-400', total, paid: 0, due };
};

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Collections
  const [usersList, setUsersList] = useState([]);
  const [bookingsList, setBookingsList] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);

  // Booking Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilter, setBookingFilter] = useState('ALL');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  // Payment Tracking State inside Modal
  const [paymentPaidInput, setPaymentPaidInput] = useState('');
  const [paymentNotesInput, setPaymentNotesInput] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  const openBookingModal = (b) => {
    setSelectedBooking(b);
    setPaymentPaidInput(b.paidAmount ?? '');
    setPaymentNotesInput(b.paymentNotes || '');
    setIsBookingModalOpen(true);
  };

  const handleSavePayment = async () => {
    if (!selectedBooking) return;
    setSavingPayment(true);
    try {
      const paidVal = paymentPaidInput === '' ? 0 : parseFloat(paymentPaidInput);
      const updated = await api.updateBookingPayment(selectedBooking.id, {
        paidAmount: isNaN(paidVal) ? 0 : paidVal,
        paymentNotes: paymentNotesInput.trim(),
      });
      toast.success('Payment details saved!');
      setSelectedBooking((prev) => ({
        ...prev,
        paidAmount: updated?.paidAmount ?? paidVal,
        paymentNotes: updated?.paymentNotes ?? paymentNotesInput.trim(),
      }));
      setBookingsList((prev) =>
        prev.map((b) =>
          b.id === selectedBooking.id
            ? {
                ...b,
                paidAmount: updated?.paidAmount ?? paidVal,
                paymentNotes: updated?.paymentNotes ?? paymentNotesInput.trim(),
              }
            : b
        )
      );
    } catch (err) {
      toast.error(err.message || 'Failed to save payment details.');
    } finally {
      setSavingPayment(false);
    }
  };

  // Bell Dropdown
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);

  // Delete Customer Confirmation
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  // Initial notifications + listen to single global WebSocket event
  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const notifs = await api.getNotifications();
        setNotificationsList(Array.isArray(notifs) ? notifs : []);
      } catch (err) {
        console.error('Failed to load notifications', err);
      }
    };
    loadNotifications();

    const handleAdminNotification = (e) => {
      const data = e.detail;
      if (!data?.message) return;
      if (data.targetRole === 'USER' && data.recipientEmail) return;

      setNotificationsList((prev) => {
        if (data.id && prev.some((n) => n.id === data.id)) return prev;
        return [data, ...prev];
      });
      toast.success(data.message, {
        description: 'New Admin Alert',
        duration: 5000,
      });
    };

    window.addEventListener('new-notification', handleAdminNotification);
    return () => window.removeEventListener('new-notification', handleAdminNotification);
  }, []);

  const fetchTabData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (activeTab === 'overview') {
        const [statsData, bookingsData] = await Promise.all([
          api.getDashboardStats().catch(() => null),
          api.getBookings().catch(() => []),
        ]);
        setStats(statsData);
        setBookingsList(Array.isArray(bookingsData) ? bookingsData : []);
      } else if (activeTab === 'bookings') {
        const bookings = await api.getBookings();
        setBookingsList(Array.isArray(bookings) ? bookings : []);
      } else if (activeTab === 'users') {
        const users = await api.getAdminUsers();
        setUsersList(Array.isArray(users) ? users : []);
      } else if (activeTab === 'notifications') {
        const notifs = await api.getNotifications();
        setNotificationsList(Array.isArray(notifs) ? notifs : []);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  // Actions
  const handleBookingStatusChange = async (bookingId, status) => {
    try {
      await api.updateBookingStatus(bookingId, status);
      toast.success(`Booking status updated to ${getBookingBadge(status).label}`);
      setBookingsList((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking((prev) => ({ ...prev, status }));
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update booking status.');
    }
  };

  const handleUserRoleChange = async (userId, role) => {
    try {
      await api.updateUserRole(userId, role);
      toast.success(`User role updated to ${role}`);
      const users = await api.getAdminUsers();
      setUsersList(Array.isArray(users) ? users : []);
    } catch (err) {
      toast.error(err.message || 'Failed to update user role.');
    }
  };

  const confirmUserDelete = async () => {
    if (!deleteUserTarget) return;
    setDeletingUser(true);
    try {
      await api.deleteUser(deleteUserTarget.id);
      toast.success('Customer deleted.');
      setUsersList((prev) => prev.filter((u) => u.id !== deleteUserTarget.id));
      setDeleteUserTarget(null);
    } catch (err) {
      toast.error(err.message || 'Failed to delete user.');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead();
      toast.success('All alerts marked as read.');
      setNotificationsList((prev) => prev.map((n) => ({ ...n, readStatus: true })));
    } catch (err) {
      toast.error(err.message || 'Failed to update alerts.');
    }
  };

  const handleClearAllAlerts = async () => {
    try {
      await api.clearAdminNotifications();
      setNotificationsList([]);
      setShowNotificationDropdown(false);
      toast.success('All alerts cleared permanently.');
    } catch (err) {
      toast.error(err.message || 'Failed to clear alerts.');
    }
  };

  const handleMarkSingleRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotificationsList((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readStatus: true } : n))
      );
    } catch (err) {
      toast.error(err.message || 'Failed to update alert.');
    }
  };

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    return bookingsList.filter((b) => {
      if (bookingFilter !== 'ALL') {
        const s = (b.status || '').toUpperCase();
        if (bookingFilter === 'CONFIRMED') {
          if (s !== 'CONFIRMED' && s !== 'APPROVED') return false;
        } else if (s !== bookingFilter) {
          return false;
        }
      }
      const q = bookingSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        (b.bookingNumber || '').toLowerCase().includes(q) ||
        (b.fullName || '').toLowerCase().includes(q) ||
        (b.whatsAppNumber || '').toLowerCase().includes(q) ||
        (b.eventLocation || '').toLowerCase().includes(q)
      );
    });
  }, [bookingsList, bookingFilter, bookingSearch]);

  const unreadAlertsCount = notificationsList.filter((n) => !n.readStatus).length;
  const pendingBookingsCount = bookingsList.filter((b) => (b.status || '').toUpperCase() === 'PENDING').length;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: Calendar, badge: pendingBookingsCount },
    { id: 'walkin', label: 'Walk-in Customers', icon: ShoppingBag, href: '/offline-sales' },
    { id: 'products', label: 'Items / Inventory', icon: Box },
    { id: 'categories', label: 'Categories', icon: Tag },
    { id: 'users', label: 'Customers', icon: Users },
    { id: 'notifications', label: 'Alerts', icon: Bell, badge: unreadAlertsCount },
  ];

  const activeTitle = navItems.find((n) => n.id === activeTab)?.label || 'Admin Panel';

  // Helper: clean phone link
  const cleanPhone = (raw) => (raw || '').replace(/\+/g, '').replace(/[-\s]/g, '').trim();

  // ==========================================
  // VIEWS
  // ==========================================
  const renderOverview = () => {
    const displayStats = stats || {
      totalRevenue: 0,
      totalBookings: bookingsList.length,
      activeItems: 0,
      newCustomers: 0,
    };
    const recentBookings = bookingsList.slice(0, 5);

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <div className="bg-[#0f1224] border border-white/10 p-4 sm:p-5 rounded-2xl flex items-center gap-3.5 shadow-lg">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shrink-0">
              <DollarSign className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-semibold uppercase tracking-wider truncate">Revenue</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white mt-0.5 truncate">
                ₹{Number(displayStats.totalRevenue || 0).toLocaleString()}
              </h3>
            </div>
          </div>

          <div className="bg-[#0f1224] border border-white/10 p-4 sm:p-5 rounded-2xl flex items-center gap-3.5 shadow-lg">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-semibold uppercase tracking-wider truncate">Bookings</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white mt-0.5">{displayStats.totalBookings}</h3>
            </div>
          </div>

          <div className="bg-[#0f1224] border border-white/10 p-4 sm:p-5 rounded-2xl flex items-center gap-3.5 shadow-lg">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shrink-0">
              <Box className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-semibold uppercase tracking-wider truncate">Items</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white mt-0.5">{displayStats.activeItems}</h3>
            </div>
          </div>

          <div className="bg-[#0f1224] border border-white/10 p-4 sm:p-5 rounded-2xl flex items-center gap-3.5 shadow-lg">
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 shrink-0">
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-400 font-semibold uppercase tracking-wider truncate">Customers</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white mt-0.5">{displayStats.newCustomers}</h3>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link
            to="/offline-sales"
            className="flex items-center gap-3.5 p-4 bg-gradient-to-br from-amber-500/15 to-[#0f1224] border border-amber-500/30 rounded-2xl hover:border-amber-400 transition-all group"
          >
            <div className="w-10 h-10 bg-amber-500 text-black rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-white">Walk-in Customer</p>
              <p className="text-[11px] text-amber-200/70 truncate">POS billing &amp; returns</p>
            </div>
          </Link>

          <button
            onClick={() => setActiveTab('bookings')}
            className="flex items-center gap-3.5 p-4 bg-[#0f1224] border border-white/10 rounded-2xl hover:border-emerald-400/40 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-white">
                Manage Bookings {pendingBookingsCount > 0 && <span className="text-amber-400">({pendingBookingsCount})</span>}
              </p>
              <p className="text-[11px] text-slate-400 truncate">Approve &amp; update status</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className="flex items-center gap-3.5 p-4 bg-[#0f1224] border border-white/10 rounded-2xl hover:border-indigo-400/40 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Box className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-white">Items / Inventory</p>
              <p className="text-[11px] text-slate-400 truncate">Add or edit rental stock</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className="flex items-center gap-3.5 p-4 bg-[#0f1224] border border-white/10 rounded-2xl hover:border-purple-400/40 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 bg-purple-500/15 text-purple-400 border border-purple-500/25 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Tag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-white">Categories</p>
              <p className="text-[11px] text-slate-400 truncate">Organize catalog groups</p>
            </div>
          </button>
        </div>

        {/* Recent Bookings Preview */}
        <div className="bg-[#0f1224] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Recent Booking Requests</h3>
              <p className="text-xs text-slate-400 mt-0.5">Latest customer orders needing attention</p>
            </div>
            <button
              onClick={() => setActiveTab('bookings')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              View All
            </button>
          </div>

          {recentBookings.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No bookings yet.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {recentBookings.map((b) => {
                const badge = getBookingBadge(b.status);
                return (
                  <div key={b.id} className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-amber-400">
                          {b.bookingNumber || `#${b.id.substring(0, 8)}`}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1 truncate">
                        {b.fullName || 'Guest'} &middot; {b.eventDate ? new Date(b.eventDate).toLocaleDateString() : 'TBD'} &middot; ₹{Number(b.totalAmount || 0).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {b.status === 'PENDING' && (
                        <button
                          onClick={() => handleBookingStatusChange(b.id, 'CONFIRMED')}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-lg cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      <button
                        onClick={() => openBookingModal(b)}
                        className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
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

  const renderBookings = () => {
    const filterPills = [
      { key: 'ALL', label: 'All' },
      { key: 'PENDING', label: 'Pending' },
      { key: 'CONFIRMED', label: 'Confirmed' },
      { key: 'DISPATCHED', label: 'Dispatched' },
      { key: 'EVENT_COMPLETED', label: 'Event Done' },
      { key: 'RETURN_COMPLETED', label: 'Completed' },
      { key: 'REJECTED', label: 'Rejected' },
    ];

    return (
      <div className="space-y-4 animate-in fade-in duration-300">
        {/* Search & Filter Bar */}
        <div className="bg-[#0f1224] border border-white/10 p-4 rounded-2xl space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              placeholder="Search by booking ID, customer name, phone, or location..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#070914] border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {filterPills.map((pill) => (
              <button
                key={pill.key}
                onClick={() => setBookingFilter(pill.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  bookingFilter === pill.key
                    ? 'bg-amber-500 text-black border-amber-500'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {filteredBookings.map((b) => {
            const badge = getBookingBadge(b.status);
            const phone = b.whatsAppNumber || b.user?.phone;
            return (
              <div key={b.id} className="bg-[#0f1224] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-amber-400 text-sm">{b.bookingNumber || `#${b.id.substring(0, 8)}`}</p>
                    <p className="font-bold text-white text-base mt-0.5">{b.fullName || 'Guest'}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-1">
                  <p><Clock className="inline w-3.5 h-3.5 text-amber-400 mr-1" /> {b.eventDate ? new Date(b.eventDate).toLocaleDateString() : 'TBD'} {b.eventTime ? `@ ${b.eventTime}` : ''}</p>
                  <p className="truncate text-slate-400">{b.eventLocation}</p>
                  <p className="font-bold text-white pt-1">Total: <span className="text-amber-400">₹{Number(b.totalAmount || 0).toLocaleString()}</span></p>
                  <p className={`text-[11px] font-semibold ${getPaymentSummary(b).cls}`}>{getPaymentSummary(b).label}</p>
                </div>

                <div className="pt-2 border-t border-white/5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openBookingModal(b)}
                      className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View &amp; Manage
                    </button>
                    {phone && (
                      <>
                        <a
                          href={`tel:${phone}`}
                          className="p-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 rounded-xl"
                          title="Call Customer"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                        <a
                          href={`https://wa.me/${cleanPhone(phone)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/25 rounded-xl"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filteredBookings.length === 0 && (
            <div className="bg-[#0f1224] border border-white/10 rounded-2xl p-8 text-center text-sm text-slate-400">
              No matching bookings found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-[#0f1224] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-white/5">
                  <th className="p-4">Booking ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Event Details</th>
                  <th className="p-4">Amount &amp; Payment</th>
                  <th className="p-4">Active Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {filteredBookings.map((b) => {
                  const phone = b.whatsAppNumber || b.user?.phone;
                  const badge = getBookingBadge(b.status);
                  const pay = getPaymentSummary(b);
                  return (
                    <tr key={b.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4 font-bold text-amber-400 whitespace-nowrap">
                        {b.bookingNumber || `#${b.id.substring(0, 8)}`}
                      </td>
                      <td className="p-4 text-xs">
                        <p className="font-semibold text-white text-sm">
                          {b.fullName || `${b.user?.firstName || 'Guest'} ${b.user?.lastName || ''}`.trim()}
                        </p>
                        <p className="text-slate-400 mt-0.5">{phone || 'N/A'}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-white font-medium whitespace-nowrap">
                          {b.eventDate ? new Date(b.eventDate).toLocaleDateString() : 'TBD'} {b.eventTime ? `@ ${b.eventTime}` : ''}
                        </p>
                        <p className="text-xs text-slate-400 truncate max-w-[220px]">{b.eventLocation}</p>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <p className="font-bold text-white">₹{pay.total.toLocaleString()}</p>
                        <p className={`text-[11px] font-semibold mt-0.5 ${pay.cls}`}>{pay.label}</p>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${badge.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full bg-current ${(b.status || '').toUpperCase() === 'PENDING' ? 'animate-pulse' : ''}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => openBookingModal(b)}
                          className="p-2 bg-amber-500/15 hover:bg-amber-500 hover:text-black text-amber-400 rounded-lg border border-amber-500/30 inline-flex items-center transition-colors cursor-pointer"
                          title="View Details & Update Status"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {phone && (
                          <>
                            <a
                              href={`tel:${phone}`}
                              className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 inline-flex items-center"
                              title="Call Customer"
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                            <a
                              href={`https://wa.me/${cleanPhone(phone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 inline-flex items-center"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-400">
                      No matching bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderUsers = () => (
    <div className="bg-[#0f1224] border border-white/10 rounded-2xl overflow-hidden shadow-xl animate-in fade-in duration-300">
      <div className="p-4 sm:p-5 border-b border-white/5">
        <h3 className="text-base sm:text-lg font-bold text-white">Registered Customers</h3>
        <p className="text-xs text-slate-400 mt-0.5">{usersList.length} total accounts</p>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-white/5">
        {usersList.map((u) => (
          <div key={u.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-white truncate">{u.firstName} {u.lastName}</p>
                <p className="text-xs text-slate-400 truncate">{u.email}</p>
                <p className="text-xs text-slate-400">{u.phone || 'No phone'}</p>
              </div>
              {u.email !== user?.email && (
                <button
                  onClick={() => setDeleteUserTarget(u)}
                  className="p-2 text-red-400 bg-red-500/10 rounded-lg cursor-pointer shrink-0"
                  title="Delete User"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <select
              value={u.role}
              onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
              disabled={u.email === user?.email}
              className="bg-[#070914] border border-white/10 text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-amber-400 disabled:opacity-50"
            >
              <option value="CUSTOMER">Customer</option>
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-white/5">
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Role</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm">
            {usersList.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="p-4 font-bold text-white">{u.firstName} {u.lastName}</td>
                <td className="p-4 text-slate-300">{u.email}</td>
                <td className="p-4 text-slate-400">{u.phone || 'N/A'}</td>
                <td className="p-4">
                  <select
                    value={u.role}
                    onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                    disabled={u.email === user?.email}
                    className="bg-[#070914] border border-white/10 text-white rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-amber-400 disabled:opacity-50"
                  >
                    <option value="CUSTOMER">Customer</option>
                    <option value="STAFF">Staff</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </td>
                <td className="p-4 text-right">
                  {u.email !== user?.email && (
                    <button
                      onClick={() => setDeleteUserTarget(u)}
                      className="p-2 text-red-400 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
                      title="Delete User"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="bg-[#0f1224] border border-white/10 rounded-2xl overflow-hidden shadow-xl animate-in fade-in duration-300">
      <div className="p-4 sm:p-5 border-b border-white/5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white">Booking &amp; System Alerts</h3>
          <p className="text-xs text-slate-400 mt-0.5">{unreadAlertsCount} unread notifications</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadAlertsCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
          {notificationsList.length > 0 && (
            <button
              onClick={handleClearAllAlerts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold text-xs rounded-xl cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Clear All
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-white/5">
        {notificationsList.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">No alerts yet.</p>
        ) : (
          notificationsList.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.readStatus && handleMarkSingleRead(n.id)}
              className={`p-4 sm:px-5 flex items-start justify-between gap-3 transition-colors ${
                n.readStatus ? 'opacity-65' : 'bg-amber-500/[0.04] cursor-pointer hover:bg-amber-500/[0.08]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white font-medium leading-snug">{n.message}</p>
                <span className="text-[11px] text-slate-500 block mt-1">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Just now'}
                </span>
              </div>
              {!n.readStatus && (
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderActiveView = () => {
    if (activeTab === 'overview') return renderOverview();
    if (activeTab === 'bookings') return renderBookings();
    if (activeTab === 'products') return <InventoryManager />;
    if (activeTab === 'categories') return <CategoryManager />;
    if (activeTab === 'users') return renderUsers();
    if (activeTab === 'notifications') return renderNotifications();
    return null;
  };

  return (
    <div className="min-h-screen w-full flex bg-[#070914] text-white overflow-x-hidden">
      <SEO title="Admin Panel - Shree Mangalam Event" description="Manage bookings, walk-in customers, items, and categories." />

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Clean Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[270px] max-w-[85vw] sm:w-72 bg-[#090b16] border-r border-white/10 flex flex-col justify-between transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } lg:static lg:shrink-0 transition-transform duration-300 ease-in-out`}
      >
        <div className="flex flex-col h-full overflow-y-auto">
          {/* Brand Header */}
          <div className="px-3.5 py-4 border-b border-white/10 flex items-center justify-between gap-2 min-w-0">
            <button onClick={() => { setActiveTab('overview'); setIsSidebarOpen(false); }} className="text-left min-w-0 flex-1 cursor-pointer">
              <BrandLogo size="sm" />
            </button>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
              aria-label="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Simplified Nav Items */}
          <nav className="p-3 sm:p-4 space-y-1.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    onClick={() => setIsSidebarOpen(false)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 transition-all"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/15'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-black text-amber-400' : 'bg-amber-500 text-black'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Admin Profile & Logout */}
          <div className="p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-sm text-white truncate">{user?.firstName || 'Admin'}</p>
              <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Administrator</span>
            </div>
            <button
              onClick={logout}
              className="p-2 bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-xl transition-colors cursor-pointer"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#070914]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 bg-white/5 border border-white/10 rounded-xl text-slate-200 hover:text-white cursor-pointer"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">{activeTitle}</h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationDropdown((prev) => !prev)}
                className="relative p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 hover:text-white cursor-pointer"
                title="Alerts"
              >
                <Bell className="w-4 h-4" />
                {unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-black text-[9px] font-black rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              {showNotificationDropdown && (
                <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-2 sm:w-80 bg-[#0f1224] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-3.5 border-b border-white/5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Recent Alerts</span>
                    <div className="flex items-center gap-2.5">
                      {notificationsList.length > 0 && (
                        <button
                          onClick={handleClearAllAlerts}
                          className="text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                      <button
                        onClick={() => { setShowNotificationDropdown(false); setActiveTab('notifications'); }}
                        className="text-[11px] text-amber-400 hover:underline cursor-pointer"
                      >
                        View All
                      </button>
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-white/5">
                    {notificationsList.slice(0, 5).map((n) => (
                      <div key={n.id} className="p-3 text-xs text-slate-200 leading-snug">
                        <p>{n.message}</p>
                        <span className="text-[10px] text-slate-500 block mt-1">
                          {n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : 'Just now'}
                        </span>
                      </div>
                    ))}
                    {notificationsList.length === 0 && (
                      <p className="p-4 text-center text-xs text-slate-400">No alerts yet.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={fetchTabData}
              className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="p-3.5 sm:p-6 lg:p-8 flex-1 min-w-0 overflow-x-hidden">
          {error && (
            <div className="bg-red-500/10 text-red-400 p-4 rounded-xl mb-6 border border-red-500/20 flex items-center gap-2 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="h-80 flex items-center justify-center">
              <LoadingSpinner />
            </div>
          ) : (
            renderActiveView()
          )}
        </main>
      </div>

      {/* Elaborate Booking Details Modal */}
      {isBookingModalOpen && selectedBooking && (() => {
        const currentStatus = (selectedBooking.status || 'PENDING').toUpperCase();
        const modalBadge = getBookingBadge(currentStatus);
        const stageIdx = TRACKING_STAGES.findIndex(
          (st) => st.value === currentStatus || (currentStatus === 'APPROVED' && st.value === 'CONFIRMED') || (currentStatus === 'COMPLETED' && st.value === 'RETURN_COMPLETED')
        );
        const totalAmt = Number(selectedBooking.totalAmount || 0);
        const enteredPaid = paymentPaidInput === '' ? 0 : Math.max(0, parseFloat(paymentPaidInput) || 0);
        const remainingDue = Math.max(0, totalAmt - enteredPaid);

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-[#0f1224] border border-white/10 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-start p-4 sm:p-5 border-b border-white/10 bg-white/[0.02] gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-xl font-black text-white">
                    {selectedBooking.bookingNumber || `Booking #${selectedBooking.id.substring(0, 8)}`}
                  </h3>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${modalBadge.cls}`}>
                    {modalBadge.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Placed on {selectedBooking.createdAt ? new Date(selectedBooking.createdAt).toLocaleString() : 'N/A'}
                </p>
              </div>
              <button
                onClick={() => { setIsBookingModalOpen(false); setSelectedBooking(null); }}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-5 overflow-y-auto">
              {/* Customer Info */}
              <div className="bg-white/[0.02] border border-white/10 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">Customer Name</span>
                  <strong className="text-white text-sm">{selectedBooking.fullName || 'Guest'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Phone</span>
                  <strong className="text-white text-sm">{selectedBooking.whatsAppNumber || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Email</span>
                  <strong className="text-white text-sm break-all">{selectedBooking.email || selectedBooking.user?.email || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Event Date &amp; Time</span>
                  <strong className="text-white text-sm">
                    {selectedBooking.eventDate ? new Date(selectedBooking.eventDate).toLocaleDateString() : 'TBD'} @ {selectedBooking.eventTime || 'TBD'}
                  </strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block mb-0.5">Location / Address</span>
                  <strong className="text-white text-sm">{selectedBooking.eventLocation}</strong>
                </div>
                {selectedBooking.additionalNotes && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block mb-0.5">Special Requirements</span>
                    <p className="text-slate-200 bg-[#070914] p-2.5 rounded-lg border border-white/5">{selectedBooking.additionalNotes}</p>
                  </div>
                )}
              </div>

              {/* Requested Items WITH Photo & Full Description */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Requested Items</h4>
                <div className="space-y-3">
                  {selectedBooking.items?.map((bi, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-3.5 bg-white/[0.03] p-3.5 rounded-xl border border-white/10">
                      <div className="w-full sm:w-24 h-36 sm:h-24 rounded-xl overflow-hidden bg-[#070914] border border-white/10 shrink-0">
                        <SafeImage
                          src={bi.item?.imageUrl}
                          fallbackSrc="https://images.unsplash.com/photo-1508215885820-4585e5610d32?w=500&q=80"
                          alt={bi.item?.name || 'Rental Item'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div>
                          <p className="font-bold text-white text-sm sm:text-base">{bi.item?.name || 'Rental Item'}</p>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {bi.item?.description || 'No description available for this item.'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-xs">
                          <span className="text-slate-300">
                            ₹{Number(bi.price ?? bi.item?.price ?? 0).toLocaleString()} &times; <strong className="text-white">{bi.quantity} unit{bi.quantity > 1 ? 's' : ''}</strong>
                          </span>
                          <span className="text-amber-400 font-black text-sm">
                            ₹{Number((bi.price ?? bi.item?.price ?? 0) * bi.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Booking Status Tracker */}
              <div className="bg-white/[0.02] border border-white/10 p-4 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Update Booking Status</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBookingStatusChange(selectedBooking.id, 'REJECTED')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                        currentStatus === 'REJECTED'
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/25 hover:bg-rose-500/20'
                      }`}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingStatusChange(selectedBooking.id, 'CANCELLED')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                        currentStatus === 'CANCELLED'
                          ? 'bg-slate-500 text-white border-slate-500'
                          : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const isActive = stageIdx === idx;
                    const isDone = stageIdx > idx;
                    return (
                      <button
                        key={stage.value}
                        type="button"
                        onClick={() => handleBookingStatusChange(selectedBooking.id, stage.value)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                          isActive
                            ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-md shadow-amber-500/20'
                            : isDone
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-bold'
                            : 'bg-[#070914] text-slate-400 border-white/10 hover:border-amber-400/40 hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-black' : isDone ? 'text-emerald-400' : 'text-slate-600'}`} />
                        <span className="text-[10px] leading-tight">{stage.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Tracking & Notes */}
              <div className="bg-white/[0.02] border border-white/10 p-4 rounded-xl space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" /> Payment Tracking &amp; Notes
                  </span>
                  <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                    totalAmt > 0 && remainingDue === 0
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : enteredPaid > 0
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-white/5 text-slate-400 border-white/10'
                  }`}>
                    {totalAmt > 0 && remainingDue === 0 ? 'Fully Paid' : `Due: ₹${remainingDue.toLocaleString()}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Amount Paid (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={paymentPaidInput}
                      onChange={(e) => setPaymentPaidInput(e.target.value)}
                      placeholder="e.g. 20000"
                      className="w-full px-3.5 py-2 bg-[#070914] border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Remaining Balance (₹)</label>
                    <div className="w-full px-3.5 py-2 bg-[#070914]/60 border border-white/5 rounded-xl text-sm font-bold text-amber-400">
                      ₹{remainingDue.toLocaleString()} <span className="text-[11px] font-normal text-slate-500">/ ₹{totalAmt.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Payment Notes</label>
                  <textarea
                    rows="2"
                    value={paymentNotesInput}
                    onChange={(e) => setPaymentNotesInput(e.target.value)}
                    placeholder="e.g. ₹20,000 advance paid via UPI, ₹30,000 remaining on event day..."
                    className="w-full px-3.5 py-2 bg-[#070914] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSavePayment}
                    disabled={savingPayment}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingPayment ? 'Saving...' : 'Save Payment Info'}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-white/10 flex flex-wrap justify-between items-center gap-3 bg-white/[0.02]">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Estimate</span>
                <span className="text-base font-black text-amber-400">₹{totalAmt.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                {(selectedBooking.whatsAppNumber || selectedBooking.user?.phone) && (
                  <>
                    <a
                      href={`tel:${selectedBooking.whatsAppNumber || selectedBooking.user?.phone}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${cleanPhone(selectedBooking.whatsAppNumber || selectedBooking.user?.phone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-xs font-extrabold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      <ConfirmDialog
        isOpen={!!deleteUserTarget}
        title="Delete Customer?"
        message={`Are you sure you want to delete "${deleteUserTarget?.firstName || deleteUserTarget?.email || 'this customer'}"? This action cannot be undone.`}
        confirmLabel="Yes, Delete"
        loading={deletingUser}
        onConfirm={confirmUserDelete}
        onCancel={() => setDeleteUserTarget(null)}
      />
    </div>
  );
};

export default AdminDashboard;
