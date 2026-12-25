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
import { Colors, Radius } from '../constants/theme';
import { isFirebaseConfigured } from '../services/firebase/config';
import { loginUser } from '../services/firebase/auth';
import { useAuth } from '../hooks/useAuth';

export function LoginScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase Not Configured',
        'Copy mobile/.env.example to mobile/.env and fill in your Firebase Web Config.',
      );
      return;
    }
    if (!email.trim() || !password) {
      Alert.alert('Missing Details', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const profile = await loginUser(email, password);
      if (profile.role === 'Admin') {
        Alert.alert(
          'Admin Account Detected',
          'Please use the live Vercel Admin Panel for administrative operations.',
        );
      }
      setUser(profile);
    } catch (err) {
      Alert.alert('Sign In Failed', err instanceof Error ? err.message : 'Unable to sign in.');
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
          <View style={styles.hero}>
            <View style={styles.logoBox}>
              <Ionicons name="water" size={34} color={Colors.white} />
            </View>
            <Text style={styles.brand}>Califnco</Text>
            <Text style={styles.tagline}>Pure Water Solutions &amp; Dealer Supply</Text>
          </View>

          {!isFirebaseConfigured && (
            <View style={styles.warnBox}>
              <Ionicons name="alert-circle" size={18} color={Colors.warning} />
              <Text style={styles.warnText}>
                Firebase keys missing in mobile/.env. Add them and restart Expo.
              </Text>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in as a Customer or Dealer</Text>

            <Input
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              secureTextEntry
            />

            <Button title="Sign In" onPress={handleLogin} loading={loading} style={styles.btn} />

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New to Califnco? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.linkText}>Create Account / Apply as Dealer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  hero: { alignItems: 'center', marginBottom: 24 },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: { fontSize: 28, fontWeight: '800', color: Colors.text, letterSpacing: -0.5 },
  tagline: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningLight,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 14,
  },
  warnText: { flex: 1, fontSize: 12, color: '#92400E' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2, marginBottom: 18 },
  btn: { marginTop: 6 },
  footerRow: {
    marginTop: 18,
    alignItems: 'center',
    gap: 4,
  },
  footerText: { fontSize: 13, color: Colors.textSecondary },
  linkText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
});
