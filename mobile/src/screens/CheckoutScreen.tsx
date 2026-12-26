import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { MapPickerModal, type PickedLocation } from '../components/MapPickerModal';
import { RazorpayModal, type RazorpaySuccessPayload } from '../components/RazorpayModal';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { placeOrderTransactional } from '../services/firebase/firestore';
import { sendLocalNotification, sendOrderEmailViaEmailJS } from '../services/notifications';
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPayment,
} from '../services/razorpay';
import { formatINR } from '../utils/format';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PaymentMethod } from '../types';

type CheckoutProps = NativeStackScreenProps<
  {
    Checkout: undefined;
    Main: { screen?: 'CatalogTab' | 'CartTab' | 'OrdersTab' | 'ServiceTab' | 'ProfileTab' } | undefined;
  },
  'Checkout'
>;

export function CheckoutScreen({ navigation }: CheckoutProps) {
  const { user, isApprovedDealer } = useAuth();
  const { items, subtotal, clearCart } = useCart();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapVisible, setMapVisible] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Razorpay');
  const [submitting, setSubmitting] = useState(false);

  // Razorpay modal state
  const [rzpSession, setRzpSession] = useState<{
    keyId: string;
    orderId: string;
    amountInPaise: number;
    currency: string;
  } | null>(null);

  const handleMapConfirm = (loc: PickedLocation) => {
    setCoords({ latitude: loc.latitude, longitude: loc.longitude });
    if (loc.addressLine) setAddressLine(loc.addressLine);
    if (loc.city) setCity(loc.city);
    if (loc.postalCode) setPostalCode(loc.postalCode);
    setMapVisible(false);
  };

  const validateAddress = (): boolean => {
    if (!name.trim() || !phone.trim() || !addressLine.trim() || !city.trim() || !postalCode.trim()) {
      Alert.alert('Incomplete Address', 'Please fill in all delivery address fields.');
      return false;
    }
    return true;
  };

  const finalizeOrder = async (opts: {
    paymentStatus: 'paid' | 'pending';
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignatureVerified?: boolean;
  }) => {
    if (!user) return;
    setSubmitting(true);
    try {
      const order = await placeOrderTransactional({
        user,
        cartItems: items,
        deliveryAddress: {
          name: name.trim(),
          phone: phone.trim(),
          addressLine: addressLine.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
        },
        paymentMethod,
        paymentStatus: opts.paymentStatus,
        razorpayOrderId: opts.razorpayOrderId,
        razorpayPaymentId: opts.razorpayPaymentId,
        razorpaySignatureVerified: opts.razorpaySignatureVerified,
      });

      clearCart();

      sendLocalNotification(
        `Order Confirmed — ${order.orderNumber}`,
        `Total: ${formatINR(order.subtotal)}. Track live status in Orders.`,
      ).catch(() => {});

      sendOrderEmailViaEmailJS({
        toEmail: user.email,
        toName: user.name,
        orderNumber: order.orderNumber,
        totalAmount: formatINR(order.subtotal),
        message: `Thank you for your Califnco order (${order.orderNumber}). Payment status: ${order.paymentStatus}.`,
      }).catch(() => {});

      Alert.alert(
        'Order Placed!',
        `Order ${order.orderNumber} has been saved to Firestore and synced with Admin.\n\nTotal: ${formatINR(order.subtotal)}`,
        [{ text: 'View Orders', onPress: () => navigation.navigate('Main', { screen: 'OrdersTab' }) }],
      );
    } catch (err) {
      Alert.alert(
        'Order Creation Failed',
        err instanceof Error ? err.message : 'Unable to place order.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!validateAddress() || items.length === 0 || submitting) return;

    if (user?.role === 'Admin') {
      Alert.alert(
        'Use Customer or Dealer Account',
        'Admin accounts are for the Vercel Admin Panel only and cannot place orders. Sign out and log in as a Customer or Approved Dealer to test checkout.',
      );
      return;
    }

    if (paymentMethod === 'CashOnDelivery') {
      await finalizeOrder({ paymentStatus: 'pending' });
      return;
    }

    if (!isRazorpayConfigured()) {
      Alert.alert(
        'Razorpay Not Configured',
        'Add EXPO_PUBLIC_RAZORPAY_KEY_ID and EXPO_PUBLIC_API_BASE_URL in mobile/.env, or select Cash on Delivery.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const rzpOrder = await createRazorpayOrder(subtotal, `clf_${Date.now()}`);
      setRzpSession({
        keyId: rzpOrder.keyId,
        orderId: rzpOrder.orderId,
        amountInPaise: rzpOrder.amount,
        currency: rzpOrder.currency,
      });
    } catch (err) {
      Alert.alert(
        'Payment Setup Failed',
        err instanceof Error ? err.message : 'Unable to reach Razorpay server endpoint.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpaySuccess = async (payload: RazorpaySuccessPayload) => {
    setRzpSession(null);
    setSubmitting(true);
    try {
      const check = await verifyRazorpayPayment(payload);
      if (!check.verified) {
        Alert.alert(
          'Payment Verification Failed',
          check.reason ?? 'Server could not verify the payment signature. Order was NOT marked paid.',
        );
        return;
      }

      await finalizeOrder({
        paymentStatus: 'paid',
        razorpayOrderId: payload.razorpay_order_id,
        razorpayPaymentId: payload.razorpay_payment_id,
        razorpaySignatureVerified: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayCancel = (reason?: string) => {
    setRzpSession(null);
    Alert.alert('Payment Incomplete', reason ?? 'No order was created.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.sectionCard}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Delivery Address</Text>
              <TouchableOpacity style={styles.mapBtn} onPress={() => setMapVisible(true)}>
                <Ionicons name="map-outline" size={16} color={Colors.primaryDark} />
                <Text style={styles.mapBtnText}>Pick on Map</Text>
              </TouchableOpacity>
            </View>

            {coords && (
              <View style={styles.coordChip}>
                <Ionicons name="location" size={14} color={Colors.success} />
                <Text style={styles.coordText}>
                  Pin saved: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                </Text>
              </View>
            )}

            <Input label="Recipient Name" value={name} onChangeText={setName} />
            <Input
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Input
              label="Street / Landmark / Address"
              value={addressLine}
              onChangeText={setAddressLine}
              placeholder="House no, Street, Area"
              multiline
            />
            <View style={styles.row}>
              <View style={styles.half}>
                <Input label="City" value={city} onChangeText={setCity} placeholder="Chennai" />
              </View>
              <View style={styles.half}>
                <Input
                  label="Postal Code"
                  value={postalCode}
                  onChangeText={setPostalCode}
                  placeholder="600001"
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            {([
              {
                id: 'Razorpay',
                label: 'Razorpay Test Checkout',
                sub: 'Server-verified HMAC test payment',
                icon: 'card-outline',
              },
              {
                id: 'CashOnDelivery',
                label: 'Cash on Delivery',
                sub: 'Pay when delivered (payment status: pending)',
                icon: 'cash-outline',
              },
            ] as const).map((opt) => {
              const active = paymentMethod === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setPaymentMethod(opt.id)}
                  style={[styles.payOption, active && styles.payOptionActive]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={22}
                    color={active ? Colors.primary : Colors.textSecondary}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.payLabel}>{opt.label}</Text>
                    <Text style={styles.paySub}>{opt.sub}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? Colors.primary : Colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Pricing Tier</Text>
              <Text style={styles.sumVal}>
                {isApprovedDealer ? 'Approved Dealer Wholesale' : 'Customer Retail'}
              </Text>
            </View>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Total Items</Text>
              <Text style={styles.sumVal}>
                {items.reduce((s, i) => s + i.quantity, 0)} unit(s)
              </Text>
            </View>
            <View style={[styles.sumRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Payable Total</Text>
              <Text style={styles.totalVal}>{formatINR(subtotal)}</Text>
            </View>
          </View>

          <Button
            title={
              paymentMethod === 'Razorpay'
                ? `Pay ${formatINR(subtotal)} (Test Mode)`
                : `Place Order (${formatINR(subtotal)})`
            }
            loading={submitting}
            onPress={handlePlaceOrder}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <MapPickerModal
        visible={mapVisible}
        initialLat={coords?.latitude}
        initialLng={coords?.longitude}
        onClose={() => setMapVisible(false)}
        onConfirm={handleMapConfirm}
      />

      {rzpSession && user && (
        <RazorpayModal
          visible={Boolean(rzpSession)}
          keyId={rzpSession.keyId}
          orderId={rzpSession.orderId}
          amountInPaise={rzpSession.amountInPaise}
          currency={rzpSession.currency}
          prefillName={name || user.name}
          prefillEmail={user.email}
          prefillContact={phone || user.phone}
          onSuccess={handleRazorpaySuccess}
          onCancel={handleRazorpayCancel}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  mapBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primaryDark },
  coordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successLight,
    padding: 8,
    borderRadius: Radius.sm,
    marginBottom: 12,
  },
  coordText: { fontSize: 12, color: Colors.success, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 8,
  },
  payOptionActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  payLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  paySub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sumLabel: { fontSize: 13, color: Colors.textSecondary },
  sumVal: { fontSize: 13, fontWeight: '600', color: Colors.text },
  totalRow: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: Colors.text },
  totalVal: { fontSize: 20, fontWeight: '800', color: Colors.primaryDark },
});
