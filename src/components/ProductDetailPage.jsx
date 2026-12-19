import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ShoppingBag,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Star,
  ShieldCheck,
  Truck,
  Video,
  Share2,
  Gift,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  Heart,
  PenTool,
  ZoomIn
} from 'lucide-react';
import { soundFX } from '../utils/audio';
import { lookupPincode } from '../utils/pincodeApi';
import { useWishlist } from '../utils/wishlistStore';
import { useReviews } from '../utils/reviewStore';
import { usePaymentSettings, calculateShippingFee, getShippingPolicyText } from '../utils/paymentStore';
import WhatsAppIcon from './WhatsAppIcon';
import { MYSTERY_SCOOP_CATEGORIES } from '../data/storeData';

const JEWELRY_CATEGORIES = new Set(['Pendants & Chains', 'Bracelets', 'Anklets']);

const COLOR_TOKEN_MAP = {
  pink: '#F472B6',
  'baby pink': '#F9A8D4',
  rose: '#FB7185',
  green: '#34D399',
  'sea green': '#2DD4BF',
  mint: '#6EE7B7',
  blue: '#60A5FA',
  'sky blue': '#38BDF8',
  biege: '#F3E5D0',
  beige: '#F3E5D0',
  cream: '#FFF5E1',
  lavender: '#A78BFA',
  purple: '#9333EA',
  peach: '#FDBA74',
  yellow: '#FACC15',
  gold: '#E5C158',
  silver: '#CBD5E1',
  white: '#FFFFFF',
  black: '#1F2937',
  red: '#EF4444'
};

/** Resolves single or slash-separated dual-tone shade names into a CSS background fill. */
function getColorSwatchBackground(color) {
  const fallback = color?.hex || '#E5C158';
  const rawName = (color?.name || '').trim().toLowerCase();
  const parts = rawName.split('/').map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const first = COLOR_TOKEN_MAP[parts[0]] || fallback;
    const second = COLOR_TOKEN_MAP[parts[1]];
    if (second) {
      return `linear-gradient(135deg, ${first} 50%, ${second} 50%)`;
    }
  }
  return fallback;
}

export default function ProductDetailPage({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  allProducts = [],
  onSelectProduct,
  onOpenReviewModal,
  activeCollection,
  isDirectAdLanding = false,
  onSelectCollection
}) {
  const baseImages = (product?.images && product.images.length > 0)
    ? product.images
    : (product?.image ? [product.image] : []);

  const colors = useMemo(() => {
    return (product?.colors && product.colors.length > 0)
      ? product.colors
      : [{ name: 'Standard', hex: '#E5C158' }];
  }, [product?.colors]);

  // Build complete images array including any custom images linked to specific colors
  const images = useMemo(() => {
    const list = [...baseImages];
    if (Array.isArray(colors)) {
      for (const col of colors) {
        if (col.image && !list.includes(col.image)) {
          list.push(col.image);
        }
      }
    }
    return list.length > 0 ? list : ['/images/deluxe-giftbox.webp'];
  }, [baseImages, colors]);

  // Helper: locate matching image index for any color variant (exact, keyword, or positional)
  const findImageIndexForColor = (color) => {
    if (!color) return 0;

    if (color.image) {
      const idx = images.findIndex(img => img === color.image);
      if (idx !== -1) return idx;
    }

    const colorName = color.name?.toLowerCase().trim();
    if (colorName && colorName !== 'standard') {
      const foundIdx = images.findIndex(img => {
        const lower = img.toLowerCase();
        if (lower.includes(colorName)) return true;
        const words = colorName.split(/[\s-_/]+/).filter(w => w.length > 2);
        return words.some(w => lower.includes(w));
      });
      if (foundIdx !== -1) return foundIdx;
    }

    const colorIdx = colors.findIndex(c => c.name === color.name);
    if (colorIdx !== -1 && colorIdx < images.length) {
      return colorIdx;
    }

    return 0;
  };

  const [activeImageIndex, setActiveImageIndex] = useState(() => findImageIndexForColor(colors[0]));
  const [selectedColor, setSelectedColor] = useState(() => colors[0]);
  const [quantity, setQuantity] = useState(1);
  const [openSections, setOpenSections] = useState({
    description: true,
    specs: true,
    includes: true,
    scoopChart: false,
    shipping: false,
    reviews: false
  });
  const [detailLightboxImg, setDetailLightboxImg] = useState(null);
  const [justAdded, setJustAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { isWishlisted, toggle: toggleWishlist } = useWishlist();
  const reviewsSectionRef = useRef(null);

  // Live product reviews from reviewStore
  const { publishedReviews: allPublishedReviews, summary: productReviewSummary } = useReviews(product?.id);
  const productReviews = useMemo(() => {
    if (!product?.id) return [];
    return allPublishedReviews
      .filter(r => r.productId === product.id)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [allPublishedReviews, product?.id]);

  const activeRating = productReviewSummary.total > 0 ? productReviewSummary.average : (product?.rating || 4.9);
  const activeReviewsCount = productReviews.length > 0 ? productReviews.length : (product?.reviewsCount || 124);
  const { settings: paymentSettings } = usePaymentSettings();
  const shippingPolicy = calculateShippingFee(1, (product?.priceINR || product?.price || 0) * quantity, paymentSettings);
  const shippingCopy = getShippingPolicyText(paymentSettings);

  // Smooth touch & mouse swipe for image carousel
  const [touchDelta, setTouchDelta] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartRef = useRef({ x: 0, y: 0, time: 0, isHorizontal: null });

  // Related products from same or complementary collections
  const relatedProducts = useMemo(() => {
    if (!product || !Array.isArray(allProducts) || allProducts.length === 0) return [];
    const prodCol = product.collection || product.category;
    const sameCat = allProducts.filter(
      p => p.id !== product.id && ((p.collection || p.category) === prodCol || (Array.isArray(p.collections) && p.collections.includes(prodCol)))
    );
    const otherCat = allProducts.filter(p => p.id !== product.id && !sameCat.includes(p));
    return [...sameCat, ...otherCat].slice(0, 4);
  }, [product, allProducts]);

  // Delivery & PIN Code Estimator State
  const [pincodeInput, setPincodeInput] = useState(() => {
    try {
      const saved = localStorage.getItem('bhaskar_delivery_address');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.pincode || '';
      }
    } catch {}
    return '';
  });
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [deliveryInfo, setDeliveryInfo] = useState(null);
  const [pincodeError, setPincodeError] = useState('');

  const getEstimatedDeliveryRange = (daysMin = 3, daysMax = 5) => {
    const now = new Date();
    const minDate = new Date(now.getTime() + daysMin * 24 * 60 * 60 * 1000);
    const maxDate = new Date(now.getTime() + daysMax * 24 * 60 * 60 * 1000);
    const opts = { weekday: 'short', month: 'short', day: 'numeric' };
    return `${minDate.toLocaleDateString('en-IN', opts)} – ${maxDate.toLocaleDateString('en-IN', opts)}`;
  };

  const handleCheckPincode = async (overridePin) => {
    const pin = (overridePin !== undefined ? overridePin : pincodeInput).trim().replace(/\D/g, '').slice(0, 6);
    if (pin.length !== 6) {
      setPincodeError('Please enter a valid 6-digit PIN code');
      setDeliveryInfo(null);
      return;
    }
    setPincodeLoading(true);
    setPincodeError('');
    try {
      const result = await lookupPincode(pin);
      setDeliveryInfo({
        city: result.success ? result.city : 'Across India',
        state: result.success ? result.state : '',
        dateRange: getEstimatedDeliveryRange(3, 5),
        pincode: pin
      });
      if (result.success) soundFX.playPop(580);
    } catch {
      setDeliveryInfo({
        city: 'Across India',
        state: '',
        dateRange: getEstimatedDeliveryRange(3, 5),
        pincode: pin
      });
    } finally {
      setPincodeLoading(false);
    }
  };

  // Auto-verify saved pincode once
  useEffect(() => {
    if (pincodeInput && pincodeInput.length === 6 && !deliveryInfo) {
      handleCheckPincode(pincodeInput);
    }
  }, []);

  const handleGiftHint = () => {
    soundFX.playPop(520);
    const shareUrl = window.location.href;
    const msg = `Hey! 💖 I saw this gorgeous "${product.name}" (${selectedColor?.name || 'Standard'}) on Scoop Storey and totally loved it: ${shareUrl} ✨ Would make the dreamiest gift!`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  // Handle ESC key to close
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (detailLightboxImg) {
          setDetailLightboxImg(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, detailLightboxImg, onClose]);

  // Sync color and image on product change
  useEffect(() => {
    if (!product) return;
    const initialColor = colors[0];
    setSelectedColor(initialColor);
    const initialIdx = findImageIndexForColor(initialColor);
    setActiveImageIndex(initialIdx);
  }, [product?.id, colors]);

  if (!product) return null;

  const isJewelry = JEWELRY_CATEGORIES.has(product.category) || JEWELRY_CATEGORIES.has(product.collection);
  const totalPrice = (product.priceINR || product.price || 0) * quantity;
  const isFreeShippingItem = shippingPolicy.isFreeShipping;
  const amountForFreeShipping = shippingPolicy.amountNeeded;
  const specEntries = product.specifications ? Object.entries(product.specifications) : [];

  const toggleSection = (key) => {
    soundFX.playPop(440);
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleJumpToReviews = () => {
    soundFX.playPop(460);
    setOpenSections(prev => ({ ...prev, reviews: true }));
    setTimeout(() => {
      reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleSelectImageIndex = (idx) => {
    setActiveImageIndex(idx);
    soundFX.playPop(400);

    const targetImg = images[idx];
    if (!targetImg) return;

    const directColor = colors.find(c => c.image === targetImg);
    if (directColor) {
      setSelectedColor(directColor);
      return;
    }

    const lower = targetImg.toLowerCase();
    const keywordColor = colors.find(c => {
      const cName = c.name?.toLowerCase().trim();
      if (!cName || cName === 'standard') return false;
      if (lower.includes(cName)) return true;
      const words = cName.split(/[\s-_/]+/).filter(w => w.length > 2);
      return words.some(w => lower.includes(w));
    });
    if (keywordColor) {
      setSelectedColor(keywordColor);
      return;
    }

    const anyHasAssigned = colors.some(c => c.image);
    if (!anyHasAssigned && idx < colors.length) {
      setSelectedColor(colors[idx]);
    }
  };

  const handlePrevImage = () => {
    soundFX.playPop(450);
    const prevIdx = (activeImageIndex - 1 + images.length) % images.length;
    handleSelectImageIndex(prevIdx);
  };

  const handleNextImage = () => {
    soundFX.playPop(550);
    const nextIdx = (activeImageIndex + 1) % images.length;
    handleSelectImageIndex(nextIdx);
  };

  const handleTouchStart = (e) => {
    if (images.length <= 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      isHorizontal: null
    };
    setIsSwiping(true);
    setTouchDelta(0);
  };

  const handleTouchMove = (e) => {
    if (!isSwiping || images.length <= 1) return;
    const touch = e.touches[0];
    const diffX = touch.clientX - touchStartRef.current.x;
    const diffY = touch.clientY - touchStartRef.current.y;

    if (touchStartRef.current.isHorizontal === null) {
      if (Math.abs(diffX) >= 6 || Math.abs(diffY) >= 6) {
        touchStartRef.current.isHorizontal = Math.abs(diffX) > Math.abs(diffY);
      }
    }

    if (touchStartRef.current.isHorizontal) {
      const isAtFirst = activeImageIndex === 0 && diffX > 0;
      const isAtLast = activeImageIndex === images.length - 1 && diffX < 0;
      let effectiveDelta = diffX;
      if (isAtFirst || isAtLast) effectiveDelta = diffX * 0.32;
      setTouchDelta(effectiveDelta);
    }
  };

  const handleTouchEnd = () => {
    if (!isSwiping) return;
    setIsSwiping(false);

    if (touchStartRef.current.isHorizontal) {
      const elapsed = Date.now() - touchStartRef.current.time;
      const isQuickFlick = elapsed < 260 && Math.abs(touchDelta) > 25;
      const isPastThreshold = Math.abs(touchDelta) > 45;

      if (isQuickFlick || isPastThreshold) {
        if (touchDelta < 0 && images.length > 1) {
          soundFX.playPop(550);
          handleSelectImageIndex((activeImageIndex + 1) % images.length);
        } else if (touchDelta > 0 && images.length > 1) {
          soundFX.playPop(450);
          handleSelectImageIndex((activeImageIndex - 1 + images.length) % images.length);
        }
      }
    }

    setTouchDelta(0);
    touchStartRef.current.isHorizontal = null;
  };

  const handleMouseDown = (e) => {
    if (images.length <= 1) return;
    touchStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      isHorizontal: true
    };
    setIsSwiping(true);
    setTouchDelta(0);
  };

  const handleMouseMove = (e) => {
    if (!isSwiping || images.length <= 1 || !touchStartRef.current.isHorizontal) return;
    const diffX = e.clientX - touchStartRef.current.x;
    const isAtFirst = activeImageIndex === 0 && diffX > 0;
    const isAtLast = activeImageIndex === images.length - 1 && diffX < 0;
    let effectiveDelta = diffX;
    if (isAtFirst || isAtLast) effectiveDelta = diffX * 0.32;
    setTouchDelta(effectiveDelta);
  };

  const handleMouseUp = () => {
    if (!isSwiping) return;
    handleTouchEnd();
  };

  const handleSelectColor = (color) => {
    soundFX.playPop(600);
    setSelectedColor(color);
    const targetIdx = findImageIndexForColor(color);
    if (targetIdx !== -1) {
      setActiveImageIndex(targetIdx);
    }
  };

  const buildCartItemPayload = () => ({
    ...product,
    image: selectedColor?.image || images[activeImageIndex] || product.image,
    selectedColor: selectedColor?.name || 'Standard',
    selectedColorHex: selectedColor?.hex,
    qty: quantity
  });

  const handleAdd = () => {
    soundFX.playPop(700);
    soundFX.playSuccess();
    onAddToCart(buildCartItemPayload());
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2200);
  };

  const handleBuyNow = () => {
    soundFX.playPop(700);
    soundFX.playSuccess();
    if (onBuyNow) {
      onBuyNow(buildCartItemPayload());
    } else {
      onAddToCart(buildCartItemPayload());
    }
  };

  const handleShare = () => {
    soundFX.playPop(500);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="w-full min-h-[85vh] bg-[var(--bg-page)] text-[var(--text-main)] py-3 sm:py-7 animate-fadeIn pb-28 sm:pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">

        {/* TOP BREADCRUMB & QUICK ACTIONS BAR */}
        <div className="flex items-center justify-between gap-3 mb-5 pb-3.5 border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-stone-500 dark:text-stone-400 min-w-0 flex-wrap">
            <button
              onClick={onClose}
              type="button"
              className="px-3 py-1.5 rounded-full bg-white dark:bg-neutral-800 hover:bg-stone-100 dark:hover:bg-neutral-700 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-neutral-700 font-display font-bold text-xs flex items-center gap-1 transition cursor-pointer active:scale-95 shadow-2xs shrink-0"
              aria-label={isDirectAdLanding && !activeCollection ? 'Back to Store Homepage' : 'Back to collection'}
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#B81D24]" />
              <span>{isDirectAdLanding && !activeCollection ? 'Back to Home' : 'Back'}</span>
            </button>

            <button
              type="button"
              onClick={() => (onSelectCollection ? onSelectCollection(null) : onClose())}
              className="hover:text-[#B81D24] dark:hover:text-pink-400 hover:underline cursor-pointer transition font-semibold"
            >
              Home
            </button>
            <span className="text-stone-300 dark:text-stone-600">/</span>
            <button
              type="button"
              onClick={() => (onSelectCollection ? onSelectCollection(product.collection || product.category) : onClose())}
              className="hover:text-[#B81D24] dark:hover:text-pink-400 hover:underline cursor-pointer transition truncate max-w-[140px] sm:max-w-none"
            >
              {product.collection || product.category}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              type="button"
              className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 hover:bg-stone-50 dark:hover:bg-neutral-700 text-stone-700 dark:text-stone-200 transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Share Link"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[#B81D24]" />
              )}
              <span className="hidden sm:inline">{copiedLink ? 'Copied!' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`p-2 sm:px-3 sm:py-1.5 rounded-full border transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                isWishlisted(product.id)
                  ? 'bg-[#B81D24] text-white border-[#B81D24]'
                  : 'bg-white dark:bg-neutral-800 border-stone-200 dark:border-neutral-700 text-stone-700 dark:text-stone-200 hover:bg-stone-50'
              }`}
              title="Save to favorites"
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted(product.id) ? 'fill-white text-white' : 'text-[#B81D24]'}`} />
              <span className="hidden sm:inline">{isWishlisted(product.id) ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>
        </div>

        {/* MAIN 2-COLUMN ENTERPRISE PDP LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">

          {/* ========================================================== */}
          {/* LEFT COLUMN: CLEAN EDITORIAL IMAGE GALLERY (6 cols)        */}
          {/* ========================================================== */}
          <div className="lg:col-span-6 space-y-3.5 lg:sticky lg:top-24">
            {/* Main Image Stage (4:5 Ratio, Clean Zero-Clutter Overlay) */}
            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-white dark:bg-neutral-800 border border-stone-200/90 dark:border-stone-800 shadow-xs group select-none touch-pan-y cursor-grab active:cursor-grabbing"
            >
              <div
                className="flex h-full w-full"
                style={{
                  transform: `translateX(calc(-${activeImageIndex * 100}% + ${touchDelta}px))`,
                  transition: isSwiping ? 'none' : 'transform 0.34s cubic-bezier(0.2, 0.85, 0.25, 1)'
                }}
              >
                {images.map((img, i) => (
                  <div key={i} className="w-full h-full shrink-0 relative">
                    <img
                      src={img}
                      alt={`${product.name} - ${i + 1}`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/deluxe-giftbox.webp';
                      }}
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />
                  </div>
                ))}
              </div>

              {/* Minimal Top-Left Badge */}
              {product.badge && (
                <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md text-[11px] font-bold text-[#B81D24] dark:text-pink-300 shadow-xs border border-stone-200/70 dark:border-stone-700 pointer-events-none">
                  {product.badge}
                </span>
              )}

              {/* Top-Right Counter & Tap-to-Zoom Button */}
              <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                {images.length > 1 && (
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-bold text-white pointer-events-none">
                    {activeImageIndex + 1} / {images.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFX.playPop(500);
                    setDetailLightboxImg(images[activeImageIndex]);
                  }}
                  className="p-1.5 rounded-full bg-white/95 dark:bg-neutral-900/90 text-stone-700 dark:text-stone-200 shadow-xs border border-stone-200/70 hover:text-[#B81D24] transition cursor-pointer"
                  title="Zoom photo"
                  aria-label="Zoom product photo"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Clean Prev / Next Controls */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevImage();
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-neutral-900/90 text-stone-700 dark:text-white shadow-sm hover:bg-white transition flex items-center justify-center z-10 cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextImage();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-neutral-900/90 text-stone-700 dark:text-white shadow-sm hover:bg-white transition flex items-center justify-center z-10 cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip (Clean Spacing) */}
            {images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto py-1 px-0.5 scrollbar-none">
                {images.map((img, idx) => {
                  const isSelected = activeImageIndex === idx;
                  const matchedColor = colors.find(c => c.image === img);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectImageIndex(idx)}
                      className={`relative w-16 h-20 rounded-xl p-0.5 shrink-0 transition-all bg-white dark:bg-neutral-800 cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-[#B81D24] shadow-sm'
                          : 'ring-1 ring-stone-200 dark:ring-neutral-700 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="w-full h-full rounded-[10px] overflow-hidden bg-stone-100 dark:bg-neutral-800 relative">
                        <img
                          src={img}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/images/deluxe-giftbox.webp';
                          }}
                        />
                        {matchedColor && (
                          <span
                            className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white shadow-2xs"
                            style={{ backgroundColor: matchedColor.hex }}
                            title={`Color: ${matchedColor.name}`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Clean Store Assurances Strip (3 concise pills, dynamic for category) */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="flex flex-col sm:flex-row items-center justify-center text-center sm:text-left gap-1.5 px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B81D24] shrink-0" />
                <span>{isJewelry ? 'Anti-Tarnish' : 'Curated Quality'}</span>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center text-center sm:text-left gap-1.5 px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{shippingCopy.shortBadge}</span>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center text-center sm:text-left gap-1.5 px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                <Video className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>IG Reel Eligible</span>
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* RIGHT COLUMN: CLEAN ENTERPRISE BUY BOX (6 cols)            */}
          {/* ========================================================== */}
          <div className="lg:col-span-6 space-y-5">

            {/* 1. CATEGORY, RATING & STOCK ROW */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#B81D24] dark:text-pink-400">
                  {product.collection || product.category}
                </span>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleJumpToReviews}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-neutral-800 border border-stone-200 dark:border-stone-700 hover:border-amber-300 transition cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-bold text-stone-800 dark:text-stone-100">
                      {typeof activeRating === 'number' ? activeRating.toFixed(1) : activeRating}
                    </span>
                    <span className="text-stone-400">({activeReviewsCount})</span>
                  </button>

                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>In Stock</span>
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-display font-bold text-stone-900 dark:text-white leading-tight tracking-tight">
                {product.name}
              </h1>
            </div>

            {/* 2. PRICE & TAX / DELIVERY STATUS */}
            <div className="pb-4 border-b border-stone-200/80 dark:border-stone-800 space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-3xl font-display font-bold text-stone-900 dark:text-white">
                  ₹{product.priceINR || product.price}
                </span>
                <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  Inclusive of all taxes
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                  ✓ COD Available
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                  🎁 Free Charm on Prepaid
                </span>
              </div>

              {isFreeShippingItem ? (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Qualifies for FREE Express Delivery across India!</span>
                </p>
              ) : (
                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#B81D24] shrink-0" />
                  <span>Add ₹{amountForFreeShipping} more for <strong>FREE Shipping</strong> across India</span>
                </p>
              )}

              {/* Size & Capacity Highlights Banner (for bottles, mugs & combos) */}
              {(product.specifications?.['Big Bottle Capacity'] ||
                product.specifications?.['Small Mug Capacity'] ||
                product.specifications?.['Capacity'] ||
                /bottle.*mug|bottle and mug/i.test(product.name || '')) && (
                <div className="mt-2 p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-900/50 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-rose-200/80 text-[11px] font-bold text-[#B81D24] dark:text-rose-300">
                      {product.specifications?.['Big Bottle Capacity'] || product.specifications?.['Small Mug Capacity']
                        ? `Big Bottle: 750 ml • Small Mug: 300 ml`
                        : product.specifications?.['Capacity']
                        ? `Capacity: ${product.specifications['Capacity']}`
                        : 'Big Bottle: 750 ml • Small Mug: 300 ml'}
                    </span>
                  </div>
                  {images.some(img => img.includes('bottle-mug-size-guide')) && (
                    <button
                      type="button"
                      onClick={() => {
                        const guideImg = images.find(img => img.includes('bottle-mug-size-guide'));
                        if (guideImg) setDetailLightboxImg(guideImg);
                      }}
                      className="text-[11px] font-bold text-[#B81D24] dark:text-rose-400 hover:underline cursor-pointer shrink-0"
                    >
                      Size Guide Photo →
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. COMPACT CREATIVE COLOR / VARIANT STUDIO PALETTE */}
            {colors.length === 1 ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/90 dark:bg-neutral-900/75 border border-stone-200/80 dark:border-neutral-800 shadow-2xs">
                <span className="font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider text-[11px]">
                  Color / Finish
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50/90 dark:bg-neutral-800 border border-[#B81D24]/20 text-xs font-bold text-[#B81D24] dark:text-pink-300">
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ background: getColorSwatchBackground(selectedColor || colors[0]) }}
                  />
                  <span>{selectedColor?.name || colors[0]?.name}</span>
                </span>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-white/90 dark:bg-neutral-900/75 border border-stone-200/80 dark:border-neutral-800 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-stone-600 dark:text-stone-300 uppercase tracking-wider text-[11px]">
                      Color / Finish
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-stone-100 dark:bg-neutral-800 text-stone-500 dark:text-stone-400">
                      {colors.length} shades
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50/90 dark:bg-neutral-800 border border-[#B81D24]/25 text-[11px] font-bold text-[#B81D24] dark:text-pink-300 shadow-2xs max-w-[55%]">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                      style={{ background: getColorSwatchBackground(selectedColor || colors[0]) }}
                    />
                    <span className="truncate">{selectedColor?.name || colors[0]?.name}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  {colors.map((c, i) => {
                    const isSelected = (selectedColor?.name || colors[0]?.name) === c.name;
                    const colorTargetIdx = findImageIndexForColor(c);
                    const colorThumb = c.image || (colorTargetIdx !== -1 ? images[colorTargetIdx] : null);
                    const swatchFill = getColorSwatchBackground(c);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelectColor(c)}
                        title={c.name}
                        aria-label={`Select shade ${c.name}`}
                        aria-pressed={isSelected}
                        className={`group relative w-[38px] h-[38px] sm:w-11 sm:h-11 rounded-xl p-0.5 transition-all cursor-pointer shrink-0 ${
                          isSelected
                            ? 'ring-2 ring-[#B81D24] ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 bg-white dark:bg-neutral-800 scale-105 shadow-sm z-10'
                            : 'border border-stone-200 dark:border-neutral-700 bg-white/80 dark:bg-neutral-900/60 hover:border-stone-400 hover:scale-105 opacity-90 hover:opacity-100'
                        }`}
                      >
                        <div
                          className="w-full h-full rounded-[9px] overflow-hidden relative"
                          style={{ background: swatchFill }}
                        >
                          {colorThumb && (
                            <>
                              <img
                                src={colorThumb}
                                alt={c.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                              <span
                                className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border border-white shadow-xs"
                                style={{ background: swatchFill }}
                              />
                            </>
                          )}
                        </div>

                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#B81D24] text-white border border-white dark:border-neutral-900 flex items-center justify-center shadow-xs">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}

                        <span className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-stone-900 text-white text-[10px] font-semibold whitespace-nowrap shadow-md z-20">
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. DESKTOP QUANTITY & PRIMARY ADD TO BAG + SECONDARY ACTIONS */}
            <div className="space-y-2.5 pt-1">
              {/* Desktop In-Flow Add to Bag */}
              <div className="hidden sm:flex items-center gap-3">
                <div className="flex items-center rounded-full bg-white dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 p-1 shrink-0 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      setQuantity(Math.max(1, quantity - 1));
                      soundFX.playPop(420);
                    }}
                    className="w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-neutral-700 flex items-center justify-center font-bold text-stone-700 dark:text-white transition cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="w-9 text-center font-display font-bold text-sm text-stone-900 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuantity(Math.min(20, quantity + 1));
                      soundFX.playPop(520);
                    }}
                    className="w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-neutral-700 flex items-center justify-center font-bold text-stone-700 dark:text-white transition cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={`py-3.5 px-5 rounded-full font-display font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 border-2 cursor-pointer active:scale-[0.99] ${
                    justAdded
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-neutral-900 border-[#B81D24] text-[#B81D24] hover:bg-rose-50/70 dark:hover:bg-neutral-800'
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Added!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 shrink-0" />
                      <span>Add to Bag</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="flex-1 py-3.5 px-6 rounded-full font-display font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.99] bg-[#B81D24] hover:bg-[#9B151C] text-white"
                >
                  <span>⚡ Buy Now • ₹{totalPrice} →</span>
                </button>
              </div>

              {/* Clean 2-Column Utility Row (WhatsApp Inquiry + Gift Hint) */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/918199922653?text=${encodeURIComponent(
                    `Hi Scoop Storey! 🎀 Mujhe "${product.name}" (${selectedColor?.name || 'Standard'}) ke baare me inquiry karni hai. (COD Available • ${shippingCopy.shortBadge})`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-white dark:bg-neutral-900 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 border border-stone-200 dark:border-neutral-700 hover:border-emerald-300 transition"
                >
                  <WhatsAppIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Ask on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleGiftHint}
                  className="py-2.5 px-3 rounded-xl bg-white dark:bg-neutral-900 hover:bg-rose-50/60 dark:hover:bg-neutral-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-neutral-700 hover:border-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  title="Send a cute gift hint on WhatsApp"
                >
                  <Gift className="w-3.5 h-3.5 text-[#B81D24] shrink-0" />
                  <span className="truncate">Drop a Gift Hint</span>
                </button>
              </div>
            </div>

            {/* 5. SLEEK PIN CODE DELIVERY ESTIMATOR */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-stone-200/90 dark:border-stone-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#B81D24]" />
                  <span>Check Delivery Date</span>
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  19,000+ PIN Codes
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setPincodeInput(val);
                    if (val.length === 6) {
                      handleCheckPincode(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCheckPincode();
                    }
                  }}
                  placeholder="Enter 6-digit PIN (e.g. 110001)"
                  className="flex-1 px-3 py-2 text-xs font-medium rounded-xl bg-stone-50 dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 text-stone-800 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-[#B81D24]"
                />
                <button
                  type="button"
                  onClick={() => handleCheckPincode()}
                  disabled={pincodeLoading}
                  className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 font-bold text-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {pincodeLoading ? '...' : 'Check'}
                </button>
              </div>

              {pincodeError && (
                <p className="text-[11px] text-rose-600 font-medium">{pincodeError}</p>
              )}

              {deliveryInfo && (
                <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 text-xs space-y-0.5 animate-fadeIn">
                  <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Delivers to {deliveryInfo.city}
                      {deliveryInfo.state ? `, ${deliveryInfo.state}` : ''} ({deliveryInfo.pincode})
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 pl-5">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Estimated by <strong>{deliveryInfo.dateRange}</strong></span>
                  </p>
                </div>
              )}
            </div>

            {/* 6. ENTERPRISE ACCORDIONS (BREATHABLE PRODUCT DETAILS) */}
            <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-stone-200/90 dark:border-stone-800 divide-y divide-stone-200/80 dark:divide-stone-800 overflow-hidden">

              {/* Accordion 1: Description & Story */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('description')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                >
                  <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white">
                    About This Piece
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                      openSections.description ? 'rotate-180 text-[#B81D24]' : ''
                    }`}
                  />
                </button>
                {openSections.description && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed font-body animate-fadeIn">
                    {product.description}
                  </div>
                )}
              </div>

              {/* Accordion 2: Specifications */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('specs')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                >
                  <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white">
                    Product Specifications
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                      openSections.specs ? 'rotate-180 text-[#B81D24]' : ''
                    }`}
                  />
                </button>
                {openSections.specs && (
                  <div className="px-4 pb-4 space-y-1.5 text-xs animate-fadeIn">
                    {specEntries.length > 0 ? (
                      specEntries.map(([k, v], i) => (
                        <div
                          key={i}
                          className="flex justify-between gap-4 py-1.5 border-b border-stone-100 dark:border-neutral-800 last:border-b-0"
                        >
                          <span className="font-medium text-stone-500 dark:text-stone-400 shrink-0">{k}</span>
                          <span className="font-semibold text-stone-800 dark:text-stone-200 text-right">{v}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-stone-600 dark:text-stone-300 text-xs py-1 leading-relaxed">
                        {isJewelry
                          ? 'Anti-tarnish water-resistant finish, lightweight daily wear, skin-safe.'
                          : 'Handpicked Scoop Storey quality curation, protective bubble-wrapped packaging, pan-India dispatch.'}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Accordion 3: What's Included */}
              {Array.isArray(product.includes) && product.includes.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => toggleSection('includes')}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                  >
                    <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white">
                      What&apos;s Included ({product.includes.length})
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                        openSections.includes ? 'rotate-180 text-[#B81D24]' : ''
                      }`}
                    />
                  </button>
                  {openSections.includes && (
                    <div className="px-4 pb-4 space-y-2 text-xs animate-fadeIn">
                      {product.includes.map((inc, i) => (
                        <div key={i} className="flex items-center gap-2 text-stone-700 dark:text-stone-300 font-medium">
                          <Check className="w-3.5 h-3.5 text-[#B81D24] shrink-0" />
                          <span>{inc}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Accordion 4: Mystery Scoop 54-Item Chart */}
              {product.category === 'Mystery Scoops' && (
                <div>
                  <button
                    type="button"
                    onClick={() => toggleSection('scoopChart')}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                  >
                    <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Official 54-Item Scoop Chart</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                        openSections.scoopChart ? 'rotate-180 text-[#B81D24]' : ''
                      }`}
                    />
                  </button>
                  {openSections.scoopChart && (
                    <div className="px-4 pb-4 space-y-2.5 max-h-72 overflow-y-auto text-xs animate-fadeIn">
                      {MYSTERY_SCOOP_CATEGORIES.map(cat => (
                        <div key={cat.id} className="p-3 rounded-xl bg-stone-50 dark:bg-neutral-800/60 border border-stone-200/80 dark:border-neutral-700">
                          <div className="flex items-center justify-between mb-2 font-bold text-stone-900 dark:text-white">
                            <span className="flex items-center gap-1.5 text-xs">
                              <span>{cat.icon}</span>
                              <span>{cat.title}</span>
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-[#B81D24] dark:text-rose-300 font-bold">
                              {cat.badge}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] text-stone-700 dark:text-stone-300">
                            {cat.items.map(item => (
                              <div key={item.id} className="flex items-center gap-1.5 truncate p-1 rounded-md bg-white dark:bg-neutral-900 border border-stone-200/70 dark:border-neutral-800">
                                <span className="text-xs shrink-0">{item.icon}</span>
                                <span className="font-medium truncate">{item.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Accordion 5: Shipping, COD & Packaging */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('shipping')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                >
                  <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white">
                    Shipping, COD &amp; Packaging
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                      openSections.shipping ? 'rotate-180 text-[#B81D24]' : ''
                    }`}
                  />
                </button>
                {openSections.shipping && (
                  <div className="px-4 pb-4 space-y-1.5 text-xs text-stone-600 dark:text-stone-300 animate-fadeIn">
                    <p>• <strong>Shipping:</strong> {shippingCopy.bannerText}.</p>
                    <p>• <strong>Payment Options:</strong> 100% Prepaid UPI (Free Mystery Charm), Partial COD, and Full Cash on Delivery.</p>
                    <p>• <strong>ASMR Reel Packing:</strong> Request an Instagram Reel packing video for your order inside checkout!</p>
                  </div>
                )}
              </div>

              {/* Accordion 6: Verified Customer Reviews */}
              <div ref={reviewsSectionRef}>
                <button
                  type="button"
                  onClick={() => toggleSection('reviews')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-stone-50/60 dark:hover:bg-neutral-800/40 transition"
                >
                  <span className="font-display font-bold text-xs sm:text-sm text-stone-900 dark:text-white flex items-center gap-2">
                    <span>Customer Reviews</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {typeof activeRating === 'number' ? activeRating.toFixed(1) : activeRating} ({productReviews.length})
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                      openSections.reviews ? 'rotate-180 text-[#B81D24]' : ''
                    }`}
                  />
                </button>

                {openSections.reviews && (
                  <div className="px-4 pb-4 space-y-3 text-xs animate-fadeIn">
                    <div className="p-3 rounded-xl bg-stone-50 dark:bg-neutral-800/70 border border-stone-200/80 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-display font-bold text-stone-900 dark:text-white">
                          {typeof activeRating === 'number' ? activeRating.toFixed(1) : activeRating}
                        </span>
                        <div className="flex text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${s <= Math.round(Number(activeRating)) ? 'fill-amber-400' : 'text-stone-300 dark:text-stone-600'}`}
                            />
                          ))}
                        </div>
                        <span className="text-stone-500 font-medium">
                          ({productReviews.length} {productReviews.length === 1 ? 'review' : 'reviews'})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playPop(500);
                          if (onOpenReviewModal) onOpenReviewModal(product);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#B81D24] hover:bg-[#9B151C] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <PenTool className="w-3 h-3" />
                        <span>Write Review</span>
                      </button>
                    </div>

                    {productReviews.length === 0 ? (
                      <div className="text-center py-5 px-4 bg-stone-50/70 dark:bg-neutral-800/40 rounded-xl border border-dashed border-stone-200 dark:border-neutral-700 space-y-1.5">
                        <p className="font-bold text-stone-700 dark:text-stone-300">No reviews yet</p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          Be the first verified buyer to share unboxing photos!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {productReviews.map((rev) => (
                          <div
                            key={rev.id}
                            className="p-3 rounded-xl bg-stone-50/70 dark:bg-neutral-800/70 border border-stone-200/70 dark:border-neutral-700 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <div className="flex text-amber-400">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300 dark:text-stone-600'}`}
                                    />
                                  ))}
                                </div>
                                <span className="font-bold text-stone-900 dark:text-white">{rev.customerName}</span>
                                {rev.verifiedBuyer && (
                                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded-full inline-flex items-center gap-0.5">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-stone-400">{rev.date || 'Recently'}</span>
                            </div>

                            {rev.title && (
                              <h5 className="font-bold text-stone-900 dark:text-white">&ldquo;{rev.title}&rdquo;</h5>
                            )}
                            <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{rev.comment}</p>

                            {rev.images && rev.images.length > 0 && (
                              <div className="flex items-center gap-2 pt-1">
                                {rev.images.map((img, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setDetailLightboxImg(img)}
                                    className="w-12 h-12 rounded-lg overflow-hidden border border-stone-200 dark:border-neutral-700 cursor-pointer hover:opacity-80 transition"
                                  >
                                    <img src={img} alt="review attachment" className="w-full h-full object-cover" />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <p className="text-center text-[11px] text-stone-500 dark:text-stone-400 font-medium pt-1">
              Hand-packed with care &amp; complimentary cute touches by Tanu 🎀
            </p>
          </div>
        </div>

        {/* FULL-WIDTH RELATED PRODUCTS SECTION (CLEAN 4-COLUMN BOUTIQUE GRID) */}
        {relatedProducts.length > 0 && (
          <div className="mt-12 pt-8 border-t border-stone-200/80 dark:border-stone-800 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-stone-900 dark:text-white">
                  You May Also Love
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Handpicked pieces that pair beautifully with this item
                </p>
              </div>
              <button
                type="button"
                onClick={() => (onSelectCollection ? onSelectCollection(product.collection || product.category) : onClose())}
                className="text-xs font-bold text-[#B81D24] hover:underline cursor-pointer"
              >
                Explore Collection →
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => {
                    soundFX.playPop(520);
                    if (onSelectProduct) onSelectProduct(rel);
                  }}
                  className="group rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden border border-stone-200/90 dark:border-stone-800 hover:border-[#B81D24] hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-stone-100 dark:bg-neutral-800">
                    <img
                      src={rel.image || rel.images?.[0] || '/images/deluxe-giftbox.webp'}
                      alt={rel.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/deluxe-giftbox.webp';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 space-y-1">
                    <h3 className="font-display font-semibold text-xs sm:text-sm text-stone-900 dark:text-white truncate">
                      {rel.name}
                    </h3>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-white">
                        ₹{rel.priceINR || rel.price}
                      </span>
                      <span className="text-[10px] font-bold text-[#B81D24] group-hover:underline">
                        View →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MOBILE STICKY BOTTOM ADD-TO-BAG BAR (CLEAN & UNOBSTRUCTED) */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] flex items-center gap-2.5">
          <div className="flex items-center rounded-full bg-stone-100 dark:bg-neutral-800 border border-stone-200 dark:border-neutral-700 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setQuantity(Math.max(1, quantity - 1));
                soundFX.playPop(420);
              }}
              className="w-7 h-7 rounded-full bg-white dark:bg-neutral-700 flex items-center justify-center font-bold text-stone-800 dark:text-white text-xs shadow-2xs"
              aria-label="Decrease quantity"
            >
              -
            </button>
            <span className="w-7 text-center font-display font-bold text-xs text-stone-900 dark:text-white">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuantity(Math.min(20, quantity + 1));
                soundFX.playPop(520);
              }}
              className="w-7 h-7 rounded-full bg-white dark:bg-neutral-700 flex items-center justify-center font-bold text-stone-800 dark:text-white text-xs shadow-2xs"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`px-3.5 py-3 rounded-full font-display font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-1 border-2 cursor-pointer shrink-0 ${
              justAdded
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-neutral-900 border-[#B81D24] text-[#B81D24]'
            }`}
            aria-label="Add to Bag"
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>+ Bag</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 py-3 px-4 rounded-full font-display font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer bg-[#B81D24] hover:bg-[#9B151C] text-white"
          >
            <span className="truncate">⚡ Buy Now • ₹{totalPrice}</span>
          </button>
        </div>
      </div>

      {/* FULLSCREEN PHOTO / REVIEW LIGHTBOX */}
      {detailLightboxImg && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetailLightboxImg(null)}
        >
          <div
            className="relative max-w-xl w-full max-h-[85vh] bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden shadow-2xl border border-stone-200 dark:border-neutral-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDetailLightboxImg(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 hover:bg-black text-white transition cursor-pointer"
              aria-label="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={detailLightboxImg}
              alt="Full product preview"
              className="w-full max-h-[82vh] object-contain bg-neutral-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}
