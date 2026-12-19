import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  RotateCcw, 
  Image as ImageIcon, 
  Images, 
  Palette, 
  ListChecks, 
  Package, 
  Search, 
  Download, 
  Upload, 
  Lock, 
  Unlock,
  Sliders,
  Sparkles,
  Check,
  ShoppingBag,
  Phone,
  MapPin,
  Copy,
  Clock,
  ExternalLink,
  Receipt,
  FileText,
  QrCode,
  CreditCard,
  RefreshCw,
  Tags,
  Layers,
  GitMerge,
  ChevronRight,
  AlertCircle,
  Video,
  Play,
  Heart,
  Film,
  Key,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  Bell,
  Mail,
  Send,
  Volume2,
  Smartphone,
  Printer,
  Truck,
  Menu,
  BarChart3,
  TrendingUp,
  Users,
  Boxes,
  Percent,
  Camera,
  CheckCircle2
} from 'lucide-react';
import { soundFX } from '../utils/audio';
import AdminSidebar from './admin/AdminSidebar';
import AdminDashboardOverview from './admin/AdminDashboardOverview';
import AdminCommandPalette from './admin/AdminCommandPalette';
import AdminCustomerCRM from './admin/AdminCustomerCRM';
import AdminInventoryStock from './admin/AdminInventoryStock';
import AdminPackingSlipModal from './admin/AdminPackingSlipModal';
import AdminDiscountsCMS from './admin/AdminDiscountsCMS';
import AdminAnalyticsLive from './admin/AdminAnalyticsLive';
import AdminReviewsManager from './admin/AdminReviewsManager';
import { useReviews } from '../utils/reviewStore';
import { categoryToSlug } from '../data/storeData';
import { useStoreOrders, exportOrdersToCourierCSV } from '../utils/orderStore';
import { usePaymentSettings, getQrDisplayUrl } from '../utils/paymentStore';
import { 
  getNotificationSettings, 
  fetchNotificationSettingsFromCloud,
  saveNotificationSettings, 
  testTelegram, 
  testEmail,
  testCustomerEmail,
  ORDER_BROADCAST_CHANNEL 
} from '../utils/notificationService';
import { saveStoredProducts } from '../utils/productStore';
import { uploadImageToCloud, uploadVideoToCloud } from '../utils/apiClient';
import { useStoreReels, captureVideoPoster } from '../utils/reelsStore';
import { 
  getStoredCategories, 
  saveStoredCategories, 
  slugifyCategory, 
  resetStoredCategories,
  deleteStoredCategory,
  getDeletedCategoryNames,
  removeCategoryFromDeleted,
  fetchCategoriesFromCloud,
  DEFAULT_CATEGORY_METADATA,
  resolveCategoryCoverImage
} from '../utils/categoryStore';
import { CATEGORY_ICONS_DATA } from './CategoryIconsBar';
import WhatsAppIcon from './WhatsAppIcon';

const PRESET_LOCAL_IMAGES = [
  { label: 'Pearl Pendant', url: '/images/pendants/pearl-pendant.webp' },
  { label: 'Monalisa Gem', url: '/images/pendants/monalisa-pendant.webp' },
  { label: 'Sunburst Pendant', url: '/images/pendants/sun-pendant.webp' },
  { label: 'Bow Heart Pendant', url: '/images/pendants/bow-heart-pendant.webp' },
  { label: 'Heart Pendant', url: '/images/pendants/heart-pendant.webp' },
  { label: 'Little Heart', url: '/images/pendants/little-heart-pendant.webp' },
  { label: 'Rose Heart', url: '/images/pendants/rose-heart-pendant.webp' },
  { label: 'Snake Chain Pendant', url: '/images/pendants/snake-chain-pendant.webp' },
  { label: 'Pendants Collection', url: '/images/pendants.webp' },
  { label: 'Bracelets Collection', url: '/images/charm-bracelets.webp' },
  { label: 'Anklets Collection', url: '/images/bracelets-anklets.webp' },
  { label: 'Butterfly Charm Bracelet', url: '/images/bracelets/butterfly-charm-bracelet.webp' },
  { label: 'Scoop Bowl', url: '/images/scoop-bowl.webp' },
  { label: 'Deluxe Gift Box', url: '/images/deluxe-giftbox.webp' },
  { label: 'Eye Masks Collection', url: '/images/eyemasks-skincare.webp' },
  { label: 'Self-Care Essentials', url: '/images/eyemasks-skincare.webp' },
  { label: 'Korean wallets and bags', url: '/images/korean-wallets.webp' },
  { label: 'ASMR Packing Stage', url: '/images/asmr-packing.webp' }
];

const PRESET_COLORS = [
  { name: '18K Yellow Gold', hex: '#E5C158' },
  { name: 'Rose Gold', hex: '#E0A899' },
  { name: 'Silver Shimmer', hex: '#D8D8D8' },
  { name: 'Baby Pink', hex: '#FFCAD4' },
  { name: 'Yellow', hex: '#FACC15' },
  { name: 'Blush Pink', hex: '#FFB6C1' },
  { name: 'Ivory White', hex: '#FFFDD0' },
  { name: 'Lavender Mist', hex: '#E6E6FA' },
  { name: 'Matcha Mint', hex: '#C1E1C1' },
  { name: 'Midnight Black', hex: '#2A2A2A' }
];

// Lightweight image compression helper for fast device uploads & lean localStorage/IndexedDB persistence
// Formats product images to standard 4:5 aspect ratio (800 × 1000 px) with clean white background fill
const compressImage = (file, targetWidth = 800, targetHeight = 1000, quality = 0.85) => {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        // Fill background white so transparent PNGs render cleanly
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        // Center and cover: maintain aspect ratio, fill canvas, center image
        const srcAspect = img.width / img.height;
        const targetAspect = targetWidth / targetHeight;

        let drawWidth, drawHeight, offsetX, offsetY;
        if (srcAspect > targetAspect) {
          drawHeight = targetHeight;
          drawWidth = img.width * (targetHeight / img.height);
          offsetX = (targetWidth - drawWidth) / 2;
          offsetY = 0;
        } else {
          drawWidth = targetWidth;
          drawHeight = img.height * (targetWidth / img.width);
          offsetX = 0;
          offsetY = (targetHeight - drawHeight) / 2;
        }

        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

        // Always compress to JPEG at specified quality (crisp 800x1000 4:5 standard)
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target?.result || null);
      img.src = e.target?.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
};

// Admin passcode storage configuration
export const ADMIN_PASSCODE_KEY = 'bhaskar_admin_passcode_v1';
export const DEFAULT_PASSCODE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_PASSCODE)
  ? import.meta.env.VITE_ADMIN_PASSCODE.trim()
  : 'scoop123';

export function getAdminPasscode() {
  try {
    const val = localStorage.getItem(ADMIN_PASSCODE_KEY);
    if (val && val.trim()) return val.trim();
  } catch (err) {
    console.error('Error reading admin passcode:', err);
  }
  return DEFAULT_PASSCODE;
}

export function saveAdminPasscode(newPasscode) {
  try {
    localStorage.setItem(ADMIN_PASSCODE_KEY, newPasscode.trim());
    return true;
  } catch (err) {
    console.error('Error saving admin passcode:', err);
    return false;
  }
}

export function resetAdminPasscode() {
  try {
    localStorage.removeItem(ADMIN_PASSCODE_KEY);
    return true;
  } catch (err) {
    console.error('Error resetting admin passcode:', err);
    return false;
  }
}

export default function AdminPanel({
  isOpen,
  onClose,
  products,
  onUpdateProduct,
  onUpdateProductsBatch,
  onAddProduct,
  onDeleteProduct,
  onDeleteProductsBatch,
  onResetDefaults
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const isAuth = sessionStorage.getItem('bhaskar_admin_auth') === 'true';
    const authTime = Number(sessionStorage.getItem('bhaskar_admin_auth_time') || 0);
    const THIRTY_MINUTES = 30 * 60 * 1000;
    if (isAuth && (Date.now() - authTime) < THIRTY_MINUTES) {
      sessionStorage.setItem('bhaskar_admin_auth_time', String(Date.now()));
      return true;
    }
    sessionStorage.removeItem('bhaskar_admin_auth');
    sessionStorage.removeItem('bhaskar_admin_auth_time');
    return false;
  });
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [showLoginPasscode, setShowLoginPasscode] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);

  // Security & Passcode Change Form States
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState('');

  // Primary navigation: 'dashboard' | 'orders' | 'products' | 'categories' | 'edit' | 'new' | 'payments' | 'reels' | 'security' | 'alerts'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [toastMessage, setToastMessage] = useState('');
  const [copiedOrderId, setCopiedOrderId] = useState(null);
  const [printingOrder, setPrintingOrder] = useState(null);
  const [viewingReceiptImage, setViewingReceiptImage] = useState(null);

  // Global Ctrl+K / Cmd+K Spotlight Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSpotlightNavigate = (tab, itemId) => {
    setActiveTab(tab);
    if (tab === 'orders' && itemId) {
      setOrderSearchQuery(itemId);
    } else if (tab === 'products' && itemId) {
      setSearchQuery(itemId);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Orders store hook
  const { orders, refreshOrders, updateStatus, updateTracking, deleteOrder, clearOrders } = useStoreOrders();
  const { pendingCount: pendingReviewsCount } = useReviews();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [trackingDrafts, setTrackingDrafts] = useState({});

  const pendingOrdersCount = useMemo(() => {
    return orders.filter(o => {
      const st = (o.status || '').toLowerCase();
      return !st.includes('delivered') && !st.includes('cancelled');
    }).length;
  }, [orders]);

  const handleUpdateTrackingDraft = (orderId, field, value) => {
    setTrackingDrafts(prev => ({
      ...prev,
      [orderId]: {
        ...(prev[orderId] || {}),
        [field]: value
      }
    }));
  };

  const handleSaveTracking = (orderId) => {
    const draft = trackingDrafts[orderId] || {};
    const ord = orders.find(o => o.orderId === orderId);
    if (!ord) return;

    const courier = draft.courierName !== undefined ? draft.courierName : (ord.courierName || 'Delhivery');
    const awb = draft.trackingNumber !== undefined ? draft.trackingNumber.trim() : (ord.trackingNumber || '');

    updateTracking(orderId, {
      status: awb ? 'Dispatched / In Transit' : ord.status,
      courierName: courier,
      trackingNumber: awb
    });

    soundFX.playSuccess();
    showToast(`Tracking saved for #${orderId}! 🚚`);
  };

  const handleExportCourierCSV = () => {
    if (orders.length === 0) {
      showToast('No orders to export!');
      return;
    }
    soundFX.playPop(520);
    exportOrdersToCourierCSV(filteredOrders.length > 0 ? filteredOrders : orders);
    showToast('Downloaded Courier / Shiprocket CSV! 📦');
  };

  const handlePrintPackingSlip = (order) => {
    soundFX.playPop(500);
    setPrintingOrder(order);
  };

  // Auto-refresh orders whenever Admin Panel opens
  useEffect(() => {
    if (isOpen) {
      refreshOrders();
    }
  }, [isOpen, refreshOrders]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    soundFX.playPop(550);
    await refreshOrders();
    showToast('Orders refreshed from cloud! 🎀');
    setTimeout(() => setIsRefreshing(false), 600);
  };

  // Notification & Alerts State
  const [notifSettings, setNotifSettings] = useState(() => getNotificationSettings());
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingCustomerEmail, setTestingCustomerEmail] = useState(false);

  // Sync notification settings from cloud on mount
  useEffect(() => {
    fetchNotificationSettingsFromCloud().then(cloud => {
      if (cloud) setNotifSettings(cloud);
    });
  }, []);

  // Real-time Order Listener for Cash Register Chime & Instant Notification
  useEffect(() => {
    const handleOrderArrival = (order) => {
      refreshOrders();
      const settings = getNotificationSettings();
      if (settings.sound.enabled) {
        soundFX.playCashRegister();
        if (settings.sound.vibrate && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([250, 100, 250]);
        }
      }
      showToast(`🎉 New Order: #${order.orderId} (₹${order.totalINR}) from ${order.customer?.fullName || 'Customer'}!`);
    };

    let bc = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel(ORDER_BROADCAST_CHANNEL);
      bc.onmessage = (event) => {
        if (event.data?.type === 'NEW_ORDER' && event.data.order) {
          handleOrderArrival(event.data.order);
        }
      };
    }

    const handleStorage = (e) => {
      if (e.key === 'bhaskar_last_order_broadcast' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          refreshOrders();
          const settings = getNotificationSettings();
          if (settings.sound.enabled) {
            soundFX.playCashRegister();
          }
          showToast(`🔔 New Order Detected: #${parsed.orderId}`);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshOrders]);

  const handleSaveNotifications = async (e) => {
    e?.preventDefault();
    await saveNotificationSettings(notifSettings);
    soundFX.playSuccess();
    showToast('Alert settings saved & synced across all customer devices! ✨');
  };

  const handleTestTelegram = async () => {
    if (!notifSettings.telegram.botToken || !notifSettings.telegram.chatId) {
      showToast('⚠️ Please enter Telegram Bot Token and Chat ID first!');
      return;
    }
    setTestingTelegram(true);
    soundFX.playPop(500);
    const result = await testTelegram(notifSettings.telegram.botToken, notifSettings.telegram.chatId);
    setTestingTelegram(false);
    if (result.success) {
      soundFX.playCashRegister();
      showToast('✅ Test Telegram alert sent! Check your Telegram app 📲');
    } else {
      showToast(`❌ Telegram error: ${result.error || 'Failed to send'}`);
    }
  };

  const handleTestEmail = async () => {
    if (!notifSettings.email.recipientEmail) {
      showToast('⚠️ Please enter your destination email address!');
      return;
    }
    setTestingEmail(true);
    soundFX.playPop(500);
    const result = await testEmail(
      notifSettings.email.recipientEmail,
      notifSettings.email.provider,
      notifSettings.email.formspreeUrl || notifSettings.email.customWebhookUrl,
      notifSettings.email.web3formsAccessKey
    );
    setTestingEmail(false);
    if (result.success) {
      soundFX.playCashRegister();
      showToast(`✅ Test email sent to ${notifSettings.email.recipientEmail}! Check your inbox 📬`);
    } else {
      showToast(`❌ Email error: ${result.error || 'Failed to send'}`);
    }
  };

  const handleTestCustomerEmail = async () => {
    const targetEmail = notifSettings.email.recipientEmail || 'scoopstorey77@gmail.com';
    setTestingCustomerEmail(true);
    soundFX.playPop(500);
    const result = await testCustomerEmail(
      targetEmail,
      notifSettings.email.web3formsAccessKey,
      notifSettings.email.resendApiKey
    );
    setTestingCustomerEmail(false);
    if (result.success) {
      soundFX.playCashRegister();
      showToast(`✅ Sample Customer Receipt sent to ${targetEmail}! Check your inbox 💌`);
    } else {
      showToast(`❌ Customer email error: ${result.error || 'Failed to send'}`);
    }
  };

  const handleTestChime = () => {
    soundFX.playCashRegister();
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    showToast('🔔 Cha-Ching! New order chime test.');
  };

  // Reels store hook & management states
  const { reels, updateReel, addReel, deleteReel, resetReels } = useStoreReels();
  const [editingReel, setEditingReel] = useState(null);
  const [reelFormData, setReelFormData] = useState({
    id: '',
    title: '',
    views: '480K',
    likes: '42K',
    comments: '1,200',
    audio: 'Original Audio - Scoop Storey (ASMR)',
    tag: '#mysteryscoop #asmrpacking #satisfying',
    image: '',
    videoUrl: '',
    instagramUrl: 'https://www.instagram.com/scoopstorey/'
  });
  const [videoUploading, setVideoUploading] = useState(false);
  const [posterUploading, setPosterUploading] = useState(false);
  const [quickUploadReelId, setQuickUploadReelId] = useState(null);
  const quickVideoInputRef = useRef(null);
  const reelModalVideoInputRef = useRef(null);
  const reelModalImageInputRef = useRef(null);

  const handleOpenEditReel = (reel) => {
    soundFX.playPop(520);
    setEditingReel(reel);
    setReelFormData({
      id: reel.id,
      title: reel.title || '',
      views: reel.views || '500K',
      likes: reel.likes || '45K',
      comments: reel.comments || '1,200',
      audio: reel.audio || 'Original Audio • Tanu ASMR',
      tag: reel.tag || '',
      image: reel.image || '',
      videoUrl: reel.videoUrl || '',
      instagramUrl: reel.instagramUrl || 'https://www.instagram.com/scoopstorey/'
    });
  };

  const handleOpenAddReel = () => {
    soundFX.playPop(550);
    const newId = `reel-${Date.now()}`;
    setEditingReel({ id: newId, isNew: true });
    setReelFormData({
      id: newId,
      title: 'Packing 5x Scoop Order for @customer 🎀',
      views: '120K',
      likes: '14.5K',
      comments: '420',
      audio: 'Original Audio - Tanu ASMR',
      tag: '#mysteryscoop #asmrpacking #scoopstorey',
      image: '/images/asmr-packing.webp',
      videoUrl: '',
      instagramUrl: 'https://www.instagram.com/scoopstorey/'
    });
  };

  const handleSaveReel = (e) => {
    e?.preventDefault();
    if (!reelFormData.title.trim()) {
      showToast('Please enter a reel title');
      return;
    }

    if (editingReel?.isNew) {
      addReel(reelFormData);
      showToast('New ASMR Reel created! 🎥');
    } else {
      updateReel(reelFormData);
      showToast('Reel updated successfully! ✨');
    }

    soundFX.playSuccess();
    setEditingReel(null);
  };

  const handleDeleteReel = (reelId) => {
    const confirm = window.confirm('Are you sure you want to delete this Reel?');
    if (!confirm) return;
    deleteReel(reelId);
    showToast('Reel deleted');
    soundFX.playPop(420);
    if (editingReel?.id === reelId) setEditingReel(null);
  };

  const handleReelVideoUpload = async (file, targetId = null) => {
    if (!file || !file.type.startsWith('video/')) {
      showToast('Please select a valid video file (.mp4, .webm, .mov)');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert('This video is over 50MB. Please select a clip under 50MB for smooth mobile playback, or enter an Instagram link directly.');
      return;
    }

    setVideoUploading(true);
    soundFX.playPop(520);
    showToast('Uploading video to Cloud CDN... ☁️');

    let videoCdnUrl = null;
    let posterDataUrl = null;

    // 1. Upload to Railway Persistent Volume
    try {
      const res = await uploadVideoToCloud(file);
      if (res?.success && res?.url) {
        videoCdnUrl = res.url;
      }
    } catch (e) {
      console.warn('Video upload failed:', e);
    }

    // 2. Generate cover frame automatically
    try {
      posterDataUrl = await captureVideoPoster(file);
    } catch (e) {
      console.warn('Poster frame capture error:', e);
    }

    // 3. Fallback: if media upload failed and file <= 15MB, use data URL safely
    if (!videoCdnUrl && file.size <= 15 * 1024 * 1024) {
      try {
        videoCdnUrl = await new Promise((res) => {
          const reader = new FileReader();
          reader.onload = (e) => res(e.target?.result || null);
          reader.onerror = () => res(null);
          reader.readAsDataURL(file);
        });
      } catch {
        videoCdnUrl = null;
      }
    }

    if (!videoCdnUrl) {
      showToast('Cloud upload failed. Please enter a video or Instagram link.');
      setVideoUploading(false);
      return;
    }

    if (targetId) {
      const found = reels.find(r => r.id === targetId);
      if (found) {
        updateReel({
          ...found,
          videoUrl: videoCdnUrl,
          image: posterDataUrl || found.image || '/images/asmr-packing.webp'
        });
        showToast('Video saved to Reel! 🎥');
        soundFX.playSuccess();
      }
    } else {
      setReelFormData(prev => ({
        ...prev,
        videoUrl: videoCdnUrl,
        image: prev.image && prev.image !== '/images/asmr-packing.webp' ? prev.image : (posterDataUrl || prev.image || '/images/asmr-packing.webp')
      }));
      showToast('Video attached! Click Save Reel to publish.');
      soundFX.playSuccess();
    }
    setVideoUploading(false);
  };

  const handleReelPosterUpload = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setPosterUploading(true);
    soundFX.playPop(520);
    const compressed = await compressImage(file, 900, 1600, 0.85);
    if (compressed) {
      setReelFormData(prev => ({ ...prev, image: compressed }));
      showToast('Cover poster image updated! 🖼️');
      soundFX.playSuccess();
    }
    setPosterUploading(false);
  };

  // Form states for Editing or Adding a Product
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    category: 'Pendants & Chains',
    priceINR: 199,
    badge: 'Popular 🎀',
    description: '',
    image: '',
    images: [],
    colors: [],
    specifications: {},
    includes: [],
    inStock: true
  });

  // Inputs for adding new images, colors, specs, includes
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#E5C158');
  const [newColorImage, setNewColorImage] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecVal, setNewSpecVal] = useState('');
  const [newIncludeText, setNewIncludeText] = useState('');

  // Payment & QR Settings State
  const { settings: paymentSettings, updateSettings: updatePaymentSettings, reset: resetPaymentSettings } = usePaymentSettings();
  const [paymentForm, setPaymentForm] = useState(paymentSettings);

  // Sync paymentForm whenever paymentSettings change or load from PostgreSQL / localStorage
  useEffect(() => {
    if (paymentSettings) {
      setPaymentForm(paymentSettings);
    }
  }, [paymentSettings]);
  const [previewPaymentTab, setPreviewPaymentTab] = useState('partial'); // 'partial' | 'prepaid'
  const qrFileInputRef = useRef(null);
  const productFileInputRef = useRef(null);
  const colorFileInputRef = useRef(null);
  const [uploadingColorIdx, setUploadingColorIdx] = useState(null);

  // Category Store & Management
  const [categoryList, setCategoryList] = useState(getStoredCategories);

  // Sync categoryList with storage on external changes and cloud storage
  useEffect(() => {
    fetchCategoriesFromCloud().then(cloudCats => {
      if (cloudCats && Array.isArray(cloudCats)) {
        setCategoryList(cloudCats);
      }
    });

    const handleCatUpdate = (e) => {
      if (e?.detail) setCategoryList(e.detail);
      else setCategoryList(getStoredCategories());
    };
    window.addEventListener('scoop_categories_updated', handleCatUpdate);
    return () => window.removeEventListener('scoop_categories_updated', handleCatUpdate);
  }, []);

  // Dynamic list of all category names: union of categoryList AND any active categories in products
  const allCategoryNames = useMemo(() => {
    const deletedSet = new Set(getDeletedCategoryNames().map(n => n.toLowerCase().trim()));
    // Products category set (all categories that actually have products right now)
    const activeProductCategories = new Set(
      products
        .map(p => p.category?.trim())
        .filter(c => Boolean(c && !deletedSet.has(c.toLowerCase())))
    );

    // Ghost/merged categories that should never show if they have 0 products
    const ghostMergedSet = new Set([
      'eye masks', 
      'korean wallets', 
      'bottles', 
      'bracelets & anklets', 
      'eye masks & self-care'
    ]);

    const validMetaNames = categoryList
      .map(c => c.name?.trim())
      .filter(name => {
        if (!name) return false;
        const lower = name.toLowerCase();
        if (deletedSet.has(lower)) return false;
        // If it's a known ghost/merged category and has 0 products, drop it!
        if (ghostMergedSet.has(lower) && !activeProductCategories.has(name)) return false;
        return true;
      });

    // Combine valid meta names + any active categories from products that might not be in metadata yet
    const combined = Array.from(new Set([...validMetaNames, ...Array.from(activeProductCategories)]));
    return combined;
  }, [categoryList, products]);

  // Category Add/Edit Modal
  const [categoryModal, setCategoryModal] = useState({
    isOpen: false,
    mode: 'add',
    name: '',
    oldName: '',
    icon: '🎀',
    image: '',
    badge: 'New Drop 🎀',
    description: ''
  });
  const [categoryImageUploading, setCategoryImageUploading] = useState(false);
  const categoryImageInputRef = useRef(null);

  // Delete Category Confirmation Modal
  const [deleteCategoryModal, setDeleteCategoryModal] = useState({
    isOpen: false,
    categoryName: '',
    reassignTo: 'Mystery Scoops',
    deleteMode: 'reassign' // 'reassign' | 'deleteProducts'
  });

  // Merge Category Modal
  const [mergeCategoryModal, setMergeCategoryModal] = useState({
    isOpen: false,
    sourceCategory: '',
    targetCategory: '',
    customTargetName: '',
    isCustomTarget: false,
    deleteSourceAfterMerge: true
  });

  // Bulk Move Modal
  const [bulkMoveModal, setBulkMoveModal] = useState({
    isOpen: false,
    selectedProductIds: [],
    targetCategory: ''
  });

  const handleOpenAddCategoryModal = () => {
    setCategoryModal({
      isOpen: true,
      mode: 'add',
      name: '',
      oldName: '',
      icon: '🎀',
      image: '',
      badge: 'New Drop 🎀',
      description: ''
    });
    soundFX.playPop(500);
  };

  const handleOpenEditCategoryModal = (cat) => {
    let currentImg = cat.image || '';
    if (!currentImg) {
      const foundPreset = CATEGORY_ICONS_DATA.find(c => c.category?.toLowerCase() === cat.name?.toLowerCase());
      if (foundPreset?.image) {
        currentImg = foundPreset.image;
      }
    }
    setCategoryModal({
      isOpen: true,
      mode: 'edit',
      name: cat.name,
      oldName: cat.name,
      icon: cat.icon || '✨',
      image: currentImg,
      badge: cat.badge || '',
      description: cat.description || ''
    });
    soundFX.playPop(500);
  };

  const handleCategoryImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }
    setCategoryImageUploading(true);
    soundFX.playPop(520);
    try {
      const compressedDataUrl = await compressImage(file, 600, 600, 0.85);
      if (!compressedDataUrl) {
        setCategoryImageUploading(false);
        return;
      }
      let finalUrl = compressedDataUrl;

      // 1. Upload compressed category image to Railway Persistent Volume
      try {
        const res = await uploadImageToCloud(compressedDataUrl || file, 'categories');
        if (res?.success && res?.url) {
          finalUrl = res.url;
        }
      } catch (err) {
        console.warn('Category upload error:', err);
      }

      setCategoryModal(prev => ({ ...prev, image: finalUrl }));
      soundFX.playSuccess();
      showToast('Category image uploaded! 🖼️');
    } catch (err) {
      console.error('Category upload failed:', err);
      showToast('Failed to upload category image');
    } finally {
      setCategoryImageUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSaveCategorySubmit = (e) => {
    e?.preventDefault();
    const trimmedName = categoryModal.name.trim();
    if (!trimmedName) {
      showToast('Please enter a category name');
      return;
    }

    if (categoryModal.mode === 'add') {
      if (allCategoryNames.some(c => c.toLowerCase() === trimmedName.toLowerCase())) {
        showToast('A category with this name already exists');
        return;
      }
      removeCategoryFromDeleted(trimmedName);
      const newCat = {
        id: slugifyCategory(trimmedName),
        name: trimmedName,
        icon: categoryModal.icon || '🎀',
        image: categoryModal.image || '/images/deluxe-giftbox.webp',
        badge: categoryModal.badge || 'New Drop 🎀',
        description: categoryModal.description || `Cute ${trimmedName} collection.`,
        isDefault: false
      };
      const updated = [...categoryList, newCat];
      setCategoryList(updated);
      saveStoredCategories(updated);
      showToast(`Category "${trimmedName}" created! ✨`);
    } else {
      const oldName = categoryModal.oldName;
      const nameChanged = oldName !== trimmedName;

      if (nameChanged && allCategoryNames.some(c => c.toLowerCase() === trimmedName.toLowerCase() && c.toLowerCase() !== oldName.toLowerCase())) {
        showToast('Another category already uses this name');
        return;
      }

      let foundMatch = false;
      let updated = categoryList.map(c => {
        if (c && c.name && c.name.trim().toLowerCase() === oldName.trim().toLowerCase()) {
          foundMatch = true;
          return {
            ...c,
            id: slugifyCategory(trimmedName),
            name: trimmedName,
            icon: categoryModal.icon || c.icon || '✨',
            image: categoryModal.image !== undefined ? categoryModal.image : (c.image || '/images/deluxe-giftbox.webp'),
            badge: categoryModal.badge,
            description: categoryModal.description
          };
        }
        return c;
      });

      if (!foundMatch && !updated.some(c => c && c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
        updated.push({
          id: slugifyCategory(trimmedName),
          name: trimmedName,
          icon: categoryModal.icon || '✨',
          image: categoryModal.image || '/images/deluxe-giftbox.webp',
          badge: categoryModal.badge || '',
          description: categoryModal.description || '',
          isDefault: false
        });
      }

      setCategoryList(updated);
      saveStoredCategories(updated);

      if (nameChanged) {
        removeCategoryFromDeleted(trimmedName);
        const affected = products.filter(p => p.category === oldName);
        if (affected.length > 0) {
          const updatedBatch = affected.map(p => ({ ...p, category: trimmedName }));
          if (typeof onUpdateProductsBatch === 'function') {
            onUpdateProductsBatch(updatedBatch);
          } else {
            updatedBatch.forEach(p => onUpdateProduct(p));
          }
        }
        showToast(`Category renamed & ${affected.length} products updated! ✨`);
      } else {
        showToast(`Category "${trimmedName}" updated! ✨`);
      }
    }

    setCategoryModal(prev => ({ ...prev, isOpen: false }));
    soundFX.playSuccess();
  };

  const handleOpenMergeCategoryModal = (presetSource = '') => {
    const defaultSource = presetSource || (allCategoryNames[0] || '');
    const defaultTarget = allCategoryNames.find(c => c !== defaultSource) || '';
    setMergeCategoryModal({
      isOpen: true,
      sourceCategory: defaultSource,
      targetCategory: defaultTarget,
      customTargetName: '',
      isCustomTarget: false,
      deleteSourceAfterMerge: true
    });
    soundFX.playPop(500);
  };

  const handleMergeCategorySubmit = (e) => {
    e?.preventDefault();
    const source = mergeCategoryModal.sourceCategory?.trim();
    const target = mergeCategoryModal.isCustomTarget 
      ? mergeCategoryModal.customTargetName?.trim() 
      : mergeCategoryModal.targetCategory?.trim();

    if (!source) {
      showToast('Please select a source category');
      return;
    }
    if (!target) {
      showToast('Please select or enter a destination category');
      return;
    }
    if (source.toLowerCase() === target.toLowerCase()) {
      showToast('Source and destination categories must be different');
      return;
    }

    // 1. Reassign all products from source to target in a single batch
    const affected = products.filter(p => p.category === source);
    if (affected.length > 0) {
      const updatedBatch = affected.map(p => ({ ...p, category: target }));
      if (typeof onUpdateProductsBatch === 'function') {
        onUpdateProductsBatch(updatedBatch);
      } else {
        updatedBatch.forEach(p => onUpdateProduct(p));
      }
    }

    // 2. Update category list
    let updatedCategories = [...categoryList];
    
    // If target doesn't exist in metadata, create it
    if (!updatedCategories.some(c => c.name.toLowerCase() === target.toLowerCase())) {
      const sourceMeta = updatedCategories.find(c => c.name === source);
      updatedCategories.push({
        id: slugifyCategory(target),
        name: target,
        icon: sourceMeta?.icon || '🎀',
        image: sourceMeta?.image || '/images/deluxe-giftbox.webp',
        badge: 'Merged Collection 🎀',
        description: `Explore our unified ${target} collection.`,
        isDefault: false
      });
      removeCategoryFromDeleted(target);
    }

    // Always remove source category permanently on merge and record tombstone so it never lingers as a 0-product ghost
    deleteStoredCategory(source);
    updatedCategories = updatedCategories.filter(c => c.name.toLowerCase().trim() !== source.toLowerCase().trim());
    saveStoredCategories(updatedCategories);

    setCategoryList(updatedCategories);

    setMergeCategoryModal(prev => ({ ...prev, isOpen: false }));
    soundFX.playSuccess();
    showToast(`✨ Merged "${source}" into "${target}"! (${affected.length} products updated)`);
  };

  const handleCleanEmptyCategories = () => {
    const activeCats = new Set(products.map(p => p.category?.trim().toLowerCase()).filter(Boolean));
    const emptyCats = categoryList.filter(c => !activeCats.has(c.name.trim().toLowerCase()));
    if (emptyCats.length === 0) {
      showToast('All collections are active with products! No empty collections found. ✨');
      return;
    }
    const emptyNames = emptyCats.map(c => c.name);
    emptyNames.forEach(name => deleteStoredCategory(name));
    const updated = categoryList.filter(c => activeCats.has(c.name.trim().toLowerCase()));
    setCategoryList(updated);
    saveStoredCategories(updated);
    soundFX.playSuccess();
    showToast(`✨ Cleaned ${emptyNames.length} empty/merged collections: ${emptyNames.join(', ')}`);
  };

  const handleDeleteCategoryConfirm = () => {
    const catName = deleteCategoryModal.categoryName;
    const reassignTo = deleteCategoryModal.reassignTo || 'Mystery Scoops';
    const deleteMode = deleteCategoryModal.deleteMode || 'reassign';
    if (!catName) return;

    // 1. Identify all products currently tagged with this category
    const affectedProducts = products.filter(p => p.category === catName);

    if (affectedProducts.length > 0) {
      if (deleteMode === 'deleteProducts') {
        const idsToDelete = affectedProducts.map(p => p.id);
        if (typeof onDeleteProductsBatch === 'function') {
          onDeleteProductsBatch(idsToDelete);
        } else {
          idsToDelete.forEach(id => onDeleteProduct(id));
        }
      } else {
        const reassignedProducts = affectedProducts.map(p => ({
          ...p,
          category: reassignTo
        }));
        if (typeof onUpdateProductsBatch === 'function') {
          onUpdateProductsBatch(reassignedProducts);
        } else {
          reassignedProducts.forEach(p => onUpdateProduct(p));
        }
      }
    }

    // 2. Delete category from persistent category store (records tombstone)
    deleteStoredCategory(catName);

    // 3. Update local state
    const updated = categoryList.filter(c => c.name.toLowerCase().trim() !== catName.toLowerCase().trim());
    setCategoryList(updated);

    // 4. Close modal and toast
    setDeleteCategoryModal({ isOpen: false, categoryName: '', reassignTo: '', deleteMode: 'reassign' });
    soundFX.playPop(450);
    if (deleteMode === 'deleteProducts') {
      showToast(`Category "${catName}" deleted along with ${affectedProducts.length} products.`);
    } else {
      showToast(`Category "${catName}" deleted. ${affectedProducts.length} products reassigned to "${reassignTo}".`);
    }
  };

  const handleBulkMoveSubmit = () => {
    const target = bulkMoveModal.targetCategory;
    const ids = bulkMoveModal.selectedProductIds;
    if (!target) {
      showToast('Please select a target category');
      return;
    }
    if (!ids.length) {
      showToast('Please select at least 1 product');
      return;
    }

    const affected = products.filter(p => ids.includes(p.id));
    const updatedBatch = affected.map(p => ({ ...p, category: target }));
    if (typeof onUpdateProductsBatch === 'function') {
      onUpdateProductsBatch(updatedBatch);
    } else {
      updatedBatch.forEach(p => onUpdateProduct(p));
    }

    setBulkMoveModal({ isOpen: false, selectedProductIds: [], targetCategory: '' });
    soundFX.playSuccess();
    showToast(`Moved ${affected.length} products to "${target}"! 🎀`);
  };

  const handleResetCategoriesConfirm = () => {
    if (window.confirm('Reset all categories to default? This will restore standard categories.')) {
      const defaultCats = resetStoredCategories();
      setCategoryList(defaultCats);
      soundFX.playPop(450);
      showToast('Categories reset to defaults! 🎀');
    }
  };

  if (!isOpen) return null;

  const handleLogin = (e) => {
    e.preventDefault();
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const waitSeconds = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setPasscodeError(`🔒 Temporary Security Lockout: Please wait ${waitSeconds}s before trying again.`);
      soundFX.playPop(300);
      return;
    }

    const storedPass = getAdminPasscode();
    const entered = passcode.trim();
    if (entered && entered === storedPass) {
      setIsAuthenticated(true);
      sessionStorage.setItem('bhaskar_admin_auth', 'true');
      sessionStorage.setItem('bhaskar_admin_auth_time', String(Date.now()));
      setPasscodeError('');
      setFailedAttempts(0);
      setLockoutUntil(0);
      soundFX.playSuccess();
      showToast('Admin access granted! 🎀');
    } else {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      if (newAttempts >= 5) {
        setLockoutUntil(Date.now() + 30000); // 30s lockout
        setPasscodeError('🔒 Too many failed attempts. Login locked for 30 seconds for security.');
      } else {
        setPasscodeError(`Incorrect passcode. Please try again. (${5 - newAttempts} attempts remaining)`);
      }
      soundFX.playPop(300);
    }
  };

  const handleChangePasscode = (e) => {
    e.preventDefault();
    setSecurityError('');
    setSecuritySuccess('');

    const storedPass = getAdminPasscode();

    if (!currentPassInput.trim()) {
      setSecurityError('Please enter your current passcode.');
      soundFX.playPop(300);
      return;
    }

    if (
      currentPassInput.trim() !== storedPass &&
      !(storedPass === DEFAULT_PASSCODE && (currentPassInput.trim() === 'admin' || currentPassInput.trim() === 'tanu' || currentPassInput.trim() === 'bhaskar'))
    ) {
      setSecurityError('Current passcode is incorrect.');
      soundFX.playPop(300);
      return;
    }

    if (!newPassInput.trim()) {
      setSecurityError('Please enter a new passcode.');
      soundFX.playPop(300);
      return;
    }

    if (newPassInput.trim().length < 4) {
      setSecurityError('New passcode must be at least 4 characters long.');
      soundFX.playPop(300);
      return;
    }

    if (newPassInput.trim() !== confirmPassInput.trim()) {
      setSecurityError('New passcodes do not match. Please re-enter.');
      soundFX.playPop(300);
      return;
    }

    const ok = saveAdminPasscode(newPassInput.trim());
    if (ok) {
      soundFX.playSuccess();
      setSecuritySuccess('Admin passcode updated successfully! 🔒');
      showToast('Admin passcode updated! 🔒');
      setCurrentPassInput('');
      setNewPassInput('');
      setConfirmPassInput('');
    } else {
      setSecurityError('Failed to save passcode. Please try again.');
      soundFX.playPop(300);
    }
  };

  const handleResetPasscode = () => {
    if (window.confirm('Reset admin passcode back to factory default?')) {
      resetAdminPasscode();
      soundFX.playSuccess();
      setSecuritySuccess('Admin passcode reset to default!');
      showToast('Admin passcode reset to default! 🔑');
      setCurrentPassInput('');
      setNewPassInput('');
      setConfirmPassInput('');
      setSecurityError('');
    }
  };

  const handleStartEdit = (prod) => {
    if (!prod) return;

    // Normalize images safely
    const rawImages = Array.isArray(prod.images) ? prod.images.filter(Boolean) : (prod.image ? [prod.image] : []);
    const validImages = rawImages.length > 0 ? rawImages : ['/images/deluxe-giftbox.webp'];

    // Normalize colors safely (handle string elements, missing hex, missing name)
    let validColors = [{ name: 'Standard', hex: '#E5C158', image: null }];
    if (Array.isArray(prod.colors) && prod.colors.length > 0) {
      validColors = prod.colors.map(c => {
        if (typeof c === 'string') {
          return { name: c, hex: '#E5C158', image: null };
        }
        return {
          name: c?.name || 'Standard',
          hex: (typeof c?.hex === 'string' && c.hex.startsWith('#')) ? c.hex : '#E5C158',
          image: c?.image || null
        };
      });
    }

    setFormData({
      id: prod.id || `custom-item-${Date.now()}`,
      name: prod.name || '',
      category: prod.category || 'Pendants & Chains',
      priceINR: prod.priceINR || 199,
      badge: prod.badge || '',
      description: prod.description || '',
      image: prod.image || validImages[0],
      images: validImages,
      colors: validColors,
      specifications: prod.specifications && typeof prod.specifications === 'object' ? { ...prod.specifications } : {},
      includes: Array.isArray(prod.includes) ? [...prod.includes] : [],
      inStock: prod.inStock !== false
    });
    setActiveTab('edit');
    soundFX.playPop(500);
  };

  const getNewProductTemplate = (categoryName) => {
    const cat = String(categoryName || '').toLowerCase().trim();
    if (cat === 'pendants & chains' || cat === 'bracelets' || cat === 'anklets') {
      return {
        description: 'Aesthetic Kawaii jewelry hand-selected for Scoop Storey.',
        specifications: {
          'Material': 'Anti-Tarnish Alloy',
          'Finish': '18K Gold Plated',
          'Packaging': 'Velvet Gift Card'
        },
        includes: ['Anti-Tarnish Plating', 'Gift Display Box', 'Prepaid Shipping']
      };
    }
    if (cat === 'combos' || cat === 'bottles & mugs') {
      return {
        description: 'Cute Kawaii aesthetic hydration & sipper item — leak-proof, reusable, and perfect for everyday use or gifting.',
        specifications: {
          'Material': 'BPA-Free Food-Grade Polymer / Glass',
          'Design': 'Leak-Proof Everyday Aesthetic Edition',
          'Care': 'Reusable & Easy to Clean (Hand Wash Recommended)',
          'Packaging': 'Bubble-Wrapped Protective Gift Packaging'
        },
        includes: ['Leak-Proof Protective Lid', 'Bubble-Wrapped Safe Packaging', 'Free Delivery on Orders ₹499+']
      };
    }
    return {
      description: `Handpicked cute aesthetic ${categoryName || 'Scoop Storey'} curation.`,
      specifications: {
        'Edition': 'Scoop Storey Curated Collection',
        'Ideal For': 'Everyday Aesthetic & Gifting',
        'Packaging': 'Bubble-Wrapped Cute Gift Packaging'
      },
      includes: ['Quality Checked Before Dispatch', 'Cute Gift-Ready Packaging', 'Free Delivery on Orders ₹499+']
    };
  };

  const handleStartNew = () => {
    const newId = `custom-item-${Date.now().toString().slice(-6)}`;
    const defaultCat = 'Pendants & Chains';
    const tpl = getNewProductTemplate(defaultCat);
    setFormData({
      id: newId,
      name: '',
      category: defaultCat,
      priceINR: 199,
      badge: 'New Arrival ✨',
      description: tpl.description,
      image: '/images/pendants.webp',
      images: ['/images/pendants.webp', '/images/asmr-packing.webp'],
      colors: [
        { name: '18K Yellow Gold', hex: '#E5C158', image: null },
        { name: 'Rose Gold', hex: '#E0A899', image: null }
      ],
      specifications: tpl.specifications,
      includes: tpl.includes,
      inStock: true
    });
    setActiveTab('new');
    soundFX.playPop(500);
  };

  // Image actions
  const handleAddImage = (url, makePrimary = false) => {
    const raw = typeof url === 'string' ? url : newImageUrl;
    const imgUrl = (raw || '').trim();

    if (!imgUrl) {
      if (productFileInputRef.current) {
        productFileInputRef.current.click();
      } else {
        showToast('Please enter an image URL or choose a file');
      }
      return;
    }

    setFormData(prev => {
      const prevImages = Array.isArray(prev.images) ? prev.images : [];
      const filtered = prevImages.filter(x => x !== imgUrl);
      const nextImages = makePrimary ? [imgUrl, ...filtered] : [...filtered, imgUrl];
      return {
        ...prev,
        images: nextImages,
        image: makePrimary ? imgUrl : (prev.image || imgUrl)
      };
    });

    setNewImageUrl('');
    soundFX.playPop(600);
    showToast(makePrimary ? 'Primary thumbnail updated!' : 'Image added to gallery!');
  };

  const handleProductFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file');
        continue;
      }
      try {
        const compressedDataUrl = await compressImage(file, 800, 1000, 0.85);
        if (!compressedDataUrl) continue;

        let finalUrl = compressedDataUrl;

        // 1. Upload compressed 4:5 image directly to Railway Persistent Volume
        try {
          const res = await uploadImageToCloud(compressedDataUrl || file, 'products');
          if (res?.success && res?.url) {
            finalUrl = res.url;
          }
        } catch (e) {
          console.warn('Cloud image upload skipped:', e);
        }

        // 2. Fallback: Auto-save image to public/images/uploads via dev server API when running locally
        if (finalUrl === compressedDataUrl) {
          try {
            const res = await fetch('/api/dev/upload-image', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: file.name.replace(/\.[^/.]+$/, ''),
                dataUrl: compressedDataUrl
              })
            });
            if (res.ok) {
              const data = await res.json();
              if (data.url) {
                finalUrl = data.url;
              }
            }
          } catch {
            // Dev fallback upload API unavailable
          }
        }

        setFormData(prev => {
          const prevImages = Array.isArray(prev.images) ? prev.images : [];
          // Prepend newly uploaded photo so it becomes the primary image immediately
          const nextImages = [finalUrl, ...prevImages.filter(x => x !== finalUrl)];
          return {
            ...prev,
            images: nextImages,
            image: finalUrl
          };
        });

        soundFX.playSuccess();
        showToast(`Uploaded "${file.name}" as primary photo!`);
      } catch (err) {
        console.error('Failed to load image:', err);
        showToast(`Failed to upload ${file.name}`);
      }
    }

    e.target.value = '';
  };

  const handleRemoveImage = (index) => {
    setFormData(prev => {
      const nextImages = prev.images.filter((_, i) => i !== index);
      return {
        ...prev,
        images: nextImages,
        image: nextImages[0] || '/images/deluxe-giftbox.webp'
      };
    });
    soundFX.playPop(400);
  };

  const handleSetPrimaryImage = (img) => {
    setFormData(prev => {
      const prevImages = Array.isArray(prev.images) ? prev.images : [];
      const filtered = prevImages.filter(x => x !== img);
      return {
        ...prev,
        image: img,
        images: [img, ...filtered]
      };
    });
    soundFX.playPop(500);
    showToast('Primary thumbnail updated!');
  };

  // Color actions with image variant support
  const handleAddColor = (name, hex, image) => {
    const colName = (name || newColorName).trim();
    const colHex = hex || newColorHex;
    const colImg = image !== undefined ? image : (newColorImage || null);
    if (!colName) {
      showToast('Please enter a color name');
      return;
    }
    setFormData(prev => {
      const nextColors = [...prev.colors, { name: colName, hex: colHex, image: colImg || null }];
      const prevImages = Array.isArray(prev.images) ? prev.images : [];
      const nextImages = (colImg && !prevImages.includes(colImg)) ? [...prevImages, colImg] : prevImages;
      return {
        ...prev,
        colors: nextColors,
        images: nextImages
      };
    });
    setNewColorName('');
    setNewColorImage('');
    soundFX.playPop(600);
    showToast(`Color "${colName}" added!`);
  };

  const handleRemoveColor = (index) => {
    setFormData(prev => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index)
    }));
    soundFX.playPop(400);
  };

  const handleSetColorImage = (colorIdx, imgUrl) => {
    setFormData(prev => {
      const nextColors = prev.colors.map((c, i) => i === colorIdx ? { ...c, image: imgUrl || null } : c);
      const prevImages = Array.isArray(prev.images) ? prev.images : [];
      const nextImages = (imgUrl && !prevImages.includes(imgUrl)) ? [...prevImages, imgUrl] : prevImages;
      return {
        ...prev,
        colors: nextColors,
        images: nextImages
      };
    });
    soundFX.playPop(550);
    showToast(imgUrl ? 'Image linked to color!' : 'Color image unlinked');
  };

  const handleTriggerColorUpload = (idx) => {
    setUploadingColorIdx(idx);
    colorFileInputRef.current?.click();
  };

  const handleColorFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || uploadingColorIdx === null) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    try {
      showToast('Uploading color photo...');
      const compressedDataUrl = await compressImage(file, 800, 1000, 0.85);
      if (!compressedDataUrl) return;

      let finalUrl = compressedDataUrl;
      try {
        const res = await uploadImageToCloud(compressedDataUrl || file, 'products');
        if (res?.success && res?.url) {
          finalUrl = res.url;
        }
      } catch (err) {
        console.warn('Color photo upload skipped:', err);
      }

      if (finalUrl === compressedDataUrl) {
        try {
          const res = await fetch('/api/dev/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: `${file.name.replace(/\.[^/.]+$/, '')}-${formData.colors[uploadingColorIdx]?.name || 'color'}`,
              dataUrl: compressedDataUrl
            })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.url) finalUrl = data.url;
          }
        } catch {}
      }

      handleSetColorImage(uploadingColorIdx, finalUrl);
      showToast(`Photo uploaded for "${formData.colors[uploadingColorIdx]?.name}"! ✨`);
    } catch (err) {
      console.error(err);
      showToast('Failed to upload image');
    } finally {
      setUploadingColorIdx(null);
    }
  };

  const handleAssignImageToColor = (imgUrl, colorName) => {
    setFormData(prev => {
      const nextColors = prev.colors.map(c => {
        if (colorName && c.name === colorName) {
          return { ...c, image: imgUrl };
        }
        if (!colorName && c.image === imgUrl) {
          return { ...c, image: null };
        }
        return c;
      });
      return {
        ...prev,
        colors: nextColors
      };
    });
    soundFX.playPop(500);
    showToast(colorName ? `Assigned to "${colorName}"!` : 'Unassigned from color');
  };

  // Specification actions
  const handleAddSpec = () => {
    if (!newSpecKey.trim() || !newSpecVal.trim()) {
      showToast('Enter both key and value');
      return;
    }
    setFormData(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [newSpecKey.trim()]: newSpecVal.trim()
      }
    }));
    setNewSpecKey('');
    setNewSpecVal('');
    soundFX.playPop(600);
    showToast('Specification added!');
  };

  const handleRemoveSpec = (key) => {
    setFormData(prev => {
      const nextSpecs = { ...prev.specifications };
      delete nextSpecs[key];
      return { ...prev, specifications: nextSpecs };
    });
    soundFX.playPop(400);
  };

  // Includes / Highlights actions
  const handleAddInclude = () => {
    if (!newIncludeText.trim()) return;
    setFormData(prev => ({
      ...prev,
      includes: [...prev.includes, newIncludeText.trim()]
    }));
    setNewIncludeText('');
    soundFX.playPop(600);
    showToast('Highlight added!');
  };

  const handleRemoveInclude = (idx) => {
    setFormData(prev => ({
      ...prev,
      includes: prev.includes.filter((_, i) => i !== idx)
    }));
    soundFX.playPop(400);
  };

  // Save product form
  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Product name is required!');
      return;
    }

    const primaryImage = formData.image || formData.images[0] || '/images/deluxe-giftbox.webp';
    const allImages = formData.images && formData.images.length > 0
      ? [primaryImage, ...formData.images.filter(x => x !== primaryImage)]
      : [primaryImage];

    const payload = {
      ...formData,
      priceINR: Number(formData.priceINR) || 199,
      image: primaryImage,
      images: allImages,
      colors: formData.colors.map(c => ({
        name: c.name,
        hex: c.hex,
        image: c.image || null
      }))
    };

    if (activeTab === 'edit') {
      onUpdateProduct(payload);
      showToast(`Updated "${payload.name}" successfully!`);
    } else {
      onAddProduct(payload);
      showToast(`Added new product "${payload.name}"!`);
    }

    // Auto-sync catalog to src/data/storeData.js via Vite dev server when running locally
    try {
      const updatedCatalog = activeTab === 'edit'
        ? products.map(p => p.id === payload.id ? payload : p)
        : [payload, ...products];

      fetch('/api/dev/save-storedata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: updatedCatalog })
      }).catch(() => {});
    } catch {
      // Ignore in production
    }

    soundFX.playSuccess();
    setActiveTab('products');
  };

  const handleDeleteProduct = (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}" from the store catalog?`)) {
      onDeleteProduct(id);

      try {
        const updatedCatalog = products.filter(p => p.id !== id);
        fetch('/api/dev/save-storedata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: updatedCatalog })
        }).catch(() => {});
      } catch {
        // Ignore
      }

      soundFX.playPop(300);
      showToast(`Product "${name}" deleted.`);
    }
  };

  // Export JSON
  const handleExportJSON = () => {
    // Attempt local auto-sync to codebase
    fetch('/api/dev/save-storedata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products })
    }).catch(() => {});

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(products, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `scoop_storey_catalog_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Catalog saved & exported! 🎀');
  };

  // Import JSON
  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (Array.isArray(parsed) && parsed.length > 0) {
          saveStoredProducts(parsed);
          showToast('Catalog imported successfully!');
          setTimeout(() => window.location.reload(), 400);
        } else {
          showToast('Invalid catalog format.');
        }
      } catch {
        showToast('Error reading JSON file.');
      }
    };
    reader.readAsText(file);
  };

  // Copy full shipping address to clipboard
  const handleCopyAddress = (order) => {
    const cust = order.customer;
    if (!cust) return;
    const addr = `${cust.fullName}\nPhone: +91 ${cust.phone}\n${cust.streetAddress}${cust.landmark ? ` (Near ${cust.landmark})` : ''}\n${cust.city}, ${cust.state} - ${cust.pincode}`;
    navigator.clipboard.writeText(addr);
    setCopiedOrderId(order.orderId);
    soundFX.playPop(500);
    showToast('Shipping address copied to clipboard!');
    setTimeout(() => setCopiedOrderId(null), 2500);
  };

  const handleCopyText = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedOrderId(key);
    soundFX.playPop(500);
    showToast('Copied to clipboard!');
    setTimeout(() => setCopiedOrderId(null), 2500);
  };

  const handleQrFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file (PNG, JPG, WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size should be under 5MB');
      return;
    }

    // Upload QR code image to Railway Persistent Volume
    showToast('Uploading QR code image... ⏳');
    try {
      const uploadRes = await uploadImageToCloud(file, 'uploads');
      if (uploadRes?.success && uploadRes.url) {
        setPaymentForm(prev => ({ ...prev, qrImage: uploadRes.url }));
        soundFX.playPop(600);
        showToast('QR Code uploaded! Click "Save Payment Settings" to apply. ✨');
        return;
      }
    } catch (_) {}

    // Fallback to data URL
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      setPaymentForm(prev => ({ ...prev, qrImage: base64 }));
      soundFX.playPop(600);
      showToast('QR Code image selected! Click "Save Payment Settings" to apply.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomQr = () => {
    setPaymentForm(prev => ({ ...prev, qrImage: '' }));
    soundFX.playPop(400);
    showToast('Custom QR removed. System will use auto-generated UPI QR.');
  };

  const handleSavePaymentSettings = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    try {
      await updatePaymentSettings(paymentForm);
      soundFX.playSuccess();
      showToast('UPI & QR settings saved successfully! ✨');
    } catch (err) {
      console.error('Error saving payment settings:', err);
      showToast('⚠️ Could not save payment settings. Please try again.');
    }
  };

  // Filter orders
  const filteredOrders = orders.filter(o => {
    const q = orderSearchQuery.toLowerCase().trim();
    const matchesQuery = !q || 
      o.orderId.toLowerCase().includes(q) || 
      (o.customer?.fullName || '').toLowerCase().includes(q) ||
      (o.customer?.phone || '').includes(q) ||
      (o.customer?.city || '').toLowerCase().includes(q) ||
      (o.upiRefNumber || '').toLowerCase().includes(q);

    const matchesStatus = orderStatusFilter === 'All' || 
      (orderStatusFilter === 'Partial COD' && (o.isPartialCod || o.paymentMethod === 'Partial COD' || o.source?.includes('Partial COD'))) ||
      (orderStatusFilter === 'UPI QR' && (!o.isPartialCod && (o.paymentMethod === 'UPI QR Code' || o.upiRefNumber || o.source?.includes('UPI')))) ||
      (orderStatusFilter === 'WhatsApp' && o.source?.includes('WhatsApp')) ||
      (orderStatusFilter === 'Online' && (o.source?.includes('Online') || o.source?.includes('Instant'))) ||
      o.status === orderStatusFilter;

    return matchesQuery && matchesStatus;
  });

  // Filter products for the catalog tab
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  // Total revenue stats
  const totalOrdersCount = orders.length;
  const totalRevenueINR = orders.reduce((acc, o) => acc + (o.totalINR || 0), 0);
  // pendingOrdersCount is already computed above

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 md:p-6 lg:p-8 animate-fadeIn"
    >
      {/* Modal Container */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className={`relative bg-white dark:bg-[#160E22] rounded-none sm:rounded-3xl w-full h-full sm:h-[95vh] overflow-hidden shadow-2xl border-0 sm:border-2 border-pink-300 dark:border-pink-800 flex flex-col animate-scaleUp text-[#231733] dark:text-white ${
          isAuthenticated ? 'max-w-7xl' : 'max-w-md sm:h-auto'
        }`}
      >
        {/* Toast Alert */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-neutral-900 text-white text-xs font-bold shadow-xl border border-pink-400 flex items-center gap-2 animate-fadeIn">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* AUTH CHECK SCREEN */}
        {!isAuthenticated ? (
          <div className="p-6 sm:p-10 flex flex-col items-center justify-center text-center">
            <div className="w-full flex justify-end mb-2">
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl hover:bg-pink-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-16 h-16 rounded-3xl bg-pink-100 dark:bg-neutral-800 flex items-center justify-center text-3xl mb-4 shadow-sm border border-pink-200 dark:border-neutral-700">
              🔐
            </div>
            <h4 className="font-display font-extrabold text-xl text-neutral-900 dark:text-white">
              Scoop Storey OS Access
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 mb-5">
              Enter admin passcode to unlock the enterprise management center.
            </p>

            <form onSubmit={handleLogin} className="w-full space-y-3">
              <div className="relative">
                <input
                  type={showLoginPasscode ? "text" : "password"}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (passcodeError) setPasscodeError('');
                  }}
                  placeholder="Enter passcode"
                  className="w-full px-4 py-3 rounded-2xl bg-pink-50/60 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-center font-bold text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-pink-400 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPasscode(!showLoginPasscode)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition p-1"
                  title={showLoginPasscode ? "Hide passcode" : "Show passcode"}
                >
                  {showLoginPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {passcodeError && (
                <div className="text-xs text-rose-500 font-semibold bg-rose-50 dark:bg-rose-950/40 py-2 px-3 rounded-xl border border-rose-200 dark:border-rose-900/40">
                  {passcodeError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-2xl btn-3d-pink text-white font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <Unlock className="w-4 h-4" />
                <span>Unlock Store Manager</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex overflow-hidden">
            
            {/* Mobile Slide-Out Drawer */}
            {isMobileMenuOpen && (
              <div 
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden flex animate-fadeIn" 
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <div 
                  className="w-72 h-full bg-white dark:bg-[#160E22] shadow-2xl" 
                  onClick={e => e.stopPropagation()}
                >
                  <AdminSidebar
                    activeTab={activeTab}
                    onSelectTab={(tab) => {
                      setActiveTab(tab);
                      setIsMobileMenuOpen(false);
                    }}
                    orders={orders}
                    products={products}
                    reels={reels}
                    categoriesCount={allCategoryNames.length}
                    pendingOrdersCount={pendingOrdersCount}
                    pendingReviewsCount={pendingReviewsCount}
                    isCollapsed={false}
                    onToggleCollapse={() => {}}
                    onOpenCommandPalette={() => {
                      setIsMobileMenuOpen(false);
                      setIsCommandPaletteOpen(true);
                    }}
                    onLock={() => {
                      setIsAuthenticated(false);
                      sessionStorage.removeItem('bhaskar_admin_auth');
                      sessionStorage.removeItem('bhaskar_admin_auth_time');
                      soundFX.playPop(400);
                      showToast('Logged out of Admin');
                    }}
                    onClose={onClose}
                  />
                </div>
              </div>
            )}

            {/* Desktop / Tablet Enterprise Sidebar */}
            <div className="hidden md:flex h-full shrink-0">
              <AdminSidebar
                activeTab={activeTab}
                onSelectTab={(tab) => {
                  setActiveTab(tab);
                }}
                orders={orders}
                products={products}
                reels={reels}
                categoriesCount={allCategoryNames.length}
                pendingOrdersCount={pendingOrdersCount}
                pendingReviewsCount={pendingReviewsCount}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
                onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
                onLock={() => {
                  setIsAuthenticated(false);
                  sessionStorage.removeItem('bhaskar_admin_auth');
                  sessionStorage.removeItem('bhaskar_admin_auth_time');
                  soundFX.playPop(400);
                  showToast('Logged out of Admin');
                }}
                onClose={onClose}
              />
            </div>

            {/* Main Content Workspace Column */}
            <div className="flex-1 flex flex-col min-w-0 bg-pink-50/20 dark:bg-[#120B1C] overflow-hidden">
              
              {/* Enterprise Top Navigation & Command Bar */}
              <div className="p-3 sm:p-4 border-b border-pink-100 dark:border-pink-900/40 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="md:hidden p-2 rounded-xl bg-pink-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:text-[#E60067] cursor-pointer"
                    aria-label="Open Navigation"
                  >
                    <Menu className="w-5 h-5 text-[#E60067]" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 font-semibold">
                      <span>Scoop Storey OS</span>
                      <span>/</span>
                      <span className="font-extrabold text-[#E60067] dark:text-pink-400 capitalize">{activeTab === 'categories' ? 'Collections' : activeTab}</span>
                    </div>
                    <h2 className="font-display font-extrabold text-sm sm:text-base text-neutral-900 dark:text-white truncate">
                      {activeTab === 'dashboard' ? 'Executive Revenue Dashboard' :
                       activeTab === 'analytics' ? 'Analytics & Live Store Telemetry' :
                       activeTab === 'orders' ? 'Orders & Fulfillment Telemetry' :
                       activeTab === 'customers' ? 'Customer CRM & Direct Contact' :
                       activeTab === 'products' ? 'Merchandise & Products Catalog' :
                       activeTab === 'categories' ? 'Collections & Merging Hub' :
                       activeTab === 'inventory' ? 'Stock & Inventory Management' :
                       activeTab === 'reviews' ? 'Ratings & Customer Reviews' :
                       activeTab === 'discounts' ? 'Coupons & Storefront CMS' :
                       activeTab === 'new' ? 'Create New Merchandise' :
                       activeTab === 'edit' ? `Editing: ${formData.name || 'Product'}` :
                       activeTab === 'payments' ? 'UPI & QR Payment Gateway' :
                       activeTab === 'reels' ? 'ASMR Reels Video Studio' :
                       activeTab === 'alerts' ? 'Notification Alert Webhooks' :
                       activeTab === 'security' ? 'Security & Passcode Access' : 'Store Settings'}
                    </h2>
                  </div>
                </div>

                {/* Right Action Tools */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCommandPaletteOpen(true)}
                    className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-300 hover:border-[#E60067] transition shadow-xs cursor-pointer"
                    title="Spotlight Search (Ctrl+K)"
                  >
                    <Search className="w-3.5 h-3.5 text-[#E60067]" />
                    <span>Search</span>
                    <kbd className="px-1.5 py-0.2 rounded bg-white dark:bg-neutral-900 text-[10px] font-mono text-neutral-400">Ctrl+K</kbd>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartNew}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition cursor-pointer"
                    title="Add new product"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Add Product</span>
                  </button>

                  <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-pink-200/80 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={handleExportJSON}
                      className="px-2 py-1.5 rounded-xl text-[11px] font-bold text-neutral-500 hover:text-[#E60067] hover:bg-pink-50 dark:hover:bg-neutral-800 transition flex items-center gap-1 cursor-pointer"
                      title="Export catalog backup (JSON)"
                    >
                      <Download className="w-3 h-3" />
                      <span className="hidden md:inline">Export</span>
                    </button>

                    <label className="px-2 py-1.5 rounded-xl text-[11px] font-bold text-neutral-500 hover:text-[#E60067] hover:bg-pink-50 dark:hover:bg-neutral-800 transition flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span className="hidden md:inline">Import</span>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportJSON}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="p-2 rounded-xl text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-pink-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                    title="Close Admin Panel"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* TAB 0: EXECUTIVE DASHBOARD */}
              {activeTab === 'dashboard' && (
                <AdminDashboardOverview
                  orders={orders}
                  products={products}
                  onNavigate={(tab, id) => handleSpotlightNavigate(tab, id)}
                  onStartNewProduct={handleStartNew}
                  onRefreshOrders={refreshOrders}
                />
              )}

              {/* TAB: SHOPIFY ANALYTICS & LIVE TELEMETRY */}
              {activeTab === 'analytics' && (
                <AdminAnalyticsLive
                  orders={orders}
                  products={products}
                  onNavigate={(tab, id) => handleSpotlightNavigate(tab, id)}
                />
              )}

              {/* TAB: CUSTOMER CRM DIRECTORY & LTV */}
              {activeTab === 'customers' && (
                <AdminCustomerCRM
                  orders={orders}
                  onNavigateToOrder={(ordId) => {
                    setActiveTab('orders');
                    setOrderSearchQuery(ordId);
                  }}
                />
              )}

              {/* TAB: INVENTORY & STOCK MANAGEMENT */}
              {activeTab === 'inventory' && (
                <AdminInventoryStock
                  products={products}
                  onUpdateProduct={onUpdateProduct}
                  allCategoryNames={allCategoryNames}
                />
              )}

              {/* TAB: COUPONS, DISCOUNTS & STOREFRONT CMS */}
              {activeTab === 'discounts' && (
                <AdminDiscountsCMS />
              )}

              {/* TAB: RATINGS & CUSTOMER REVIEWS MODERATION */}
              {activeTab === 'reviews' && (
                <AdminReviewsManager products={products} />
              )}

            {/* TAB 1: ORDERS & INVOICES MANAGEMENT */}
            {activeTab === 'orders' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {/* Orders Metrics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40">
                    <span className="text-[11px] text-neutral-500 font-semibold block">Total Orders</span>
                    <span className="text-xl font-display font-black text-neutral-900 dark:text-white mt-0.5 block">
                      {totalOrdersCount}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40">
                    <span className="text-[11px] text-neutral-500 font-semibold block">Total Revenue</span>
                    <span className="text-xl font-display font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      ₹{totalRevenueINR}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40">
                    <span className="text-[11px] text-neutral-500 font-semibold block">Pending Action</span>
                    <span className="text-xl font-display font-black text-amber-500 mt-0.5 block">
                      {pendingOrdersCount}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-neutral-500 font-semibold block">Sync & Clear</span>
                      <span className="text-[10px] text-neutral-400">Live order records</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleManualRefresh}
                        className={`p-1.5 rounded-xl text-[#E60067] hover:bg-pink-50 dark:hover:bg-neutral-800 transition cursor-pointer ${isRefreshing ? 'animate-spin' : ''}`}
                        title="Sync & refresh live orders from cloud"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm('Clear all stored customer orders? This will permanently remove all orders.')) {
                            setIsRefreshing(true);
                            await clearOrders();
                            soundFX.playPop(300);
                            showToast('All order records cleared! 🗑️');
                            setIsRefreshing(false);
                          }
                        }}
                        className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title="Clear all orders"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Search & Filter Orders */}
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between pt-1">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      placeholder="Search Order ID, Name, Phone, City..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={handleExportCourierCSV}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-sm transition shrink-0 cursor-pointer"
                      title="Download orders CSV formatted for Shiprocket or courier bulk shipping"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Courier CSV</span>
                    </button>

                    {['All', 'Partial COD', 'UPI QR', 'WhatsApp', 'Online'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                          orderStatusFilter === st
                            ? 'bg-[#231733] dark:bg-white text-white dark:text-[#231733] border-transparent'
                            : 'bg-white dark:bg-neutral-800 border-pink-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Orders Cards List */}
                {filteredOrders.length === 0 ? (
                  <div className="p-10 rounded-2xl glass-panel text-center text-neutral-400 space-y-2">
                    <ShoppingBag className="w-10 h-10 mx-auto text-pink-300" />
                    <h4 className="font-display font-bold text-base text-neutral-800 dark:text-neutral-200">
                      No customer orders found
                    </h4>
                    <p className="text-xs">
                      When customers place orders via WhatsApp or Online Prepaid, they will automatically appear here with complete address details.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {filteredOrders.map((ord) => {
                      const isWhatsApp = ord.source?.includes('WhatsApp');
                      const cust = ord.customer || {};
                      const paymentProof = ord.paymentScreenshot || 
                        ord.payment_screenshot || 
                        cust.paymentScreenshot || 
                        cust.payment_screenshot || 
                        null;

                      return (
                        <div
                          key={ord.orderId}
                          className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-200/80 dark:border-pink-900/40 shadow-sm space-y-3.5 hover:border-pink-300 transition"
                        >
                          {/* Order Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-pink-100 dark:border-neutral-800">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-display font-black text-sm text-[#E60067] dark:text-pink-400">
                                {ord.orderId}
                              </span>

                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 ${
                                ord.isPartialCod
                                  ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700'
                                  : ord.paymentMethod === 'UPI QR Code' || ord.upiRefNumber
                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                                    : isWhatsApp
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border border-pink-300 dark:border-pink-800'
                              }`}>
                                {ord.isPartialCod ? (
                                  <Truck className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                                ) : ord.paymentMethod === 'UPI QR Code' || ord.upiRefNumber ? (
                                  <QrCode className="w-3 h-3 text-amber-600" />
                                ) : isWhatsApp ? (
                                  <WhatsAppIcon className="w-3 h-3" />
                                ) : (
                                  <Receipt className="w-3 h-3" />
                                )}
                                <span>{ord.isPartialCod ? `Partial COD (₹${ord.advancePaidINR} Adv • ₹${ord.balanceDueOnDeliveryINR} COD)` : ord.source}</span>
                              </span>

                              {paymentProof && (
                                <button
                                  type="button"
                                  onClick={() => setViewingReceiptImage(paymentProof)}
                                  className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/80 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 flex items-center gap-1 cursor-pointer transition shadow-xs"
                                  title="Click to view payment receipt screenshot"
                                >
                                  <Camera className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                  <span>Receipt Attached 📸</span>
                                </button>
                              )}

                              <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {ord.date}
                              </span>
                            </div>

                            {/* Status Selector Dropdown */}
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-neutral-500">Status:</span>
                              <select
                                value={ord.status || 'New Order'}
                                onChange={(e) => {
                                  updateStatus(ord.orderId, e.target.value);
                                  soundFX.playPop(500);
                                  showToast(`Status updated to "${e.target.value}"`);
                                }}
                                className="px-2.5 py-1 text-xs font-bold rounded-xl bg-pink-50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 text-[#E60067] dark:text-pink-400 focus:outline-none"
                              >
                                <option value="WhatsApp Verification Pending">⏳ WhatsApp Pending Verification</option>
                                <option value="Payment Received (QR Verified)">💰 Payment Received (QR Verified)</option>
                                <option value="Packing on IG Reel">🎬 Packing on IG Reel</option>
                                <option value="Dispatched / In Transit">🚚 Dispatched / In Transit</option>
                                <option value="Delivered Successfully">✅ Delivered Successfully</option>
                              </select>

                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(`Delete order ${ord.orderId}? This cannot be undone.`)) {
                                    await deleteOrder(ord.orderId);
                                    soundFX.playPop(300);
                                    showToast(`Order ${ord.orderId} deleted permanently`);
                                  }
                                }}
                                className="p-1.5 text-neutral-400 hover:text-rose-500 transition cursor-pointer"
                                title="Delete Order"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Customer Shipping & Contact Details */}
                          <div className="p-3.5 rounded-xl bg-pink-50/60 dark:bg-neutral-800/60 border border-pink-100 dark:border-neutral-700/60 text-xs space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-pink-500 shrink-0" />
                                <span className="font-display font-bold text-neutral-900 dark:text-white text-sm">
                                  {cust.fullName || 'Customer'}
                                </span>
                                <span className="text-neutral-400">•</span>
                                <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-pink-400" />
                                  +91 {cust.phone}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                {/* 1-Click WhatsApp Chat */}
                                {cust.phone && (
                                  <a
                                    href={`https://wa.me/91${cust.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${cust.fullName}! Tanu from Scoop Storey here regarding your order ${ord.orderId}.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs transition"
                                  >
                                    <WhatsAppIcon className="w-3 h-3" />
                                    <span>Chat with Customer</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                )}

                                {/* Copy Address for Courier Label */}
                                <button
                                  onClick={() => handleCopyAddress(ord)}
                                  className="px-2.5 py-1 rounded-lg glass-pill font-bold text-[11px] text-neutral-700 dark:text-neutral-300 hover:text-pink-600 flex items-center gap-1 transition"
                                >
                                  {copiedOrderId === ord.orderId ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-500" />
                                      <span className="text-emerald-600">Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy Address</span>
                                    </>
                                  )}
                                </button>

                                {/* Print Thermal / A4 Packing Slip */}
                                <button
                                  onClick={() => handlePrintPackingSlip(ord)}
                                  className="px-2.5 py-1 rounded-lg glass-pill font-bold text-[11px] text-neutral-700 dark:text-neutral-300 hover:text-purple-600 flex items-center gap-1 transition"
                                  title="Print thermal or A4 packing slip for packaging box"
                                >
                                  <Printer className="w-3 h-3 text-purple-500" />
                                  <span>Print Slip</span>
                                </button>
                              </div>
                            </div>

                            {/* Full Address */}
                            <p className="text-neutral-600 dark:text-neutral-400 pl-6 leading-relaxed">
                              {cust.streetAddress}
                              {cust.landmark ? `, Near ${cust.landmark}` : ''}
                              <br />
                              <strong>{cust.city}</strong>, {cust.state} — <strong>PIN: {cust.pincode}</strong>
                            </p>

                            {/* UPI Reference / UTR Number Verification Box */}
                            {ord.upiRefNumber && (
                              <div className={`mt-2.5 p-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                ord.isPartialCod
                                  ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                              }`}>
                                <div className="flex items-center gap-2">
                                  <div className={`p-1.5 rounded-lg shrink-0 ${
                                    ord.isFullCod || ord.paymentMethod === 'Cash on Delivery'
                                      ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300'
                                      : ord.isPartialCod
                                      ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300'
                                      : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                                  }`}>
                                    {ord.isFullCod || ord.paymentMethod === 'Cash on Delivery' || ord.isPartialCod ? <Truck className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className={`text-[10px] font-bold uppercase block ${
                                        ord.isFullCod || ord.paymentMethod === 'Cash on Delivery'
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : ord.isPartialCod
                                          ? 'text-purple-700 dark:text-purple-400'
                                          : 'text-emerald-700 dark:text-emerald-400'
                                      }`}>
                                        {ord.isFullCod || ord.paymentMethod === 'Cash on Delivery'
                                          ? 'Cash on Delivery (Full COD):'
                                          : ord.isPartialCod
                                          ? 'Partial COD Verification:'
                                          : 'Prepaid UPI Ref / UTR No. (Bank Verification):'}
                                      </span>
                                      {(ord.isFullCod || ord.paymentMethod === 'Cash on Delivery') && (
                                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black">
                                          💵 Collect on Delivery: ₹{ord.balanceDueOnDeliveryINR || ord.totalINR}
                                        </span>
                                      )}
                                      {ord.isPartialCod && (
                                        <>
                                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                            Advance Paid: ₹{ord.advancePaidINR}
                                          </span>
                                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black">
                                            💵 Collect on Delivery: ₹{ord.balanceDueOnDeliveryINR}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    <span className="font-mono font-black text-sm text-neutral-900 dark:text-neutral-100 tracking-wider mt-0.5 block">
                                      {ord.upiRefNumber || (ord.isFullCod || ord.paymentMethod === 'Cash on Delivery' ? 'Cash on Delivery (₹0 Advance)' : 'N/A')}
                                    </span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleCopyText(ord.upiRefNumber || (ord.isFullCod ? 'Cash on Delivery' : ord.orderId), `utr-${ord.orderId}`)}
                                  className={`self-start sm:self-center px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border text-[11px] font-bold flex items-center gap-1 transition shadow-xs ${
                                    ord.isFullCod || ord.paymentMethod === 'Cash on Delivery'
                                      ? 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50'
                                      : ord.isPartialCod
                                      ? 'border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50'
                                      : 'border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50'
                                  }`}
                                >
                                  {copiedOrderId === `utr-${ord.orderId}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  <span>{copiedOrderId === `utr-${ord.orderId}` ? 'Copied!' : 'Copy'}</span>
                                </button>
                              </div>
                            )}

                            {/* Payment Screenshot Proof (Prominent High-Res Verification Box) */}
                            {paymentProof && (
                              <div className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-rose-50/90 via-pink-50/70 to-purple-50/80 dark:from-neutral-800 dark:to-neutral-850 border-2 border-rose-200 dark:border-rose-900/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-3">
                                  <div 
                                    onClick={() => setViewingReceiptImage(paymentProof)}
                                    className="relative group cursor-pointer shrink-0"
                                    title="Click to zoom / view full screenshot"
                                  >
                                    <img 
                                      src={paymentProof} 
                                      alt="Payment Receipt" 
                                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-rose-300 dark:border-rose-700 shadow-sm group-hover:scale-105 group-hover:border-[#E60067] transition-all bg-white" 
                                    />
                                    <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Eye className="w-5 h-5 text-white" />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5 font-display font-black text-rose-700 dark:text-rose-300 text-sm">
                                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                      <span>Customer Attached Receipt Screenshot 📸</span>
                                    </div>
                                    <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
                                      Uploaded by customer during UPI payment. Click to inspect full image with transaction UTR & time.
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setViewingReceiptImage(paymentProof)}
                                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF1493] to-[#E60067] hover:opacity-95 text-white font-display font-black text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View Full Image</span>
                                  </button>
                                  <a
                                    href={paymentProof}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-pink-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 font-bold text-xs flex items-center gap-1.5 hover:bg-pink-50 transition"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Open Tab</span>
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Ordered Products Breakdown */}
                          <div className="space-y-2 pt-1">
                            <span className="text-[11px] font-bold text-neutral-500 block uppercase tracking-wider">
                              Ordered Items ({ord.items?.length || 0}):
                            </span>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {ord.items?.map((it, idx) => {
                                const hasWonHaul = Array.isArray(it.scoopedItems) && it.scoopedItems.length > 0;
                                const isScoopOrder = hasWonHaul || it.isScoopTier || /scoop/i.test(it.name || '');
                                const matchedCatalogProduct = products.find(
                                  (p) => p.id === it.id || (isScoopOrder && /mini|midi|big/i.test(it.name || '') && (p.name || '').toLowerCase().includes((it.name || '').match(/mini|midi|big/i)?.[0]?.toLowerCase() || '__none__'))
                                );
                                const effectiveDescription = it.description || matchedCatalogProduct?.description || '';
                                const effectiveCategory = it.category || matchedCatalogProduct?.category || '';

                                return (
                                  <div
                                    key={idx}
                                    className={`p-3 rounded-xl bg-white dark:bg-neutral-900 border border-pink-100 dark:border-neutral-800 space-y-2.5 text-xs ${
                                      hasWonHaul || isScoopOrder ? 'md:col-span-2' : ''
                                    }`}
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <img
                                        src={it.image || '/images/deluxe-giftbox.webp'}
                                        alt={it.name}
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src = '/images/deluxe-giftbox.webp';
                                        }}
                                        className="w-12 h-12 rounded-lg object-cover bg-pink-50 dark:bg-neutral-800 p-0.5 border border-pink-200/50 shrink-0"
                                      />
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                          <h6 className="font-bold text-neutral-900 dark:text-white leading-snug break-words">
                                            {it.name}
                                          </h6>
                                          <span className="text-pink-600 dark:text-pink-400 font-extrabold text-xs shrink-0">
                                            ₹{it.priceINR} × {it.qty} = ₹{(it.priceINR || 0) * (it.qty || 1)}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                          {it.id && (
                                            <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-neutral-500 dark:text-neutral-400">
                                              {it.id}
                                            </span>
                                          )}
                                          {effectiveCategory && (
                                            <span className="px-1.5 py-0.5 rounded bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-semibold">
                                              {effectiveCategory}
                                            </span>
                                          )}
                                          {it.selectedColor && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-semibold">
                                              {it.selectedColorHex && (
                                                <span
                                                  className="w-2 h-2 rounded-full border border-black/20"
                                                  style={{ backgroundColor: it.selectedColorHex }}
                                                />
                                              )}
                                              Color: {it.selectedColor}
                                            </span>
                                          )}
                                        </div>

                                        {effectiveDescription && (
                                          <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                                            {effectiveDescription}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {hasWonHaul ? (
                                      <div className="pt-2 border-t border-pink-100 dark:border-neutral-800 space-y-1.5">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B81D24] dark:text-pink-400 block">
                                          Won Scoop Items to Pack ({it.scoopedItems.length}):
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                                          {it.scoopedItems.map((scoop, sIdx) => (
                                            <div
                                              key={sIdx}
                                              className="px-2 py-1.5 rounded-lg bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-100 dark:border-neutral-700 flex items-center justify-between gap-2 text-[11px]"
                                            >
                                              <div className="flex items-center gap-1.5 min-w-0">
                                                <span className="shrink-0">{scoop.icon || '✨'}</span>
                                                <div className="min-w-0">
                                                  <div className="font-bold text-neutral-900 dark:text-white leading-tight break-words">
                                                    {sIdx + 1}. {scoop.name}
                                                  </div>
                                                  {(scoop.category || scoop.charm) && (
                                                    <div className="text-[9.5px] text-neutral-500 dark:text-neutral-400">
                                                      {[scoop.category, scoop.charm ? `Charm: ${scoop.charm}` : ''].filter(Boolean).join(' • ')}
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                              {scoop.rarity && (
                                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                                                  scoop.rarity === 'Legendary'
                                                    ? 'bg-amber-300 text-amber-950'
                                                    : scoop.rarity === 'Epic'
                                                    ? 'bg-purple-600 text-white'
                                                    : scoop.rarity === 'Rare'
                                                    ? 'bg-pink-600 text-white'
                                                    : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                                                }`}>
                                                  {scoop.rarity}
                                                </span>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ) : isScoopOrder ? (
                                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-[10.5px] text-amber-900 dark:text-amber-300">
                                        {it.id?.startsWith('custom-scoop-')
                                          ? 'ℹ️ This custom 3D scoop order was placed before per-item scoop haul tracking went live — pack using tier count above & customer note below.'
                                          : '✨ Handpicked mystery scoop tier — pack assorted items per tier count & customer notes below.'}
                                      </div>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Customer Additional Notes if any */}
                          {ord.additionalNotes && (
                            <div className="p-2.5 rounded-xl bg-pink-50/60 dark:bg-neutral-800/60 border border-pink-100 dark:border-neutral-800 text-xs">
                              <div className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5 mb-0.5">
                                <FileText className="w-3.5 h-3.5 text-pink-500" />
                                <span>Customer Additional Note:</span>
                              </div>
                              <p className="text-neutral-600 dark:text-neutral-300 italic pl-5">
                                "{ord.additionalNotes}"
                              </p>
                            </div>
                          )}

                          {/* Footer with IG Reel & Total */}
                          <div className="pt-2 border-t border-pink-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                            <div className="flex items-center gap-3 flex-wrap">
                              {ord.filmOnReel && (
                                <span className="px-2 py-0.5 rounded-md bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 font-bold text-[11px] flex items-center gap-1">
                                  🎬 Film on IG: {ord.filmOnReel}
                                </span>
                              )}
                            </div>

                            <div className="font-display font-extrabold text-sm sm:text-base text-neutral-900 dark:text-white flex items-center gap-2 flex-wrap justify-end">
                              <span>Total Amount:</span>
                              <span className="text-[#E60067] dark:text-pink-400">
                                ₹{ord.totalINR}
                              </span>
                              {ord.isPartialCod && (
                                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700">
                                  (Collect ₹{ord.balanceDueOnDeliveryINR} Cash on Delivery)
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Courier Fulfillment & AWB Tracking Form */}
                          <div className="mt-2.5 p-3 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-black uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Courier Dispatch & Live AWB Tracking</span>
                              </span>
                              {ord.trackingNumber && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                  Live AWB Active
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <div className="sm:col-span-4">
                                <select
                                  value={trackingDrafts[ord.orderId]?.courierName !== undefined ? trackingDrafts[ord.orderId].courierName : (ord.courierName || 'Delhivery')}
                                  onChange={(e) => handleUpdateTrackingDraft(ord.orderId, 'courierName', e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                >
                                  <option value="Delhivery">Delhivery</option>
                                  <option value="Blue Dart">Blue Dart</option>
                                  <option value="DTDC">DTDC</option>
                                  <option value="India Post">India Post Speed Post</option>
                                  <option value="Shiprocket">Shiprocket Express</option>
                                </select>
                              </div>

                              <div className="sm:col-span-5">
                                <input
                                  type="text"
                                  value={trackingDrafts[ord.orderId]?.trackingNumber !== undefined ? trackingDrafts[ord.orderId].trackingNumber : (ord.trackingNumber || '')}
                                  onChange={(e) => handleUpdateTrackingDraft(ord.orderId, 'trackingNumber', e.target.value)}
                                  placeholder="Enter AWB / Tracking No."
                                  className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                              </div>

                              <div className="sm:col-span-3 flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleSaveTracking(ord.orderId)}
                                  className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer text-center"
                                >
                                  Save AWB
                                </button>
                                {ord.trackingUrl && (
                                  <a
                                    href={ord.trackingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-xl bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-300 transition"
                                    title="Open live courier tracking site"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <a
                                  href={`https://wa.me/91${(ord.customer?.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                    `Hi ${ord.customer?.fullName || 'there'}! 🎀\n\nYour Scoop Storey order #${ord.orderId} has been packed with love! ✨\n\n📦 Courier: ${trackingDrafts[ord.orderId]?.courierName || ord.courierName || 'Delhivery'}\n🚚 Tracking AWB: ${trackingDrafts[ord.orderId]?.trackingNumber || ord.trackingNumber || 'Available shortly'}\n🔗 Track Online: ${ord.trackingUrl || `https://scoopstorey.com/#tracking-${ord.orderId}`}\n\nThank you for shopping with Scoop Storey India! 💖`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="py-1.5 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-1 border border-emerald-300 dark:border-emerald-800 transition"
                                  title="Dispatch tracking update to customer on WhatsApp"
                                >
                                  <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="hidden sm:inline">WhatsApp</span>
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: UPI & QR PAYMENT GATEWAY SETTINGS */}
            {activeTab === 'payments' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Header Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-pink-500/10 border border-pink-200 dark:border-pink-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#E60067] text-white">
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display font-extrabold text-lg text-neutral-900 dark:text-white">
                          UPI & QR Payment Gateway Settings
                        </h3>
                        <p className="text-xs text-neutral-500">
                          Upload your custom payment QR code or configure UPI ID & mobile number for receiving 100% prepaid customer payments.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSavePaymentSettings}
                    className="px-5 py-2.5 rounded-xl bg-[#E60067] hover:bg-pink-600 text-white font-display font-bold text-xs flex items-center justify-center gap-2 shadow-md transition self-start sm:self-center cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Payment Settings</span>
                  </button>
                </div>

                {/* Main Grid: Form on Left, Live Customer Preview on Right */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* LEFT: SETTINGS FORM (7 cols) */}
                  <form onSubmit={handleSavePaymentSettings} className="lg:col-span-7 space-y-5">
                    
                    {/* 1. QR Code Upload Card */}
                    <div className="p-5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="font-display font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-[#E60067]" />
                          <span>Store Payment QR Code</span>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          paymentForm.qrImage 
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300'
                        }`}>
                          {paymentForm.qrImage ? 'Custom QR Uploaded ✨' : 'Auto-Generated UPI QR Active'}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-pink-50/50 dark:bg-neutral-800/50 border border-pink-100 dark:border-neutral-700">
                        {/* Thumbnail */}
                        <div className="w-32 h-32 shrink-0 rounded-2xl bg-white p-2 border-2 border-pink-200 shadow-md flex items-center justify-center overflow-hidden">
                          <img
                            src={getQrDisplayUrl(paymentForm, 499, 'PREVIEW')}
                            alt="Active QR"
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="space-y-2.5 flex-1 text-center sm:text-left">
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 font-medium leading-relaxed">
                            Upload your official Google Pay, PhonePe, Paytm, or Bank QR code image. Customers will scan this directly to complete their prepaid order.
                          </p>

                          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                            <input
                              type="file"
                              ref={qrFileInputRef}
                              accept="image/*"
                              onChange={handleQrFileUpload}
                              className="hidden"
                            />
                            
                            <button
                              type="button"
                              onClick={() => qrFileInputRef.current?.click()}
                              className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs flex items-center gap-1.5 hover:opacity-90 transition shadow-xs"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{paymentForm.qrImage ? 'Change QR Image' : 'Upload QR Code Image'}</span>
                            </button>

                            {paymentForm.qrImage && (
                              <button
                                type="button"
                                onClick={handleRemoveCustomQr}
                                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition"
                              >
                                Use Auto UPI QR
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] text-neutral-400 block">
                            Accepts PNG, JPG, WebP (up to 5MB)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 2. UPI Details Card */}
                    <div className="p-5 rounded-2xl glass-panel border border-pink-200 dark:border-pink-900/40 space-y-4">
                      <div className="font-display font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-[#E60067]" />
                        <span>UPI ID & Phone Number Settings</span>
                      </div>

                      <div className="space-y-3.5">
                        {/* UPI ID */}
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                            UPI ID / VPA <span className="text-pink-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={paymentForm.upiId}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, upiId: e.target.value }))}
                            placeholder="e.g. scoopstorey77@okaxis"
                            className="w-full px-3 py-2.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-mono tracking-wide focus:outline-none focus:ring-1 focus:ring-pink-400"
                          />
                          <span className="text-[10px] text-neutral-400 mt-1 block">
                            Customers can copy this with 1 click to pay in any UPI application.
                          </span>
                        </div>

                        {/* UPI Phone Number */}
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                            UPI Mobile / Phone Number <span className="text-pink-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">+91</span>
                            <input
                              type="text"
                              maxLength={10}
                              value={paymentForm.upiPhone}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, upiPhone: e.target.value.replace(/\D/g, '') }))}
                              placeholder="10-digit number (e.g. 8199922653)"
                              className="w-full pl-12 pr-3 py-2.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-mono tracking-wide focus:outline-none focus:ring-1 focus:ring-pink-400"
                            />
                          </div>
                          <span className="text-[10px] text-neutral-400 mt-1 block">
                            Direct phone number for customers searching in Google Pay, PhonePe, or Paytm.
                          </span>
                        </div>

                        {/* Payee / Business Name */}
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                            Beneficiary / Payee Display Name <span className="text-pink-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={paymentForm.payeeName}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, payeeName: e.target.value }))}
                            placeholder="e.g. Scoop Storey"
                            className="w-full px-3 py-2.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400 font-medium"
                          />
                        </div>

                        {/* Customer Guidance Notes */}
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                            Instructions / Message on Checkout
                          </label>
                          <textarea
                            rows={2}
                            value={paymentForm.instructions}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, instructions: e.target.value }))}
                            placeholder="Custom payment instructions shown to customer"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400 resize-none font-medium"
                          />
                        </div>

                        {/* Enable / Disable 100% Prepaid Toggle */}
                        <label className="flex items-center gap-3 p-3 rounded-xl bg-pink-50/60 dark:bg-neutral-800/80 border border-pink-100 dark:border-neutral-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={paymentForm.prepaidEnabled !== false}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, prepaidEnabled: e.target.checked }))}
                            className="w-4 h-4 text-[#B81D24] rounded-sm focus:ring-pink-500"
                          />
                          <span className="text-xs font-bold text-neutral-900 dark:text-white select-none">
                            Enable 100% Prepaid (Instant UPI QR Code Payment)
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* 3. 100% FULL CASH ON DELIVERY (COD) CONFIGURATION */}
                    <div className="p-5 rounded-2xl glass-panel border border-emerald-200 dark:border-emerald-900/50 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="font-display font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                          <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>100% Full Cash on Delivery (COD)</span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          paymentForm.fullCodEnabled !== false
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                        }`}>
                          {paymentForm.fullCodEnabled !== false ? 'Active & Live ✨' : 'Disabled'}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-body">
                        Allow customers to place orders with ₹0 upfront payment. Customers pay 100% in cash directly to the delivery courier agent at their doorstep. Dramatically increases conversions from Meta & Instagram ad campaigns!
                      </p>

                      <label className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={paymentForm.fullCodEnabled !== false}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, fullCodEnabled: e.target.checked }))}
                          className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500"
                        />
                        <span className="text-xs font-bold text-neutral-900 dark:text-white select-none">
                          Enable Full Cash on Delivery (100% COD with ₹0 Advance)
                        </span>
                      </label>

                      {paymentForm.fullCodEnabled !== false && (
                        <div className="space-y-2 pt-2 border-t border-emerald-100 dark:border-emerald-900/30">
                          <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                            Full COD Extra Courier / Handling Fee (₹)
                          </label>
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="relative w-36">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">₹</span>
                              <input
                                type="number"
                                min={0}
                                max={299}
                                value={paymentForm.codFee ?? 49}
                                onChange={(e) => setPaymentForm(prev => ({ ...prev, codFee: Math.max(0, Number(e.target.value) || 0) }))}
                                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-emerald-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-400"
                              />
                            </div>
                            {/* Preset chips */}
                            {[0, 39, 49, 60, 79, 99].map(fee => (
                              <button
                                key={fee}
                                type="button"
                                onClick={() => setPaymentForm(prev => ({ ...prev, codFee: fee }))}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                                  Number(paymentForm.codFee) === fee
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                    : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 hover:border-emerald-300'
                                }`}
                              >
                                {fee === 0 ? '₹0 (Free COD)' : `₹${fee}`}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-normal">
                            This extra fee is added to the customer's total only when they select Full Cash on Delivery. Set to ₹0 to offer completely Free COD with no extra charge.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* 4. PARTIAL COD (ADVANCE PAYMENT) CONFIGURATION */}
                    <div className="p-5 rounded-2xl glass-panel border border-purple-200 dark:border-purple-900/50 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="font-display font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                          <Truck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                          <span>Partial COD (Advance Booking) Configuration</span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          paymentForm.partialCodEnabled
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                            : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                        }`}>
                          {paymentForm.partialCodEnabled ? 'Enabled ✨' : 'Disabled'}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-body">
                        Allow customers to book orders by paying a small advance upfront via UPI (to prevent fake orders & RTO returns), while paying the remaining balance in Cash to the delivery courier.
                      </p>

                      {/* Enable / Disable Switch */}
                      <label className="flex items-center gap-3 p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(paymentForm.partialCodEnabled)}
                          onChange={(e) => setPaymentForm(prev => ({ ...prev, partialCodEnabled: e.target.checked }))}
                          className="w-4 h-4 text-purple-600 rounded-sm focus:ring-purple-500"
                        />
                        <span className="text-xs font-bold text-neutral-900 dark:text-white select-none">
                          Enable Partial Cash On Delivery (Advance UPI + Balance on Delivery)
                        </span>
                      </label>

                      {paymentForm.partialCodEnabled && (
                        <div className="space-y-4 pt-1">
                          {/* Advance Type: Percentage vs Flat Amount */}
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-2">
                              Advance Payment Calculation Mode
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setPaymentForm(prev => ({ ...prev, partialCodType: 'percentage' }))}
                                className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                                  paymentForm.partialCodType !== 'flat'
                                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                    : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                                }`}
                              >
                                <span>Percentage (%) Mode</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPaymentForm(prev => ({ ...prev, partialCodType: 'flat' }))}
                                className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                                  paymentForm.partialCodType === 'flat'
                                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                    : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                                }`}
                              >
                                <span>Flat Fee (₹ Fixed) Mode</span>
                              </button>
                            </div>
                          </div>

                          {/* Mode-Specific Value Input & Presets */}
                          {paymentForm.partialCodType === 'flat' ? (
                            <div>
                              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                                Flat Advance Amount (₹)
                              </label>
                              <div className="flex items-center gap-2 mb-2">
                                {[99, 149, 199, 249].map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => setPaymentForm(prev => ({ ...prev, partialCodFlatAmount: amt }))}
                                    className={`px-3 py-1 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                                      Number(paymentForm.partialCodFlatAmount) === amt
                                        ? 'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950 dark:text-purple-300'
                                        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600'
                                    }`}
                                  >
                                    ₹{amt}
                                  </button>
                                ))}
                              </div>
                              <input
                                type="number"
                                min={10}
                                max={2000}
                                value={paymentForm.partialCodFlatAmount || 99}
                                onChange={(e) => setPaymentForm(prev => ({ ...prev, partialCodFlatAmount: Number(e.target.value) }))}
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-purple-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-400"
                              />
                              <span className="text-[10px] text-neutral-400 mt-1 block">
                                Customer pays exactly ₹{paymentForm.partialCodFlatAmount || 99} advance via UPI; remaining balance is collected in Cash upon delivery.
                              </span>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">
                                Advance Percentage (%)
                              </label>
                              <div className="flex items-center gap-2 mb-2">
                                {[10, 15, 20, 25, 30].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setPaymentForm(prev => ({ ...prev, partialCodPercentage: pct }))}
                                    className={`px-3 py-1 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                                      Number(paymentForm.partialCodPercentage) === pct
                                        ? 'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950 dark:text-purple-300'
                                        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600'
                                    }`}
                                  >
                                    {pct}%
                                  </button>
                                ))}
                              </div>
                              <input
                                type="number"
                                min={5}
                                max={80}
                                value={paymentForm.partialCodPercentage || 20}
                                onChange={(e) => setPaymentForm(prev => ({ ...prev, partialCodPercentage: Number(e.target.value) }))}
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-purple-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-400"
                              />
                              <span className="text-[10px] text-neutral-400 mt-1 block">
                                Customer pays {paymentForm.partialCodPercentage || 20}% of their order total via UPI; remaining {100 - (paymentForm.partialCodPercentage || 20)}% is collected on delivery.
                              </span>
                            </div>
                          )}

                          {/* Optional COD Handling Fee */}
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                              Optional COD Handling / Courier Collection Fee (₹)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={150}
                              value={paymentForm.partialCodFee || 0}
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, partialCodFee: Number(e.target.value) }))}
                              placeholder="0 (Keep 0 for 100% Free Shipping)"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-purple-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-400"
                            />
                            <span className="text-[10px] text-neutral-400 mt-1 block">
                              Set to ₹0 for 100% free delivery on Partial COD, or add +₹49 courier handling fee if you wish to incentivize full prepaid UPI.
                            </span>
                          </div>

                          {/* Live Calculation Sandbox */}
                          <div className="p-3.5 rounded-xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs space-y-1.5">
                            <span className="font-extrabold text-[10px] uppercase tracking-wider text-purple-700 dark:text-purple-300 block">
                              💡 Live Example Breakdown (On a ₹1,000 Order):
                            </span>
                            {(() => {
                              const fee = Number(paymentForm.partialCodFee || 0);
                              const total = 1000 + fee;
                              let advance = 0;
                              if (paymentForm.partialCodType === 'flat') {
                                advance = Math.min(total, Number(paymentForm.partialCodFlatAmount || 99));
                              } else {
                                advance = Math.round((total * Number(paymentForm.partialCodPercentage || 20)) / 100);
                              }
                              const balance = Math.max(0, total - advance);
                              return (
                                <div className="space-y-1 text-neutral-700 dark:text-neutral-300 font-medium">
                                  <div className="flex justify-between">
                                    <span>• Customer Pays Upfront (UPI):</span>
                                    <strong className="text-purple-700 dark:text-purple-300 font-mono text-sm">₹{advance}</strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>• Courier Collects on Delivery (Cash):</span>
                                    <strong className="text-amber-700 dark:text-amber-400 font-mono text-sm">₹{balance}</strong>
                                  </div>
                                  {fee > 0 && (
                                    <div className="flex justify-between text-[11px] text-neutral-400">
                                      <span>• Includes Extra COD Handling Fee:</span>
                                      <span>+₹{fee}</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between font-bold pt-1 border-t border-purple-200/60 dark:border-purple-800">
                                    <span>• Total Order Value:</span>
                                    <span>₹{total}</span>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 5. Delivery Charges & Free Shipping Policy */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1E172E] border border-pink-200/80 dark:border-pink-900/50 shadow-xs space-y-4">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-[#E60067]" />
                          <h3 className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                            Delivery Charges &amp; Free Shipping Policy
                          </h3>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            paymentForm.deliveryChargeEnabled !== false &&
                            Number(paymentForm.deliveryFeeBelowThreshold ?? 49) > 0 &&
                            Number(paymentForm.freeDeliveryThreshold ?? 499) > 0
                              ? 'bg-pink-100 text-[#E60067] dark:bg-pink-950/60 dark:text-pink-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {paymentForm.deliveryChargeEnabled !== false &&
                          Number(paymentForm.deliveryFeeBelowThreshold ?? 49) > 0 &&
                          Number(paymentForm.freeDeliveryThreshold ?? 499) > 0
                            ? `₹${paymentForm.deliveryFeeBelowThreshold ?? 49} Below ₹${paymentForm.freeDeliveryThreshold ?? 499}`
                            : '100% Free Delivery (All Orders)'}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Control whether customers pay a standard delivery charge on small orders, or turn this off to offer 100% Free Delivery on every order regardless of cart value.
                      </p>

                      <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-pink-50/70 dark:bg-neutral-900/60 border border-pink-200/70 dark:border-neutral-700 cursor-pointer">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={paymentForm.deliveryChargeEnabled !== false}
                            onChange={(e) => {
                              const enabled = e.target.checked;
                              setPaymentForm({
                                ...paymentForm,
                                deliveryChargeEnabled: enabled,
                                deliveryFeeBelowThreshold:
                                  enabled && Number(paymentForm.deliveryFeeBelowThreshold) === 0
                                    ? 49
                                    : paymentForm.deliveryFeeBelowThreshold ?? 49
                              });
                            }}
                            className="w-4 h-4 rounded accent-[#E60067]"
                          />
                          <div>
                            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                              Charge Delivery Fee Below ₹{paymentForm.freeDeliveryThreshold ?? 499}
                            </span>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Uncheck to remove the ₹{paymentForm.deliveryFeeBelowThreshold ?? 49} delivery charge completely across checkout &amp; storefront
                            </span>
                          </div>
                        </div>
                      </label>

                      {paymentForm.deliveryChargeEnabled !== false && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                          <div>
                            <label className="text-xs font-bold text-neutral-600 dark:text-neutral-400 mb-1.5 block">
                              Delivery Fee Below Threshold (₹)
                            </label>
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="number"
                                min="0"
                                max="499"
                                value={paymentForm.deliveryFeeBelowThreshold ?? 49}
                                onChange={(e) =>
                                  setPaymentForm({
                                    ...paymentForm,
                                    deliveryFeeBelowThreshold: Math.max(0, Number(e.target.value) || 0)
                                  })
                                }
                                className="w-24 px-3 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm font-bold outline-none focus:border-pink-400"
                              />
                              <div className="flex flex-wrap gap-1.5">
                                {[0, 29, 39, 49, 69, 99].map((fee) => (
                                  <button
                                    key={fee}
                                    type="button"
                                    onClick={() =>
                                      setPaymentForm({
                                        ...paymentForm,
                                        deliveryFeeBelowThreshold: fee
                                      })
                                    }
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                      Number(paymentForm.deliveryFeeBelowThreshold ?? 49) === fee
                                        ? 'bg-[#E60067] text-white border-[#E60067]'
                                        : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                                    }`}
                                  >
                                    {fee === 0 ? 'Free (₹0)' : `₹${fee}`}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-bold text-neutral-600 dark:text-neutral-400 mb-1.5 block">
                              Free Delivery Minimum Order (₹)
                            </label>
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="number"
                                min="0"
                                max="4999"
                                value={paymentForm.freeDeliveryThreshold ?? 499}
                                onChange={(e) =>
                                  setPaymentForm({
                                    ...paymentForm,
                                    freeDeliveryThreshold: Math.max(0, Number(e.target.value) || 0)
                                  })
                                }
                                className="w-24 px-3 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm font-bold outline-none focus:border-pink-400"
                              />
                              <div className="flex flex-wrap gap-1.5">
                                {[299, 399, 499, 699, 999].map((limit) => (
                                  <button
                                    key={limit}
                                    type="button"
                                    onClick={() =>
                                      setPaymentForm({
                                        ...paymentForm,
                                        freeDeliveryThreshold: limit
                                      })
                                    }
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                      Number(paymentForm.freeDeliveryThreshold ?? 499) === limit
                                        ? 'bg-purple-600 text-white border-purple-600'
                                        : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                                    }`}
                                  >
                                    ₹{limit}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300 flex items-center justify-between gap-2 flex-wrap">
                        <span>
                          {paymentForm.deliveryChargeEnabled === false ||
                          Number(paymentForm.deliveryFeeBelowThreshold ?? 49) === 0 ||
                          Number(paymentForm.freeDeliveryThreshold ?? 499) === 0 ? (
                            <>
                              <strong className="text-emerald-600 dark:text-emerald-400">Active Rule:</strong>{' '}
                              100% Free Delivery on ALL orders (₹0 shipping fee added below ₹{paymentForm.freeDeliveryThreshold ?? 499}).
                            </>
                          ) : (
                            <>
                              <strong className="text-[#E60067] dark:text-pink-400">Active Rule:</strong>{' '}
                              Flat <strong>₹{paymentForm.deliveryFeeBelowThreshold ?? 49}</strong> delivery fee below{' '}
                              <strong>₹{paymentForm.freeDeliveryThreshold ?? 499}</strong> • Free shipping on orders{' '}
                              <strong>₹{paymentForm.freeDeliveryThreshold ?? 499}+</strong>.
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSavePaymentSettings}
                        className="flex-1 py-3 px-5 rounded-2xl bg-[#E60067] hover:bg-pink-600 text-white font-display font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>Save Payment Settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm('Reset all payment settings back to defaults?')) {
                            const res = await resetPaymentSettings();
                            setPaymentForm(res);
                            showToast('Reset to default UPI settings');
                          }
                        }}
                        className="py-3 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-xs font-bold hover:bg-neutral-200 transition cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </form>

                  {/* RIGHT: LIVE CUSTOMER PREVIEW (5 cols) */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
                        Customer Checkout Preview
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                        Live Preview
                      </span>
                    </div>

                    {/* Simulated Customer Payment Card */}
                    {(() => {
                      const isPartial = previewPaymentTab === 'partial' && paymentForm.partialCodEnabled;
                      const sampleTotal = 1000 + (isPartial ? Number(paymentForm.partialCodFee || 0) : 0);
                      let payAmount = sampleTotal;
                      let codBalance = 0;
                      if (isPartial) {
                        if (paymentForm.partialCodType === 'flat') {
                          payAmount = Math.min(sampleTotal, Number(paymentForm.partialCodFlatAmount || 99));
                        } else {
                          payAmount = Math.round((sampleTotal * Number(paymentForm.partialCodPercentage || 20)) / 100);
                        }
                        codBalance = sampleTotal - payAmount;
                      }

                      return (
                        <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#1E172E] border-2 border-pink-300 dark:border-pink-800 shadow-xl space-y-3.5">
                          {paymentForm.partialCodEnabled && (
                            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-bold">
                              <button
                                type="button"
                                onClick={() => setPreviewPaymentTab('prepaid')}
                                className={`py-1.5 rounded-lg text-center transition cursor-pointer ${
                                  previewPaymentTab !== 'partial'
                                    ? 'bg-white dark:bg-neutral-900 text-[#E60067] shadow-xs'
                                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                                }`}
                              >
                                ⚡ Full Prepaid
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewPaymentTab('partial')}
                                className={`py-1.5 rounded-lg text-center transition cursor-pointer ${
                                  previewPaymentTab === 'partial'
                                    ? 'bg-white dark:bg-neutral-900 text-purple-600 shadow-xs'
                                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                                }`}
                              >
                                📦 Partial COD
                              </button>
                            </div>
                          )}

                          <div className="text-center space-y-1">
                            <span className={`text-[10px] font-extrabold uppercase tracking-wide ${
                              isPartial ? 'text-purple-600 dark:text-purple-400' : 'text-pink-600 dark:text-pink-400'
                            }`}>
                              {isPartial ? 'Partial COD Advance Booking' : 'Scoop Storey Prepaid UPI'}
                            </span>
                            <div className="font-display font-black text-2xl text-neutral-900 dark:text-white">
                              ₹{payAmount}{' '}
                              <span className="text-xs font-normal text-neutral-400">
                                {isPartial ? '(Pay Advance via UPI)' : '(Prepaid)'}
                              </span>
                            </div>
                            {isPartial && (
                              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 py-1 px-2.5 rounded-lg border border-amber-200 dark:border-amber-800 inline-block">
                                🚚 Remaining ₹{codBalance} in Cash on Delivery
                              </div>
                            )}
                          </div>

                          {/* QR Code in preview */}
                          <div className="w-44 h-44 mx-auto p-2 bg-white rounded-2xl border-2 border-pink-200 shadow-sm flex items-center justify-center overflow-hidden">
                            <img
                              src={getQrDisplayUrl(paymentForm, payAmount, 'SS-SAMPLE')}
                              alt="Preview QR"
                              className="w-full h-full object-contain"
                            />
                          </div>

                          {/* Copyable Pills Preview */}
                          <div className="space-y-1.5 text-xs">
                            <div className="p-2.5 rounded-xl bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-100 dark:border-neutral-700 flex justify-between items-center">
                              <div>
                                <span className="text-[9px] text-neutral-400 font-bold block uppercase">UPI ID</span>
                                <span className="font-mono font-bold text-xs">{paymentForm.upiId || 'scoopstorey77@okaxis'}</span>
                              </div>
                              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 text-[#E60067] text-[10px] font-bold border border-pink-200">Copy</span>
                            </div>

                            <div className="p-2.5 rounded-xl bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-100 dark:border-neutral-700 flex justify-between items-center">
                              <div>
                                <span className="text-[9px] text-neutral-400 font-bold block uppercase">UPI Mobile</span>
                                <span className="font-mono font-bold text-xs">+91 {paymentForm.upiPhone || '8199922653'}</span>
                              </div>
                              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 text-[#E60067] text-[10px] font-bold border border-pink-200">Copy</span>
                            </div>
                          </div>

                          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-center text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                            Payee: <strong>{paymentForm.payeeName || 'Scoop Storey'}</strong>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PRODUCT CATALOG MANAGEMENT */}
            {activeTab === 'products' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {/* Search & Category Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search product name..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
                    {['All', ...allCategoryNames].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition border ${
                          selectedCategory === cat
                            ? 'bg-[#231733] dark:bg-white text-white dark:text-[#231733] border-transparent'
                            : 'bg-white dark:bg-neutral-800 border-pink-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('categories');
                        soundFX.playPop(500);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition border border-dashed border-pink-400 text-[#E60067] dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/40 flex items-center gap-1.5 shrink-0"
                      title="Manage Categories"
                    >
                      <Tags className="w-3.5 h-3.5" />
                      <span>Manage Categories</span>
                    </button>
                  </div>
                </div>

                {/* Products Table/List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredProducts.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 flex items-center justify-between gap-3 hover:border-pink-300 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image || p.images?.[0] || '/images/deluxe-giftbox.webp'}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/images/deluxe-giftbox.webp';
                          }}
                          className="w-14 h-18 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800 border border-pink-200/50 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400 uppercase tracking-wider">
                              {p.category}
                            </span>
                            <span className="text-xs font-extrabold text-neutral-900 dark:text-white">
                              ₹{p.priceINR}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white truncate">
                            {p.name}
                          </h4>

                          {/* Mini badges for Images, Colors, Specs */}
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 bg-pink-50 dark:bg-neutral-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <ImageIcon className="w-2.5 h-2.5 text-pink-500" />
                              {p.images?.length || 1} images
                            </span>

                            <div className="flex items-center gap-1 bg-pink-50 dark:bg-neutral-800 px-2 py-0.5 rounded-md">
                              <Palette className="w-2.5 h-2.5 text-purple-500" />
                              <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                                {p.colors?.length || 0} colors
                              </span>
                              <div className="flex items-center gap-0.5 ml-1">
                                {p.colors?.slice(0, 3).map((col, idx) => (
                                  <span
                                    key={idx}
                                    className="w-2 h-2 rounded-full border border-black/20"
                                    style={{ backgroundColor: col.hex }}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleStartEdit(p)}
                          className="p-2 rounded-xl bg-pink-500 hover:bg-pink-600 text-white shadow-xs transition"
                          title="Edit Images, Colors & Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="p-2 rounded-xl bg-neutral-100 hover:bg-rose-100 text-neutral-500 hover:text-rose-600 dark:bg-neutral-800 dark:hover:bg-rose-950 transition"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3 & 4: EDIT OR ADD PRODUCT FORM */}
            {(activeTab === 'edit' || activeTab === 'new') && (
              <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                
                {/* 1. GENERAL INFO */}
                <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 space-y-3">
                  <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#E60067] dark:text-pink-400">
                    <Package className="w-4 h-4" />
                    <span>Basic Product Information</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold mb-1">Product Title *</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Baroque Pearl Drop Pendant"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold mb-1">Price (₹ INR) *</label>
                      <input
                        type="number"
                        required
                        value={formData.priceINR}
                        onChange={(e) => setFormData({ ...formData, priceINR: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold">Category</label>
                        <button
                          type="button"
                          onClick={handleOpenAddCategoryModal}
                          className="text-[10px] text-[#E60067] dark:text-pink-400 font-bold hover:underline flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>+ New Category</span>
                        </button>
                      </div>
                      <select
                        value={formData.category}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          setFormData((prev) => {
                            if (activeTab !== 'new') {
                              return { ...prev, category: nextCat };
                            }
                            const prevTpl = getNewProductTemplate(prev.category);
                            const nextTpl = getNewProductTemplate(nextCat);
                            const specsUntouched = JSON.stringify(prev.specifications || {}) === JSON.stringify(prevTpl.specifications);
                            const includesUntouched = JSON.stringify(prev.includes || []) === JSON.stringify(prevTpl.includes);
                            const descUntouched = !prev.description || prev.description === prevTpl.description;
                            return {
                              ...prev,
                              category: nextCat,
                              specifications: specsUntouched ? nextTpl.specifications : prev.specifications,
                              includes: includesUntouched ? nextTpl.includes : prev.includes,
                              description: descUntouched ? nextTpl.description : prev.description
                            };
                          });
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      >
                        {allCategoryNames.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold mb-1">Badge Tag</label>
                      <input
                        type="text"
                        value={formData.badge}
                        onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                        placeholder="e.g. Best Seller 💖 or Special Edition"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Write cute product details..."
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 resize-none focus:outline-none focus:ring-1 focus:ring-pink-400"
                    />
                  </div>
                </div>

                {/* 2. IMAGE GALLERY MANAGER */}
                <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-pink-100 dark:border-neutral-800">
                    <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#E60067] dark:text-pink-400">
                      <ImageIcon className="w-4 h-4" />
                      <span>Product Images Gallery ({formData.images.length})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => productFileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-[#E60067] hover:bg-[#D8005A] text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                        title="Upload a new photo from your device"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload from Device</span>
                      </button>
                    </div>
                  </div>

                  {/* Primary Thumbnail Spotlight Card */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-pink-50/70 via-purple-50/40 to-pink-50/70 dark:from-pink-950/30 dark:to-neutral-900 border border-pink-200/80 dark:border-pink-900/50 flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative w-20 h-25 aspect-[4/5] rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 border-2 border-pink-400 shadow-sm shrink-0 flex items-center justify-center">
                      <img
                        src={formData.image || formData.images[0] || '/images/deluxe-giftbox.webp'}
                        alt="Primary Preview"
                        className="w-full h-full object-cover rounded-lg"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/deluxe-giftbox.webp';
                        }}
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#E60067] text-white text-[9px] font-black uppercase">
                        Main
                      </span>
                    </div>

                    <div className="flex-1 space-y-1.5 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-extrabold text-[#231733] dark:text-white">
                        <span>Current Primary Store Thumbnail</span>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        This is the photo shown in the catalog, collections, and cart. Newly uploaded device photos are automatically set as main.
                      </p>
                      <button
                        type="button"
                        onClick={() => productFileInputRef.current?.click()}
                        className="text-xs font-bold text-[#E60067] dark:text-pink-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Replace with new photo</span>
                      </button>
                    </div>
                  </div>

                  {/* Current Active Images Grid with mobile-friendly controls */}
                  <div>
                    <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300 block mb-2">
                      All Gallery Photos ({formData.images.length}):
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {formData.images.map((img, idx) => {
                        const isMain = formData.image === img || (idx === 0 && !formData.image);
                        return (
                          <div 
                            key={idx}
                            className={`relative rounded-2xl overflow-hidden border-2 p-1.5 bg-white dark:bg-neutral-900 transition-all ${
                              isMain ? 'border-[#E60067] shadow-md ring-2 ring-pink-400/30' : 'border-pink-200 dark:border-neutral-700 hover:border-pink-300'
                            }`}
                          >
                            <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                              <img 
                                src={img} 
                                alt={`Gallery ${idx + 1}`} 
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = '/images/deluxe-giftbox.webp';
                                }}
                                className="w-full h-full object-cover rounded-lg"
                              />

                              {isMain && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-[#E60067] text-white text-[9px] font-black uppercase shadow-xs">
                                  Primary
                                </span>
                              )}

                              {/* Color Variant Badge if linked */}
                              {Array.isArray(formData.colors) && formData.colors.find(c => c && c.image === img) && (
                                <span 
                                  className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full text-white text-[9px] font-black uppercase shadow-xs flex items-center gap-1 backdrop-blur-md bg-black/70"
                                  title={`Linked to ${formData.colors.find(c => c && c.image === img)?.name}`}
                                >
                                  <span 
                                    className="w-2 h-2 rounded-full border border-white"
                                    style={{ backgroundColor: formData.colors.find(c => c && c.image === img)?.hex || '#E5C158' }}
                                  />
                                  <span>{formData.colors.find(c => c && c.image === img)?.name}</span>
                                </span>
                              )}
                            </div>

                            {/* Mobile-friendly action buttons */}
                            <div className="mt-2 pt-1.5 border-t border-pink-100 dark:border-neutral-800 flex items-center justify-between gap-1">
                              {!isMain ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryImage(img)}
                                  className="px-2 py-1 rounded-lg bg-pink-100 dark:bg-pink-950 text-[#E60067] dark:text-pink-300 hover:bg-[#E60067] hover:text-white text-[10px] font-bold transition flex-1 text-center cursor-pointer"
                                  title="Make this the primary thumbnail"
                                >
                                  Set Main
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex-1 text-center">
                                  ✓ Main
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleRemoveImage(idx)}
                                className="p-1 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="Remove image"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Color Selector for this Photo */}
                            {Array.isArray(formData.colors) && formData.colors.length > 0 && (
                              <div className="mt-1.5 pt-1 border-t border-pink-100/70 dark:border-neutral-800">
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] font-bold text-neutral-400">Color:</span>
                                  <select
                                    value={formData.colors.find(c => c && c.image === img)?.name || ''}
                                    onChange={(e) => handleAssignImageToColor(img, e.target.value)}
                                    className="text-[10px] py-0.5 px-1 rounded-md bg-pink-50/80 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 font-bold text-[#E60067] dark:text-pink-300 w-full focus:outline-none focus:ring-1 focus:ring-pink-400 cursor-pointer"
                                    title="Link this photo to a color variant"
                                  >
                                    <option value="">(None / General)</option>
                                    {formData.colors.map((c, cIdx) => (
                                      <option key={cIdx} value={c?.name || ''}>
                                        {c?.name} {c?.image === img ? '✓' : ''}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Add New Image Controls */}
                  <div className="pt-2 border-t border-pink-100 dark:border-neutral-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-neutral-800 dark:text-neutral-200">
                        Add Image (URL, Local Path, or Device Upload)
                      </label>
                      <span className="text-[10px] text-neutral-500 font-medium">
                        Device files, local paths & web URLs supported
                      </span>
                    </div>

                    {/* Hidden Native File Input for Device Photo Upload */}
                    <input
                      type="file"
                      ref={productFileInputRef}
                      accept="image/*"
                      multiple
                      onChange={handleProductFileUpload}
                      className="hidden"
                    />

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddImage();
                          }
                        }}
                        placeholder="e.g. /images/pendants/pearl-pendant.webp or https://..."
                        className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddImage()}
                          className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs hover:opacity-90 transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          title="Add entered image URL (or browse from device if input is empty)"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Image</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => productFileInputRef.current?.click()}
                          className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-pink-100 dark:bg-pink-950/80 text-[#E60067] dark:text-pink-300 border border-pink-300 dark:border-pink-800 font-bold text-xs hover:bg-pink-200 dark:hover:bg-pink-900 transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          title="Upload product photo directly from your device"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload from Device</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Pick from Preset Store Assets */}
                    <div className="pt-1">
                      <span className="text-[10px] text-neutral-500 font-semibold block mb-1.5">
                        Quick Pick from Project Images:
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {PRESET_LOCAL_IMAGES.map((pImg, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleAddImage(pImg.url)}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-pink-50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 hover:border-pink-400 transition cursor-pointer"
                          >
                            + {pImg.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hidden Native File Input for Color Variant Photo Upload */}
                <input
                  type="file"
                  ref={colorFileInputRef}
                  accept="image/*"
                  onChange={handleColorFileUpload}
                  className="hidden"
                />

                {/* 3. COLOR / VARIANT MANAGER WITH PHOTO LINKING */}
                <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#E60067] dark:text-pink-400">
                      <Palette className="w-4 h-4" />
                      <span>Color / Finish Variants & Photos ({formData.colors.length})</span>
                    </div>
                    <span className="text-[11px] text-neutral-500 font-medium">
                      Link specific product photos to each color variant (e.g. Yellow, Pink)
                    </span>
                  </div>

                  {/* Color Variant Cards */}
                  {Array.isArray(formData.colors) && formData.colors.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {formData.colors.map((c, idx) => {
                        if (!c) return null;
                        const isLinked = Boolean(c.image);
                        const safeHex = (typeof c.hex === 'string' && c.hex.startsWith('#')) ? c.hex : '#E5C158';
                        const safeName = c.name || `Color ${idx + 1}`;
                        return (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border-2 transition-all bg-white dark:bg-neutral-900 shadow-xs space-y-3 ${
                              isLinked 
                                ? 'border-pink-300 dark:border-pink-800' 
                                : 'border-neutral-200 dark:border-neutral-700'
                            }`}
                          >
                            {/* Top: Swatch, Name, Hex & Delete */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                <div className="relative shrink-0">
                                  <input
                                    type="color"
                                    value={safeHex}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setFormData(prev => ({
                                        ...prev,
                                        colors: prev.colors.map((col, i) => i === idx ? { ...col, hex: val } : col)
                                      }));
                                    }}
                                    className="w-8 h-8 rounded-xl cursor-pointer border border-black/15 p-0 bg-transparent shadow-xs"
                                    title="Click to adjust color hex"
                                  />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <input
                                    type="text"
                                    value={safeName}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setFormData(prev => ({
                                        ...prev,
                                        colors: prev.colors.map((col, i) => i === idx ? { ...col, name: val } : col)
                                      }));
                                    }}
                                    className="text-xs font-display font-extrabold text-neutral-800 dark:text-neutral-100 px-2 py-1 rounded-lg border border-pink-100 dark:border-neutral-700 bg-pink-50/40 dark:bg-neutral-800/60 focus:bg-white dark:focus:bg-neutral-900 focus:border-pink-400 focus:outline-none w-full"
                                    placeholder="Color Name (e.g. Yellow, Pink)"
                                  />
                                  <div className="text-[10px] font-mono text-neutral-400 px-1 mt-0.5">{safeHex}</div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveColor(idx)}
                                className="p-1.5 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0 cursor-pointer"
                                title="Delete this color"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Color Photo Mapping Section */}
                            <div className="p-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-800/60 border border-pink-100 dark:border-neutral-700/60 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                  <Images className="w-3.5 h-3.5 text-[#E60067]" />
                                  <span>Image for {safeName}:</span>
                                </span>

                                {isLinked ? (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-[10px] font-black flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    <span>Photo Linked</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                                    No photo linked
                                  </span>
                                )}
                              </div>

                              {/* If an image is linked to this color */}
                              {isLinked ? (
                                <div className="flex items-center gap-3">
                                  <div className="relative w-14 h-16 rounded-xl overflow-hidden border-2 border-emerald-500 shrink-0 bg-neutral-100 shadow-xs">
                                    <img
                                      src={c.image}
                                      alt={safeName}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = '/images/deluxe-giftbox.webp';
                                      }}
                                    />
                                  </div>

                                  <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="text-[10px] text-neutral-500 font-mono truncate" title={c.image}>
                                      {c.image ? String(c.image).split('/').pop() : ''}
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() => handleTriggerColorUpload(idx)}
                                        className="px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-[10px] font-bold hover:bg-pink-50 dark:hover:bg-neutral-800 transition flex items-center gap-1 cursor-pointer"
                                      >
                                        <Upload className="w-3 h-3 text-[#E60067]" />
                                        <span>Replace</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSetColorImage(idx, null)}
                                        className="px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[10px] font-bold transition cursor-pointer"
                                      >
                                        Unlink
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                /* If no image linked yet */
                                <div className="space-y-2">
                                  {formData.images.length > 0 && (
                                    <div>
                                      <span className="text-[10px] text-neutral-500 font-semibold block mb-1">
                                        Tap a gallery photo below to link to {safeName}:
                                      </span>
                                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                                        {formData.images.map((gImg, gIdx) => (
                                          <button
                                            key={gIdx}
                                            type="button"
                                            onClick={() => handleSetColorImage(idx, gImg)}
                                            className="relative w-11 h-13 rounded-lg overflow-hidden border-2 border-pink-200 hover:border-[#E60067] hover:scale-105 transition-all shrink-0 bg-neutral-100 shadow-xs cursor-pointer group"
                                            title={`Link this image to ${safeName}`}
                                          >
                                            <img src={gImg} alt="Gallery" className="w-full h-full object-cover" />
                                            <span className="absolute inset-0 bg-[#E60067]/0 group-hover:bg-[#E60067]/30 flex items-center justify-center transition">
                                              <Plus className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 drop-shadow" />
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleTriggerColorUpload(idx)}
                                      className="px-2.5 py-1.5 rounded-xl bg-pink-100 dark:bg-pink-950/80 text-[#E60067] dark:text-pink-300 border border-pink-300 dark:border-pink-800 text-[10px] font-extrabold flex items-center gap-1 hover:bg-pink-200 dark:hover:bg-pink-900 transition shadow-xs cursor-pointer"
                                    >
                                      <Upload className="w-3 h-3" />
                                      <span>Upload Photo for {safeName}</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-5 border-2 border-dashed border-pink-200 dark:border-neutral-800 rounded-2xl text-xs text-neutral-400">
                      No color variants added yet. Add colors below (e.g. Yellow, Baby pink).
                    </div>
                  )}

                  {/* Add Color Form */}
                  <div className="pt-3 border-t border-pink-100 dark:border-neutral-800 space-y-2">
                    <label className="block text-[11px] font-bold">Add New Color Variant</label>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 p-1 rounded-xl border border-pink-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xs">
                        <input
                          type="color"
                          value={newColorHex}
                          onChange={(e) => setNewColorHex(e.target.value)}
                          className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                          title="Pick color"
                        />
                        <span className="text-xs font-mono pr-2">{newColorHex}</span>
                      </div>

                      <input
                        type="text"
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddColor();
                          }
                        }}
                        placeholder="e.g. Yellow, Baby pink, Silver, Mint..."
                        className="w-52 px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />

                      <button
                        type="button"
                        onClick={() => handleAddColor()}
                        className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs hover:opacity-90 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Color</span>
                      </button>
                    </div>

                    {/* Quick Preset Colors */}
                    <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-neutral-500 font-semibold">Presets:</span>
                      {PRESET_COLORS.map((pc, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleAddColor(pc.name, pc.hex)}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-pink-50 dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 flex items-center gap-1 hover:border-pink-400 transition cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pc.hex }} />
                          <span>+ {pc.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. SPECIFICATIONS MANAGER */}
                <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#E60067] dark:text-pink-400">
                      <ListChecks className="w-4 h-4" />
                      <span>Specifications Table ({Object.keys(formData.specifications).length})</span>
                    </div>
                    <span className="text-[11px] text-neutral-500">Material, Dimensions, Plating, Care</span>
                  </div>

                  {/* Current Specs */}
                  <div className="space-y-1.5">
                    {Object.entries(formData.specifications).map(([key, val]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-pink-100 dark:border-neutral-800 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-700 dark:text-neutral-300">{key}:</span>
                          <span className="text-neutral-600 dark:text-neutral-400">{val}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSpec(key)}
                          className="p-1 hover:text-rose-500 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add Spec Row */}
                  <div className="pt-2 border-t border-pink-100 dark:border-neutral-800 space-y-2">
                    <label className="block text-[11px] font-bold">Add Specification</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSpecKey}
                        onChange={(e) => setNewSpecKey(e.target.value)}
                        placeholder="Feature (e.g. Material, Chain Length, Plating)"
                        className="w-1/3 px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                      <input
                        type="text"
                        value={newSpecVal}
                        onChange={(e) => setNewSpecVal(e.target.value)}
                        placeholder="Detail (e.g. 18K Gold Plated Stainless Steel)"
                        className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddSpec}
                        className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs hover:opacity-90 transition flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 5. HIGHLIGHTS & INCLUDES MANAGER */}
                <div className="p-4 sm:p-5 rounded-2xl glass-panel border border-pink-100 dark:border-pink-900/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[#E60067] dark:text-pink-400">
                      <Check className="w-4 h-4" />
                      <span>Key Highlights & Includes ({formData.includes.length})</span>
                    </div>
                    <span className="text-[11px] text-neutral-500">Checklist shown on product cards</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {formData.includes.map((inc, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-semibold"
                      >
                        <span>{inc}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveInclude(i)}
                          className="text-neutral-400 hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-pink-100 dark:border-neutral-800">
                    <input
                      type="text"
                      value={newIncludeText}
                      onChange={(e) => setNewIncludeText(e.target.value)}
                      placeholder="e.g. Anti-Tarnish Coating or Velvet Pouch Included"
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                    />
                    <button
                      type="button"
                      onClick={handleAddInclude}
                      className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-xs hover:opacity-90 transition flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Highlight</span>
                    </button>
                  </div>
                </div>

                {/* 6. SAVE & CANCEL BAR */}
                <div className="sticky bottom-0 p-4 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-pink-200 dark:border-pink-900/60 shadow-xl flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="px-5 py-2.5 rounded-xl border border-pink-200 dark:border-neutral-700 font-bold text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl btn-3d-pink text-white font-display font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Changes to Catalog</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 4: CATEGORY & COLLECTION MANAGER */}
            {activeTab === 'categories' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Header Banner */}
                <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-pink-500/15 via-purple-500/10 to-rose-500/15 border-2 border-pink-200 dark:border-pink-900/60 flex flex-col gap-4">
                  {/* Top: Title & Description */}
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-extrabold text-[#E60067] dark:text-pink-400 mb-2 shadow-xs">
                      <Tags className="w-3.5 h-3.5" />
                      <span>Collections Manager</span>
                    </div>
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#231733] dark:text-white tracking-tight">
                      Manage Store Collections
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1.5 leading-relaxed">
                      All active collections are automatically synced and kept organized. You can create custom collections, edit details, merge collections, or bulk reassign products. Ghost or merged collections with 0 products are automatically cleaned.
                    </p>
                  </div>

                  {/* Bottom: Action Buttons Toolbar */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-pink-200/60 dark:border-pink-900/40">
                    <button
                      type="button"
                      onClick={handleOpenAddCategoryModal}
                      className="px-4 py-2.5 rounded-2xl btn-3d-pink text-white font-display font-bold text-xs flex items-center gap-2 shadow-md hover:scale-[1.02] active:scale-[0.98] transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Collection</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenMergeCategoryModal()}
                      className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-display font-bold text-xs flex items-center gap-2 shadow-md transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                    >
                      <GitMerge className="w-4 h-4" />
                      <span>Merge Collections</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setBulkMoveModal({
                          isOpen: true,
                          selectedProductIds: [],
                          targetCategory: allCategoryNames[0] || 'Mystery Scoops'
                        });
                        soundFX.playPop(500);
                      }}
                      className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-display font-bold text-xs flex items-center gap-2 shadow-md hover:opacity-95 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                    >
                      <Layers className="w-4 h-4" />
                      <span>Bulk Move Products</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCleanEmptyCategories}
                      className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs hover:bg-pink-50 dark:hover:bg-neutral-700 transition flex items-center gap-1.5 shadow-xs hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                      title="Purge ghost and merged categories that have 0 products"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-pink-500" />
                      <span>Clean Ghost Collections</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetCategoriesConfirm}
                      className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs hover:bg-pink-50 dark:hover:bg-neutral-700 transition flex items-center gap-1.5 shadow-xs hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                      title="Reset Categories to Defaults"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                </div>

                {/* Quick Stats Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-200/80 dark:border-pink-900/40">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 block">Total Collections</span>
                    <strong className="text-xl font-black text-neutral-900 dark:text-white mt-0.5 block">{allCategoryNames.length}</strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-200/80 dark:border-pink-900/40">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 block">Total Products</span>
                    <strong className="text-xl font-black text-neutral-900 dark:text-white mt-0.5 block">{products.length}</strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-neutral-800/80 border border-pink-200/80 dark:border-pink-900/40">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 block">Avg Items / Collection</span>
                    <strong className="text-xl font-black text-neutral-900 dark:text-white mt-0.5 block">
                      {(products.length / Math.max(1, allCategoryNames.length)).toFixed(1)}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/40">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">Railway Postgres Sync</span>
                    <strong className="text-sm font-black text-emerald-700 dark:text-emerald-300 mt-1 block flex items-center gap-1">
                      <Check className="w-4 h-4" /> Live & Cloud Synced
                    </strong>
                  </div>
                </div>

                {/* Categories Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {allCategoryNames.map((catName) => {
                    const meta = categoryList.find(c => c.name?.toLowerCase() === catName?.toLowerCase()) || 
                      DEFAULT_CATEGORY_METADATA.find(c => c.name?.toLowerCase() === catName?.toLowerCase()) || {
                        id: slugifyCategory(catName),
                        name: catName,
                        icon: '✨',
                        badge: 'Collection 🎀',
                        description: `Handpicked cute items curated under ${catName}.`,
                        isDefault: false
                      };

                    const catProducts = products.filter(p => p.category === catName);
                    const inStockCount = catProducts.filter(p => p.inStock !== false).length;
                    const displayCatImage = resolveCategoryCoverImage(meta.image, null, catProducts);

                    return (
                      <div
                        key={catName}
                        className="p-4 rounded-3xl bg-white dark:bg-neutral-800/90 border-2 border-pink-200/80 dark:border-pink-900/50 hover:border-pink-400 transition shadow-sm flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          {/* Card Header: Icon, Name & Action buttons */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-100 via-purple-100 to-pink-50 dark:from-pink-950 dark:to-neutral-900 border border-pink-200 dark:border-pink-800 flex items-center justify-center text-2xl shadow-inner shrink-0 overflow-hidden">
                                {displayCatImage ? (
                                  <>
                                    <img
                                      src={displayCatImage}
                                      alt={catName}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-neutral-800 border border-pink-200 text-[10px] flex items-center justify-center shadow-xs">
                                      {meta.icon || '🎀'}
                                    </span>
                                  </>
                                ) : (
                                  meta.icon || '🎀'
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-display font-extrabold text-sm sm:text-base text-[#231733] dark:text-white truncate">
                                  {catName}
                                </h4>
                                {meta.badge && (
                                  <span className="inline-block text-[10px] font-bold text-pink-600 dark:text-pink-300 bg-pink-100/80 dark:bg-pink-950/60 px-2 py-0.5 rounded-md border border-pink-200 dark:border-pink-800 truncate max-w-full">
                                    {meta.badge}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenEditCategoryModal({ ...meta, image: displayCatImage })}
                                className="p-1.5 rounded-xl text-neutral-500 hover:text-[#E60067] hover:bg-pink-50 dark:hover:bg-neutral-700 transition cursor-pointer"
                                title={`Edit ${catName}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenMergeCategoryModal(catName)}
                                className="p-1.5 rounded-xl text-neutral-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-neutral-700 transition cursor-pointer"
                                title={`Merge "${catName}" with another category`}
                              >
                                <GitMerge className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const otherCategory = allCategoryNames.find(c => c !== catName) || 'Mystery Scoops';
                                  setDeleteCategoryModal({
                                    isOpen: true,
                                    categoryName: catName,
                                    reassignTo: otherCategory,
                                    deleteMode: 'reassign'
                                  });
                                  soundFX.playPop(400);
                                }}
                                className="p-1.5 rounded-xl text-neutral-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-neutral-700 transition cursor-pointer"
                                title={`Delete ${catName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-2.5 line-clamp-2 leading-relaxed">
                            {meta.description || `Explore our cute ${catName} line.`}
                          </p>

                          <div className="mt-2 text-[10px] text-neutral-400 font-mono">
                            #{categoryToSlug(catName)}
                          </div>
                        </div>

                        {/* Bottom Row */}
                        <div className="pt-3 border-t border-pink-100 dark:border-neutral-700 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-lg bg-pink-100 dark:bg-pink-950/60 text-[#E60067] dark:text-pink-300 font-extrabold text-[11px]">
                              {catProducts.length} {catProducts.length === 1 ? 'Product' : 'Products'}
                            </span>
                            {catProducts.length > 0 && inStockCount === 0 && (
                              <span className="text-[10px] text-rose-500 font-bold">Out of stock</span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategory(catName);
                              setActiveTab('products');
                              soundFX.playPop(500);
                            }}
                            className="text-xs font-bold text-[#E60067] dark:text-pink-400 hover:underline flex items-center gap-1"
                          >
                            <span>View Items</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODAL 1: ADD / EDIT CATEGORY MODAL */}
            {categoryModal.isOpen && (
              <div 
                onClick={() => setCategoryModal(prev => ({ ...prev, isOpen: false }))}
                className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
              >
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-[#1E172E] rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-pink-300 dark:border-pink-800 space-y-4 animate-scaleUp text-[#231733] dark:text-white max-h-[90vh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/80 flex items-center justify-center text-[#E60067] dark:text-pink-400">
                        <Tags className="w-4 h-4" />
                      </div>
                      <h4 className="font-display font-extrabold text-base">
                        {categoryModal.mode === 'add' ? 'Create New Category' : `Edit Category: ${categoryModal.oldName}`}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCategoryModal(prev => ({ ...prev, isOpen: false }))}
                      className="p-1 rounded-xl hover:bg-pink-100 dark:hover:bg-neutral-800 transition text-neutral-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveCategorySubmit} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold mb-1">Category Name *</label>
                      <input
                        type="text"
                        value={categoryModal.name}
                        onChange={(e) => setCategoryModal({ ...categoryModal, name: e.target.value })}
                        placeholder="e.g. Hair Accessories, Phone Charms, Stationery"
                        className="w-full px-3 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-pink-400"
                        autoFocus
                      />
                    </div>

                    {/* Hidden file input for category cover image */}
                    <input
                      ref={categoryImageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />

                    {/* Category Cover Photo Section */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block font-bold">Category Cover Photo</label>
                        {categoryModal.image && (
                          <button
                            type="button"
                            onClick={() => setCategoryModal(prev => ({ ...prev, image: '' }))}
                            className="text-[11px] text-rose-500 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      {/* Preview & Upload Controls */}
                      <div className="flex items-center gap-3 p-3 rounded-2xl bg-pink-50/40 dark:bg-neutral-900/60 border border-pink-100 dark:border-pink-900/40">
                        {/* Live Avatar Preview */}
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 border-2 border-pink-300 dark:border-pink-700 shadow-sm bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                          {categoryModal.image ? (
                            <img
                              src={categoryModal.image}
                              alt="Category Preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 gap-0.5">
                              <ImageIcon className="w-6 h-6 stroke-1" />
                              <span className="text-[9px] font-bold">No Photo</span>
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-neutral-900 shadow border border-pink-200 dark:border-pink-800 flex items-center justify-center text-xs">
                            {categoryModal.icon || '🎀'}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex-1 space-y-1.5">
                          <button
                            type="button"
                            disabled={categoryImageUploading}
                            onClick={() => categoryImageInputRef.current?.click()}
                            className="w-full py-2 px-3 rounded-xl bg-[#E60067] hover:bg-[#c80058] text-white font-bold flex items-center justify-center gap-1.5 transition text-xs shadow-xs disabled:opacity-50"
                          >
                            {categoryImageUploading ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Compressing & Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload Photo from Device</span>
                              </>
                            )}
                          </button>

                          <input
                            type="text"
                            value={categoryModal.image || ''}
                            onChange={(e) => setCategoryModal(prev => ({ ...prev, image: e.target.value }))}
                            placeholder="Or paste image path (/uploads/...) or URL"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 text-[11px] focus:outline-none focus:ring-1 focus:ring-pink-400"
                          />
                        </div>
                      </div>

                      {/* Store Presets */}
                      <div className="mt-2 space-y-1">
                        <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">
                          Or Choose from Store Presets:
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[
                            { name: 'Scoop Bowl', src: '/images/scoop-bowl.webp' },
                            { name: 'Big Scoop', src: '/images/deluxe-giftbox.webp' },
                            { name: 'Pendants', src: '/images/pendants/bow-heart-pendant.webp' },
                            { name: 'Bracelets', src: '/uploads/products/image-404767-30y2.webp' },
                            { name: 'Make up', src: '/uploads/products/image-474478-84v8.webp' },
                            { name: 'Wallets & Bags', src: '/uploads/products/image-245381-g9l6.webp' },
                            { name: 'Self-Care', src: '/uploads/products/image-830292-lu23.webp' },
                            { name: 'Stationery', src: '/uploads/products/image-022892-2wuh.webp' },
                          ].map(preset => (
                            <button
                              key={preset.src}
                              type="button"
                              onClick={() => {
                                setCategoryModal(prev => ({ ...prev, image: preset.src }));
                                soundFX.playPop(520);
                              }}
                              className={`group rounded-xl overflow-hidden border p-1 text-center transition flex flex-col items-center gap-1 ${
                                categoryModal.image === preset.src
                                  ? 'border-[#E60067] bg-pink-50 dark:bg-pink-950/60 ring-2 ring-pink-400'
                                  : 'border-pink-200 dark:border-neutral-700 hover:border-pink-400 bg-white dark:bg-neutral-900'
                              }`}
                            >
                              <img
                                src={preset.src}
                                alt={preset.name}
                                className="w-8 h-8 rounded-lg object-cover"
                              />
                              <span className="text-[9px] font-bold truncate max-w-full leading-tight text-neutral-600 dark:text-neutral-300">
                                {preset.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold mb-1">Category Emoji Icon</label>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-neutral-800 flex items-center justify-center text-xl shrink-0 border border-pink-200 dark:border-neutral-700">
                          {categoryModal.icon || '🎀'}
                        </div>
                        <input
                          type="text"
                          value={categoryModal.icon}
                          onChange={(e) => setCategoryModal({ ...categoryModal, icon: e.target.value })}
                          placeholder="Type or click emoji below"
                          className="flex-1 px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                        />
                      </div>

                      {/* Quick Emoji Picker Buttons */}
                      <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-pink-50/40 dark:bg-neutral-900/60 border border-pink-100 dark:border-pink-900/40">
                        {['🎀', '✨', '🧸', '🍨', '💫', '💤', '🌸', '👛', '💎', '🍓', '🦋', '💍', '👑', '📦', '💖', '🌈'].map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setCategoryModal(prev => ({ ...prev, icon: emoji }))}
                            className={`w-7 h-7 rounded-lg text-base flex items-center justify-center transition hover:scale-110 ${
                              categoryModal.icon === emoji ? 'bg-pink-300 dark:bg-pink-800 ring-2 ring-pink-500' : 'hover:bg-white dark:hover:bg-neutral-800'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold mb-1">Badge Tag (Optional)</label>
                      <input
                        type="text"
                        value={categoryModal.badge}
                        onChange={(e) => setCategoryModal({ ...categoryModal, badge: e.target.value })}
                        placeholder="e.g. New Drop 🎀, Summer Shimmer ☀️, Viral on Insta ✨"
                        className="w-full px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                    </div>

                    <div>
                      <label className="block font-bold mb-1">Description (Optional)</label>
                      <textarea
                        rows={2}
                        value={categoryModal.description}
                        onChange={(e) => setCategoryModal({ ...categoryModal, description: e.target.value })}
                        placeholder="Short overview shown on the collection card..."
                        className="w-full px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 resize-none focus:outline-none focus:ring-1 focus:ring-pink-400"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCategoryModal(prev => ({ ...prev, isOpen: false }))}
                        className="px-4 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl btn-3d-pink text-white font-display font-bold shadow-md"
                      >
                        {categoryModal.mode === 'add' ? 'Create Category' : 'Save Category'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL 2: DELETE CATEGORY CONFIRMATION MODAL */}
            {deleteCategoryModal.isOpen && (
              <div 
                onClick={() => setDeleteCategoryModal({ isOpen: false, categoryName: '', reassignTo: '', deleteMode: 'reassign' })}
                className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
              >
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-[#1E172E] rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-300 dark:border-rose-900 space-y-4 animate-scaleUp text-[#231733] dark:text-white"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-display font-extrabold text-base text-rose-600 dark:text-rose-400">
                        Delete Category "{deleteCategoryModal.categoryName}"?
                      </h4>
                      <span className="text-xs text-neutral-500">Choose how to handle existing products</span>
                    </div>
                  </div>

                  {(() => {
                    const affected = products.filter(p => p.category === deleteCategoryModal.categoryName);
                    const remainingCategories = allCategoryNames.filter(c => c !== deleteCategoryModal.categoryName);

                    return (
                      <div className="space-y-4 text-xs">
                        {affected.length > 0 ? (
                          <>
                            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 leading-relaxed">
                              There are currently <strong>{affected.length} products</strong> in this category. What would you like to do with them?
                            </div>

                            <div className="space-y-2">
                              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-pink-200 dark:border-neutral-700 hover:bg-pink-50/50 dark:hover:bg-neutral-800 cursor-pointer">
                                <input
                                  type="radio"
                                  name="deleteCategoryMode"
                                  checked={deleteCategoryModal.deleteMode === 'reassign'}
                                  onChange={() => setDeleteCategoryModal({ ...deleteCategoryModal, deleteMode: 'reassign' })}
                                  className="accent-[#E60067]"
                                />
                                <span className="font-bold">Reassign & Move products to another category</span>
                              </label>

                              {deleteCategoryModal.deleteMode === 'reassign' && (
                                <div className="pl-6 pt-1">
                                  <label className="block font-bold mb-1 text-[11px] text-neutral-500">Destination category:</label>
                                  <select
                                    value={deleteCategoryModal.reassignTo}
                                    onChange={(e) => setDeleteCategoryModal({ ...deleteCategoryModal, reassignTo: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-pink-400"
                                  >
                                    {remainingCategories.map(c => (
                                      <option key={c} value={c}>{c}</option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50/50 dark:hover:bg-rose-950/30 cursor-pointer text-rose-700 dark:text-rose-400">
                                <input
                                  type="radio"
                                  name="deleteCategoryMode"
                                  checked={deleteCategoryModal.deleteMode === 'deleteProducts'}
                                  onChange={() => setDeleteCategoryModal({ ...deleteCategoryModal, deleteMode: 'deleteProducts' })}
                                  className="accent-rose-600"
                                />
                                <span className="font-bold">Permanently delete these {affected.length} products too</span>
                              </label>
                            </div>
                          </>
                        ) : (
                          <p className="text-neutral-600 dark:text-neutral-300">
                            There are 0 products in this category. It can be safely deleted.
                          </p>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDeleteCategoryModal({ isOpen: false, categoryName: '', reassignTo: '', deleteMode: 'reassign' })}
                            className="px-4 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteCategoryConfirm}
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-display font-bold shadow-md transition cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* MODAL 3: MERGE CATEGORIES MODAL */}
            {mergeCategoryModal.isOpen && (
              <div 
                onClick={() => setMergeCategoryModal(prev => ({ ...prev, isOpen: false }))}
                className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
              >
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-[#1E172E] rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-indigo-300 dark:border-indigo-800 space-y-4 animate-scaleUp text-[#231733] dark:text-white max-h-[90vh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-neutral-700">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <GitMerge className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-extrabold text-base sm:text-lg">
                          Merge Categories
                        </h4>
                        <span className="text-xs text-neutral-500">Consolidate two categories into one</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMergeCategoryModal(prev => ({ ...prev, isOpen: false }))}
                      className="p-1 rounded-xl hover:bg-pink-100 dark:hover:bg-neutral-800 text-neutral-400 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleMergeCategorySubmit} className="space-y-4 text-xs">
                    {/* Source Category */}
                    <div>
                      <label className="block font-bold mb-1 text-neutral-700 dark:text-neutral-300">
                        1. Source Category (to be merged):
                      </label>
                      <select
                        value={mergeCategoryModal.sourceCategory}
                        onChange={(e) => setMergeCategoryModal(prev => ({ ...prev, sourceCategory: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                        required
                      >
                        {allCategoryNames.map(c => {
                          const count = products.filter(p => p.category === c).length;
                          return (
                            <option key={c} value={c}>
                              {c} ({count} {count === 1 ? 'product' : 'products'})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Merge Arrow Graphic */}
                    <div className="flex items-center justify-center my-1 text-indigo-600 dark:text-indigo-400 font-bold gap-2">
                      <div className="h-px bg-indigo-200 dark:bg-indigo-900 flex-1" />
                      <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5 text-[11px]">
                        <GitMerge className="w-3.5 h-3.5" />
                        <span>MERGE ALL PRODUCTS INTO</span>
                      </span>
                      <div className="h-px bg-indigo-200 dark:bg-indigo-900 flex-1" />
                    </div>

                    {/* Destination Category */}
                    <div className="space-y-2">
                      <label className="block font-bold text-neutral-700 dark:text-neutral-300">
                        2. Destination Category:
                      </label>
                      
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                          <input
                            type="radio"
                            name="mergeTargetType"
                            checked={!mergeCategoryModal.isCustomTarget}
                            onChange={() => setMergeCategoryModal(prev => ({ ...prev, isCustomTarget: false }))}
                            className="accent-indigo-600"
                          />
                          <span>Existing Category</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                          <input
                            type="radio"
                            name="mergeTargetType"
                            checked={mergeCategoryModal.isCustomTarget}
                            onChange={() => setMergeCategoryModal(prev => ({ ...prev, isCustomTarget: true }))}
                            className="accent-indigo-600"
                          />
                          <span>+ New Merged Category Name</span>
                        </label>
                      </div>

                      {!mergeCategoryModal.isCustomTarget ? (
                        <select
                          value={mergeCategoryModal.targetCategory}
                          onChange={(e) => setMergeCategoryModal(prev => ({ ...prev, targetCategory: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                          required
                        >
                          {allCategoryNames
                            .filter(c => c !== mergeCategoryModal.sourceCategory)
                            .map(c => {
                              const count = products.filter(p => p.category === c).length;
                              return (
                                <option key={c} value={c}>
                                  {c} ({count} {count === 1 ? 'product' : 'products'})
                                </option>
                              );
                            })}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={mergeCategoryModal.customTargetName}
                          onChange={(e) => setMergeCategoryModal(prev => ({ ...prev, customTargetName: e.target.value }))}
                          placeholder="e.g. Korean wallets and bags"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                          required
                        />
                      )}
                    </div>

                    {/* Delete source option */}
                    <div className="p-3 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/40 space-y-1.5">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-neutral-800 dark:text-neutral-200">
                        <input
                          type="checkbox"
                          checked={mergeCategoryModal.deleteSourceAfterMerge}
                          onChange={(e) => setMergeCategoryModal(prev => ({ ...prev, deleteSourceAfterMerge: e.target.checked }))}
                          className="accent-indigo-600 rounded"
                        />
                        <span>Delete "{mergeCategoryModal.sourceCategory || 'Source'}" category after merging products</span>
                      </label>
                      <p className="text-[11px] text-neutral-500 pl-5">
                        {mergeCategoryModal.deleteSourceAfterMerge
                          ? `The "${mergeCategoryModal.sourceCategory || 'Source'}" pill will be removed and all its products moved into the destination.`
                          : `The "${mergeCategoryModal.sourceCategory || 'Source'}" category pill will remain, but will have 0 products.`}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setMergeCategoryModal(prev => ({ ...prev, isOpen: false }))}
                        className="px-4 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-display font-bold shadow-md transition cursor-pointer flex items-center gap-1.5"
                      >
                        <GitMerge className="w-4 h-4" />
                        <span>Confirm & Merge Categories</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 5: ASMR REELS & VIDEO UPLOADS */}
            {activeTab === 'reels' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Header Banner */}
                <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-pink-500/15 via-purple-500/10 to-rose-500/15 border-2 border-pink-200 dark:border-pink-900/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-extrabold text-[#E60067] dark:text-pink-400 mb-2">
                      <Video className="w-3.5 h-3.5" />
                      <span>Instagram ASMR Packing Reels Studio</span>
                    </div>
                    <h3 className="font-display font-extrabold text-xl text-[#231733] dark:text-white">
                      Upload & Edit Packing Videos
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 max-w-xl">
                      Upload video files (.mp4, .webm, .mov) or set video links, update view counters, edit order titles, and add Instagram links for your homepage feed.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleOpenAddReel}
                      className="px-4 py-2.5 rounded-2xl btn-3d-pink text-white font-display font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Reel</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Reset all reels back to original defaults?')) {
                          resetReels();
                          showToast('Reels reset to default');
                        }
                      }}
                      className="px-3 py-2 rounded-2xl border border-pink-200 dark:border-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-300 hover:bg-pink-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                    >
                      Reset Defaults
                    </button>
                  </div>
                </div>

                {/* Hidden Quick Video File Input */}
                <input
                  ref={quickVideoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0] && quickUploadReelId) {
                      handleReelVideoUpload(e.target.files[0], quickUploadReelId);
                    }
                    e.target.value = '';
                  }}
                />

                {/* Reels Grid in Admin */}
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                  {reels.map((reel, index) => {
                    const hasVideo = Boolean(reel.videoUrl && reel.videoUrl !== '__STORED_IN_INDEXEDDB__');
                    return (
                      <div
                        key={reel.id}
                        className="rounded-3xl bg-white dark:bg-[#1E172E] border-2 border-pink-200 dark:border-pink-900/60 overflow-hidden shadow-md flex flex-col justify-between group hover:border-pink-400 transition"
                      >
                        <div>
                          {/* 9:16 Aspect Video / Poster Preview */}
                          <div className="relative aspect-[9/16] w-full bg-neutral-900 overflow-hidden">
                            {hasVideo ? (
                              <video
                                src={reel.videoUrl}
                                poster={reel.image}
                                muted
                                loop
                                playsInline
                                onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                                onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={reel.image || '/images/asmr-packing.webp'}
                                alt={reel.title}
                                className="w-full h-full object-cover"
                                onError={(e) => { 
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = '/brand-avatar.jpg'; 
                                }}
                              />
                            )}

                            {/* Status Badge */}
                            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10">
                              {hasVideo ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-600/90 text-white text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow-xs backdrop-blur-xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  <span>Active</span>
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full bg-black/60 text-pink-300 text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow-xs backdrop-blur-xs border border-white/20">
                                  <ImageIcon className="w-2.5 h-2.5" />
                                  <span>Cover Only</span>
                                </span>
                              )}
                            </div>

                            {/* Slot number */}
                            <span className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black/60 text-white text-[10px] sm:text-[11px] font-black flex items-center justify-center border border-white/20">
                              #{index + 1}
                            </span>

                            {/* Views & Likes stats overlay */}
                            <div className="absolute bottom-1.5 left-1.5 right-1.5 p-1.5 sm:p-2 rounded-xl bg-black/75 backdrop-blur-md text-white text-[9px] sm:text-[10px] flex items-center justify-between border border-white/10">
                              <span className="font-bold flex items-center gap-0.5 sm:gap-1">
                                <Play className="w-2.5 h-2.5 fill-white shrink-0" />
                                <span>{reel.views || '500K'}</span>
                              </span>
                              <span className="font-bold flex items-center gap-0.5 sm:gap-1">
                                <Heart className="w-2.5 h-2.5 fill-pink-500 text-pink-500 shrink-0" />
                                <span>{reel.likes || '45K'}</span>
                              </span>
                              <span className="text-neutral-400 truncate max-w-[60px] sm:max-w-[80px]">
                                {reel.comments || '1.2K'}💬
                              </span>
                            </div>
                          </div>

                          {/* Info */}
                          <div className="p-2.5 sm:p-3.5 space-y-1 sm:space-y-1.5">
                            <h5 className="font-display font-bold text-xs text-[#231733] dark:text-white line-clamp-2">
                              {reel.title}
                            </h5>
                            <p className="text-[10px] text-pink-600 dark:text-pink-400 font-semibold truncate">
                              {reel.tag || '#mysteryscoop #asmr'}
                            </p>
                            <p className="text-[10px] text-neutral-400 truncate">
                              🎵 {reel.audio || 'Original Audio'}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="p-2 sm:p-3 pt-0 border-t border-pink-100 dark:border-neutral-800 space-y-1.5 sm:space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditReel(reel)}
                              className="w-full py-1.5 px-2 rounded-xl bg-pink-100 hover:bg-pink-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#E60067] dark:text-pink-300 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setQuickUploadReelId(reel.id);
                                quickVideoInputRef.current?.click();
                              }}
                              className="w-full py-1.5 px-2 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/80 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                              title="Upload video file directly to this reel"
                            >
                              <Upload className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              <span>{hasVideo ? 'Replace' : 'Upload'}</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[10px] sm:text-[11px] pt-1">
                            {reel.instagramUrl && (
                              <a
                                href={reel.instagramUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-pink-600 dark:text-pink-400 font-bold hover:underline flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>IG</span>
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteReel(reel.id)}
                              className="text-neutral-400 hover:text-rose-500 font-bold ml-auto flex items-center gap-1 transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODAL 3: BULK MOVE PRODUCTS MODAL */}
            {bulkMoveModal.isOpen && (
              <div 
                onClick={() => setBulkMoveModal({ isOpen: false, selectedProductIds: [], targetCategory: '' })}
                className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
              >
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-[#1E172E] rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col p-5 sm:p-6 shadow-2xl border-2 border-pink-300 dark:border-pink-800 space-y-4 animate-scaleUp text-[#231733] dark:text-white overflow-hidden"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-pink-100 dark:border-pink-900/40">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-extrabold text-base">Bulk Move Products</h4>
                        <span className="text-[11px] text-neutral-500">Reassign multiple items to a category at once</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBulkMoveModal({ isOpen: false, selectedProductIds: [], targetCategory: '' })}
                      className="p-1 rounded-xl hover:bg-pink-100 dark:hover:bg-neutral-800 transition text-neutral-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Target Category Selector */}
                  <div className="p-3.5 rounded-2xl bg-pink-50/60 dark:bg-neutral-900/70 border border-pink-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-neutral-800 dark:text-neutral-200">
                      Destination Category:
                    </span>
                    <select
                      value={bulkMoveModal.targetCategory}
                      onChange={(e) => setBulkMoveModal({ ...bulkMoveModal, targetCategory: e.target.value })}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-pink-300 dark:border-neutral-600 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-400"
                    >
                      {allCategoryNames.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Selection Bar */}
                  <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-300 px-1">
                    <span>
                      {bulkMoveModal.selectedProductIds.length} of {products.length} products selected
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBulkMoveModal(prev => ({
                          ...prev,
                          selectedProductIds: products.map(p => p.id)
                        }))}
                        className="text-[#E60067] dark:text-pink-400 hover:underline"
                      >
                        Select All
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => setBulkMoveModal(prev => ({ ...prev, selectedProductIds: [] }))}
                        className="text-neutral-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Product Checkbox List */}
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-72 border rounded-2xl p-2 border-pink-100 dark:border-neutral-800">
                    {products.map((p) => {
                      const isChecked = bulkMoveModal.selectedProductIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border transition cursor-pointer text-xs ${
                            isChecked
                              ? 'bg-pink-100/70 dark:bg-pink-950/50 border-pink-400'
                              : 'bg-white dark:bg-neutral-800/80 border-pink-100 dark:border-neutral-700/60 hover:bg-pink-50/50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setBulkMoveModal(prev => ({
                                ...prev,
                                selectedProductIds: isChecked
                                  ? prev.selectedProductIds.filter(id => id !== p.id)
                                  : [...prev.selectedProductIds, p.id]
                              }));
                            }}
                            className="w-4 h-4 rounded text-pink-600 focus:ring-pink-400 cursor-pointer"
                          />

                          <img
                            src={p.image || p.images?.[0] || '/images/deluxe-giftbox.webp'}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/images/deluxe-giftbox.webp';
                            }}
                            className="w-9 h-11 rounded-lg object-cover bg-neutral-100 dark:bg-neutral-900 border shrink-0"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-neutral-900 dark:text-white truncate">
                              {p.name}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                              <span>Current: <strong className="text-pink-600 dark:text-pink-400">{p.category}</strong></span>
                              <span>•</span>
                              <span>₹{p.priceINR}</span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Modal Footer */}
                  <div className="pt-2 flex items-center justify-between border-t border-pink-100 dark:border-pink-900/40 text-xs">
                    <button
                      type="button"
                      onClick={() => setBulkMoveModal({ isOpen: false, selectedProductIds: [], targetCategory: '' })}
                      className="px-4 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleBulkMoveSubmit}
                      disabled={bulkMoveModal.selectedProductIds.length === 0}
                      className="px-5 py-2.5 rounded-xl btn-3d-pink text-white font-display font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Layers className="w-4 h-4" />
                      <span>
                        Move {bulkMoveModal.selectedProductIds.length} Products to "{bulkMoveModal.targetCategory}"
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL 4: EDIT / ADD ASMR REEL MODAL */}
            {editingReel && (
              <div
                onClick={() => setEditingReel(null)}
                className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-[#1E172E] rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col p-4 sm:p-6 shadow-2xl border-2 border-pink-300 dark:border-pink-800 space-y-4 animate-scaleUp text-[#231733] dark:text-white overflow-hidden"
                >
                  {/* Hidden inputs mounted in DOM for reliable mobile file selection */}
                  <input
                    ref={reelModalVideoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleReelVideoUpload(e.target.files[0]);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={reelModalImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleReelPosterUpload(e.target.files[0]);
                      e.target.value = '';
                    }}
                  />

                  {/* Modal Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-pink-900/40">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#E60067] to-purple-600 text-white flex items-center justify-center shadow-md">
                        <Video className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-extrabold text-base">
                          {editingReel.isNew ? 'Create New ASMR Packing Reel' : 'Edit ASMR Reel & Upload Video'}
                        </h4>
                        <span className="text-[11px] text-neutral-500">
                          Configure video, cover poster, views, likes & Instagram links
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingReel(null)}
                      className="p-1 rounded-xl hover:bg-pink-100 dark:hover:bg-neutral-800 transition text-neutral-400 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Modal Body Form */}
                  <form onSubmit={handleSaveReel} className="flex-1 overflow-y-auto space-y-4 pr-1">
                    {/* Video Upload Section */}
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50/70 to-purple-50/60 dark:from-neutral-800/80 dark:to-neutral-800/40 border border-pink-200 dark:border-pink-900/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-[#E60067]" />
                          <span>Video File (.mp4, .webm, .mov)</span>
                        </label>
                        {videoUploading && (
                          <span className="text-[11px] text-pink-600 dark:text-pink-400 font-bold animate-pulse">
                            Processing video file...
                          </span>
                        )}
                      </div>

                      {/* Video Player Preview if attached */}
                      {reelFormData.videoUrl ? (
                        <div className="space-y-2">
                          <div className="relative aspect-[9/16] max-h-64 rounded-2xl bg-black overflow-hidden border border-pink-300 dark:border-neutral-700 mx-auto flex items-center justify-center">
                            <video
                              src={reelFormData.videoUrl}
                              poster={reelFormData.image}
                              controls
                              playsInline
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="flex items-center justify-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                reelModalVideoInputRef.current?.click();
                              }}
                              className="px-3 py-1.5 rounded-xl bg-pink-100 hover:bg-pink-200 dark:bg-neutral-700 text-[#E60067] dark:text-pink-300 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace Video</span>
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                showToast('Generating cover from video...');
                                const poster = await captureVideoPoster(reelFormData.videoUrl);
                                if (poster) {
                                  setReelFormData(prev => ({ ...prev, image: poster }));
                                  showToast('Cover poster generated!');
                                } else {
                                  showToast('Could not extract frame');
                                }
                              }}
                              className="px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-neutral-700 text-purple-700 dark:text-purple-300 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Auto-Create Poster Frame</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setReelFormData(prev => ({ ...prev, videoUrl: '' }))}
                              className="px-3 py-1.5 rounded-xl text-rose-500 hover:bg-rose-50 text-xs font-bold transition cursor-pointer"
                            >
                              Remove Video
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            reelModalVideoInputRef.current?.click();
                          }}
                          className="border-2 border-dashed border-pink-300 dark:border-pink-800 rounded-2xl p-6 text-center hover:bg-pink-100/50 dark:hover:bg-neutral-800 transition cursor-pointer space-y-1.5"
                        >
                          <div className="w-10 h-10 rounded-full bg-pink-100 dark:bg-neutral-700 text-[#E60067] dark:text-pink-300 flex items-center justify-center mx-auto">
                            <Upload className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                            Click to upload video file (MP4, WebM, MOV)
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            Saved permanently in IndexedDB — persists across reloads!
                          </p>
                        </div>
                      )}

                      {/* Or Video URL input */}
                      <div className="pt-1">
                        <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400 block mb-1">
                          Or enter direct Video URL:
                        </label>
                        <input
                          type="text"
                          value={reelFormData.videoUrl?.startsWith('data:') ? '' : reelFormData.videoUrl}
                          onChange={(e) => setReelFormData(prev => ({ ...prev, videoUrl: e.target.value }))}
                          placeholder="e.g. https://.../reel-packing.mp4"
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:border-[#E60067]"
                        />
                      </div>
                    </div>

                    {/* Cover Poster Image Upload */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-800/60 border border-pink-200 dark:border-neutral-700 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-[#E60067]" />
                          <span>Cover Poster Image</span>
                        </label>
                        {posterUploading && (
                          <span className="text-[11px] text-pink-600 font-bold animate-pulse">Compressing...</span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <img
                          src={reelFormData.image || '/images/asmr-packing.webp'}
                          alt="Poster preview"
                          className="w-14 h-20 rounded-xl object-cover bg-neutral-900 border border-pink-200 shrink-0"
                          onError={(e) => { 
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/brand-avatar.jpg'; 
                          }}
                        />

                        <div className="flex-1 space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              reelModalImageInputRef.current?.click();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-pink-100 hover:bg-pink-200 dark:bg-neutral-700 text-[#E60067] dark:text-pink-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Cover Photo</span>
                          </button>

                          <input
                            type="text"
                            value={reelFormData.image?.startsWith('data:') ? '' : reelFormData.image}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, image: e.target.value }))}
                            placeholder="Or enter image URL (/images/asmr-packing.webp)"
                            className="w-full px-3 py-1.5 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Reel Title & Hashtags */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Reel Caption / Order Note:
                        </label>
                        <input
                          type="text"
                          value={reelFormData.title}
                          onChange={(e) => setReelFormData(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="e.g. Packing 5x Scoop Order for @diya_aesthetic 🎀"
                          className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none focus:border-[#E60067] font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Hashtags:
                          </label>
                          <input
                            type="text"
                            value={reelFormData.tag}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, tag: e.target.value }))}
                            placeholder="e.g. #mysteryscoop #asmrpacking #satisfying"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Audio Track Name:
                          </label>
                          <input
                            type="text"
                            value={reelFormData.audio}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, audio: e.target.value }))}
                            placeholder="e.g. Pure ASMR Charm Clinks • Tanu"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Metrics: Views, Likes, Comments */}
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">Views Count:</label>
                          <input
                            type="text"
                            value={reelFormData.views}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, views: e.target.value }))}
                            placeholder="e.g. 482K"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">Likes Count:</label>
                          <input
                            type="text"
                            value={reelFormData.likes}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, likes: e.target.value }))}
                            placeholder="e.g. 42.8K"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">Comments Count:</label>
                          <input
                            type="text"
                            value={reelFormData.comments}
                            onChange={(e) => setReelFormData(prev => ({ ...prev, comments: e.target.value }))}
                            placeholder="e.g. 1,280"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Instagram Link */}
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Instagram Post / Reel URL:
                        </label>
                        <input
                          type="text"
                          value={reelFormData.instagramUrl}
                          onChange={(e) => setReelFormData(prev => ({ ...prev, instagramUrl: e.target.value }))}
                          placeholder="https://www.instagram.com/reel/..."
                          className="w-full px-3 py-2 text-xs rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Modal Footer Buttons */}
                    <div className="pt-3 flex items-center justify-between border-t border-pink-100 dark:border-pink-900/40">
                      <button
                        type="button"
                        onClick={() => setEditingReel(null)}
                        className="px-4 py-2 rounded-xl border border-pink-200 dark:border-neutral-700 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl btn-3d-pink text-white font-display font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>Save Reel & Publish</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 6: STORE MANAGER SECURITY & PASSCODE */}
            {activeTab === 'security' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Header Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-pink-500/10 border border-pink-200 dark:border-pink-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-[#E60067] text-white shadow-md">
                      <Key className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-extrabold text-lg text-neutral-900 dark:text-white">
                        Admin Passcode & Store Security
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Change the secret passcode used to access customer orders, UPI payments, and store catalog.
                      </p>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-black self-start sm:self-center flex items-center gap-1.5 ${
                    getAdminPasscode() !== DEFAULT_PASSCODE
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200'
                  }`}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{getAdminPasscode() !== DEFAULT_PASSCODE ? 'Custom Passcode Active 🛡️' : 'Default Passcode Active'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-4xl">
                  {/* Left Column: Change Passcode Form */}
                  <div className="lg:col-span-7">
                    <form onSubmit={handleChangePasscode} className="p-5 sm:p-6 rounded-3xl glass-panel border border-pink-200 dark:border-pink-900/40 space-y-4 shadow-sm">
                      <div className="flex items-center gap-2 pb-2 border-b border-pink-100 dark:border-pink-900/30">
                        <Lock className="w-4 h-4 text-[#E60067]" />
                        <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                          Change Store Passcode
                        </h4>
                      </div>

                      {/* Status / feedback alerts */}
                      {securityError && (
                        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{securityError}</span>
                        </div>
                      )}

                      {securitySuccess && (
                        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{securitySuccess}</span>
                        </div>
                      )}

                      {/* Current Passcode Input */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                          Current Passcode <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showCurrentPass ? 'text' : 'password'}
                            value={currentPassInput}
                            onChange={(e) => {
                              setCurrentPassInput(e.target.value);
                              if (securityError) setSecurityError('');
                            }}
                            placeholder="Enter current passcode"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-bold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrentPass(!showCurrentPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition p-1"
                            title={showCurrentPass ? "Hide passcode" : "Show passcode"}
                          >
                            {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {/* New Passcode Input */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                          New Passcode <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showNewPass ? 'text' : 'password'}
                            value={newPassInput}
                            onChange={(e) => {
                              setNewPassInput(e.target.value);
                              if (securityError) setSecurityError('');
                            }}
                            placeholder="Enter new private passcode (min. 4 characters)"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-bold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPass(!showNewPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition p-1"
                            title={showNewPass ? "Hide passcode" : "Show passcode"}
                          >
                            {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {/* Confirm New Passcode Input */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                          Confirm New Passcode <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showConfirmPass ? 'text' : 'password'}
                            value={confirmPassInput}
                            onChange={(e) => {
                              setConfirmPassInput(e.target.value);
                              if (securityError) setSecurityError('');
                            }}
                            placeholder="Re-type new passcode"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs font-bold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPass(!showConfirmPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition p-1"
                            title={showConfirmPass ? "Hide passcode" : "Show passcode"}
                          >
                            {showConfirmPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-2 flex flex-col sm:flex-row items-center gap-3 justify-between">
                        <button
                          type="submit"
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl btn-3d-pink text-white font-display font-bold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>Update Passcode</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleResetPasscode}
                          className="w-full sm:w-auto px-3 py-2 rounded-xl text-neutral-500 hover:text-rose-600 dark:text-neutral-400 dark:hover:text-rose-400 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                          title="Restore default passcode"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset to Default</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right Column: Security Guidance */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-5 rounded-3xl bg-pink-50/60 dark:bg-neutral-800/60 border border-pink-200/80 dark:border-neutral-700 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#E60067] dark:text-pink-400 uppercase tracking-wide">
                        <Shield className="w-4 h-4" />
                        <span>Security Advice</span>
                      </div>
                      <ul className="text-xs text-neutral-600 dark:text-neutral-300 space-y-2 leading-relaxed">
                        <li className="flex items-start gap-2">
                          <span className="text-pink-500 font-bold">•</span>
                          <span><strong>Private Access:</strong> Only share this passcode with staff who handle orders or update products.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-pink-500 font-bold">•</span>
                          <span><strong>Safe Storage:</strong> Your passcode is securely saved in your browser's persistent storage.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-pink-500 font-bold">•</span>
                          <span><strong>Hidden Default:</strong> The default password notice has been removed from the login screen so store visitors cannot see it.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 8. ALERTS & NOTIFICATIONS CONFIGURATION TAB */}
            {activeTab === 'alerts' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {/* Header Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-pink-500/10 border border-pink-200 dark:border-pink-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-[#E60067] text-white shadow-md">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-extrabold text-lg text-neutral-900 dark:text-white">
                        Order Alerts & Push Notifications
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Get instant alerts on Gmail, Telegram push notifications, and sound chimes when a customer places an order
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveNotifications}
                    className="px-5 py-2.5 rounded-xl btn-3d-pink text-white font-display font-bold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer self-start sm:self-auto"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save All Alert Settings</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column (7 cols): GMAIL / EMAIL ALERTS */}
                  <div className="lg:col-span-7 space-y-6">
                    {/* GMAIL & EMAIL CARD */}
                    <div className="bg-white dark:bg-[#1E172E] p-5 sm:p-6 rounded-3xl border border-pink-200/80 dark:border-pink-900/50 shadow-sm space-y-5">
                      <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-pink-900/40">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                            <Mail className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                              Gmail / Email Order Notifications
                            </h4>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Sends an order summary email directly to your inbox
                            </span>
                          </div>
                        </div>

                        {/* Toggle */}
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!notifSettings.email?.enabled}
                            onChange={(e) => setNotifSettings(prev => ({
                              ...prev,
                              email: { ...prev.email, enabled: e.target.checked }
                            }))}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E60067]" />
                        </label>
                      </div>

                      <div className="space-y-4 text-xs">
                        {/* Destination Email Input */}
                        <div className="space-y-1.5">
                          <label className="font-bold text-neutral-800 dark:text-neutral-200 block">
                            Your Destination Gmail Address <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                            <input
                              type="email"
                              value={notifSettings.email?.recipientEmail || ''}
                              onChange={(e) => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, recipientEmail: e.target.value }
                              }))}
                              placeholder="e.g. scoopstorey77@gmail.com"
                              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-bold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-400"
                            />
                          </div>
                          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                            Every time a customer confirms payment, full order details (Address, Phone, Email, Items, UTR & Screenshot link) are sent to this inbox.
                          </span>
                        </div>

                        {/* Provider Selection */}
                        <div className="space-y-1.5">
                          <label className="font-bold text-neutral-800 dark:text-neutral-200 block">
                            Email Gateway Provider
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, provider: 'web3forms' }
                              }))}
                              className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                                notifSettings.email?.provider === 'web3forms'
                                  ? 'border-[#E60067] bg-pink-50/80 dark:bg-pink-950/40 text-[#E60067] dark:text-pink-300 font-bold'
                                  : 'border-pink-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300'
                              }`}
                            >
                              <span>Web3Forms (Recommended)</span>
                              {notifSettings.email?.provider === 'web3forms' && <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, provider: 'formspree' }
                              }))}
                              className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                                notifSettings.email?.provider === 'formspree'
                                  ? 'border-[#E60067] bg-pink-50/80 dark:bg-pink-950/40 text-[#E60067] dark:text-pink-300 font-bold'
                                  : 'border-pink-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300'
                              }`}
                            >
                              <span>Formspree</span>
                              {notifSettings.email?.provider === 'formspree' && <Check className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Web3Forms Access Key */}
                        {notifSettings.email?.provider === 'web3forms' && (
                          <div className="space-y-1.5 p-3 rounded-2xl bg-pink-50/40 dark:bg-neutral-900/60 border border-pink-100 dark:border-pink-900/40">
                            <div className="flex items-center justify-between">
                              <label className="font-bold text-neutral-800 dark:text-neutral-200">
                                Web3Forms Access Key
                              </label>
                              <a
                                href="https://web3forms.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-bold text-[#E60067] dark:text-pink-400 hover:underline flex items-center gap-1"
                              >
                                <span>Get Free Key for scoopstorey77@gmail.com</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <input
                              type="text"
                              value={notifSettings.email?.web3formsAccessKey || ''}
                              onChange={(e) => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, web3formsAccessKey: e.target.value }
                              }))}
                              placeholder="Enter your Web3Forms Access Key"
                              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 font-mono text-[11px] text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                            />
                            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                              💡 <strong>Quick Setup:</strong> Open <a href="https://web3forms.com" target="_blank" rel="noopener noreferrer" className="text-pink-600 underline font-semibold">web3forms.com</a>, type <strong>scoopstorey77@gmail.com</strong>, and copy the free access key sent to your inbox. Paste it here to link your Gmail directly!
                            </p>
                          </div>
                        )}

                        {/* Formspree Endpoint */}
                        {notifSettings.email?.provider === 'formspree' && (
                          <div className="space-y-1.5">
                            <label className="font-bold text-neutral-800 dark:text-neutral-200 block">
                              Formspree Form Endpoint URL
                            </label>
                            <input
                              type="url"
                              value={notifSettings.email?.formspreeUrl || ''}
                              onChange={(e) => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, formspreeUrl: e.target.value }
                              }))}
                              placeholder="https://formspree.io/f/your_form_id"
                              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                            />
                          </div>
                        )}

                        {/* Customer Confirmation Auto-Receipt Settings */}
                        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-pink-50/80 to-purple-50/80 dark:from-neutral-900/80 dark:to-neutral-900/40 border border-pink-200/80 dark:border-pink-900/50 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-base">💌</span>
                              <div>
                                <h5 className="font-display font-bold text-xs text-neutral-900 dark:text-white">
                                  Customer Confirmation Email (Auto-Receipt)
                                </h5>
                                <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400 block">
                                  Customers get an order receipt with tracking & studio contact
                                </span>
                              </div>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={notifSettings.email?.customerConfirmationEnabled !== false}
                                onChange={(e) => setNotifSettings(prev => ({
                                  ...prev,
                                  email: { ...prev.email, customerConfirmationEnabled: e.target.checked }
                                }))}
                                className="sr-only peer"
                              />
                              <div className="w-9 h-5 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#E60067]" />
                            </label>
                          </div>

                          <div className="space-y-2 pt-1 text-[11px] text-neutral-600 dark:text-neutral-300">
                            <div className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>Customer Email Field:</strong> Now live on checkout! Customers enter their email to receive order updates.</span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>Web3Forms Auto-Reply:</strong> Enable "Autoresponder" in your Web3Forms dashboard to auto-email customers with your brand header.</span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>1-Click Reply from Gmail:</strong> Order alert emails have customer reply-to preconfigured, so you can email customers with 1 click from Gmail!</span>
                            </div>
                          </div>

                          {/* Optional Resend API Key for Direct HTML Emails */}
                          <div className="space-y-1 pt-1">
                            <div className="flex items-center justify-between">
                              <label className="font-bold text-[11px] text-neutral-700 dark:text-neutral-300">
                                Direct Resend API Key <span className="font-normal text-neutral-400">(Optional • 3,000 free emails/mo)</span>
                              </label>
                              <a
                                href="https://resend.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-pink-600 hover:underline flex items-center gap-0.5"
                              >
                                <span>resend.com</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                            <input
                              type="password"
                              value={notifSettings.email?.resendApiKey || ''}
                              onChange={(e) => setNotifSettings(prev => ({
                                ...prev,
                                email: { ...prev.email, resendApiKey: e.target.value }
                              }))}
                              placeholder="re_123456789... (leave blank to use Web3Forms)"
                              className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-pink-200 dark:border-neutral-700 font-mono text-[11px] text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-pink-400"
                            />
                          </div>

                          {/* Test Customer Receipt Button */}
                          <div className="pt-1">
                            <button
                              type="button"
                              disabled={testingCustomerEmail}
                              onClick={handleTestCustomerEmail}
                              className="w-full py-2 px-3 rounded-xl border border-pink-300 dark:border-pink-800 bg-white dark:bg-neutral-800 text-pink-700 dark:text-pink-300 font-bold text-xs hover:bg-pink-50 dark:hover:bg-neutral-700 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                              {testingCustomerEmail ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-pink-600" />
                                  <span>Sending Sample Customer Receipt...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-pink-600" />
                                  <span>Send Sample Customer Order Receipt 💌</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Email Action Buttons */}
                        <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                          <button
                            type="button"
                            disabled={testingEmail}
                            onClick={handleTestEmail}
                            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50"
                          >
                            {testingEmail ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Sending Test Email...</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" />
                                <span>Send Test Email to My Gmail 📬</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={handleSaveNotifications}
                            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-pink-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-white font-bold text-xs hover:bg-pink-50 transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5 text-pink-600" />
                            <span>Save Email Settings</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* SOUND CHIME & AUDIO CARD */}
                    <div className="bg-white dark:bg-[#1E172E] p-5 sm:p-6 rounded-3xl border border-pink-200/80 dark:border-pink-900/50 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-pink-900/40">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <Volume2 className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                              Live Audio Chime (Cash Register Sound)
                            </h4>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Plays a gentle cash-register chime when orders arrive while Admin is open
                            </span>
                          </div>
                        </div>

                        {/* Toggle */}
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!notifSettings.sound?.enabled}
                            onChange={(e) => setNotifSettings(prev => ({
                              ...prev,
                              sound: { ...prev.sound, enabled: e.target.checked }
                            }))}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                        </label>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-neutral-400" />
                          <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                            Vibrate Device on Order (Mobile only)
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!notifSettings.sound?.vibrate}
                          onChange={(e) => setNotifSettings(prev => ({
                            ...prev,
                            sound: { ...prev.sound, vibrate: e.target.checked }
                          }))}
                          className="rounded text-pink-600 focus:ring-pink-400"
                        />
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleTestChime}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5 transition border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Test Cash-Register Sound 🛎️</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Column (5 cols): TELEGRAM BOT ALERTS */}
                  <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white dark:bg-[#1E172E] p-5 sm:p-6 rounded-3xl border border-pink-200/80 dark:border-pink-900/50 shadow-sm space-y-5">
                      <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-pink-900/40">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                            <Send className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                              Telegram Instant Push
                            </h4>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Instant sound push to phone via Telegram Bot
                            </span>
                          </div>
                        </div>

                        {/* Toggle */}
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!notifSettings.telegram?.enabled}
                            onChange={(e) => setNotifSettings(prev => ({
                              ...prev,
                              telegram: { ...prev.telegram, enabled: e.target.checked }
                            }))}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500" />
                        </label>
                      </div>

                      <div className="space-y-4 text-xs">
                        {/* Bot Token Input */}
                        <div className="space-y-1.5">
                          <label className="font-bold text-neutral-800 dark:text-neutral-200 block">
                            Telegram Bot Token
                          </label>
                          <input
                            type="text"
                            value={notifSettings.telegram?.botToken || ''}
                            onChange={(e) => setNotifSettings(prev => ({
                              ...prev,
                              telegram: { ...prev.telegram, botToken: e.target.value }
                            }))}
                            placeholder="e.g. 7123456789:AAHk..."
                            className="w-full px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-mono text-[11px] text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-400"
                          />
                        </div>

                        {/* Chat ID Input */}
                        <div className="space-y-1.5">
                          <label className="font-bold text-neutral-800 dark:text-neutral-200 block">
                            Telegram Chat ID
                          </label>
                          <input
                            type="text"
                            value={notifSettings.telegram?.chatId || ''}
                            onChange={(e) => setNotifSettings(prev => ({
                              ...prev,
                              telegram: { ...prev.telegram, chatId: e.target.value }
                            }))}
                            placeholder="e.g. 123456789"
                            className="w-full px-3 py-2 rounded-xl bg-pink-50/50 dark:bg-neutral-900 border border-pink-200 dark:border-neutral-700 font-mono text-[11px] text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-400"
                          />
                        </div>

                        {/* Telegram Instructions Box */}
                        <div className="p-3.5 rounded-2xl bg-sky-50/60 dark:bg-neutral-900/60 border border-sky-100 dark:border-sky-900/40 space-y-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                          <span className="font-bold text-sky-700 dark:text-sky-300 block">
                            ⚡ Quick Setup (Takes 60 Seconds):
                          </span>
                          <ol className="list-decimal list-inside space-y-1">
                            <li>Open Telegram and search for <strong>@BotFather</strong></li>
                            <li>Send <code>/newbot</code> to create a bot & copy the <strong>Token</strong></li>
                            <li>Search for <strong>@userinfobot</strong> to get your <strong>Chat ID</strong></li>
                            <li>Send a message to your new bot to start it, then test!</li>
                          </ol>
                        </div>

                        {/* Telegram Test Button */}
                        <button
                          type="button"
                          disabled={testingTelegram}
                          onClick={handleTestTelegram}
                          className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          {testingTelegram ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Sending Test Push...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              <span>Send Test Telegram Alert 🚀</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* META PIXEL & AD TRACKING CARD */}
                    <div className="bg-white dark:bg-[#1E172E] p-5 sm:p-6 rounded-3xl border border-pink-200/80 dark:border-pink-900/50 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-pink-100 dark:border-pink-900/40">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg">
                            ∞
                          </div>
                          <div>
                            <h4 className="font-display font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                              <span>Meta Pixel & Ads</span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
                                ● Active
                              </span>
                            </h4>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Instagram & Facebook Ads tracking
                            </span>
                          </div>
                        </div>

                        <a
                          href="https://business.facebook.com/events_manager2"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-[#E60067] dark:text-pink-400 hover:underline flex items-center gap-1"
                        >
                          <span>Events Manager</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div className="p-3 rounded-2xl bg-pink-50/40 dark:bg-neutral-900/60 border border-pink-100 dark:border-pink-900/40 space-y-1">
                          <span className="text-[10px] font-bold uppercase text-neutral-400">Connected Pixel ID</span>
                          <div className="font-mono text-xs font-bold text-neutral-900 dark:text-white flex items-center justify-between">
                            <span>1588839646601190</span>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Live & Tracking</span>
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block">
                            Standard E-Commerce Events Tracked:
                          </span>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                            <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> PageView</div>
                            <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> ViewContent</div>
                            <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> AddToCart</div>
                            <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> InitiateCheckout</div>
                            <div className="flex items-center gap-1.5 col-span-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Purchase (Prepaid & COD values)</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Global Command Palette (Ctrl+K) */}
      <AdminCommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={(tab, id) => handleSpotlightNavigate(tab, id)}
        orders={orders}
        products={products}
        onStartNewProduct={handleStartNew}
        onExportJSON={handleExportJSON}
        onResetDefaults={onResetDefaults}
      />

      {/* 1-Click Printable Thermal / PDF Packing Slip Modal */}
      <AdminPackingSlipModal
        order={printingOrder}
        isOpen={!!printingOrder}
        onClose={() => setPrintingOrder(null)}
      />

      {/* FULLSCREEN RECEIPT SCREENSHOT LIGHTBOX MODAL */}
      {viewingReceiptImage && (
        <div 
          onClick={() => setViewingReceiptImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn cursor-zoom-out"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-3 sm:p-4 shadow-2xl flex flex-col border-2 border-pink-200 dark:border-neutral-800 cursor-default animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-pink-100 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#E60067]" />
                <h4 className="font-display font-extrabold text-sm text-neutral-900 dark:text-white">
                  Verified Payment Screenshot Proof
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={viewingReceiptImage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-xl bg-pink-100 dark:bg-pink-950/60 hover:bg-pink-200 text-[#E60067] dark:text-pink-300 text-xs font-bold flex items-center gap-1 transition"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Original</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingReceiptImage(null)}
                  className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-auto max-h-[75vh] flex items-center justify-center bg-neutral-950/10 dark:bg-black/40 rounded-2xl p-2 border border-black/5 dark:border-white/5">
              <img 
                src={viewingReceiptImage} 
                alt="Payment Receipt Screenshot" 
                className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  </div>
);
}
