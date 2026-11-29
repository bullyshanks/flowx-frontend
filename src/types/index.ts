// ═══════════════════════════════════════════════════════════
//  Type definitions matching backend Prisma models
// ═══════════════════════════════════════════════════════════

export type Role = 'CUSTOMER' | 'VENDOR' | 'RIDER' | 'ADMIN';

export type VendorStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export type FulfillmentType = 'SELF_PICKUP' | 'DELIVERY';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod =
  | 'COD'
  | 'JAZZCASH'
  | 'EASYPAISA'
  | 'BANK_TRANSFER'
  | 'CARD';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type SubscriptionFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';

// ─── Models ──

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  isVerified: boolean;
  vendorStatus?: VendorStatus;
  kycStatus?: KycStatus;
  rejectedReason?: string;
  defaultAddress?: string;
  zone?: { id: string; name: string };
  // Vendor-specific
  businessName?: string;
  shopDetails?: string;
  isOpen?: boolean;
  stockStatus?: boolean;
  // Rider-specific
  vehicleDetails?: string;
  isOnline?: boolean;
  // Shared financial fields
  codLimit?: number | string | null;
  codLiability?: number | string;
  isFrozen?: boolean;
}

export interface Zone {
  id: string;
  name: string;
  city: string;
  // False when no approved vendor covers the zone yet, so we cannot deliver
  // there. Customer forms disable these; vendor/rider signup must NOT — those
  // are how a zone becomes serviceable in the first place.
  isServiceable?: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  unit: string;
  minQuantity: number;
  imageUrl?: string;
  isActive: boolean;
  commissionPct?: number | string | null;
  riderEarningPerUnit?: number | string;
  hasRiderDelivery?: boolean;
}

export interface OrderItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface OrderStatusLog {
  id: string;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  guestName?: string;
  guestPhone?: string;
  zone: Zone;
  deliveryAddress: string;
  deliveryDate?: string;
  deliveryTimeSlot?: string;
  fulfillmentType: FulfillmentType;
  // Only sent to the vendor/rider actually fulfilling this order — an open
  // offer is visible to everyone eligible in the zone, so the backend strips
  // it until the order is accepted (see order.controller withCustomerContact).
  customer?: { name: string; phone?: string } | null;
  vendor?: { name: string; phone?: string };
  rider?: { name: string; phone?: string };
  riderId?: string | null;
  riderAcceptDeadline?: string | null;
  subtotal: number;
  discountAmount?: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  statusHistory: OrderStatusLog[];
  refunds?: OrderRefund[];
  createdAt: string;
}

export interface OrderRefund {
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  reason: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface Subscription {
  id: string;
  productId: string;
  product: Product;
  zoneId: string;
  zone: Zone;
  quantity: number;
  frequency: SubscriptionFrequency;
  preferredTimeSlot?: string;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  status: SubscriptionStatus;
  startDate: string;
  nextDeliveryDate?: string;
  endDate?: string;
  createdAt: string;
}

// ─── API request/response shapes ──

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  [key: string]: unknown;
}

export interface PlaceOrderInput {
  items: Array<{ productId: string; quantity: number }>;
  zoneId: string;
  deliveryAddress: string;
  deliveryDate?: string;
  deliveryTimeSlot?: string;
  paymentMethod: PaymentMethod;
  guestName?: string;
  guestPhone?: string;
}

export interface VendorRegisterInput {
  name: string;
  phone: string;
  password: string;
  cnic?: string;
  zoneId: string;
  /** Code of the vendor or customer who introduced them, from a ?ref= link. */
  referralCode?: string;
  /** Active catalog products this vendor supplies (at least one). */
  productIds?: string[];
}

export interface RiderRegisterInput {
  name: string;
  phone: string;
  password: string;
  vehicleDetails?: string;
  zoneId: string;
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
}
