import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform, Image, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import api, { BASE_URL } from '../api';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Clock, Plus, Trash2, CheckCircle2, AlertTriangle, Copy, Edit2, FileText, Upload } from 'lucide-react-native';

const ElderDetailScreen = ({ route, navigation }) => {
  const { patient } = route.params;
  const { user } = useAuth();
  const [medications, setMedications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [elderStatus, setElderStatus] = useState(patient);
  const [selectedReport, setSelectedReport] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [medsRes, logsRes, elderRes] = await Promise.all([
        api.get(`/medications/patient/${patient._id}`),
        api.get(`/medications/logs/${patient._id}`),
        api.get(`/patients/${patient._id}`)
      ]);
      setMedications(medsRes.data);
      setLogs(logsRes.data);
      setElderStatus(elderRes.data);
      setReports(elderRes.data.reports || []);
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
    const s = io(BASE_URL);
    s.emit('register_family', { familyId: user._id || user.id });

    s.on('patient_status', (data) => {
      if (data.patientId === patient._id) {
        setElderStatus(prev => ({ ...prev, isConnected: data.isOnline }));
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

  const uploadReport = async () => {
    // Request permission first
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Sorry, we need camera roll permissions to make this work!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setUploading(true);
      const fileUri = result.assets[0].uri;
      const filename = fileUri.split('/').pop() || 'report.jpg';
      const type = 'image/jpeg';
      
      const formData = new FormData();
      formData.append('reportFile', {
        uri: Platform.OS === 'ios' ? fileUri.replace('file://', '') : fileUri,
        name: filename,
        type,
      });
      formData.append('title', `Report - ${new Date().toLocaleDateString()}`);
      formData.append('description', 'Uploaded via App');

      try {
        const response = await api.post(`/patients/${patient._id}/reports`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        if (response.data.report) {
          setReports(prev => [...prev, response.data.report]);
          Alert.alert('Success', 'Report uploaded successfully');
        } else {
          Alert.alert('Error', response.data.msg || 'Upload failed');
        }
      } catch (error) {
        console.error('Upload error:', error.response?.data || error.message);
        Alert.alert('Error', error.response?.data?.msg || 'Something went wrong during upload');
      } finally {
        setUploading(false);
      }
    }
  };

  const deleteReport = async (reportId) => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to remove this medical report? This will also delete the file from the server.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/patients/${patient._id}/reports/${reportId}`);
              setReports(reports.filter(r => r._id !== reportId));
              setSelectedReport(null);
              Alert.alert('Deleted', 'Report significantly removed.');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete report.');
            }
          }
        }
      ]
    );
  };

  const deleteElder = async () => {
    Alert.alert(
      'Permanent Deletion',
      `Are you sure you want to delete ${elderStatus.name}'s profile? This will permanently remove all medical data, prescriptions, and history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await api.delete(`/patients/${patient._id}`);
              Alert.alert('Deleted', 'Elder profile and all data removed.');
              navigation.replace('FamilyDashboard');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete profile.');
            } finally {
              setDeleting(false);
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
        <Text style={styles.headerTitle}>{elderStatus.name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Elder Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={[styles.statusBadge, { backgroundColor: elderStatus.isConnected ? '#22c55e' : '#94a3b8' }]}>
              <Text style={styles.statusBadgeText}>{elderStatus.isConnected ? 'ONLINE' : 'OFFLINE'}</Text>
            </View>
            <View style={styles.codeBadge}>
              <Copy size={12} color="#64748b" style={{ marginRight: 4 }} />
              <Text style={styles.codeText}>#{elderStatus.connectionCode}</Text>
            </View>
          </View>
          
          {/* Medical Profile Section inline */}
          <View style={styles.medicalProfile}>
            <View style={styles.medProfileRow}>
              <Text style={styles.medProfileLabel}>Age: <Text style={styles.medProfileValue}>{elderStatus.age || 'N/A'}</Text></Text>
              <Text style={styles.medProfileLabel}>Sex: <Text style={styles.medProfileValue}>{elderStatus.sex || 'N/A'}</Text></Text>
            </View>
            <View style={styles.medProfileRow}>
              <Text style={styles.medProfileLabel}>Blood Group: <Text style={styles.medProfileValue}>{elderStatus.bloodGroup || 'N/A'}</Text></Text>
            </View>
            {elderStatus.hasDisease && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.medProfileLabel}>Conditions:</Text>
                <Text style={styles.medProfileValue}>{elderStatus.diseasesList}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Reports & Prescriptions Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Reports & Data</Text>
          <TouchableOpacity style={styles.addMedButton} onPress={uploadReport} disabled={uploading}>
            {uploading ? <ActivityIndicator size="small" color="#3b82f6" /> : <Upload color="#3b82f6" size={20} />}
            <Text style={styles.addMedText}>Upload</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }}>
          {reports.length === 0 ? (
            <View style={[styles.emptyBox, { width: 250 }]}>
              <Text style={styles.emptyText}>No reports uploaded.</Text>
            </View>
          ) : (
            reports.map((rep, idx) => (
              <TouchableOpacity 
                key={idx} 
                style={styles.reportCard}
                onPress={() => setSelectedReport(rep)}
              >
                <View style={styles.reportIcon}>
                  {rep.fileUrl ? (
                    <Image 
                      source={{ uri: `${BASE_URL}${rep.fileUrl}` }} 
                      style={{ width: '100%', height: '100%', borderRadius: 16 }} 
                      resizeMode="cover"
                    />
                  ) : (
                    <FileText color="#fff" size={24} />
                  )}
                </View>
                <Text style={styles.reportTitle} numberOfLines={1}>{rep.title}</Text>
                <Text style={styles.reportDate}>{new Date(rep.uploadedAt).toLocaleDateString()}</Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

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
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <TouchableOpacity onPress={() => deleteReport(selectedReport._id)}>
                    <Trash2 color="#ef4444" size={24} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setSelectedReport(null)}>
                    <Plus color="#0f172a" size={24} style={{ transform: [{ rotate: '45deg' }] }} />
                  </TouchableOpacity>
                </View>
              </View>
              {selectedReport?.fileUrl && (
                <Image 
                  source={{ uri: `${BASE_URL}${selectedReport.fileUrl}` }} 
                  style={styles.fullReportImage} 
                  resizeMode="contain"
                />
              )}
              <Text style={styles.modalDate}>Uploaded on {new Date(selectedReport?.uploadedAt).toLocaleDateString()}</Text>
            </View>
          </View>
        </Modal>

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
                <TouchableOpacity style={{ padding: 8 }} onPress={() => deleteMedication(med._id)}>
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

        {/* Danger Zone */}
        <View style={styles.dangerZone}>
          <Text style={styles.dangerTitle}>Danger Zone</Text>
          <Text style={styles.dangerDesc}>Permanently remove this elder and all associated data from the system.</Text>
          <TouchableOpacity 
            style={styles.deleteProfileBtn} 
            onPress={deleteElder}
            disabled={deleting}
          >
            {deleting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.deleteProfileText}>Delete Elder Profile</Text>}
          </TouchableOpacity>
        </View>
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
  medicalProfile: { marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  medProfileRow: { flexDirection: 'row', gap: 20, marginBottom: 8 },
  medProfileLabel: { fontSize: 14, color: '#64748b', fontWeight: '600' },
  medProfileValue: { color: '#0f172a', fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 24, marginTop: 16, marginBottom: 16 },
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
  emptyText: { color: '#94a3b8', fontSize: 15, fontWeight: '700', marginTop: 8 },
  reportCard: { width: 140, backgroundColor: '#0f172a', padding: 16, borderRadius: 20, marginRight: 12, alignItems: 'center' },
  reportIcon: { width: 50, height: 50, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  reportTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  reportDate: { color: '#94a3b8', fontSize: 11, fontWeight: '600' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', width: '100%', borderRadius: 32, padding: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a' },
  fullReportImage: { width: '100%', height: 400, borderRadius: 20 },
  modalDate: { fontSize: 14, color: '#64748b', fontWeight: '600', marginTop: 15, textAlign: 'center' },
  dangerZone: { margin: 24, padding: 24, backgroundColor: '#fff', borderRadius: 32, borderTopWidth: 4, borderTopColor: '#ef4444', shadowColor: '#64748b', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  dangerTitle: { fontSize: 18, fontWeight: '900', color: '#ef4444', marginBottom: 8 },
  dangerDesc: { fontSize: 14, color: '#64748b', fontWeight: '600', marginBottom: 20 },
  deleteProfileBtn: { backgroundColor: '#ef4444', padding: 18, borderRadius: 16, alignItems: 'center' },
  deleteProfileText: { color: '#fff', fontSize: 15, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 }
});

export default ElderDetailScreen;
