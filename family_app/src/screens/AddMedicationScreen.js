import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import api from '../api';
import { ArrowLeft, Clock, Save, Pill } from 'lucide-react-native';

const AddMedicationScreen = ({ route, navigation }) => {
  const { patientId, med } = route.params;
  const [name, setName] = useState(med ? med.name : '');
  const [dosage, setDosage] = useState(med ? med.dosage : '');
  const [scheduleTime, setScheduleTime] = useState(med ? med.scheduleTime : '');
  const [daysOfWeek, setDaysOfWeek] = useState(med?.daysOfWeek?.length > 0 ? med.daysOfWeek : [0, 1, 2, 3, 4, 5, 6]);
  const [loading, setLoading] = useState(false);

  const days = [
    { label: 'S', value: 0 },
    { label: 'M', value: 1 },
    { label: 'T', value: 2 },
    { label: 'W', value: 3 },
    { label: 'T', value: 4 },
    { label: 'F', value: 5 },
    { label: 'S', value: 6 },
  ];

  const toggleDay = (value) => {
    if (daysOfWeek.includes(value)) {
      if (daysOfWeek.length === 1) {
        Alert.alert('Selection Required', 'At least one day must be selected.');
        return;
      }
      setDaysOfWeek(daysOfWeek.filter(d => d !== value));
    } else {
      setDaysOfWeek([...daysOfWeek, value].sort());
    }
  };

  const handleTimeChange = (text) => {
    // Remove all non-numeric characters
    const cleaned = text.replace(/[^0-9]/g, '');
    let formatted = cleaned;
    
    if (cleaned.length > 2) {
      formatted = `${cleaned.slice(0, 2)}:${cleaned.slice(2, 4)}`;
    }
    
    // Validate hours/minutes broadly as user types
    if (formatted.length >= 2 && parseInt(formatted.slice(0, 2)) > 23) {
      formatted = `23${formatted.slice(2)}`;
    }
    if (formatted.length === 5 && parseInt(formatted.slice(3, 5)) > 59) {
      formatted = `${formatted.slice(0, 3)}59`;
    }
    
    setScheduleTime(formatted);
  };

  const handleSave = async () => {
    if (!name || !dosage || !scheduleTime) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Basic time format validation (HH:mm)
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(scheduleTime)) {
      Alert.alert('Invalid Time', 'Please use HH:mm format (e.g. 08:30 or 20:00)');
      return;
    }

    setLoading(true);
    try {
      if (med) {
        await api.put(`/medications/${med._id}`, {
          name,
          dosage,
          scheduleTime,
          daysOfWeek
        });
        Alert.alert('Success', 'Prescription updated successfully');
      } else {
        await api.post('/medications', {
          patientId,
          name,
          dosage,
          scheduleTime,
          daysOfWeek
        });
        Alert.alert('Success', 'Prescription added successfully');
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to save medication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowLeft color="#1e293b" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{med ? 'Edit Prescription' : 'New Prescription'}</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.saveButton}>
          <Save color="#3b82f6" size={24} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.iconContainer}>
            <Pill color="#3b82f6" size={48} />
          </View>
          
          <View style={styles.formCard}>
            <Text style={styles.label}>Medication Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Aspirin"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Dosage</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 500mg, 1 tablet"
              value={dosage}
              onChangeText={setDosage}
            />

            <Text style={styles.label}>Reminder Time (24h Format)</Text>
            <View style={styles.timeInputContainer}>
              <Clock color="#64748b" size={20} style={{ marginLeft: 16 }} />
              <TextInput
                style={styles.timeInput}
                placeholder="08:00"
                value={scheduleTime}
                onChangeText={handleTimeChange}
                keyboardType="numeric"
                maxLength={5}
              />
            </View>
            <Text style={styles.helperText}>Use format HH:mm (e.g. 14:30 for 2:30 PM)</Text>

            <Text style={styles.label}>Scheduled Days</Text>
            <View style={styles.daysContainer}>
              {days.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  style={[
                    styles.dayCircle,
                    daysOfWeek.includes(day.value) ? styles.dayCircleActive : null
                  ]}
                  onPress={() => toggleDay(day.value)}
                >
                  <Text 
                    style={[
                      styles.dayText,
                      daysOfWeek.includes(day.value) ? styles.dayTextActive : null
                    ]}
                  >
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity 
              style={[styles.submitButton, loading ? styles.buttonDisabled : null]} 
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>{loading ? 'Saving...' : (med ? 'Update Prescription' : 'Add Prescription')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  backButton: { padding: 10, backgroundColor: '#eff6ff', borderRadius: 16 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  saveButton: { padding: 10, backgroundColor: '#eff6ff', borderRadius: 16 },
  scrollContent: { padding: 24, alignItems: 'center', paddingBottom: 60 },
  iconContainer: { width: 110, height: 110, backgroundColor: '#fff', borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 32, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.15, shadowRadius: 25, elevation: 8, borderWidth: 1, borderColor: '#eff6ff' },
  formCard: { width: '100%', backgroundColor: '#fff', borderRadius: 32, padding: 28, shadowColor: '#64748b', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.1, shadowRadius: 30, elevation: 5 },
  label: { fontSize: 13, fontWeight: '800', color: '#475569', marginBottom: 8, marginTop: 20, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#f8fafc', borderRadius: 20, padding: 18, fontSize: 16, color: '#0f172a', borderWidth: 1.5, borderColor: '#e2e8f0', fontWeight: '600' },
  timeInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 20, borderWidth: 1.5, borderColor: '#e2e8f0', marginTop: 4, overflow: 'hidden' },
  timeInput: { flex: 1, padding: 18, fontSize: 22, fontWeight: '900', color: '#0f172a', letterSpacing: 2 },
  helperText: { fontSize: 12, color: '#94a3b8', marginTop: 10, marginLeft: 4, fontWeight: '600' },
  submitButton: { backgroundColor: '#3b82f6', borderRadius: 20, padding: 20, alignItems: 'center', marginTop: 40, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 6 },
  buttonDisabled: { backgroundColor: '#94a3b8', shadowOpacity: 0 },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  daysContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  dayCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  dayCircleActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  dayText: { fontSize: 14, fontWeight: '700', color: '#64748b' },
  dayTextActive: { color: '#fff' }
});

export default AddMedicationScreen;
