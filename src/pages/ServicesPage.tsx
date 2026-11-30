import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Columns3,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { formatOMR } from '../lib/oman';
import { toggleSavedService } from '../services/firestoreService';
import { ServiceItem } from '../types/autocare';
import {
  PageTransition,
  SkeletonCard,
  SmartImage,
  StaggerGrid,
  StaggerItem,
} from '../components/ui/MotionPrimitives';

export const ServicesPage: React.FC<{
  onNavigate: (path: string) => void;
  initialDetailId?: string | null;
}> = ({ onNavigate, initialDetailId }) => {
  const { services, reviews, loadingData } = useData();
  const { profile } = useAuth();

  const sliderCeiling = useMemo(() => {
    const highest = Math.max(...services.map((s) => s.price), 90);
    return Math.max(120, Math.ceil(highest / 10) * 10);
  }, [services]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(120);
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'duration'>(
    'popular'
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [detailService, setDetailService] = useState<ServiceItem | null>(() =>
    initialDetailId ? services.find((s) => s.id === initialDetailId) || null : null
  );

  const categories = useMemo(() => {
    const cats = Array.from(new Set(services.map((s) => s.category)));
    return ['All', ...cats];
  }, [services]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services
      .filter((s) => {
        if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
        if (s.price > maxPrice) return false;
        if (
          q &&
          !s.name.toLowerCase().includes(q) &&
          !s.description.toLowerCase().includes(q) &&
          !s.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'duration') return a.durationMins - b.durationMins;
        return (b.popularityScore || 0) - (a.popularityScore || 0);
      });
  }, [services, searchQuery, selectedCategory, maxPrice, sortBy]);

  const compareList = useMemo(
    () => services.filter((s) => compareIds.includes(s.id)),
    [services, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleBookmark = async (serviceId: string) => {
    if (!profile) {
      onNavigate('/auth');
      return;
    }
    await toggleSavedService(profile, serviceId);
  };

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            DreamonX Service Catalog
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
            Transparent Omani Rial (OMR) pricing, verified bay durations, and warranty-backed
            workmanship across all {services.length} disciplines.
          </p>
        </div>

        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Columns3 className="w-4 h-4" />
            Compare Selected ({compareIds.length}/3)
          </button>
        )}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5 mb-8 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services (e.g. AC, Brake, Diagnostics, Oil)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-3">
            <label
              htmlFor="max-price"
              className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Max: <span className="font-mono font-semibold">{formatOMR(maxPrice)}</span>
            </label>
            <input
              id="max-price"
              type="range"
              min={5}
              max={sliderCeiling}
              step={1}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#2878FF]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort services"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="price-asc">Price: Low to High (OMR)</option>
              <option value="price-desc">Price: High to Low (OMR)</option>
              <option value="duration">Duration: Shortest First</option>
            </select>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#2878FF] text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Service Grid */}
      {loadingData ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-12 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No matching services found
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Adjust your category or OMR price filter to explore our full catalog.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setMaxPrice(sliderCeiling);
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((svc) => {
            const isSaved = profile?.savedServiceIds?.includes(svc.id) ?? false;
            const isCompared = compareIds.includes(svc.id);
            return (
              <StaggerItem key={svc.id}>
                <div className="h-full flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] overflow-hidden hover:border-[#2878FF]/60 transition-colors">
                  <div
                    onClick={() => setDetailService(svc)}
                    className="aspect-[4/3] overflow-hidden bg-slate-900 cursor-pointer relative"
                  >
                    <SmartImage
                      src={svc.imageUrl}
                      alt={svc.name}
                      fallbackLabel={svc.name}
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {svc.category} · <span className="font-mono">{svc.durationMins} mins</span> ·{' '}
                        {svc.available ? 'Available' : 'Paused'}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleCompare(svc.id)}
                          title="Compare service"
                          className={`p-1.5 rounded-lg transition-colors ${
                            isCompared
                              ? 'bg-[#2878FF]/15 text-[#2878FF] dark:text-[#39C6E8]'
                              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Columns3 className="w-4 h-4" />
                        </button>
                        {profile?.role !== 'employee' && (
                          <button
                            type="button"
                            onClick={() => void handleBookmark(svc.id)}
                            title={isSaved ? 'Remove bookmark' : 'Save service'}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSaved
                                ? 'text-[#39C6E8]'
                                : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#39C6E8]' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailService(svc)}
                      className="text-left text-lg font-semibold text-slate-900 dark:text-white hover:text-[#2878FF] dark:hover:text-[#39C6E8] transition-colors mb-2"
                    >
                      {svc.name}
                    </button>
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 flex-1 mb-5">
                      {svc.description}
                    </p>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                        {formatOMR(svc.price)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailService(svc)}
                          className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={!svc.available}
                          onClick={() => onNavigate(`/book?serviceId=${svc.id}`)}
                          className="px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          Book Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      {/* Service Detail Modal */}
      <AnimatePresence>
        {detailService && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailService(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] shadow-2xl z-10"
            >
              <div className="aspect-[16/9] max-h-64 w-full overflow-hidden relative">
                <SmartImage
                  src={detailService.imageUrl}
                  alt={detailService.name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setDetailService(null)}
                  aria-label="Close service details"
                  className="absolute top-4 right-4 p-2 rounded-lg bg-black/60 text-white hover:bg-black/80"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#39C6E8]">
                      {detailService.category} · {detailService.durationMins} mins ·{' '}
                      {detailService.warrantyMonths || 12}-month warranty
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                      {detailService.name}
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                      {formatOMR(detailService.price, true)}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {detailService.description}
                </p>

                {detailService.includedChecks && detailService.includedChecks.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                      Included Workshop Procedures
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {detailService.includedChecks.map((chk) => (
                        <div
                          key={chk}
                          className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                        >
                          <Check className="w-4 h-4 text-[#39C6E8] shrink-0" />
                          <span>{chk}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reviews.filter((r) => r.serviceId === detailService.id).length > 0 && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                      Verified Reviews
                    </h3>
                    <div className="space-y-3">
                      {reviews
                        .filter((r) => r.serviceId === detailService.id)
                        .slice(0, 3)
                        .map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-[#071426] border border-slate-200 dark:border-slate-800"
                          >
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {r.customerName}
                              </span>
                              <span className="inline-flex items-center gap-1 text-amber-400 font-mono">
                                <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}/5
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300">{r.comment}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                    Related Services
                  </h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {services
                      .filter((s) => s.id !== detailService.id && s.category === detailService.category)
                      .slice(0, 3)
                      .map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => setDetailService(rel)}
                          className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#2878FF] text-left transition-colors"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {rel.name}
                          </p>
                          <p className="text-xs font-mono text-slate-500 mt-1">
                            {formatOMR(rel.price)} · {rel.durationMins}m
                          </p>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailService(null)}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = detailService.id;
                      setDetailService(null);
                      onNavigate(`/book?serviceId=${id}`);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
                  >
                    Book This Service
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Service Comparison Modal */}
      <AnimatePresence>
        {showCompareModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCompareModal(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-4xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 overflow-x-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Service Comparison
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCompareModal(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 text-xs text-slate-500">Specification</th>
                    {compareList.map((s) => (
                      <th key={s.id} className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {s.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Category</td>
                    {compareList.map((s) => (
                      <td key={s.id} className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {s.category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Price (OMR)</td>
                    {compareList.map((s) => (
                      <td
                        key={s.id}
                        className="py-3 px-4 font-mono font-bold text-[#2878FF] dark:text-[#39C6E8]"
                      >
                        {formatOMR(s.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Estimated Bay Time</td>
                    {compareList.map((s) => (
                      <td key={s.id} className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                        {s.durationMins} mins
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Warranty Coverage</td>
                    {compareList.map((s) => (
                      <td key={s.id} className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                        {s.warrantyMonths || 12} months
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Action</td>
                    {compareList.map((s) => (
                      <td key={s.id} className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setShowCompareModal(false);
                            onNavigate(`/book?serviceId=${s.id}`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
                        >
                          Book
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
};
