import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, PhoneCall, Heart, Thermometer, UserCheck, LogOut, ChevronRight, Activity } from 'lucide-react-native';

export default function ElderProfileScreen({ navigation }) {
  const [elder, setElder] = useState(null);

  useEffect(() => {
    loadElderData();
  }, []);

  const loadElderData = async () => {
    try {
      const data = await AsyncStorage.getItem('patientData');
      if (data) {
        setElder(JSON.parse(data));
      }
    } catch (err) {
      console.error('Error loading elder data:', err);
    }
  };

  const handleEmergencyCall = async () => {
    const familyPhone = elder?.familyId?.phoneNumber || '911';
    const url = `tel:${familyPhone}`;
    Linking.openURL(url).catch(err => console.error('An error occurred', err));
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('patientData');
    navigation.reset({
      index: 0,
      routes: [{ name: 'RoleSelection' }],
    });
  };

  if (!elder) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medical Profile</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <LogOut size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <User size={40} color="#fff" />
            </View>
            <Text style={styles.nameText}>{elder.name}</Text>
            <Text style={styles.codeText}>#{elder.connectionCode}</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>AGE</Text>
              <Text style={styles.statValue}>{elder.age || 'N/A'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>BLOOD</Text>
              <Text style={styles.statValue}>{elder.bloodGroup || 'N/A'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>SEX</Text>
              <Text style={styles.statValue}>{elder.sex || 'N/A'}</Text>
            </View>
          </View>
        </View>

        {/* Medical Info Section */}
        <Text style={styles.sectionTitle}>Medical Conditions</Text>
        <View style={styles.infoBox}>
          <View style={styles.infoItem}>
            <View style={[styles.iconBox, { backgroundColor: '#fee2e2' }]}>
              <Heart size={20} color="#ef4444" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Ongoing Conditions</Text>
              <Text style={styles.infoValue}>
                {elder.hasDisease ? elder.diseasesList : 'No chronic conditions reported'}
              </Text>
            </View>
          </View>
        </View>

        {/* Emergency Contact Section */}
        <Text style={styles.sectionTitle}>Emergency Contact</Text>
        <TouchableOpacity style={styles.infoBox} onPress={handleEmergencyCall}>
          <View style={styles.infoItem}>
            <View style={[styles.iconBox, { backgroundColor: '#dcfce7' }]}>
              <UserCheck size={20} color="#16a34a" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Family Member</Text>
              <Text style={styles.infoValue}>{elder.familyId?.name || 'Linked Family'}</Text>
            </View>
            <ChevronRight size={20} color="#94a3b8" />
          </View>
        </TouchableOpacity>

        {/* Big Emergency Button */}
        <TouchableOpacity style={styles.emergencyButton} onPress={handleEmergencyCall}>
          <PhoneCall size={32} color="#fff" />
          <Text style={styles.emergencyButtonText}>Call for Help</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a' },
  logoutButton: { padding: 8, backgroundColor: '#fff1f2', borderRadius: 12 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
    marginBottom: 32,
  },
  avatarContainer: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 90, height: 90, borderRadius: 32, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  nameText: { fontSize: 28, fontWeight: '900', color: '#0f172a' },
  codeText: { fontSize: 14, fontWeight: '700', color: '#64748b', marginTop: 4 },
  statsRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', paddingTop: 24, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 11, fontWeight: '800', color: '#94a3b8', letterSpacing: 1 },
  statValue: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginTop: 4 },
  divider: { width: 1, height: 30, backgroundColor: '#f1f5f9' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 16, marginTop: 8 },
  infoBox: { backgroundColor: '#fff', borderRadius: 24, padding: 20, marginBottom: 24 },
  infoItem: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  infoTextContainer: { flex: 1 },
  infoLabel: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  infoValue: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  emergencyButton: { 
    flexDirection: 'row', 
    backgroundColor: '#ef4444', 
    padding: 24, 
    borderRadius: 24, 
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
    marginTop: 10
  },
  emergencyButtonText: { color: '#fff', fontSize: 20, fontWeight: '900', marginLeft: 16 }
});
