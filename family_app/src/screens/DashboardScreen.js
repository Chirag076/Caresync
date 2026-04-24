import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { io } from 'socket.io-client';
import { HeartPulse, UserPlus, LogOut, ChevronRight, Activity, Copy } from 'lucide-react-native';

const DashboardScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [socket, setSocket] = useState(null);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await api.get('/patients');
      setPatients(res.data);
    } catch (err) {
      console.error('Fetch patients error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPatients();
    }, [fetchPatients])
  );

  useEffect(() => {

    const s = io('http://10.156.253.105:5000'); // Use development machine IP
    setSocket(s);

    s.on('connect', () => {
      s.emit('register_family', { familyId: user._id || user.id });
    });

    s.on('patient_linked', (data) => {
      setPatients(prev => {
        const exists = prev.find(p => p.connectionCode === data.patient.connectionCode);
        if (exists) {
          return prev.map(p => p.connectionCode === data.patient.connectionCode ? data.patient : p);
        }
        return [...prev, data.patient];
      });
    });

    s.on('patient_status', (data) => {
      setPatients(prev => prev.map(p => p._id === data.patientId ? { ...p, isConnected: data.isOnline } : p));
    });

    return () => {
      if (s) s.disconnect();
    };
  }, [user._id, user.id, fetchPatients]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPatients();
  };

  const generateCode = async () => {
    if (!newPatientName) {
      Alert.alert('Error', 'Please enter a patient name');
      return;
    }
    try {
      const res = await api.post('/patients/generate-code', { name: newPatientName });
      setPatients([...patients, res.data.patient]);
      setNewPatientName('');
      Alert.alert('Success', `Connection code generated: ${res.data.patient.connectionCode}`);
    } catch (err) {
      Alert.alert('Error', 'Failed to generate code');
    }
  };

  const renderPatient = ({ item }) => (
    <TouchableOpacity
      style={styles.patientCard}
      onPress={() => navigation.navigate('PatientDetail', { patient: item })}
    >
      <View style={styles.patientInfo}>
        <View style={[styles.avatar, { backgroundColor: item.isConnected ? '#dcfce7' : '#f1f5f9' }]}>
          <Text style={[styles.avatarText, { color: item.isConnected ? '#16a34a' : '#64748b' }]}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={styles.patientName}>{item.name}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: item.isConnected ? '#22c55e' : '#94a3b8' }]} />
            <Text style={styles.statusText}>{item.isConnected ? 'Online' : 'Offline'}</Text>
          </View>
        </View>
      </View>
      <ChevronRight color="#cbd5e1" size={20} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.logoRow}>
            <HeartPulse color="#3b82f6" size={24} />
            <Text style={styles.logoText}>CARE<Text style={{ color: '#3b82f6' }}>SYNC</Text></Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutButton}>
            <LogOut color="#64748b" size={20} />
          </TouchableOpacity>
        </View>
        <Text style={styles.welcomeText}>Welcome, {user.name}</Text>
      </View>

      <View style={styles.actionCard}>
        <Text style={styles.actionTitle}>Add New Patient</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Name (e.g. Grandma)"
            value={newPatientName}
            onChangeText={setNewPatientName}
          />
          <TouchableOpacity style={styles.addButton} onPress={generateCode}>
            <UserPlus color="#fff" size={24} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Your Patients</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={patients}
          renderItem={renderPatient}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing} onRefresh={onRefresh}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Activity color="#cbd5e1" size={48} style={{ marginBottom: 16 }} />
              <Text style={styles.emptyText}>No patients linked yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoText: { fontSize: 22, fontStyle: 'italic', fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  logoutButton: { padding: 10, backgroundColor: '#eff6ff', borderRadius: 16 },
  welcomeText: { fontSize: 26, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  actionCard: { margin: 24, padding: 24, backgroundColor: '#0f172a', borderRadius: 28, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 },
  actionTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '800', marginBottom: 16, letterSpacing: 0.5, textTransform: 'uppercase' },
  inputRow: { flexDirection: 'row' },
  input: { flex: 1, backgroundColor: '#f6f6f6ff', borderRadius: 18, paddingHorizontal: 20, color: '#f8fafc', fontSize: 16, fontWeight: '600', borderWidth: 1, borderColor: '#334155' },
  addButton: { width: 56, height: 56, backgroundColor: '#3b82f6', borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginLeft: 12, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12 },
  sectionTitle: { fontSize: 19, fontWeight: '900', color: '#0f172a', marginHorizontal: 24, marginBottom: 16, letterSpacing: -0.5 },
  listContainer: { paddingHorizontal: 24, paddingBottom: 40 },
  patientCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', padding: 20, borderRadius: 24, marginBottom: 14, borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#64748b', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  patientInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 54, height: 54, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 22, fontWeight: '900' },
  patientName: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginLeft: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginLeft: 16 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, color: '#64748b', fontWeight: '700', marginLeft: 6 },
  emptyState: { alignItems: 'center', marginTop: 60, padding: 32, backgroundColor: '#fff', borderRadius: 32, borderWidth: 1, borderColor: '#e2e8f0', borderStyle: 'dashed' },
  emptyText: { color: '#94a3b8', fontSize: 16, fontWeight: '700', marginTop: 12 },
});

export default DashboardScreen;
