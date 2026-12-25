import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import type {
  DealerApplication,
  DealerStatus,
  Order,
  OrderStatus,
  Product,
  ServiceRequest,
  ServiceStatus,
} from '../../types';

export function subscribeToOrders(
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Order[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError(err),
  );
}

export async function updateOrderStatus(
  order: Order,
  newStatus: OrderStatus,
): Promise<void> {
  await updateDoc(doc(db, 'orders', order.id), {
    orderStatus: newStatus,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'notifications'), {
    userId: order.userId,
    title: `Order ${order.orderNumber} ${newStatus.replace('_', ' ')}`,
    body: `Your order status has been updated to ${newStatus.replace('_', ' ')}.`,
    type: 'order',
    read: false,
    createdAt: serverTimestamp(),
  });
}

export function subscribeToDealerApplications(
  onData: (apps: DealerApplication[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'dealerApplications'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DealerApplication[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<DealerApplication, 'id'>),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError(err),
  );
}

export async function reviewDealerApplication(
  application: DealerApplication,
  decision: Exclude<DealerStatus, 'pending'>,
  adminUid: string,
): Promise<void> {
  const batch = writeBatch(db);

  batch.update(doc(db, 'dealerApplications', application.id), {
    status: decision,
    reviewedAt: serverTimestamp(),
    reviewedBy: adminUid,
  });

  batch.update(doc(db, 'users', application.userId), {
    dealerStatus: decision,
  });

  const notifRef = doc(collection(db, 'notifications'));
  batch.set(notifRef, {
    userId: application.userId,
    title: decision === 'approved' ? 'Dealer Account Approved' : 'Dealer Application Rejected',
    body:
      decision === 'approved'
        ? 'Congratulations! Wholesale pricing and bulk ordering are now unlocked.'
        : 'Your dealer application was rejected. Contact support for more information.',
    type: 'dealer',
    read: false,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

export function subscribeToServices(
  onData: (requests: ServiceRequest[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'services'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ServiceRequest[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<ServiceRequest, 'id'>),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError(err),
  );
}

export async function updateServiceStatus(
  request: ServiceRequest,
  newStatus: ServiceStatus,
): Promise<void> {
  await updateDoc(doc(db, 'services', request.id), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'notifications'), {
    userId: request.userId,
    title: `Service Request ${newStatus.replace('_', ' ')}`,
    body: `Your service request for "${request.issue.slice(0, 40)}" is now ${newStatus.replace('_', ' ')}.`,
    type: 'service',
    read: false,
    createdAt: serverTimestamp(),
  });
}

export function subscribeToProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'products'), orderBy('category', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Product, 'id'>),
        id: d.id,
      }));
      onData(items);
    },
    (err) => onError(err),
  );
}

export async function updateProductStock(productId: string, stock: number): Promise<void> {
  await updateDoc(doc(db, 'products', productId), { stock: Math.max(0, Math.floor(stock)) });
}
