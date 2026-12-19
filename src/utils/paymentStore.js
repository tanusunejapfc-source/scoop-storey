import { useState, useEffect } from 'react';
import { fetchConfigFromCloud, syncConfigToCloud } from './apiClient';

const PAYMENT_SETTINGS_KEY = 'bhaskar_payment_settings_v1';
const PAYMENT_SETTINGS_EVENT = 'bhaskar_payment_settings_updated';

export const DEFAULT_PAYMENT_SETTINGS = {
  upiId: 'scoopstorey77@okaxis',
  upiPhone: '8199922653',
  payeeName: 'Scoop Storey',
  qrImage: '', // Base64 data URL or external image URL uploaded by admin
  instructions: 'Scan QR with GPay / PhonePe / Paytm or pay using UPI ID / Phone. Then upload your payment screenshot to confirm order!',
  // 1. 100% Prepaid Settings
  prepaidEnabled: true,
  // 2. Partial COD Settings
  partialCodEnabled: true,
  partialCodType: 'percentage', // 'percentage' | 'flat'
  partialCodPercentage: 20, // 10%, 15%, 20%, 25% or custom %
  partialCodFlatAmount: 99, // Flat advance ₹ amount
  partialCodFee: 0, // Extra courier collection charge (0 = Free)
  partialCodInstructions: 'Pay small advance via UPI to confirm booking; balance in Cash on delivery.',
  // 3. 100% Cash on Delivery (Full COD) Settings
  fullCodEnabled: true,
  codFee: 49, // Extra courier collection charge for Full COD (0 = Free COD)
  // 4. Delivery Charges & Free Shipping Settings
  deliveryChargeEnabled: true, // true = charge fee below threshold; false = 100% Free Delivery on all orders
  deliveryFeeBelowThreshold: 49, // Flat shipping fee below freeDeliveryThreshold (0 = Free)
  freeDeliveryThreshold: 499 // Net order subtotal required for free shipping (0 = Always Free)
};

export function getPaymentSettings() {
  try {
    const raw = localStorage.getItem(PAYMENT_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Automatically migrate from any old hardcoded values
      if (parsed.upiId === '8199922653@upi') {
        parsed.upiId = DEFAULT_PAYMENT_SETTINGS.upiId;
      }
      if (parsed.payeeName === 'Bhaskar - Scoop Storey') {
        parsed.payeeName = DEFAULT_PAYMENT_SETTINGS.payeeName;
      }
      return { ...DEFAULT_PAYMENT_SETTINGS, ...parsed };
    }
  } catch (err) {
    console.error('Error reading payment settings from localStorage:', err);
  }
  return DEFAULT_PAYMENT_SETTINGS;
}

export async function fetchPaymentSettingsFromCloud() {
  try {
    const cloud = await fetchConfigFromCloud('payment_settings');
    if (cloud && typeof cloud === 'object') {
      if (cloud.upiId === '8199922653@upi') {
        cloud.upiId = DEFAULT_PAYMENT_SETTINGS.upiId;
      }
      if (cloud.payeeName === 'Bhaskar - Scoop Storey') {
        cloud.payeeName = DEFAULT_PAYMENT_SETTINGS.payeeName;
      }
      const merged = { ...DEFAULT_PAYMENT_SETTINGS, ...cloud };
      try {
        localStorage.setItem(PAYMENT_SETTINGS_KEY, JSON.stringify(merged));
      } catch (_) {}
      window.dispatchEvent(new CustomEvent(PAYMENT_SETTINGS_EVENT, { detail: merged }));
      return merged;
    }
  } catch {
    // Non-blocking fallback
  }
  return null;
}

export async function savePaymentSettings(newSettings) {
  try {
    const current = getPaymentSettings();
    const merged = { ...current, ...newSettings };
    localStorage.setItem(PAYMENT_SETTINGS_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent(PAYMENT_SETTINGS_EVENT, { detail: merged }));

    await syncConfigToCloud('payment_settings', merged);
    return merged;
  } catch (err) {
    console.error('Error saving payment settings to localStorage:', err);
    return newSettings;
  }
}

export async function resetPaymentSettings() {
  try {
    localStorage.removeItem(PAYMENT_SETTINGS_KEY);
    window.dispatchEvent(new CustomEvent(PAYMENT_SETTINGS_EVENT, { detail: DEFAULT_PAYMENT_SETTINGS }));
    await syncConfigToCloud('payment_settings', DEFAULT_PAYMENT_SETTINGS);
  } catch (err) {
    console.error('Error resetting payment settings:', err);
  }
  return DEFAULT_PAYMENT_SETTINGS;
}

export function usePaymentSettings() {
  const [settings, setSettings] = useState(getPaymentSettings);

  useEffect(() => {
    // Fetch latest cloud settings in background so customer/admin gets any remote changes
    fetchPaymentSettingsFromCloud().then(cloudSettings => {
      if (cloudSettings) setSettings(cloudSettings);
    });

    const handleUpdate = (e) => {
      if (e?.detail) {
        setSettings(e.detail);
      } else {
        setSettings(getPaymentSettings());
      }
    };
    window.addEventListener(PAYMENT_SETTINGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(PAYMENT_SETTINGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const updateSettings = async (partial) => {
    const saved = await savePaymentSettings(partial);
    setSettings(saved);
    return saved;
  };

  const reset = async () => {
    const res = await resetPaymentSettings();
    setSettings(res);
    return res;
  };

  return { settings, updateSettings, reset };
}

/**
 * Builds a standard UPI deep-link intent URI for opening mobile apps (GPay, PhonePe, Paytm, etc.)
 */
export function buildUpiUri(arg1, arg2, arg3) {
  let upiId, payeeName, amount, orderId;
  if (typeof arg1 === 'object' && arg1 !== null) {
    if ('amount' in arg1 || 'orderId' in arg1) {
      upiId = arg1.upiId;
      payeeName = arg1.payeeName;
      amount = arg1.amount;
      orderId = arg1.orderId;
    } else {
      upiId = arg1.upiId;
      payeeName = arg1.payeeName;
      amount = arg2;
      orderId = arg3;
    }
  } else {
    upiId = arg1;
    amount = arg2;
    orderId = arg3;
  }

  const pa = upiId || DEFAULT_PAYMENT_SETTINGS.upiId;
  // Use registered bank account name 'Tanu' for scoopstorey77@okaxis to prevent bank name mismatch risk warnings in Paytm/PhonePe
  const pn = (pa.toLowerCase().includes('scoopstorey77') || !payeeName) ? 'Tanu' : payeeName;
  const am = Number(amount || 0).toFixed(2);
  // Short alphanumeric note without commercial keywords like 'Order' to prevent automated merchant-risk blocks on personal VPAs
  const cleanId = orderId ? String(orderId).replace(/^Order\s*/i, '').replace(/[^a-zA-Z0-9-]/g, '') : '';
  const tn = cleanId ? cleanId : 'Scoop';

  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${encodeURIComponent(am)}&cu=INR&tn=${encodeURIComponent(tn)}`;
}

/**
 * Builds specific UPI app deep-links for PhonePe, Google Pay, Paytm, etc.
 * Supports fallback to generic upi:// intent.
 */
export function buildAppUpiUri(app, { upiId, payeeName, amount, orderId }) {
  const pa = upiId || DEFAULT_PAYMENT_SETTINGS.upiId;
  const pn = (pa.toLowerCase().includes('scoopstorey77') || !payeeName) ? 'Tanu' : payeeName;
  const am = Number(amount || 0).toFixed(2);
  const cleanId = orderId ? String(orderId).replace(/^Order\s*/i, '').replace(/[^a-zA-Z0-9-]/g, '') : '';
  const tn = cleanId ? cleanId : 'Scoop';
  const query = `pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${encodeURIComponent(am)}&cu=INR&tn=${encodeURIComponent(tn)}`;

  switch (app) {
    case 'phonepe':
      return `phonepe://pay?${query}`;
    case 'gpay':
      return `tez://upi/pay?${query}`;
    case 'paytm':
      // Route Paytm to standard upi://pay intent because paytmmp:// is blocked by Paytm Protect for unverified web domains
      return `upi://pay?${query}`;
    case 'bhim':
      return `bhim://pay?${query}`;
    case 'generic':
    default:
      return `upi://pay?${query}`;
  }
}

/**
 * Calculates payment split between Immediate UPI Pay and Balance on Delivery (Full COD or Partial COD)
 */
export function calculatePaymentBreakdown(totalINR, paymentMode = 'full_prepaid', settings = {}) {
  const mergedSettings = { ...DEFAULT_PAYMENT_SETTINGS, ...settings };
  const baseOrderTotal = Math.max(0, Number(totalINR || 0));

  // 1. 100% Cash on Delivery (Full COD - ₹0 Advance)
  if (paymentMode === 'full_cod' || paymentMode === 'cod') {
    const codFee = Math.max(0, Number(mergedSettings.codFee || 0));
    const orderWithFee = baseOrderTotal + codFee;
    return {
      paymentMode: 'full_cod',
      payNowINR: 0,
      balanceCodINR: orderWithFee,
      codFeeINR: codFee,
      finalTotalINR: orderWithFee,
      advancePercentage: 0,
      isFullCod: true,
      isPartialCod: false
    };
  }

  // 2. Partial COD (Advance UPI + Balance in Cash on Delivery)
  if (paymentMode === 'partial_cod' && mergedSettings.partialCodEnabled) {
    const codFee = Math.max(0, Number(mergedSettings.partialCodFee || 0));
    const orderWithFee = baseOrderTotal + codFee;

    let advanceINR = 0;
    let advancePct = 0;

    if (mergedSettings.partialCodType === 'flat') {
      const flatVal = Number(mergedSettings.partialCodFlatAmount || 99);
      advanceINR = Math.min(orderWithFee, Math.max(1, flatVal));
      advancePct = orderWithFee > 0 ? Math.round((advanceINR / orderWithFee) * 100) : 0;
    } else {
      // Percentage mode
      let pct = Number(mergedSettings.partialCodPercentage);
      if (isNaN(pct) || pct <= 0 || pct >= 100) {
        pct = 20;
      }
      advancePct = pct;
      advanceINR = Math.max(1, Math.round((orderWithFee * advancePct) / 100));
    }

    const balanceINR = Math.max(0, orderWithFee - advanceINR);

    return {
      paymentMode: 'partial_cod',
      payNowINR: advanceINR,
      balanceCodINR: balanceINR,
      codFeeINR: codFee,
      finalTotalINR: orderWithFee,
      advancePercentage: advancePct,
      isFullCod: false,
      isPartialCod: true
    };
  }

  // 3. Full Prepaid (100% Online via UPI / QR)
  return {
    paymentMode: 'full_prepaid',
    payNowINR: baseOrderTotal,
    balanceCodINR: 0,
    codFeeINR: 0,
    finalTotalINR: baseOrderTotal,
    advancePercentage: 100,
    isFullCod: false,
    isPartialCod: false
  };
}

/**
 * Generates the QR image source to render:
 * 1. If admin uploaded their custom QR image, returns the uploaded image!
 * 2. Otherwise generates a dynamic UPI QR code containing the exact amount and payee details!
 */
export function getQrDisplayUrl(settings, amount = 0, orderId = '') {
  if (settings?.qrImage && settings.qrImage.trim()) {
    return settings.qrImage;
  }
  const upiUri = buildUpiUri({
    upiId: settings?.upiId,
    payeeName: settings?.payeeName,
    amount,
    orderId
  });
  return `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(upiUri)}&bgcolor=FFFFFF&color=231733&qzone=2`;
}

/**
 * Compute shipping fee and threshold status from live payment settings.
 * When `deliveryChargeEnabled` is false (or fee/threshold is 0), all orders ship FREE.
 */
export function calculateShippingFee(
  itemCount,
  itemsNetINR,
  settings = DEFAULT_PAYMENT_SETTINGS,
  coupon = null
) {
  const deliveryEnabled = settings?.deliveryChargeEnabled !== false;
  const rawThreshold = Number(settings?.freeDeliveryThreshold);
  const freeThreshold =
    Number.isFinite(rawThreshold) && rawThreshold >= 0
      ? Math.round(rawThreshold)
      : DEFAULT_PAYMENT_SETTINGS.freeDeliveryThreshold;
  const rawFee = Number(settings?.deliveryFeeBelowThreshold);
  const feeBelow =
    deliveryEnabled && Number.isFinite(rawFee) && rawFee > 0
      ? Math.round(rawFee)
      : 0;
  const hasItems = Number(itemCount) > 0;
  const netAmount = Math.max(0, Number(itemsNetINR) || 0);
  const hasShippingCoupon = coupon?.type === 'shipping';
  const isAlwaysFree = !deliveryEnabled || feeBelow === 0 || freeThreshold === 0;
  const isFreeShipping =
    hasItems && (isAlwaysFree || hasShippingCoupon || netAmount >= freeThreshold);
  const shippingINR = !hasItems || isFreeShipping ? 0 : feeBelow;
  const amountNeeded = isAlwaysFree ? 0 : Math.max(0, freeThreshold - netAmount);

  return {
    deliveryEnabled,
    feeBelow,
    freeThreshold,
    isAlwaysFree,
    isFreeShipping,
    shippingINR,
    amountNeeded,
    hasThresholdDiscount: !isAlwaysFree && feeBelow > 0
  };
}

/**
 * Shared human-readable shipping policy strings derived from live Admin settings.
 */
export function getShippingPolicyText(settings = DEFAULT_PAYMENT_SETTINGS) {
  const { isAlwaysFree, feeBelow, freeThreshold } = calculateShippingFee(1, 0, settings);
  if (isAlwaysFree) {
    return {
      isAlwaysFree: true,
      feeBelow: 0,
      freeThreshold: 0,
      shortBadge: 'Free Delivery',
      bannerText: '100% Free Express Delivery Across India',
      subText: 'Zero shipping charges on all orders • No minimum items needed'
    };
  }
  return {
    isAlwaysFree: false,
    feeBelow,
    freeThreshold,
    shortBadge: `Free ₹${freeThreshold}+`,
    bannerText: `FREE Express Delivery on orders ₹${freeThreshold}+ (Flat ₹${feeBelow} below ₹${freeThreshold})`,
    subText: `Flat ₹${feeBelow} below ₹${freeThreshold} • No minimum items needed`
  };
}

