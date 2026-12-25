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
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Colors, Radius } from '../constants/theme';
import { registerCustomer, registerDealer } from '../services/firebase/auth';
import { useAuth } from '../hooks/useAuth';

export function RegisterScreen({ navigation }: { navigation: { goBack: () => void } }) {
  const { setUser } = useAuth();
  const [accountType, setAccountType] = useState<'Customer' | 'Dealer'>('Customer');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || password.length < 6) {
      Alert.alert(
        'Check Form',
        'Please complete all fields and use a password of at least 6 characters.',
      );
      return;
    }

    if (accountType === 'Dealer' && (!businessName.trim() || !address.trim())) {
      Alert.alert('Dealer Details Required', 'Enter your business name and full address.');
      return;
    }

    setLoading(true);
    try {
      const profile =
        accountType === 'Customer'
          ? await registerCustomer({ name, email, phone, password })
          : await registerDealer({
              businessName,
              contactName: name,
              email,
              phone,
              address,
              password,
            });
      setUser(profile);
    } catch (err) {
      Alert.alert('Registration Failed', err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Choose Customer for retail shopping or Dealer for wholesale bulk pricing (requires admin approval).
          </Text>

          <View style={styles.toggleRow}>
            {(['Customer', 'Dealer'] as const).map((type) => {
              const active = accountType === type;
              return (
                <TouchableOpacity
                  key={type}
                  onPress={() => setAccountType(type)}
                  style={[styles.toggleBtn, active && styles.toggleActive]}
                >
                  <Text style={[styles.toggleText, active && styles.toggleTextActive]}>
                    {type === 'Customer' ? 'Customer' : 'Dealer Application'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.card}>
            {accountType === 'Dealer' && (
              <Input
                label="Business / Shop Name"
                value={businessName}
                onChangeText={setBusinessName}
                placeholder="e.g., Aqua Care Enterprises"
              />
            )}
            <Input
              label={accountType === 'Dealer' ? 'Contact Person Name' : 'Full Name'}
              value={name}
              onChangeText={setName}
              placeholder="Mohamed Salmaan"
            />
            <Input
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
            />
            {accountType === 'Dealer' && (
              <Input
                label="Business Address"
                value={address}
                onChangeText={setAddress}
                placeholder="Street, Area, City, PIN"
                multiline
              />
            )}
            <Input
              label="Password (min 6 characters)"
              value={password}
              onChangeText={setPassword}
              placeholder="Create password"
              secureTextEntry
            />

            <Button
              title={
                accountType === 'Customer' ? 'Register as Customer' : 'Submit Dealer Application'
              }
              onPress={handleRegister}
              loading={loading}
              style={{ marginTop: 6 }}
            />

            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Text style={styles.backText}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 36 },
  title: { fontSize: 24, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, marginBottom: 16 },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    padding: 4,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: Colors.surface, elevation: 1 },
  toggleText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  toggleTextActive: { color: Colors.primaryDark, fontWeight: '700' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backBtn: { marginTop: 16, alignItems: 'center' },
  backText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
});
