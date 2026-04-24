import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_URL } from '../api';

export default function LoginScreen({ navigation }) {
  const [connectionCode, setConnectionCode] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    if (!connectionCode || connectionCode.length < 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit connection code.');
      return;
    }

    setLoading(true);
    try {
      // NOTE: Replace with your actual local IP address when testing on a physical device
      // e.g., http://192.168.1.5:5000/api/patients/link-device
      const response = await axios.post(`${API_URL}/patients/link-device`, {
        connectionCode,
        name
      });

      const { patient } = response.data;
      await AsyncStorage.setItem('patientData', JSON.stringify(patient));
      navigation.replace('ElderDashboard');
    } catch (err) {
      console.error(err);
      Alert.alert('Connection Failed', err.response?.data?.msg || 'Invalid code or server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>Care Sync</Text>
        <Text style={styles.subtitle}>Welcome! Let's connect you with your family.</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Connection Code</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter 6-digit code"
            value={connectionCode}
            onChangeText={setConnectionCode}
            keyboardType="number-pad"
            maxLength={6}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Your Name (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Grandpa Joe"
            value={name}
            onChangeText={setName}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, (!connectionCode || loading) && styles.buttonDisabled]}
          onPress={handleConnect}
          disabled={!connectionCode || loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Connect Device</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f5fa',
  },
  inner: {
    flex: 1,
    padding: 28,
    justifyContent: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 18,
    color: '#3b82f6',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 48,
    letterSpacing: 0.5,
  },
  inputContainer: {
    marginBottom: 24,
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 24,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  label: {
    fontSize: 16,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 16,
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  button: {
    backgroundColor: '#3b82f6',
    padding: 24,
    borderRadius: 24,
    alignItems: 'center',
    marginTop: 32,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
    shadowOpacity: 0,
  },
  buttonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  }
});
