import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeartPulse, UserCircle2, Users } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const RoleSelectionScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <HeartPulse color="#3b82f6" size={56} />
          </View>
          <Text style={styles.title}>Care Sync</Text>
          <Text style={styles.subtitle}>Who is using this device?</Text>
        </View>

        <View style={styles.roleContainer}>
          <TouchableOpacity 
            style={styles.card}
            onPress={() => navigation.navigate('FamilyLogin')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
              <Users color="#3b82f6" size={32} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Family Member</Text>
              <Text style={styles.cardDesc}>Sign in to monitor and care for your loved ones.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.card}
            onPress={() => navigation.navigate('ElderLogin')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#f0fdf4' }]}>
              <UserCircle2 color="#22c55e" size={32} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Elderly Member</Text>
              <Text style={styles.cardDesc}>Connect this device to receive care and reminders.</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 48 },
  logoContainer: {
    width: 100, height: 100, backgroundColor: '#ffffff', borderRadius: 32,
    justifyContent: 'center', alignItems: 'center', marginBottom: 24,
    shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15, shadowRadius: 24, elevation: 8, borderWidth: 1, borderColor: '#eff6ff'
  },
  title: { fontSize: 40, fontWeight: '900', color: '#0f172a', letterSpacing: -1 },
  subtitle: { fontSize: 18, color: '#64748b', fontWeight: '600', marginTop: 8 },
  roleContainer: { gap: 20 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 24, padding: 24,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08, shadowRadius: 20, elevation: 6, borderWidth: 1, borderColor: '#f1f5f9'
  },
  iconBox: {
    width: 64, height: 64, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', marginRight: 20
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  cardDesc: { fontSize: 14, color: '#64748b', fontWeight: '500', lineHeight: 20 },
});

export default RoleSelectionScreen;
