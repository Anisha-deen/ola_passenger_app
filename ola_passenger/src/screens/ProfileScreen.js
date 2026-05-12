import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import ApiService from '../services/apiService';

export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleUpdate = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Full Name is required');
      return;
    }

    try {
      setLoading(true);
      
      // Update global context & storage
      await updateProfile({ name: name.trim() });
      
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Update profile error:', err);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header Row */}
      <View style={[styles.headerRow, { top: Math.max(insets.top, 20) + 10 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 20) + 80 }]}>
        {/* Profile Avatar Section */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatarCircle, Shadows.md]}>
            <Text style={styles.avatarInitial}>{name ? name[0].toUpperCase() : 'U'}</Text>
          </View>
          <Text style={styles.userPhone}>+91 {user?.phone}</Text>
        </View>

        {/* Form Section */}
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputContainer}>
              <MaterialIcons name="person-outline" size={20} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          <Button
            title="SAVE CHANGES"
            onPress={handleUpdate}
            loading={loading}
            style={styles.updateBtn}
          />
          
          <Button
            title="LOGOUT"
            variant="danger"
            onPress={handleLogout}
            style={styles.logoutBtn}
          />
        </View>

        {/* Additional Info / Settings */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Account Information</Text>
        </View>
        
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <MaterialIcons name="phone" size={20} color={Colors.textMuted} />
            <View style={styles.infoTextCont}>
              <Text style={styles.infoLabel}>Phone Number</Text>
              <Text style={styles.infoValue}>+91 {user?.phone}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <MaterialIcons name="verified-user" size={20} color={Colors.success} />
            <View style={styles.infoTextCont}>
              <Text style={styles.infoLabel}>Account Status</Text>
              <Text style={styles.infoValue}>Verified</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade" onRequestClose={() => {
        setShowSuccessModal(false);
        navigation.replace('Home');
      }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIconCont}>
              <MaterialIcons name="check-circle" size={60} color={Colors.success} />
            </View>
            <Text style={styles.modalTitle}>Success</Text>
            <Text style={styles.modalMessage}>Profile updated successfully</Text>
            <Button
              title="OK"
              onPress={() => {
                setShowSuccessModal(false);
                navigation.replace('Home');
              }}
              style={styles.modalBtn}
            />
          </View>
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal visible={showLogoutModal} transparent animationType="fade" onRequestClose={() => setShowLogoutModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.logoutIconCont}>
              <MaterialIcons name="logout" size={40} color={Colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Logout</Text>
            <Text style={styles.modalMessage}>Are you sure you want to log out of your account?</Text>
            
            <View style={styles.modalActionRow}>
              <TouchableOpacity 
                style={[styles.modalActionBtn, styles.cancelBtnModal]} 
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalActionBtn, styles.logoutBtnModal]} 
                onPress={confirmLogout}
              >
                <Text style={styles.logoutBtnText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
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
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 30 },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  avatarInitial: { fontSize: 40, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  userPhone: { fontSize: 16, color: Colors.textSecondary, fontFamily: Typography.fontFamilies.semibold },
  
  form: { gap: 20 },
  inputGroup: { gap: 8 },
  label: { fontSize: 14, fontFamily: Typography.fontFamilies.semibold, color: Colors.textSecondary, marginLeft: 4 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    gap: 12,
  },
  input: { flex: 1, fontSize: 16, color: '#000', fontFamily: Typography.fontFamilies.medium },
  updateBtn: { marginTop: 10 },
  logoutBtn: { marginTop: 5 },

  sectionHeader: { marginTop: 40, marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontFamily: Typography.fontFamilies.bold, color: '#000' },
  infoCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  infoTextCont: { gap: 2 },
  infoLabel: { fontSize: 12, color: Colors.textMuted, fontFamily: Typography.fontFamilies.medium },
  infoValue: { fontSize: 15, color: '#000', fontFamily: Typography.fontFamilies.semibold },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: 15 },
  
  // Modal Styles
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', padding: 20
  },
  modalContent: {
    backgroundColor: '#FFF', borderRadius: 20, padding: 24,
    width: '85%', maxWidth: 340, alignItems: 'center', ...Shadows.lg
  },
  successIconCont: { marginBottom: 15 },
  modalTitle: { fontSize: 20, fontFamily: Typography.fontFamilies.bold, color: '#000', marginBottom: 8 },
  modalMessage: { fontSize: 15, color: Colors.textSecondary, fontFamily: Typography.fontFamilies.medium, textAlign: 'center', marginBottom: 24 },
  modalBtn: { width: '100%' },

  // Logout Modal specific
  logoutIconCont: { 
    marginBottom: 15, 
    backgroundColor: '#FFF5F5', 
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalActionRow: { 
    flexDirection: 'row', 
    width: '100%',
    justifyContent: 'space-between'
  },
  modalActionBtn: { 
    flex: 0.48, 
    height: 52, 
    borderRadius: 14, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  cancelBtnModal: { backgroundColor: '#F5F5F5' },
  logoutBtnModal: { backgroundColor: Colors.danger },
  cancelBtnText: { color: Colors.textSecondary, fontFamily: Typography.fontFamilies.bold, fontSize: 16 },
  logoutBtnText: { color: '#FFF', fontFamily: Typography.fontFamilies.bold, fontSize: 16 },
});
