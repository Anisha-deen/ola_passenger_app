import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../theme';
import Button from '../components/Button';
import { useRide } from '../context/RideContext';
import ApiService from '../services/apiService';

const QUICK_FEEDBACK = [
  'Great experience!', 'Clean vehicle', 'Safe driving',
  'Punctual', 'Friendly driver', 'Smooth ride',
];

export default function RatingScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { assignedDriver, resetRide, rideId } = useRide();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Rate the ride', 'Please select at least 1 star.');
      return;
    }

    try {
      await ApiService.submitRating({
        ride_id: rideId,
        rating: rating,
        tags: selectedTags,
        feedback: feedback,
        rated_by: 'passenger',
      });
      setSubmitted(true);
      setTimeout(() => {
        resetRide();
        navigation.replace('Home');
      }, 2000);
    } catch (error) {
      console.warn('Rating submission error:', error);
      // Still show success for demo/safety, or handle error
      setSubmitted(true);
      setTimeout(() => {
        resetRide();
        navigation.replace('Home');
      }, 2000);
    }
  };

  if (submitted) {
    return (
      <View style={styles.successContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.successCircle}>
          <Text style={styles.successEmoji}>🎉</Text>
        </View>
        <Text style={styles.successTitle}>Thank You!</Text>
        <Text style={styles.successSub}>Your feedback helps us improve our service.</Text>
      </View>
    );
  }

  const displayRating = hover || rating;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 20, 56) }]}>
        <Text style={styles.headerTitle}>Rate Your Ride</Text>
        <Text style={styles.headerSub}>How was your experience with {assignedDriver?.name || 'the driver'}?</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Driver card */}
        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverAvatarText}>{assignedDriver?.name?.[0] || 'R'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.driverName}>{assignedDriver?.name || 'Rajesh Kumar'}</Text>
            <Text style={styles.driverSub}>{assignedDriver?.vehicleModel} • {assignedDriver?.vehicleNumber}</Text>
          </View>
          <View style={styles.rideBadge}>
            <MaterialIcons name="check-circle" size={14} color={Colors.success} />
            <Text style={styles.rideBadgeText}>Completed</Text>
          </View>
        </View>

        {/* Star rating Section */}
        <View style={styles.starCard}>
          <Text style={styles.starPrompt}>
            {displayRating === 0
              ? 'Tap to rate'
              : displayRating <= 2
              ? '😕 Not great'
              : displayRating === 3
              ? '😐 Average'
              : displayRating === 4
              ? '😊 Very Good'
              : '🤩 Amazing experience!'}
          </Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setRating(s)}
                activeOpacity={0.7}
                style={styles.starBtn}
              >
                <MaterialIcons
                  name={s <= displayRating ? 'star' : 'star-outline'}
                  size={42}
                  color={s <= displayRating ? Colors.primary : '#E0E0E0'}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Quick tags */}
        <Text style={styles.sectionTitle}>What did you like?</Text>
        <View style={styles.tagsWrap}>
          {QUICK_FEEDBACK.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[styles.tag, active && styles.tagActive]}
                onPress={() => toggleTag(tag)}
              >
                <Text style={[styles.tagText, active && styles.tagTextActive]}>
                  {tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Text feedback */}
        <Text style={styles.sectionTitle}>Anything else?</Text>
        <View style={styles.feedbackBox}>
          <TextInput
            style={styles.textInput}
            value={feedback}
            onChangeText={setFeedback}
            placeholder="Tell us more about your trip..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <Button
          title="Submit Review"
          onPress={handleSubmit}
          style={styles.submitBtn}
          size="lg"
          icon={<MaterialIcons name="arrow-forward" size={20} color="#000000" />}
        />

        <TouchableOpacity style={styles.skipBtn} onPress={() => { resetRide(); navigation.replace('Home'); }}>
          <Text style={styles.skipText}>Rate later</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { padding: Spacing.base, paddingBottom: 60 },

  header: {
    paddingBottom: Spacing.xl, paddingHorizontal: Spacing.base,
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
    alignItems: 'center',
  },
  headerTitle: { color: '#000000', fontSize: 24, fontFamily: Typography.fontFamilies.bold },
  headerSub: { color: '#000000', fontSize: Typography.fontSizes.sm, marginTop: 6, opacity: 0.7, textAlign: 'center' },

  driverCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#F9F9F9', borderRadius: BorderRadius.xl,
    padding: Spacing.md, borderWidth: 1, borderColor: '#F0F0F0',
    marginTop: -20, marginBottom: Spacing.xl,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 5,
  },
  driverAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  driverAvatarText: { color: '#000000', fontFamily: Typography.fontFamilies.bold, fontSize: 20 },
  driverName: { color: '#000000', fontSize: Typography.fontSizes.base, fontFamily: Typography.fontFamilies.bold },
  driverSub: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  rideBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  rideBadgeText: { color: Colors.success, fontSize: 10, fontFamily: Typography.fontFamilies.bold },

  starCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginBottom: Spacing.xl,
  },
  starPrompt: {
    color: '#000000', fontSize: 18,
    marginBottom: Spacing.lg, fontFamily: Typography.fontFamilies.bold,
  },
  starRow: { flexDirection: 'row', gap: 10 },
  starBtn: { padding: 4 },

  sectionTitle: {
    color: '#000000', fontSize: Typography.fontSizes.base,
    fontFamily: Typography.fontFamilies.bold, marginBottom: Spacing.md,
  },

  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.xl },
  tag: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: BorderRadius.full, borderWidth: 1, borderColor: '#EEEEEE',
    backgroundColor: '#F9F9F9',
  },
  tagActive: { borderColor: Colors.primary, backgroundColor: '#FFFCEC' },
  tagText: { color: Colors.textSecondary, fontSize: Typography.fontSizes.sm, fontFamily: Typography.fontFamilies.medium },
  tagTextActive: { color: '#000000', fontFamily: Typography.fontFamilies.bold },

  feedbackBox: {
    backgroundColor: '#F9F9F9', borderRadius: BorderRadius.xl,
    borderWidth: 1, borderColor: '#EEEEEE', padding: Spacing.md, marginBottom: Spacing.xl,
  },
  textInput: { color: '#000000', fontSize: Typography.fontSizes.base, minHeight: 100 },

  submitBtn: { marginBottom: Spacing.lg },
  skipBtn: { alignItems: 'center', paddingVertical: Spacing.md },
  skipText: { color: Colors.textMuted, fontSize: Typography.fontSizes.sm, fontFamily: Typography.fontFamilies.semibold },

  // Success state
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary },
  successCircle: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.xl,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 15,
  },
  successEmoji: { fontSize: 64 },
  successTitle: {
    color: '#000000', fontSize: 28,
    fontFamily: Typography.fontFamilies.bold, marginBottom: Spacing.sm,
  },
  successSub: { color: '#000000', fontSize: Typography.fontSizes.base, opacity: 0.8, textAlign: 'center', paddingHorizontal: 40 },
});
