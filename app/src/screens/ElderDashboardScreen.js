import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking, ActivityIndicator, Modal, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, API_URL } from '../api';
import axios from 'axios';
import { io } from 'socket.io-client';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PhoneCall, ShieldCheck, Activity, Clock, LogOut } from 'lucide-react-native';

export default function DashboardScreen({ navigation }) {
  const [elder, setElder] = useState(null);
  const [medications, setMedications] = useState([]);
  const [reports, setReports] = useState([]);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const handleDisconnect = async () => {
    try {
      if (socket) {
        socket.emit('logout_patient');
        socket.disconnect();
      }
      await AsyncStorage.removeItem('patientData');
      navigation.reset({
        index: 0,
        routes: [{ name: 'RoleSelection' }],
      });
    } catch (err) {
      console.error('Error disconnecting:', err);
    }
  };

  useEffect(() => {
    let s;
    const initSocket = async () => {
      const data = await AsyncStorage.getItem('patientData');
      if (!data) return;
      const p = JSON.parse(data);

      s = io(BASE_URL);
      setSocket(s);

      s.on('connect', () => {
        setIsConnected(true);
        console.log('Socket Connected');
        s.emit('register_patient', { connectionCode: p.connectionCode });
      });

      s.on('disconnect', () => {
        setIsConnected(false);
        console.log('Socket Disconnected');
      });

      s.on('medication_alert', (payload) => {
        console.log('Medication Alert Received:', payload);
        navigation.navigate('Alarm', {
          medication: payload.medication,
          doseLogId: payload.doseLogId,
          patientCode: p.connectionCode
        });
      });

      s.on('medication_created', () => {
        fetchSchedule(p.connectionCode);
      });
    };

    initSocket();

    return () => {
      if (s) {
        s.disconnect();
      }
    };
  }, []);

  const loadData = async () => {
    const data = await AsyncStorage.getItem('patientData');
    if (!data) {
      navigation.replace('ElderLogin');
      return;
    }
    const p = JSON.parse(data);
    setElder(p);
    fetchSchedule(p.connectionCode);
  };

  const fetchSchedule = async (code) => {
    try {
      setLoadingSchedule(true);
      const [medsRes, elderRes] = await Promise.all([
        axios.get(`${API_URL}/medications/app/${code}`),
        axios.get(`${API_URL}/patients/app/${code}`)
      ]);
      const sortedMeds = medsRes.data.sort((a, b) => a.scheduleTime.localeCompare(b.scheduleTime));
      setMedications(sortedMeds);
      setReports(elderRes.data.reports || []);
    } catch (err) {
      console.log('Error fetching data:', err);
    } finally {
      setLoadingSchedule(false);
    }
  };

  const handleEmergencyCall = async () => {
    const familyPhone = elder?.familyId?.phoneNumber || '911';
    const url = `tel:${familyPhone}`;
    Linking.openURL(url).catch(err => console.error('An error occurred', err));
  };

  if (!elder) return <View style={styles.container}><ActivityIndicator color="#2563EB" size="large" /></View>;

  const nextMed = medications.find(m => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return m.scheduleTime > timeStr;
  }) || medications[0];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.patientName}>{elder?.name || 'Loading...'}</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.statusDot, isConnected ? styles.bgGreen : styles.bgRed]} />
          <TouchableOpacity
            onPress={handleDisconnect}
            style={styles.logoutButton}
          >
            <LogOut size={20} color="#64748b" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {nextMed && (
          <View style={styles.nextDoseCard}>
            <View style={styles.nextDoseLabel}>
              <Clock color="white" size={20} />
              <Text style={styles.nextDoseLabelText}>NEXT DOSE</Text>
            </View>
            <Text style={styles.nextMedTime}>{nextMed.scheduleTime}</Text>
            <Text style={styles.nextMedName}>{nextMed.name}</Text>
            <Text style={styles.nextMedDosage}>{nextMed.dosage}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Full Schedule</Text>

        {medications.length === 0 ? (
          <View style={styles.emptyCard}>
            <ShieldCheck color="#9CA3AF" size={64} />
            <Text style={styles.emptyText}>You have no medications scheduled for today.</Text>
          </View>
        ) : (
          medications.map(med => (
            <View key={med._id} style={[styles.medCard, med === nextMed && styles.highlightCard]}>
              <View style={styles.medIconBox}>
                <Activity color="#2563EB" size={32} />
              </View>
              <View style={styles.medInfo}>
                <Text style={styles.medTime}>{med.scheduleTime}</Text>
                <Text style={styles.medName}>{med.name}</Text>
                <Text style={styles.medDosage}>{med.dosage}</Text>
              </View>
            </View>
          ))
        )}

        <Text style={[styles.sectionTitle, { marginTop: 10 }]}>My Reports</Text>
        {reports.length === 0 ? (
          <View style={[styles.emptyCard, { padding: 40, marginBottom: 20 }]}>
            <Text style={styles.emptyText}>No reports or prescriptions shared yet.</Text>
          </View>
        ) : (
          reports.map((rep, idx) => (
            <TouchableOpacity 
              key={idx} 
              style={styles.reportItemCard}
              onPress={() => setSelectedReport(rep)}
            >
              <View style={styles.reportIconCircle}>
                {rep.fileUrl ? (
                  <Image 
                    source={{ uri: `${BASE_URL}${rep.fileUrl}` }} 
                    style={{ width: '100%', height: '100%', borderRadius: 18 }} 
                  />
                ) : (
                  <ShieldCheck color="#3b82f6" size={28} />
                )}
              </View>
              <View style={styles.reportDetails}>
                <Text style={styles.reportTitle}>{rep.title}</Text>
                <Text style={styles.reportDate}>Added {new Date(rep.uploadedAt).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Report Viewing Modal */}
        <Modal
          visible={!!selectedReport}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setSelectedReport(null)}
        >
          <View style={styles.modalBg}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedReport?.title}</Text>
                <TouchableOpacity onPress={() => setSelectedReport(null)}>
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>
              {selectedReport?.fileUrl && (
                <Image 
                  source={{ uri: `${BASE_URL}${selectedReport.fileUrl}` }} 
                  style={styles.fullReportImage} 
                  resizeMode="contain"
                />
              )}
              <Text style={styles.modalDate}>Shared with you on {new Date(selectedReport?.uploadedAt).toLocaleDateString()}</Text>
            </View>
          </View>
        </Modal>
      </ScrollView>

      {/* BIG Emergency Contact Button */}
      <TouchableOpacity style={styles.emergencyButton} onPress={handleEmergencyCall}>
        <PhoneCall color="white" size={48} />
        <View style={styles.emergencyTextContainer}>
          <Text style={styles.emergencyText}>CALL FAMILY</Text>
          <Text style={styles.emergencySubtext}>FOR HELP</Text>
        </View>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 28,
    paddingVertical: 24,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoutButton: {
    padding: 14,
    backgroundColor: '#f1f5f9',
    borderRadius: 18,
  },
  statusRow: { marginBottom: 12 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  bgGreen: { backgroundColor: '#10B981' },
  bgRed: { backgroundColor: '#EF4444' },
  statusText: { fontSize: 14, fontWeight: 'bold', color: '#64748B' },
  welcomeText: { fontSize: 20, fontWeight: '800', color: '#64748b', letterSpacing: 0.5 },
  patientName: { fontSize: 38, fontWeight: '900', color: '#0f172a', letterSpacing: -1, marginTop: 4 },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 20 },

  // Next Dose Card
  nextDoseCard: { backgroundColor: '#3b82f6', padding: 32, borderRadius: 36, marginBottom: 32, elevation: 12, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.35, shadowRadius: 30 },
  nextDoseLabel: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  nextDoseLabelText: { color: 'rgba(255,255,255,0.9)', fontSize: 15, fontWeight: '900', marginLeft: 8, letterSpacing: 1.5 },
  nextMedTime: { fontSize: 48, fontWeight: '900', color: 'white', letterSpacing: -1 },
  nextMedName: { fontSize: 32, fontWeight: '800', color: 'white', marginBottom: 6, marginTop: 8 },
  nextMedDosage: { fontSize: 20, color: 'rgba(255,255,255,0.85)', fontWeight: '700' },

  sectionTitle: { fontSize: 24, fontWeight: '900', color: '#0f172a', marginBottom: 20, paddingLeft: 4, letterSpacing: -0.5 },
  medCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 24, borderRadius: 28, marginBottom: 25, shadowColor: '#64748b', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 20, elevation: 4 },
  highlightCard: { borderColor: '#bfdbfe', borderWidth: 2, backgroundColor: '#eff6ff' },
  medIconBox: { width: 68, height: 68, backgroundColor: '#f1f5f9', borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 20 },
  medInfo: { flex: 1, justifyContent: 'center' },
  medTime: { fontSize: 22, fontWeight: '900', color: '#3b82f6' },
  medName: { fontSize: 26, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  medDosage: { fontSize: 18, color: '#64748b', fontWeight: '700', marginTop: 4 },

  emptyCard: { backgroundColor: 'white', padding: 60, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: '#cbd5e1' },
  emptyText: { fontSize: 20, color: '#94a3b8', textAlign: 'center', marginTop: 16, fontWeight: '700' },

  reportItemCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 20, borderRadius: 24, marginBottom: 15, shadowColor: '#64748b', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.06, shadowRadius: 15, elevation: 3 },
  reportIconCircle: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  reportDetails: { flex: 1, justifyContent: 'center' },
  reportTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 4 },
  reportDate: { fontSize: 14, color: '#64748b', fontWeight: '600' },

  emergencyButton: { backgroundColor: '#ef4444', marginHorizontal: 28, marginBottom: 40, marginTop: 10, padding: 32, borderRadius: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 12, shadowColor: '#ef4444', shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.4, shadowRadius: 24 },
  emergencyTextContainer: { marginLeft: 24 },
  emergencyText: { color: 'white', fontSize: 32, fontWeight: '900', lineHeight: 32, letterSpacing: -0.5 },
  emergencySubtext: { color: 'rgba(255,255,255,0.9)', fontSize: 18, fontWeight: '800', marginTop: 4, letterSpacing: 1 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', width: '100%', borderRadius: 32, padding: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
  closeText: { fontSize: 24, color: '#64748b', fontWeight: 'bold' },
  fullReportImage: { width: '100%', height: 400, borderRadius: 20 },
  modalDate: { fontSize: 14, color: '#64748b', fontWeight: '600', marginTop: 20, textAlign: 'center' }
});
