import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lightbulb,
  Layers,
  Armchair,
  Sparkles,
  Music,
  PartyPopper,
  Utensils,
  Camera,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame
} from 'lucide-react';
import { api } from '../services/api';
import { SafeLazyImage } from './SafeImage';

const getCategoryIcon = (name) => {
  if (!name) return Sparkles;
  const n = name.toLowerCase();
  if (n.includes('light')) return Lightbulb;
  if (n.includes('stage') || n.includes('truss')) return Layers;
  if (n.includes('seat') || n.includes('chair') || n.includes('table') || n.includes('sofa')) return Armchair;
  if (n.includes('decor') || n.includes('flower') || n.includes('prop') || n.includes('wedding')) return Sparkles;
  if (n.includes('sound') || n.includes('audio') || n.includes('speaker') || n.includes('music') || n.includes('dj')) return Music;
  if (n.includes('birthday') || n.includes('party')) return PartyPopper;
  if (n.includes('cater') || n.includes('food')) return Utensils;
  if (n.includes('photo') || n.includes('camera')) return Camera;
  return Sparkles;
};

const getBadgeForItem = (index) => {
  const badges = [
    { label: 'Trending', color: 'bg-amber-500/20 text-amber-300 border-amber-500/35' },
    { label: 'Most Booked', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' },
    { label: 'Hot Pick', color: 'bg-rose-500/20 text-rose-300 border-rose-500/35' },
    { label: 'New', color: 'bg-blue-500/20 text-blue-300 border-blue-500/35' },
  ];
  return badges[index % badges.length];
};

export const CatalogSection = () => {
  const navigate = useNavigate();
  const carouselRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catData, itemData] = await Promise.all([
        api.getCategories().catch(() => []),
        api.getItems().catch(() => [])
      ]);

      const activeCategories = (Array.isArray(catData) ? catData : []).filter(c => c.active !== false);
      setCategories(activeCategories);

      const activeItems = (Array.isArray(itemData) ? itemData : []).filter(
        i => i.available !== false && i.available !== 0 && i.available !== 'false' && i.available !== '0'
      );
      setItems(activeItems);
    } catch (err) {
      console.error('Error fetching homepage catalog data:', err);
    } finally {
      setLoading(false);
    }
  };

  const markedTrending = items.filter((i) => i.trending === true);
  const hasAdminTrending = markedTrending.length > 0;

  // When admin hasn't marked any item as trending yet, pick up to 2 items from each category
  const getCategoryDiverseFallback = () => {
    const picked = [];
    const seenIds = new Set();

    categories.forEach((cat) => {
      const catItems = items.filter(
        (i) => (i.categoryId || i.tempCategoryId) === cat.id
      );
      catItems.slice(0, 2).forEach((ci) => {
        if (!seenIds.has(ci.id)) {
          seenIds.add(ci.id);
          picked.push(ci);
        }
      });
    });

    // If categories didn't match item categoryIds, fall back to available items
    return picked.length > 0 ? picked : items;
  };

  const trendingItems = (hasAdminTrending ? markedTrending : getCategoryDiverseFallback()).slice(0, 12);

  const getStepWidth = () => {
    const container = carouselRef.current;
    if (!container) return 260;
    const firstCard = container.querySelector('[data-carousel-card]');
    if (!firstCard) return 260;
    const style = window.getComputedStyle(container);
    const gap = parseFloat(style.gap || '16') || 16;
    return firstCard.offsetWidth + gap;
  };

  const scrollByStep = useCallback((direction = 1) => {
    const container = carouselRef.current;
    if (!container || trendingItems.length <= 1) return;

    const step = getStepWidth();
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (direction > 0) {
      if (container.scrollLeft >= maxScroll - 8) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
        setActiveIndex(0);
      } else {
        container.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (container.scrollLeft <= 8) {
        container.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  }, [trendingItems.length]);

  // Automatic carousel slide every 3 seconds (pauses on hover/touch)
  useEffect(() => {
    if (isPaused || loading || trendingItems.length <= 1) return;

    const timer = setInterval(() => {
      scrollByStep(1);
    }, 3000);

    return () => clearInterval(timer);
  }, [isPaused, loading, trendingItems.length, scrollByStep]);

  const handleScrollSync = () => {
    const container = carouselRef.current;
    if (!container) return;
    const step = getStepWidth();
    if (step > 0) {
      const idx = Math.round(container.scrollLeft / step);
      setActiveIndex(Math.min(Math.max(idx, 0), Math.max(trendingItems.length - 1, 0)));
    }
  };

  const jumpToSlide = (idx) => {
    const container = carouselRef.current;
    if (!container) return;
    const step = getStepWidth();
    container.scrollTo({ left: idx * step, behavior: 'smooth' });
    setActiveIndex(idx);
  };

  return (
    <section className="w-full pt-12 sm:pt-16 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 relative z-10 bg-gradient-to-b from-[#0a0c1f] via-[#151726] to-[#090b16] overflow-x-hidden">
      <div className="max-w-[1600px] mx-auto w-full space-y-12 sm:space-y-16">

        {/* SECTION 1: BROWSE BY CATEGORIES */}
        <div>
          <div className="mb-6 sm:mb-8 text-left">
            <span className="text-amber-400 text-[11px] sm:text-xs font-bold uppercase tracking-widest block mb-1">
              BROWSE BY
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-serif">
              Categories
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 lg:gap-5">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-28 bg-white/5 rounded-xl animate-pulse border border-white/5"></div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-8 bg-white/5 rounded-xl border border-white/5 text-slate-400 text-sm">
              No categories found in database.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 lg:gap-5">
              {categories.map((cat) => {
                const IconComponent = getCategoryIcon(cat.name);
                return (
                  <button
                    key={cat.id}
                    onClick={() => navigate(`/catalog?category=${cat.id}`)}
                    className="group flex flex-col items-center justify-center p-4 sm:p-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer text-center"
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-sm flex-shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-400 transition-colors leading-tight line-clamp-1">
                      {cat.name}
                    </h3>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* SECTION 2: TRENDING ITEMS AUTOMATIC CAROUSEL */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          <div className="mb-5 sm:mb-7 flex items-end justify-between gap-3">
            <div>
              <span className="text-amber-400 text-[11px] sm:text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 mb-1">
                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
                TRENDING NOW
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-serif">
                Trending Items
              </h2>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Carousel Arrow Controls (Desktop & Tablet) */}
              {trendingItems.length > 1 && (
                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollByStep(-1)}
                    className="p-2 rounded-full bg-white/5 hover:bg-amber-500 hover:text-black border border-white/10 text-slate-200 transition-all cursor-pointer"
                    aria-label="Previous trending item"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollByStep(1)}
                    className="p-2 rounded-full bg-white/5 hover:bg-amber-500 hover:text-black border border-white/10 text-slate-200 transition-all cursor-pointer"
                    aria-label="Next trending item"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <Link
                to="/catalog"
                className="text-amber-400 hover:text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="flex gap-3.5 sm:gap-4 overflow-hidden">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-[68%] sm:w-[44%] md:w-[31%] lg:w-[23%] xl:w-[19%] shrink-0 h-60 bg-white/5 rounded-2xl animate-pulse border border-white/5"
                />
              ))}
            </div>
          ) : trendingItems.length === 0 ? (
            <div className="text-center py-8 bg-white/5 rounded-xl border border-white/5 text-slate-400 text-sm">
              No trending items available right now.
            </div>
          ) : (
            <>
              <div
                ref={carouselRef}
                onScroll={handleScrollSync}
                className="flex gap-3.5 sm:gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 scrollbar-hide"
              >
                {trendingItems.map((item) => {
                  const isOutOfStock = !item.available || item.stock <= 0;

                  return (
                    <div
                      key={item.id}
                      data-carousel-card
                      className="group w-[68%] sm:w-[44%] md:w-[31%] lg:w-[23%] xl:w-[19%] shrink-0 snap-start flex flex-col p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-[#0d122b]/70 to-[#05060b]/95 border border-white/10 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:shadow-xl min-w-0"
                    >
                      {/* Image Container */}
                      <div
                        onClick={() => navigate(`/items/${item.id}`)}
                        className="h-32 sm:h-36 md:h-40 w-full bg-slate-900 rounded-xl overflow-hidden relative border border-white/5 mb-3 cursor-pointer"
                      >
                        <SafeLazyImage
                          src={item.imageUrl}
                          fallbackSrc="https://images.unsplash.com/photo-1508215885820-4585e5610d32?w=500&q=80"
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                        />
                        {hasAdminTrending && item.trending && (
                          <div className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black shadow-md shadow-amber-500/30 border border-amber-200/60">
                            <Flame className="w-2.5 h-2.5 fill-black/30" /> Trending
                          </div>
                        )}
                      </div>

                      {/* Content Details */}
                      <div className="flex-1 flex flex-col justify-between space-y-2 min-w-0">
                        <div className="min-w-0">
                          <h3
                            onClick={() => navigate(`/items/${item.id}`)}
                            className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-400 transition-colors leading-tight line-clamp-1 cursor-pointer"
                          >
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-400 leading-snug line-clamp-1 mt-1">
                            {item.description || 'Premium event rental.'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 mt-auto">
                          <div onClick={() => navigate(`/items/${item.id}`)} className="cursor-pointer min-w-0">
                            <span className="text-sm sm:text-base font-black text-white">
                              ₹{Number(item.price || 0).toLocaleString()}
                            </span>
                            <span className="text-[9px] text-slate-400"> /day</span>
                          </div>

                          <button
                            disabled={isOutOfStock}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/items/${item.id}`);
                            }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all shrink-0 ${
                              isOutOfStock
                                ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed'
                                : 'bg-amber-500 text-black hover:bg-amber-400 hover:shadow-md hover:shadow-amber-500/20 cursor-pointer'
                            }`}
                          >
                            {isOutOfStock ? 'Sold Out' : 'Book'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Carousel Dot Indicators */}
              {trendingItems.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-4">
                  {trendingItems.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToSlide(idx)}
                      aria-label={`Go to trending item ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        activeIndex === idx ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/20 hover:bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </section>
  );
};
