import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useCart, DEALER_MOQ } from '../hooks/useCart';
import { formatINR, getDiscountPercent } from '../utils/format';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Product } from '../types';

type ProductDetailProps = NativeStackScreenProps<
  {
    ProductDetail: { product: Product };
    Main: { screen?: 'CatalogTab' | 'CartTab' | 'OrdersTab' | 'ServiceTab' | 'ProfileTab' } | undefined;
  },
  'ProductDetail'
>;

export function ProductDetailScreen({ route, navigation }: ProductDetailProps) {
  const { product } = route.params;
  const { isApprovedDealer } = useAuth();
  const { addToCart } = useCart();

  const minQty = isApprovedDealer ? DEALER_MOQ : 1;
  const [qty, setQty] = useState(Math.min(minQty, Math.max(product.stock, 1)));

  const activePrice = isApprovedDealer ? product.dealerPrice : product.customerPrice;
  const discount = getDiscountPercent(product.customerPrice, product.dealerPrice);

  const adjustQty = (delta: number) => {
    setQty((prev) => Math.max(minQty, Math.min(product.stock, prev + delta)));
  };

  const handleAdd = () => {
    if (product.stock <= 0) {
      Alert.alert('Out of Stock', 'This item is currently out of stock.');
      return;
    }
    addToCart(product, qty);
    Alert.alert('Added to Cart', `${qty} × ${product.name} added to your cart.`, [
      { text: 'Continue Shopping' },
      { text: 'Go to Cart', onPress: () => navigation.navigate('Main', { screen: 'CartTab' }) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.imageWrap}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <Ionicons name="water-outline" size={64} color={Colors.primary} />
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.metaRow}>
            <Text style={styles.category}>{product.category}</Text>
            <Text style={[styles.stock, product.stock < 5 && { color: Colors.danger }]}>
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </Text>
          </View>

          <Text style={styles.name}>{product.name}</Text>

          <View style={styles.priceBox}>
            <View>
              <Text style={styles.priceLabel}>
                {isApprovedDealer ? 'Approved Dealer Wholesale Price' : 'Customer Retail Price'}
              </Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatINR(activePrice)}</Text>
                {isApprovedDealer && (
                  <>
                    <Text style={styles.mrp}>{formatINR(product.customerPrice)}</Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>Save {discount}%</Text>
                    </View>
                  </>
                )}
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Product Details</Text>
          <Text style={styles.description}>{product.description}</Text>

          {product.specs && product.specs.length > 0 && (
            <View style={styles.specsWrap}>
              <Text style={styles.sectionTitle}>Key Specifications</Text>
              {product.specs.map((spec) => (
                <View key={spec} style={styles.specRow}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                  <Text style={styles.specText}>{spec}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>
            Quantity {isApprovedDealer ? `(Dealer MOQ: ${DEALER_MOQ})` : ''}
          </Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => adjustQty(-1)}>
              <Ionicons name="remove" size={18} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.qtyVal}>{qty}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => adjustQty(1)}>
              <Ionicons name="add" size={18} color={Colors.text} />
            </TouchableOpacity>

            {isApprovedDealer && (
              <View style={styles.bulkWrap}>
                {[5, 10].map((inc) => (
                  <TouchableOpacity
                    key={inc}
                    onPress={() => adjustQty(inc)}
                    style={styles.bulkChip}
                  >
                    <Text style={styles.bulkText}>+{inc}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalVal}>{formatINR(activePrice * qty)}</Text>
        </View>
        <Button
          title={product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
          disabled={product.stock <= 0}
          onPress={handleAdd}
          style={{ flex: 1, marginLeft: 16 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  scroll: { paddingBottom: 24 },
  imageWrap: {
    height: 290,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  content: { padding: 18 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  stock: { fontSize: 12, fontWeight: '600', color: Colors.success },
  name: { fontSize: 22, fontWeight: '800', color: Colors.text, marginTop: 6 },
  priceBox: {
    marginTop: 14,
    padding: 14,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
  },
  priceLabel: { fontSize: 11, fontWeight: '700', color: Colors.primaryDark, textTransform: 'uppercase' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  price: { fontSize: 24, fontWeight: '800', color: Colors.text },
  mrp: { fontSize: 14, color: Colors.textSecondary, textDecorationLine: 'line-through' },
  badge: {
    backgroundColor: Colors.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  badgeText: { color: Colors.white, fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginTop: 18, marginBottom: 6 },
  description: { fontSize: 14, lineHeight: 21, color: Colors.textSecondary },
  specsWrap: { marginTop: 4 },
  specRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  specText: { fontSize: 13, color: Colors.textSecondary },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  qtyBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  qtyVal: { fontSize: 17, fontWeight: '800', color: Colors.text, minWidth: 32, textAlign: 'center' },
  bulkWrap: { flexDirection: 'row', gap: 8, marginLeft: 8 },
  bulkChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.indigoLight,
  },
  bulkText: { fontSize: 12, fontWeight: '700', color: Colors.indigo },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  totalLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  totalVal: { fontSize: 20, fontWeight: '800', color: Colors.text },
});
