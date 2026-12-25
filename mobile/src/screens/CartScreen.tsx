import React from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { formatINR } from '../utils/format';

export function CartScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void };
}) {
  const { isApprovedDealer } = useAuth();
  const { items, subtotal, getUnitPrice, updateQuantity, removeFromCart } = useCart();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Cart</Text>
        <Text style={styles.subtitle}>
          {isApprovedDealer ? 'Wholesale Dealer Pricing Applied' : 'Retail Customer Pricing'}
        </Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cart-outline" size={56} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Cart is empty</Text>
          <Text style={styles.emptyText}>Add water purifiers, filters, or spares to continue.</Text>
          <Button
            title="Browse Catalog"
            onPress={() => navigation.navigate('CatalogTab')}
            style={{ marginTop: 12 }}
          />
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(i) => i.product.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const unitPrice = getUnitPrice(item.product);
              return (
                <View style={styles.card}>
                  <Image source={{ uri: item.product.imageUrl }} style={styles.image} />
                  <View style={styles.info}>
                    <Text numberOfLines={2} style={styles.name}>
                      {item.product.name}
                    </Text>
                    <Text style={styles.unit}>{formatINR(unitPrice)} each</Text>

                    <View style={styles.actionRow}>
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          onPress={() => updateQuantity(item.product.id, item.quantity - 1)}
                          style={styles.stepBtn}
                        >
                          <Ionicons name="remove" size={14} color={Colors.text} />
                        </TouchableOpacity>
                        <Text style={styles.qty}>{item.quantity}</Text>
                        <TouchableOpacity
                          onPress={() => updateQuantity(item.product.id, item.quantity + 1)}
                          style={styles.stepBtn}
                        >
                          <Ionicons name="add" size={14} color={Colors.text} />
                        </TouchableOpacity>
                        {isApprovedDealer && (
                          <TouchableOpacity
                            onPress={() => updateQuantity(item.product.id, item.quantity + 5)}
                            style={styles.bulkBtn}
                          >
                            <Text style={styles.bulkText}>+5</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      <TouchableOpacity onPress={() => removeFromCart(item.product.id)}>
                        <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }}
          />

          <View style={styles.footer}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryVal}>{formatINR(subtotal)}</Text>
            </View>
            <Button
              title="Proceed to Checkout"
              onPress={() => navigation.navigate('Checkout')}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 6 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptyText: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 20, gap: 10 },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    gap: 12,
  },
  image: { width: 82, height: 82, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted },
  info: { flex: 1, justifyContent: 'space-between' },
  name: { fontSize: 14, fontWeight: '700', color: Colors.text },
  unit: { fontSize: 13, fontWeight: '600', color: Colors.primaryDark, marginTop: 2 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontSize: 14, fontWeight: '700', minWidth: 22, textAlign: 'center', color: Colors.text },
  bulkBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.indigoLight,
  },
  bulkText: { fontSize: 11, fontWeight: '700', color: Colors.indigo },
  footer: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },
  summaryVal: { fontSize: 22, color: Colors.text, fontWeight: '800' },
});
