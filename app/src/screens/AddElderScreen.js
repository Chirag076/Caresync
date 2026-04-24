import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { HeartPulse, ArrowLeft } from 'lucide-react-native';
import api from '../api';

const AddElderScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [hasDisease, setHasDisease] = useState(false);
  const [diseasesList, setDiseasesList] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerateCode = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a name for the elder.');
      return;
    }
    
    setLoading(true);
    try {
      const res = await api.post('/patients/generate-code', {
        name,
        age: age ? parseInt(age) : null,
        sex,
        bloodGroup,
        hasDisease,
        diseasesList: hasDisease ? diseasesList : ''
      });
      
      Alert.alert(
        'Success', 
        `Connection code generated: ${res.data.patient.connectionCode}\n\nUse this code on the Elder's device to connect.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to generate code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add New Elder</Text>
        <View style={{ width: 44, height: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Basic Profile</Text>
          
          <Text style={styles.label}>Elder Name *</Text>
          <TextInput style={styles.input} placeholder="e.g. Grandma Rose" value={name} onChangeText={setName} />

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>Age</Text>
              <TextInput style={styles.input} placeholder="e.g. 78" value={age} onChangeText={setAge} keyboardType="numeric" />
            </View>
            <View style={styles.half}>
              <Text style={styles.label}>Sex</Text>
              <View style={styles.toggleRowSmall}>
                <TouchableOpacity 
                  style={[styles.sexBtn, sex === 'Male' && styles.toggleBtnActive]} 
                  onPress={() => setSex('Male')}
                >
                  <Text style={[styles.toggleTextSmall, sex === 'Male' && styles.toggleTextActive]}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.sexBtn, sex === 'Female' && styles.toggleBtnActiveAlt]} 
                  onPress={() => setSex('Female')}
                >
                  <Text style={[styles.toggleTextSmall, sex === 'Female' && styles.toggleTextActive]}>Female</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          <Text style={styles.label}>Blood Group</Text>
          <TextInput style={styles.input} placeholder="e.g. O+" value={bloodGroup} onChangeText={setBloodGroup} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Medical History</Text>
          
          <Text style={styles.label}>Any existing condition or disease?</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity 
              style={[styles.toggleBtn, !hasDisease && styles.toggleBtnActive]} 
              onPress={() => setHasDisease(false)}
            >
              <Text style={[styles.toggleText, !hasDisease && styles.toggleTextActive]}>No</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.toggleBtn, hasDisease && styles.toggleBtnActiveAlt]} 
              onPress={() => setHasDisease(true)}
            >
              <Text style={[styles.toggleText, hasDisease && styles.toggleTextActive]}>Yes</Text>
            </TouchableOpacity>
          </View>

          {hasDisease && (
            <View style={styles.diseaseListContainer}>
              <Text style={styles.label}>Specify conditions</Text>
              <TextInput 
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                placeholder="e.g. Diabetes, Hypertension"
                value={diseasesList}
                onChangeText={setDiseasesList}
                multiline
              />
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleGenerateCode} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Generate Connection Link</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  header: {
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0'
  },
  backButton: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: '#f8fafc',
    justifyContent: 'center', alignItems: 'center'
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  scrollContent: { padding: 24, paddingBottom: 60 },
  card: {
    backgroundColor: '#fff', borderRadius: 24, padding: 24, marginBottom: 20,
    shadowColor: '#64748b', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08, shadowRadius: 20, elevation: 4
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '700', color: '#64748b', marginBottom: 10, textTransform: 'uppercase' },
  input: {
    backgroundColor: '#f8fafc', borderRadius: 16, padding: 18,
    fontSize: 16, color: '#0f172a', borderWidth: 1.5, borderColor: '#e2e8f0', marginBottom: 20,
    fontWeight: '600'
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  half: { width: '48%' },
  toggleRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  toggleRowSmall: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  sexBtn: {
    flex: 1, backgroundColor: '#f8fafc', paddingVertical: 14,
    borderRadius: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#e2e8f0'
  },
  toggleBtn: {
    flex: 1, backgroundColor: '#f8fafc', paddingVertical: 14,
    borderRadius: 12, alignItems: 'center', borderWidth: 1.5, borderColor: '#e2e8f0'
  },
  toggleBtnActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  toggleBtnActiveAlt: { backgroundColor: '#ef4444', borderColor: '#ef4444' },
  toggleText: { fontSize: 16, fontWeight: '700', color: '#64748b' },
  toggleTextSmall: { fontSize: 13, fontWeight: '800', color: '#64748b', textTransform: 'uppercase' },
  toggleTextActive: { color: '#fff' },
  diseaseListContainer: { marginTop: 16 },
  submitBtn: {
    backgroundColor: '#0f172a', padding: 20, borderRadius: 20,
    alignItems: 'center', marginTop: 10,
    shadowColor: '#0f172a', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25, shadowRadius: 20, elevation: 8
  },
  submitBtnText: { color: '#fff', fontSize: 18, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
});

export default AddElderScreen;
