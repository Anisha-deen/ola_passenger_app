import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import ApiService from '../services/apiService';

const OTP_LENGTH = 6;

export default function OtpScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { phone, userData } = route.params || { phone: '9999999999', userData: null };
  const { login, user: authUser } = useAuth();
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const inputs = useRef([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleInput = (text, index) => {
    if (text.length > 1) {
      // Paste support
      const digits = text.slice(0, OTP_LENGTH).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        if (index + i < OTP_LENGTH) newOtp[index + i] = d;
      });
      setOtp(newOtp);
      inputs.current[Math.min(index + digits.length, OTP_LENGTH - 1)]?.focus();
      return;
    }
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    setError('');
    if (text && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) {
      setError('Please enter the 6-digit OTP');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await ApiService.verifyLoginOtp(phone, code);
      if (response.status === 'success') {
        const userDataFromApi = response.data.user;
        const token = response.data.token;
        
        // Save user and token in AuthContext
        login({ ...userDataFromApi, token });
        
        // Navigation logic
        if (userDataFromApi.name && userDataFromApi.name !== 'New Rider') {
          navigation.replace('Home');
        } else {
          navigation.navigate('Profile', { phone });
        }
      } else {
        setError(response.message || 'Invalid OTP');
      }
    } catch (err) {
      console.error('Verify error:', err);
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    try {
      const response = await ApiService.sendOtp(phone);
      if (response.status === 'success') {
        setTimer(30);
        setOtp(Array(OTP_LENGTH).fill(''));
        setError('');
        inputs.current[0]?.focus();
        Alert.alert('Success', 'A new OTP has been sent to your mobile number.');
      } else {
        Alert.alert('Error', response.message || 'Failed to resend OTP');
      }
    } catch (err) {
      Alert.alert('Error', 'Unable to resend OTP safely.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent />

      {/* Header Row */}
      <View style={[styles.headerRow, { top: Math.max(insets.top, 20) + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>OTP Verification</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <View style={styles.content}>
          <View style={[styles.headerIcon, { marginTop: Math.max(insets.top, 20) + 40 }]}>
            <Text style={styles.lockEmoji}>🔐</Text>
          </View>
          <Text style={styles.title}>Verify OTP</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit OTP to{'\n'}
            <Text style={styles.phone}>+91 {phone}</Text>
          </Text>

          {/* OTP Inputs */}
          <View style={styles.otpRow}>
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={(r) => (inputs.current[i] = r)}
                style={[styles.otpBox, digit ? styles.otpFilled : null, error ? styles.otpError : null]}
                value={digit}
                onChangeText={(text) => handleInput(text, i)}
                onKeyPress={(e) => handleKeyPress(e, i)}
                keyboardType="numeric"
                maxLength={6}
                selectTextOnFocus
              />
            ))}
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <MaterialIcons name="error-outline" size={14} color={Colors.danger} />
              <Text style={styles.errorText}> {error}</Text>
            </View>
          ) : null}

          <Button
            title="Verify & Continue"
            onPress={handleVerify}
            style={styles.btn}
            size="lg"
            loading={loading}
          />

          {/* Resend */}
          <View style={styles.resendRow}>
            {timer > 0 ? (
              <Text style={styles.timerText}>Resend OTP in <Text style={{ color: '#000000', fontFamily: Typography.fontFamilies.bold }}>0:{timer.toString().padStart(2, '0')}</Text></Text>
            ) : (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendText}>Resend OTP</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  kav: { flex: 1 },
  headerRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    gap: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Typography.fontFamilies.bold,
    color: '#000',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lockEmoji: { fontSize: 36 },
  title: {
    fontSize: Typography.fontSizes['2xl'],
    fontFamily: Typography.fontFamilies.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 24,
  },
  phone: {
    color: '#000000',
    fontFamily: Typography.fontFamilies.bold,
  },
  demoHint: {
    marginTop: Spacing.sm,
    fontSize: Typography.fontSizes.sm,
    color: Colors.textMuted,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: Spacing['2xl'],
    marginBottom: Spacing.md,
  },
  otpBox: {
    width: 48,
    height: 56,
    borderRadius: BorderRadius.md,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    textAlign: 'center',
    fontSize: Typography.fontSizes.xl,
    fontFamily: Typography.fontFamilies.bold,
    color: Colors.textPrimary,
  },
  otpFilled: {
    borderColor: Colors.primary,
    backgroundColor: '#FFFCEC',
  },
  otpError: {
    borderColor: Colors.danger,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  errorText: { color: Colors.danger, fontSize: Typography.fontSizes.sm },
  btn: { width: '100%', marginTop: Spacing.base },
  resendRow: { marginTop: Spacing.lg },
  timerText: { color: Colors.textSecondary, fontSize: Typography.fontSizes.sm },
  resendText: {
    color: '#000000',
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.semibold,
    textDecorationLine: 'underline',
  },
});
