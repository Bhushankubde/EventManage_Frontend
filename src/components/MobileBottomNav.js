import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, CalendarCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';

export const MobileBottomNav = () => {
  const location = useLocation();
  const { cart } = useCart();
  const totalItemsCount = cart ? cart.length : 0;

  const navItems = [
    { label: 'Home', path: '/', icon: Home, match: (p) => p === '/' },
    { label: 'Catalog', path: '/catalog', icon: LayoutGrid, match: (p) => p.startsWith('/catalog') || p.startsWith('/items') },
    { label: 'Cart', path: '/cart', icon: ShoppingCart, badge: totalItemsCount, match: (p) => p.startsWith('/cart') || p.startsWith('/checkout') },
    { label: 'Bookings', path: '/bookings', icon: CalendarCheck, match: (p) => p.startsWith('/bookings') },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#070914]/95 backdrop-blur-md border-t border-white/10 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.4)]"
    >
      <div className="grid grid-cols-4 h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.match(location.pathname);

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors active:scale-95 ${
                isActive ? 'text-amber-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 bg-amber-400 text-black text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center border border-[#070914]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
