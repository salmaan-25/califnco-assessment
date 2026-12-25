import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';
import { Colors, Radius } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../services/firebase/auth';
import { markNotificationRead, subscribeToUserNotifications } from '../services/firebase/firestore';
import { formatDateTime } from '../utils/format';
import type { AppNotification } from '../types';

export function ProfileScreen() {
  const { user, isApprovedDealer } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToUserNotifications(user.uid, (items) => {
      setNotifications(items.slice(0, 15));
    });
    return () => unsub();
  }, [user]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Profile &amp; Notifications</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color={Colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.meta}>{user?.email}</Text>
            <Text style={styles.meta}>{user?.phone}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {isApprovedDealer ? 'Approved Dealer' : user?.role}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Notifications ({notifications.length})</Text>
        {notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No notifications yet.</Text>
          </View>
        ) : (
          notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => !n.read && markNotificationRead(n.id)}
              style={[styles.notifCard, !n.read && styles.notifUnread]}
            >
              <View style={styles.notifTop}>
                <Text style={styles.notifTitle}>{n.title}</Text>
                {!n.read && <View style={styles.dot} />}
              </View>
              <Text style={styles.notifBody}>{n.body}</Text>
              <Text style={styles.notifTime}>{formatDateTime(n.createdAt)}</Text>
            </TouchableOpacity>
          ))
        )}

        <Button
          title="Sign Out"
          variant="outline"
          onPress={() => logoutUser()}
          style={{ marginTop: 20 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: 16, paddingBottom: 32 },
  flex: { flex: 1 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 14 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 18, fontWeight: '800', color: Colors.text },
  meta: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.indigoLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
    marginTop: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: Colors.indigo },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 22, marginBottom: 10 },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: Colors.textMuted },
  notifCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 8,
  },
  notifUnread: { borderColor: Colors.primary, backgroundColor: '#F0F9FF' },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 13, fontWeight: '700', color: Colors.text },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  notifBody: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  notifTime: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
});
