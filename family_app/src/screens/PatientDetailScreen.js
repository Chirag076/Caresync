import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Clock, Plus, Trash2, CheckCircle2, AlertTriangle, Battery, Wifi, Activity, Copy, Edit2 } from 'lucide-react-native';

const PatientDetailScreen = ({ route, navigation }) => {
  const { patient } = route.params;
  const { user } = useAuth();
  const [medications, setMedications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patientStatus, setPatientStatus] = useState(patient);

  const fetchData = useCallback(async () => {
    try {
      const [medsRes, logsRes, patientRes] = await Promise.all([
        api.get(`/medications/patient/${patient._id}`),
        api.get(`/medications/logs/${patient._id}`),
        api.get(`/patients/${patient._id}`)
      ]);
      setMedications(medsRes.data);
      setLogs(logsRes.data);
      setPatientStatus(patientRes.data);
    } catch (err) {
      console.error('Fetch detail error:', err);
    } finally {
      setLoading(false);
    }
  }, [patient._id]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  useEffect(() => {

    const s = io('http://10.156.253.105:5000');
    s.emit('register_family', { familyId: user._id || user.id });

    s.on('patient_status', (data) => {
      if (data.patientId === patient._id) {
        setPatientStatus(prev => ({ ...prev, isConnected: data.isOnline }));
      }
    });

    const refreshLogs = () => fetchData();
    s.on('dose_pending', refreshLogs);
    s.on('dose_taken', refreshLogs);
    s.on('dose_missed', refreshLogs);

    return () => s.disconnect();
  }, [user._id, user.id, patient._id, fetchData]);

  const deleteMedication = async (id) => {
    Alert.alert(
      'Delete Medication',
      'Are you sure you want to remove this prescription?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/medications/${id}`);
              setMedications(medications.filter(m => m._id !== id));
            } catch (err) {
              Alert.alert('Error', 'Failed to delete medication');
            }
          }
        }
      ]
    );
  };

  const formatDays = (days) => {
    if (!days || days.length === 0) return '';
    if (days.length === 7) return 'Daily';
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.map(d => dayNames[d]).join(', ');
  };

  const renderLog = ({ item }) => (
    <View style={styles.logCard}>
      <View style={[styles.logStatus, { backgroundColor: item.status === 'taken' ? '#dcfce7' : item.status === 'missed' ? '#fee2e2' : '#fef9c3' }]}>
        {(item.status === "taken") ? <CheckCircle2 size={24} color="#16a34a" /> : (item.status === "missed" ? <AlertTriangle size={24} color="#dc2626" /> : <Clock size={24} color="#ca8a04" />)}
      </View>
      <View style={styles.logInfo}>
        <Text style={styles.logMedName}>{item.medicationId?.name || 'Medication'}</Text>
        <Text style={styles.logTime}>
          {new Date(item.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {item.status === 'taken' && ` • Taken at ${new Date(item.takenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
        </Text>
      </View>
      <Text style={[styles.logStatusText, { color: item.status === 'taken' ? '#16a34a' : item.status === 'missed' ? '#dc2626' : '#ca8a04' }]}>
        {item.status.toUpperCase()}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowLeft color="#1e293b" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{patientStatus.name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Patient Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={[styles.statusBadge, { backgroundColor: patientStatus.isConnected ? '#22c55e' : '#94a3b8' }]}>
              <Text style={styles.statusBadgeText}>{patientStatus.isConnected ? 'ONLINE' : 'OFFLINE'}</Text>
            </View>
            <View style={styles.codeBadge}>
              <Copy size={12} color="#64748b" style={{ marginRight: 4 }} />
              <Text style={styles.codeText}>#{patientStatus.connectionCode}</Text>
            </View>
          </View>
        </View>

        {/* Medications Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Prescriptions</Text>
          <TouchableOpacity
            style={styles.addMedButton}
            onPress={() => navigation.navigate('AddMedication', { patientId: patient._id })}
          >
            <Plus color="#3b82f6" size={20} />
            <Text style={styles.addMedText}>Add</Text>
          </TouchableOpacity>
        </View>

        {medications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No medications scheduled.</Text>
          </View>
        ) : (
          medications.map(med => (
            <View key={med._id} style={styles.medCard}>
              <View style={styles.medIcon}>
                <Clock color="#3b82f6" size={24} />
              </View>
              <View style={styles.medInfo}>
                <Text style={styles.medName}>{med.name}</Text>
                <Text style={styles.medDetails}>{med.dosage} • {med.scheduleTime}</Text>
                <Text style={styles.medDays}>{formatDays(med.daysOfWeek)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity
                  style={{ padding: 8, marginRight: 4 }}
                  onPress={() => navigation.navigate('AddMedication', { patientId: patient._id, med })}
                >
                  <Edit2 color="#64748b" size={20} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ padding: 8 }}
                  onPress={() => deleteMedication(med._id)}
                >
                  <Trash2 color="#ef4444" size={20} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Logs Section */}
        <Text style={[styles.sectionTitle, { marginTop: 32, marginHorizontal: 24 }]}>Activity Timeline</Text>
        {loading ? (
          <ActivityIndicator color="#3b82f6" style={{ marginTop: 20 }} />
        ) : (
          <View style={styles.logsList}>
            {logs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>History will appear here.</Text>
              </View>
            ) : (
              logs.map(log => React.cloneElement(renderLog({ item: log }), { key: log._id }))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backButton: { padding: 10, backgroundColor: '#eff6ff', borderRadius: 16 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  scrollContent: { paddingBottom: 40 },
  statusCard: { margin: 24, padding: 28, backgroundColor: '#fff', borderRadius: 32, shadowColor: '#64748b', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 25, elevation: 6 },
  statusHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 50 },
  statusBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  codeBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  codeText: { fontSize: 13, fontWeight: '800', color: '#475569', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', letterSpacing: 1 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 24, marginTop: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 19, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  addMedButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#eff6ff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  addMedText: { color: '#3b82f6', fontWeight: '800', fontSize: 14, marginLeft: 4 },
  medCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 24, marginBottom: 16, padding: 20, borderRadius: 24, shadowColor: '#64748b', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 20, elevation: 4 },
  medIcon: { width: 52, height: 52, backgroundColor: '#eff6ff', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  medInfo: { flex: 1 },
  medName: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  medDetails: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },
  medDays: { fontSize: 11, color: '#3b82f6', marginTop: 2, fontWeight: '700', textTransform: 'uppercase' },
  logsList: { paddingHorizontal: 24, marginTop: 16 },
  logCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 24, marginBottom: 14, shadowColor: '#64748b', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 15, elevation: 3 },
  logStatus: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  logInfo: { flex: 1 },
  logMedName: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  logTime: { fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: '600' },
  logStatusText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  emptyBox: { alignItems: 'center', padding: 32, backgroundColor: '#fff', borderRadius: 24, marginHorizontal: 24, borderWidth: 1, borderColor: '#e2e8f0', borderStyle: 'dashed' },
  emptyText: { color: '#94a3b8', fontSize: 15, fontWeight: '700', marginTop: 8 }
});

export default PatientDetailScreen;
