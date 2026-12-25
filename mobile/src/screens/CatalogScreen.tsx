import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useCart, DEALER_MOQ } from '../hooks/useCart';
import { subscribeToActiveProducts } from '../services/firebase/firestore';
import { formatINR, getDiscountPercent } from '../utils/format';
import type { Product, ProductCategory } from '../types';

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Purifier',
  'Dispenser',
  'Pump',
  'Filter',
  'Spare',
];

export function CatalogScreen({
  navigation,
}: {
  navigation: { navigate: (name: string, params?: { product: Product }) => void };
}) {
  const { user, isApprovedDealer } = useAuth();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const unsub = subscribeToActiveProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const searchOk =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term);
      return catOk && searchOk;
    });
  }, [products, category, search]);

  const renderProduct = ({ item }: { item: Product }) => {
    const activePrice = isApprovedDealer ? item.dealerPrice : item.customerPrice;
    const discount = getDiscountPercent(item.customerPrice, item.dealerPrice);
    const outOfStock = item.stock <= 0;

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
        style={styles.card}
      >
        <View style={styles.imageBox}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <Ionicons name="water-outline" size={38} color={Colors.primary} />
          )}
          {isApprovedDealer && discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          )}
          {outOfStock && (
            <View style={styles.stockOverlay}>
              <Text style={styles.stockOverlayText}>Out of stock</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.categoryLabel}>{item.category}</Text>
          <Text numberOfLines={2} style={styles.productName}>
            {item.name}
          </Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatINR(activePrice)}</Text>
            {isApprovedDealer && (
              <Text style={styles.mrp}>{formatINR(item.customerPrice)}</Text>
            )}
          </View>

          <TouchableOpacity
            disabled={outOfStock}
            onPress={() => addToCart(item, isApprovedDealer ? DEALER_MOQ : 1)}
            style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
          >
            <Ionicons name="add" size={16} color={Colors.white} />
            <Text style={styles.addBtnText}>
              {isApprovedDealer ? `Add ${DEALER_MOQ}` : 'Add to Cart'}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0] ?? 'Guest'}</Text>
          <Text style={styles.headerTitle}>
            {isApprovedDealer ? 'Wholesale Dealer Catalog' : 'Califnco Pure Catalog'}
          </Text>
        </View>
        <View style={[styles.rolePill, isApprovedDealer && styles.dealerPill]}>
          <Text style={[styles.roleText, isApprovedDealer && styles.dealerText]}>
            {isApprovedDealer ? 'DEALER' : 'RETAIL'}
          </Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search purifiers, pumps, filters..."
          placeholderTextColor={Colors.textMuted}
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.centerText}>Loading catalog from Firestore...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={Colors.danger} />
          <Text style={styles.centerText}>{error}</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="cube-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.centerText}>
            No products found. Seed Firestore catalog or clear your search filter.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  greeting: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginTop: 2 },
  rolePill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dealerPill: { backgroundColor: Colors.indigoLight },
  roleText: { fontSize: 10, fontWeight: '800', color: Colors.primaryDark, letterSpacing: 0.6 },
  dealerText: { color: Colors.indigo },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },
  catRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  catChipTextActive: { color: Colors.white },
  list: { paddingHorizontal: 12, paddingBottom: 24 },
  row: { gap: 10, marginBottom: 10 },
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadow.card,
  },
  imageBox: {
    height: 132,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: Colors.success,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  discountText: { fontSize: 10, fontWeight: '800', color: Colors.white },
  stockOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockOverlayText: { color: Colors.white, fontSize: 12, fontWeight: '700' },
  cardBody: { padding: 10 },
  categoryLabel: { fontSize: 10, fontWeight: '700', color: Colors.accent, textTransform: 'uppercase' },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
    minHeight: 34,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  price: { fontSize: 15, fontWeight: '800', color: Colors.text },
  mrp: { fontSize: 11, color: Colors.textMuted, textDecorationLine: 'line-through' },
  addBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingVertical: 7,
  },
  addBtnDisabled: { backgroundColor: Colors.textMuted },
  addBtnText: { color: Colors.white, fontSize: 12, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  centerText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
});
