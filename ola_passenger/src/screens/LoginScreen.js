import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import ApiService from '../services/apiService';
import { Alert, ActivityIndicator } from 'react-native';

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setLoading(true);
    
    try {
      const response = await ApiService.sendOtp(phone);
      if (response.status === 'success') {
        // Navigate to OTP screen and pass the phone number
        navigation.navigate('Otp', { 
          phone: phone
        });
      } else {
        Alert.alert('Error', response.message || 'Failed to send OTP');
      }
    } catch (err) {
      console.error('Login error:', err);
      Alert.alert('Connection Error', 'Unable to reach server. Please check your network or API IP configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent />

      {/* Decorative top arc */}
      <View style={styles.topArc} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) + 10 }]}>
            <View style={styles.topHeader}>
              <Text style={styles.headerPageTitle}>Login</Text>
            </View>
            <View style={styles.logoSmall}>
              <Text style={styles.logoEmoji}>🚗</Text>
            </View>
            <Text style={styles.appName}>OLA</Text>
            <Text style={styles.title}>Welcome!</Text>
            <Text style={styles.subtitle}>Enter your mobile number to continue</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.label}>Mobile Number</Text>

            <View style={[styles.inputRow, error ? styles.inputError : null]}>
              <View style={styles.countryCode}>
                <Text style={styles.countryText}>🇮🇳 +91</Text>
              </View>
              <View style={styles.dividerV} />
              <TextInput
                style={styles.input}
                placeholder="00000 00000"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                maxLength={10}
                value={phone}
                onChangeText={(t) => {
                  setPhone(t);
                  setError('');
                }}
              />
            </View>

            {error ? (
              <View style={styles.errorRow}>
                <MaterialIcons name="error-outline" size={14} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Button
              title="Next"
              onPress={handleSendOtp}
              style={styles.btn}
              size="lg"
              loading={loading}
            />

            {/* <Text style={styles.disclaimer}>
              By continuing, you agree to our{' '}
              <Text style={styles.link}>Terms of Service</Text> &{' '}
              <Text style={styles.link}>Privacy Policy</Text>
            </Text> */}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 40 },

  topArc: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#FFFCEC',
  },

  header: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
  },
  topHeader: {
    width: '100%',
    paddingHorizontal: 20,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  headerPageTitle: {
    fontSize: 18,
    fontFamily: Typography.fontFamilies.bold,
    color: '#000',
  },
  logoSmall: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  logoEmoji: { fontSize: 34 },
  appName: {
    fontSize: Typography.fontSizes['3xl'],
    fontFamily: Typography.fontFamilies.bold,
    color: '#000000',
    letterSpacing: 2,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSizes['2xl'],
    fontFamily: Typography.fontFamilies.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },

  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: Spacing.base,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing.xl,
  },

  label: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    fontFamily: Typography.fontFamilies.semibold,
    letterSpacing: 0.5,
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    overflow: 'hidden',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  countryCode: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  countryText: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.medium,
  },
  dividerV: {
    width: 1,
    height: 28,
    backgroundColor: '#DDDDDD',
  },
  input: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    color: Colors.textPrimary,
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.medium,
    letterSpacing: 1,
  },

  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
    gap: 4,
  },
  errorText: {
    color: Colors.danger,
    fontSize: Typography.fontSizes.xs,
    marginLeft: 4,
  },

  btn: { marginTop: Spacing.xl },

  disclaimer: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.base,
    lineHeight: 18,
  },
  link: { color: '#000000', textDecorationLine: 'underline' },

});
