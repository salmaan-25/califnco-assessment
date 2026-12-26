import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { generateOrderNumber } from '../../utils/format';
import type {
  AppNotification,
  CartItem,
  DeliveryAddress,
  Order,
  PaymentMethod,
  PaymentStatus,
  Product,
  ServiceRequest,
  UserProfile,
} from '../../types';

export function subscribeToActiveProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'products'), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Product, 'id'>),
        id: d.id,
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (err) => onError(err),
  );
}

function sortByCreatedDesc<T extends { createdAt?: { toMillis?: () => number } }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : Number.MAX_SAFE_INTEGER;
    const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : Number.MAX_SAFE_INTEGER;
    return bMs - aMs;
  });
}

export function subscribeToUserOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Order[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      onData(sortByCreatedDesc(items));
    },
    (err) => onError(err),
  );
}

export function subscribeToUserServices(
  userId: string,
  onData: (requests: ServiceRequest[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'services'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ServiceRequest[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<ServiceRequest, 'id'>),
        id: d.id,
      }));
      onData(sortByCreatedDesc(items));
    },
    (err) => onError(err),
  );
}

export function subscribeToUserNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppNotification[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<AppNotification, 'id'>),
        id: d.id,
      }));
      onData(sortByCreatedDesc(items));
    },
    () => {
      // Non-critical listener error handled quietly
    },
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}

export async function savePushToken(uid: string, token: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    fcmTokens: arrayUnion(token),
  });
}

export interface PlaceOrderParams {
  user: UserProfile;
  cartItems: CartItem[];
  deliveryAddress: DeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignatureVerified?: boolean;
}

/**
 * Atomically verifies live product prices & stock, decrements stock safely,
 * and creates the order document inside a single Firestore transaction.
 */
export async function placeOrderTransactional(params: PlaceOrderParams): Promise<Order> {
  const {
    user,
    cartItems,
    deliveryAddress,
    paymentMethod,
    paymentStatus,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignatureVerified,
  } = params;

  if (cartItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const isApprovedDealer = user.role === 'Dealer' && user.dealerStatus === 'approved';
  const orderRole: 'Customer' | 'Dealer' = isApprovedDealer ? 'Dealer' : 'Customer';

  if (user.role === 'Admin') {
    throw new Error(
      'Admin accounts cannot place mobile orders. Please sign in with a Customer or Approved Dealer account.',
    );
  }
  if (user.role === 'Dealer' && !isApprovedDealer) {
    throw new Error('Your dealer account is awaiting admin approval.');
  }

  const orderNumber = generateOrderNumber();
  const orderRef = doc(collection(db, 'orders'));

  const createdOrder = await runTransaction(db, async (tx) => {
    const snapshots = await Promise.all(
      cartItems.map((item) => tx.get(doc(db, 'products', item.product.id))),
    );

    const verifiedItems = [];
    let subtotal = 0;

    for (let i = 0; i < cartItems.length; i++) {
      const snap = snapshots[i];
      const requestedQty = cartItems[i].quantity;

      if (!snap.exists()) {
        throw new Error(`Product "${cartItems[i].product.name}" is no longer available.`);
      }

      const data = snap.data() as Product;
      if (!data.isActive) {
        throw new Error(`Product "${data.name}" is currently unavailable.`);
      }
      if (data.stock < requestedQty) {
        throw new Error(
          `Only ${data.stock} unit(s) left for "${data.name}". Please reduce quantity.`,
        );
      }

      const unitPrice = isApprovedDealer ? data.dealerPrice : data.customerPrice;
      const lineTotal = unitPrice * requestedQty;
      subtotal += lineTotal;

      tx.update(snap.ref, {
        stock: data.stock - requestedQty,
      });

      verifiedItems.push({
        productId: snap.id,
        productName: data.name,
        imageUrl: data.imageUrl,
        quantity: requestedQty,
        unitPrice,
        lineTotal,
      });
    }

    const orderDoc = {
      id: orderRef.id,
      orderNumber,
      userId: user.uid,
      userName: user.businessName ? `${user.businessName} (${user.name})` : user.name,
      userRole: orderRole,
      items: verifiedItems,
      subtotal,
      deliveryAddress,
      paymentMethod,
      paymentStatus,
      ...(razorpayOrderId ? { razorpayOrderId } : {}),
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      ...(razorpaySignatureVerified !== undefined ? { razorpaySignatureVerified } : {}),
      orderStatus: 'placed' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    tx.set(orderRef, orderDoc);
    return orderDoc;
  });

  // Non-blocking notification record
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: user.uid,
      title: `Order Placed — ${orderNumber}`,
      body: `We received your order worth ₹${createdOrder.subtotal.toLocaleString('en-IN')}.`,
      type: 'order',
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not fail a committed order because notification write failed.
  }

  return createdOrder as unknown as Order;
}

export async function createServiceRequest(params: {
  user: UserProfile;
  phone: string;
  productId?: string;
  productName?: string;
  issue: string;
  preferredDate: string;
  address: string;
}): Promise<string> {
  const ref = doc(collection(db, 'services'));
  await setDoc(ref, {
    id: ref.id,
    userId: params.user.uid,
    customerName: params.user.name,
    phone: params.phone.trim(),
    ...(params.productId ? { productId: params.productId } : {}),
    ...(params.productName ? { productName: params.productName } : {}),
    issue: params.issue.trim(),
    preferredDate: params.preferredDate.trim(),
    address: params.address.trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  });

  try {
    await addDoc(collection(db, 'notifications'), {
      userId: params.user.uid,
      title: 'Service Request Submitted',
      body: `Scheduled preference: ${params.preferredDate.trim()}. Our team will assign a technician shortly.`,
      type: 'service',
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Ignore non-critical notification error
  }

  return ref.id;
}
