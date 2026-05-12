import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import { useRide, PAYMENT_METHODS } from '../context/RideContext';
import ApiService from '../services/apiService';
import socketService from '../services/socketService';

const METHOD_ICONS = { upi: 'account-balance', card: 'credit-card', cash: 'payments' };
const METHOD_COLORS = { upi: '#6C63FF', card: '#00BCD4', cash: '#4CAF50' };

export default function PaymentScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { rideData, selectedPayment, setSelectedPayment, assignedDriver, resetRide, rideId } = useRide();
  const [loading, setLoading] = useState(false);
  const [showFareModal, setShowFareModal] = useState(false);
  const fareToPay = rideData?.fare || 0;
  
  // Card Details State
  const [cardDetails, setCardDetails] = useState({
    number: '',
    holder: '',
    expiry: '',
    cvv: '',
    saveCard: false,
  });
  const [errors, setErrors] = useState({});

  const validateCard = () => {
    let newErrors = {};
    const cleanNumber = cardDetails.number.replace(/\s/g, '');
    
    if (cleanNumber.length !== 16) {
      newErrors.number = 'Enter a valid 16-digit card number';
    }
    
    if (!cardDetails.holder.trim()) {
      newErrors.holder = 'Card holder name is required';
    }
    
    if (!/^\d{2}\/\d{2}$/.test(cardDetails.expiry)) {
      newErrors.expiry = 'Use MM/YY format';
    } else {
      const [month, year] = cardDetails.expiry.split('/').map(Number);
      if (month < 1 || month > 12) newErrors.expiry = 'Invalid month';
    }
    
    if (cardDetails.cvv.length !== 3) {
      newErrors.cvv = '3 digits required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formatCardNumber = (text) => {
    const cleanText = text.replace(/\D/g, '');
    const groups = cleanText.match(/.{1,4}/g);
    if (groups) {
      return groups.join(' ').substring(0, 19);
    }
    return cleanText;
  };

  const formatExpiry = (text) => {
    const cleanText = text.replace(/\D/g, '');
    if (cleanText.length >= 2) {
      return cleanText.substring(0, 2) + '/' + cleanText.substring(2, 4);
    }
    return cleanText;
  };

  // Calls backend to mark payment_status = 'paid' and notify driver via socket
  const confirmPaymentOnBackend = async () => {
    try {
      console.log("[DEBUG] Calling updatePaymentStatus for rideId:", rideId);
      const response = await ApiService.updatePaymentStatus(rideId, selectedPayment);
      console.log("[DEBUG] updatePaymentStatus Response:", response);
      return response;
    } catch (e) {
      console.warn('confirm_payment error:', e);
      return { success: false, message: e.message || String(e) };
    }
  };

  const handlePay = async () => {
    // API is called ONLY when user clicks confirm (handlePay is Button onPress)
    if (selectedPayment === 'card') {
      if (!validateCard()) return;
    }

    setLoading(true);
    try {
      if (selectedPayment === 'card') {
        // Record payment in payments table
        await ApiService.processPayment({
          ride_id: rideId || 'DEMO_' + Date.now(),
          amount: fareToPay,
          payment_method: 'card',
        });
      }

      // ✅ Manual trigger: Call updatePaymentStatus after processing if needed
      const result = await confirmPaymentOnBackend();
      const isConfirmed = result?.success === true;

      if (isConfirmed) {
        // ✅ Emit socket event directly for immediate driver notification
        socketService.emit('confirmPayment', { ride_id: rideId });
        setLoading(false);
        navigation.replace('DriverRatingScreen');
      } else {
        setLoading(false);
        const errorMsg = result?.message || 'Could not confirm payment. Please try again.';
        Alert.alert('Payment Status', errorMsg);
      }
    } catch (error) {
      console.warn('Payment logic error:', error);
      setLoading(false);
      Alert.alert('Error', 'An error occurred during payment.');
    }
  };

  const renderCardForm = () => (
    <View style={styles.cardForm}>
      <Text style={styles.formTitle}>Card Details</Text>
      
      <View style={styles.inputContainer}>
        <View style={styles.labelRow}>
          <Text style={styles.inputLabel}>Card Number</Text>
          {cardDetails.number.length > 0 && (
             <FontAwesome 
               name={cardDetails.number.startsWith('4') ? 'cc-visa' : 'cc-mastercard'} 
               size={18} 
               color="#555" 
             />
          )}
        </View>
        <View style={[styles.inputWrap, errors.number && styles.inputError]}>
          <MaterialIcons name="credit-card" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="0000 0000 0000 0000"
            keyboardType="numeric"
            value={cardDetails.number}
            onChangeText={(text) => {
              setCardDetails({ ...cardDetails, number: formatCardNumber(text) });
              if (errors.number) setErrors({ ...errors, number: null });
            }}
            maxLength={19}
          />
        </View>
        {errors.number && <Text style={styles.errorText}>{errors.number}</Text>}
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Card Holder Name</Text>
        <View style={[styles.inputWrap, errors.holder && styles.inputError]}>
          <MaterialIcons name="person-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="John Doe"
            autoCapitalize="words"
            value={cardDetails.holder}
            onChangeText={(text) => {
              setCardDetails({ ...cardDetails, holder: text });
              if (errors.holder) setErrors({ ...errors, holder: null });
            }}
          />
        </View>
        {errors.holder && <Text style={styles.errorText}>{errors.holder}</Text>}
      </View>

      <View style={styles.row}>
        <View style={[styles.inputContainer, { flex: 1, marginRight: 10 }]}>
          <Text style={styles.inputLabel}>Expiry (MM/YY)</Text>
          <View style={[styles.inputWrap, errors.expiry && styles.inputError]}>
            <MaterialIcons name="event" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="MM/YY"
              keyboardType="numeric"
              value={cardDetails.expiry}
              onChangeText={(text) => {
                setCardDetails({ ...cardDetails, expiry: formatExpiry(text) });
                if (errors.expiry) setErrors({ ...errors, expiry: null });
              }}
              maxLength={5}
            />
          </View>
          {errors.expiry && <Text style={styles.errorText}>{errors.expiry}</Text>}
        </View>

        <View style={[styles.inputContainer, { flex: 1 }]}>
          <Text style={styles.inputLabel}>CVV</Text>
          <View style={[styles.inputWrap, errors.cvv && styles.inputError]}>
            <MaterialIcons name="lock-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="123"
              keyboardType="numeric"
              secureTextEntry
              value={cardDetails.cvv}
              onChangeText={(text) => {
                setCardDetails({ ...cardDetails, cvv: text.replace(/\D/g, '') });
                if (errors.cvv) setErrors({ ...errors, cvv: null });
              }}
              maxLength={3}
            />
          </View>
          {errors.cvv && <Text style={styles.errorText}>{errors.cvv}</Text>}
        </View>
      </View>

      <View style={styles.saveCardRow}>
        <View style={styles.saveCardInfo}>
          <Text style={styles.saveCardLabel}>Save Card for future payments</Text>
          <Text style={styles.saveCardSub}>Faster checkout. Safe and secure.</Text>
        </View>
        <Switch
          value={cardDetails.saveCard}
          onValueChange={(val) => setCardDetails({ ...cardDetails, saveCard: val })}
          trackColor={{ false: '#DDD', true: Colors.primary }}
          thumbColor={cardDetails.saveCard ? '#000' : '#FFF'}
        />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 20, 56) }]}>
        <Text style={styles.headerTitle}>Total Amount</Text>
        <Text style={styles.headerSub}>₹{fareToPay}</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Fare card */}
        <View style={styles.fareCard}>
          <View style={styles.fareHeader}>
            <Text style={styles.fareTitle}>Ride Summary</Text>
            <TouchableOpacity onPress={() => setShowFareModal(true)}>
              <MaterialIcons name="info-outline" size={20} color="#000000" />
            </TouchableOpacity>
          </View>

          <View style={styles.summaryItem}>
            <View style={styles.summaryIconWrap}>
              <MaterialIcons name="person" size={18} color="#000000" />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Driver</Text>
              <Text style={styles.summaryVal}>{assignedDriver?.name || 'Driver'}</Text>
            </View>
          </View>

          <View style={styles.summaryItem}>
            <View style={styles.summaryIconWrap}>
              <MaterialIcons name="directions-car" size={18} color="#000000" />
            </View>
            <View>
              <Text style={styles.summaryLabel}>Vehicle</Text>
              <Text style={styles.summaryVal}>{assignedDriver?.vehicleNumber}</Text>
            </View>
          </View>
        </View>

        {/* Payment methods */}
        <Text style={styles.sectionTitle}>Select Payment Method</Text>

        {PAYMENT_METHODS.map((method) => {
          const isSelected = selectedPayment === method.id;
          return (
            <View key={method.id}>
              <TouchableOpacity
                style={[styles.methodCard, isSelected && styles.methodCardSelected]}
                onPress={() => setSelectedPayment(method.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.methodIcon, { backgroundColor: isSelected ? Colors.primary : '#F5F5F5' }]}>
                  <MaterialIcons name={METHOD_ICONS[method.id]} size={22} color="#000000" />
                </View>
                <View style={styles.methodInfo}>
                  <Text style={styles.methodLabel}>{method.label}</Text>
                  <Text style={styles.methodDesc}>{method.description}</Text>
                </View>
                <View style={[styles.radio, isSelected && styles.radioSelected]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>

              {/* Show Card Form if Card selected */}
              {method.id === 'card' && isSelected && renderCardForm()}
            </View>
          );
        })}

        {/* Promo */}
        {/* <TouchableOpacity style={styles.promoCard}>
          <MaterialIcons name="local-offer" size={20} color="#000000" />
          <Text style={styles.promoText}>Apply Coupon / Promo Code</Text>
          <MaterialIcons name="chevron-right" size={20} color={Colors.textMuted} />
        </TouchableOpacity> */}

        <View style={styles.footer}>
          <Button
            title={loading ? 'Processing...' : `Confirm Payment (₹${fareToPay})`}
            onPress={handlePay}
            loading={loading}
            style={styles.payBtn}
            size="lg"
            variant="primary"
            icon={!loading && <MaterialIcons name="lock-outline" size={18} color="#000000" />}
          />
          <Text style={styles.secureNote}>🔒 Payment is safe and encrypted</Text>
        </View>
      </ScrollView>

      {/* Fare Breakdown Modal */}
      <Modal visible={showFareModal} transparent animationType="fade" onRequestClose={() => setShowFareModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Fare Breakdown</Text>
              <TouchableOpacity onPress={() => setShowFareModal(false)}>
                <MaterialIcons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Base Fare</Text>
              <Text style={styles.breakdownVal}>₹{Math.round(fareToPay * 0.6)}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Distance/Time</Text>
              <Text style={styles.breakdownVal}>₹{Math.round(fareToPay * 0.4)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownTotalLabel}>Total Fare</Text>
              <Text style={styles.breakdownTotalVal}>₹{fareToPay}</Text>
            </View>
            <Button
              title="Close"
              onPress={() => setShowFareModal(false)}
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },

  header: {
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.base,
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    color: '#000000',
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.semibold,
    opacity: 0.8,
  },
  headerSub: {
    color: '#000000',
    fontSize: 48,
    fontFamily: Typography.fontFamilies.bold,
    marginTop: 4,
  },

  fareCard: {
    margin: Spacing.base,
    backgroundColor: '#F9F9F9',
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginTop: -20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
  },
  fareHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  fareTitle: { color: '#000000', fontSize: Typography.fontSizes.base, fontFamily: Typography.fontFamilies.bold },
  summaryItem: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  summaryIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EEEEEE' },
  summaryLabel: { color: Colors.textSecondary, fontSize: 11, fontFamily: Typography.fontFamilies.medium },
  summaryVal: { color: '#000000', fontSize: Typography.fontSizes.base, fontFamily: Typography.fontFamilies.bold },

  sectionTitle: {
    color: '#000000',
    fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.bold,
    marginHorizontal: Spacing.base,
    marginTop: Spacing.base,
    marginBottom: Spacing.md,
  },

  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    marginHorizontal: Spacing.base,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    gap: 14,
  },
  methodCardSelected: { borderColor: Colors.primary, backgroundColor: '#FFFCEC' },
  methodIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  methodInfo: { flex: 1 },
  methodLabel: { color: '#000000', fontSize: Typography.fontSizes.base, fontFamily: Typography.fontFamilies.bold },
  methodDesc: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  radio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: '#DDDDDD',
    alignItems: 'center', justifyContent: 'center',
  },
  radioSelected: { borderColor: '#000000' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#000000' },

  // Card Form Styles
  cardForm: {
    backgroundColor: '#FDFDFD',
    marginHorizontal: Spacing.base,
    marginBottom: 20,
    padding: Spacing.base,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginTop: -4, // Pull closer to the card method
  },
  formTitle: { fontSize: 14, fontFamily: Typography.fontFamilies.bold, color: '#000', marginBottom: 16 },
  inputContainer: { marginBottom: 16 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  inputLabel: { fontSize: 12, color: Colors.textSecondary, fontFamily: Typography.fontFamilies.medium, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  inputError: { borderColor: '#FF5252', backgroundColor: '#FFF5F5' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#000', fontFamily: Typography.fontFamilies.medium },
  row: { flexDirection: 'row' },
  errorText: { color: '#FF5252', fontSize: 10, marginTop: 4, marginLeft: 4 },
  
  saveCardRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  saveCardInfo: { flex: 1, marginRight: 10 },
  saveCardLabel: { fontSize: 13, fontFamily: Typography.fontFamilies.semibold, color: '#000' },
  saveCardSub: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },

  promoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.xl, padding: Spacing.md,
    marginHorizontal: Spacing.base, marginTop: Spacing.md,
    marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: '#EEEEEE',
    borderStyle: 'dashed',
  },
  promoText: { flex: 1, color: '#000000', fontSize: Typography.fontSizes.sm, fontFamily: Typography.fontFamilies.bold },

  footer: { paddingHorizontal: Spacing.base, marginBottom: Spacing['2xl'] },
  payBtn: { marginBottom: Spacing.md },
  secureNote: { textAlign: 'center', color: Colors.textMuted, fontSize: 11 },

  // Modal Styles
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', padding: 20
  },
  modalContent: {
    backgroundColor: '#FFF', borderRadius: 20, padding: 20,
    width: '100%', maxWidth: 400, ...Shadows.lg
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  breakdownLabel: { fontSize: 14, color: Colors.textSecondary, fontFamily: Typography.fontFamilies.medium },
  breakdownVal: { fontSize: 14, color: '#000', fontFamily: Typography.fontFamilies.semibold },
  breakdownTotalLabel: { fontSize: 16, color: '#000', fontFamily: Typography.fontFamilies.bold },
  breakdownTotalVal: { fontSize: 18, color: Colors.primary, fontFamily: Typography.fontFamilies.bold },
});
