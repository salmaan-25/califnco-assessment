import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { subscribeToUserOrders } from '../services/firebase/firestore';
import { formatDateTime, formatINR } from '../utils/format';
import type { Order } from '../types';

export function OrdersScreen() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToUserOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, [user]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Order History</Text>
        <Text style={styles.subtitle}>Status updates sync live from the Admin Console</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errText}>{error}</Text>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="receipt-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySub}>Your completed retail or bulk orders appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.orderNo}>{item.orderNumber}</Text>
                  <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{item.orderStatus}</Text>
                </View>
              </View>

              <Text style={styles.firestoreId}>ID: {item.id}</Text>

              <View style={styles.itemsBox}>
                {item.items.map((prod) => (
                  <View key={prod.productId} style={styles.itemRow}>
                    <Text numberOfLines={1} style={styles.itemName}>
                      {prod.quantity} × {prod.productName}
                    </Text>
                    <Text style={styles.itemTotal}>{formatINR(prod.lineTotal)}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.footer}>
                <Text style={styles.payMeta}>
                  {item.paymentMethod} •{' '}
                  <Text
                    style={{
                      color:
                        item.paymentStatus === 'paid' ? Colors.success : Colors.warning,
                      fontWeight: '700',
                    }}
                  >
                    {item.paymentStatus.toUpperCase()}
                  </Text>
                </Text>
                <Text style={styles.total}>{formatINR(item.subtotal)}</Text>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  errText: { color: Colors.danger, textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderNo: { fontSize: 15, fontWeight: '800', color: Colors.text },
  date: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  statusPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
    textTransform: 'capitalize',
  },
  firestoreId: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
  itemsBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
    gap: 4,
  },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  itemName: { flex: 1, fontSize: 13, color: Colors.textSecondary },
  itemTotal: { fontSize: 13, fontWeight: '600', color: Colors.text },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  payMeta: { fontSize: 12, color: Colors.textSecondary },
  total: { fontSize: 18, fontWeight: '800', color: Colors.text },
});
