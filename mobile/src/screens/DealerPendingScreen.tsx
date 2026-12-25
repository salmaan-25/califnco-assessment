import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Colors, Radius } from '../constants/theme';
import { logoutUser } from '../services/firebase/auth';
import { useAuth } from '../hooks/useAuth';

export function DealerPendingScreen() {
  const { user, isRejectedDealer } = useAuth();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.card}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: isRejectedDealer ? Colors.dangerLight : Colors.warningLight },
          ]}
        >
          <Ionicons
            name={isRejectedDealer ? 'close-circle' : 'time'}
            size={44}
            color={isRejectedDealer ? Colors.danger : Colors.warning}
          />
        </View>

        <Text style={styles.title}>
          {isRejectedDealer ? 'Dealer Application Rejected' : 'Approval Pending'}
        </Text>
        <Text style={styles.desc}>
          {isRejectedDealer
            ? `Your dealer application for ${user?.businessName ?? 'your business'} was not approved by the admin team. Please reach out to Califnco support.`
            : `Thank you for applying, ${user?.businessName ?? user?.name}! Your dealer account is waiting for admin verification. As soon as an admin approves it in the live console, this screen will automatically unlock wholesale pricing.`}
        </Text>

        <View style={styles.meta}>
          <Text style={styles.metaLabel}>Account Email</Text>
          <Text style={styles.metaVal}>{user?.email}</Text>
          <Text style={[styles.metaLabel, { marginTop: 8 }]}>Status</Text>
          <Text style={[styles.metaVal, { textTransform: 'capitalize' }]}>
            {user?.dealerStatus ?? 'pending'}
          </Text>
        </View>

        <Button
          title="Sign Out"
          variant="outline"
          onPress={() => logoutUser()}
          style={{ width: '100%' }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconWrap: {
    width: 82,
    height: 82,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  desc: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 18,
  },
  meta: {
    width: '100%',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 18,
  },
  metaLabel: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, textTransform: 'uppercase' },
  metaVal: { fontSize: 14, fontWeight: '600', color: Colors.text, marginTop: 2 },
});
