import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { createServiceRequest, subscribeToUserServices } from '../services/firebase/firestore';
import { formatDateTime } from '../utils/format';
import type { ServiceRequest } from '../types';

export function ServiceScreen() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [productName, setProductName] = useState('');
  const [issue, setIssue] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [preferredDate, setPreferredDate] = useState('2026-12-27');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToUserServices(
      user.uid,
      (list) => {
        setRequests(list);
        setError(null);
      },
      (err) => setError(err.message),
    );
    return () => unsub();
  }, [user]);

  const handleSubmit = async () => {
    if (!user) return;
    if (!issue.trim() || !phone.trim() || !preferredDate.trim() || !address.trim()) {
      Alert.alert('Missing Details', 'Please describe the issue, phone, date, and address.');
      return;
    }

    setSubmitting(true);
    try {
      await createServiceRequest({
        user,
        phone,
        productName: productName.trim() || undefined,
        issue,
        preferredDate,
        address,
      });
      setIssue('');
      setProductName('');
      Alert.alert(
        'Service Booked',
        'Your request is now live in the Admin Service Desk.',
      );
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to submit service request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Service Booking</Text>
        <Text style={styles.subtitle}>
          Request installation, filter replacement, or repair. Status syncs live with Admin.
        </Text>

        <View style={styles.card}>
          <Input
            label="Product Name (optional)"
            value={productName}
            onChangeText={setProductName}
            placeholder="e.g., AquaPure Pro RO+UV+UF"
          />
          <Input
            label="Describe Issue / Service Needed"
            value={issue}
            onChangeText={setIssue}
            placeholder="Low water flow, annual filter change, installation..."
            multiline
          />
          <Input
            label="Contact Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <Input
            label="Preferred Date (YYYY-MM-DD)"
            value={preferredDate}
            onChangeText={setPreferredDate}
            placeholder="2026-12-27"
          />
          <Input
            label="Service Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Door no, Street, Area, City"
            multiline
          />

          <Button title="Submit Service Request" onPress={handleSubmit} loading={submitting} />
        </View>

        <Text style={styles.sectionTitle}>My Service Requests ({requests.length})</Text>

        {error ? <Text style={[styles.empty, { color: Colors.danger }]}>{error}</Text> : null}

        {requests.length === 0 ? (
          <Text style={styles.empty}>No service requests submitted yet.</Text>
        ) : (
          requests.map((req) => (
            <View key={req.id} style={styles.reqCard}>
              <View style={styles.reqTop}>
                <Text style={styles.reqTitle}>{req.productName || 'General Service'}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{req.status.replace('_', ' ')}</Text>
                </View>
              </View>
              <Text style={styles.reqIssue}>{req.issue}</Text>
              <Text style={styles.reqMeta}>
                Preferred: {req.preferredDate} • {formatDateTime(req.createdAt)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, marginBottom: 14 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 20, marginBottom: 10 },
  empty: { fontSize: 13, color: Colors.textMuted },
  reqCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 10,
  },
  reqTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reqTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  badge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: Colors.accent, textTransform: 'capitalize' },
  reqIssue: { fontSize: 13, color: Colors.textSecondary, marginTop: 6 },
  reqMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 6 },
});
