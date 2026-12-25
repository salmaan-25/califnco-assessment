import { useEffect, useState } from 'react';
import {
  subscribeToDealerApplications,
  subscribeToOrders,
  subscribeToProducts,
  subscribeToServices,
} from '../services/firebase/firestore';
import type { DealerApplication, Order, Product, ServiceRequest } from '../types';

export interface LiveAdminData {
  orders: Order[];
  dealerApplications: DealerApplication[];
  services: ServiceRequest[];
  products: Product[];
  loading: boolean;
  error: string | null;
}

export function useLiveAdminData(enabled: boolean): LiveAdminData {
  const [orders, setOrders] = useState<Order[]>([]);
  const [dealerApplications, setDealerApplications] = useState<DealerApplication[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadedFlags, setLoadedFlags] = useState({
    orders: false,
    dealers: false,
    services: false,
    products: false,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const handleErr = (err: Error) => {
      setError(err.message);
    };

    const unsubOrders = subscribeToOrders(
      (data) => {
        setOrders(data);
        setLoadedFlags((prev) => ({ ...prev, orders: true }));
      },
      handleErr,
    );

    const unsubDealers = subscribeToDealerApplications(
      (data) => {
        setDealerApplications(data);
        setLoadedFlags((prev) => ({ ...prev, dealers: true }));
      },
      handleErr,
    );

    const unsubServices = subscribeToServices(
      (data) => {
        setServices(data);
        setLoadedFlags((prev) => ({ ...prev, services: true }));
      },
      handleErr,
    );

    const unsubProducts = subscribeToProducts(
      (data) => {
        setProducts(data);
        setLoadedFlags((prev) => ({ ...prev, products: true }));
      },
      handleErr,
    );

    return () => {
      unsubOrders();
      unsubDealers();
      unsubServices();
      unsubProducts();
    };
  }, [enabled]);

  const loading =
    enabled &&
    (!loadedFlags.orders || !loadedFlags.dealers || !loadedFlags.services || !loadedFlags.products);

  return { orders, dealerApplications, services, products, loading, error };
}
