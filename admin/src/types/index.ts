import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'Customer' | 'Dealer' | 'Admin';
export type DealerStatus = 'pending' | 'approved' | 'rejected';
export type ProductCategory = 'Purifier' | 'Dispenser' | 'Pump' | 'Filter' | 'Spare';
export type PaymentMethod = 'Razorpay' | 'CashOnDelivery';
export type PaymentStatus = 'pending' | 'paid' | 'failed';
export type OrderStatus = 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type ServiceStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'rejected';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  dealerStatus?: DealerStatus;
  businessName?: string;
  fcmTokens?: string[];
  createdAt?: Timestamp;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  specs?: string[];
  imageUrl: string;
  customerPrice: number;
  dealerPrice: number;
  stock: number;
  isActive: boolean;
  createdAt?: Timestamp;
}

export interface OrderItem {
  productId: string;
  productName: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface DeliveryAddress {
  name: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userRole: 'Customer' | 'Dealer';
  items: OrderItem[];
  subtotal: number;
  deliveryAddress: DeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignatureVerified?: boolean;
  orderStatus: OrderStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServiceRequest {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  productId?: string;
  productName?: string;
  issue: string;
  preferredDate: string;
  address: string;
  status: ServiceStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DealerApplication {
  id: string;
  userId: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  status: DealerStatus;
  createdAt?: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
}
