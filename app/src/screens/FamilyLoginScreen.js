import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { HeartPulse } from 'lucide-react-native';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.success) {
      Alert.alert('Login Failed', result.msg);
    } else {
      navigation.replace('FamilyDashboard');
    }
  };

  return (
    <KeyboardAvoidingView  style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <HeartPulse color="#3b82f6" size={48} />
          </View>
          <Text style={styles.title}>Care Sync</Text>
          <Text style={styles.subtitle}>Family Portal</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="example@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
          />

          <TouchableOpacity style={[styles.button, loading ? styles.buttonDisabled : null]} onPress={handleLogin} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('FamilyRegister')}>
            <Text style={styles.linkText}>Don't have an account? <Text style={styles.linkHighlight}>Register</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  logoContainer: {
    width: 90, height: 90, backgroundColor: '#fff', borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15, shadowRadius: 20, elevation: 8, borderWidth: 1, borderColor: '#eff6ff'
  },
  title: { fontSize: 36, fontWeight: '900', color: '#0f172a', letterSpacing: -1 },
  subtitle: { fontSize: 18, color: '#3b82f6', fontWeight: '800', marginTop: 4, letterSpacing: 0.5 },
  form: { backgroundColor: '#fff', borderRadius: 32, padding: 28, shadowColor: '#64748b', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.1, shadowRadius: 30, elevation: 6 },
  label: { fontSize: 13, fontWeight: '800', color: '#475569', marginBottom: 10, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#f8fafc', borderRadius: 18, padding: 18, fontSize: 16, color: '#0f172a', borderWidth: 1.5, borderColor: '#e2e8f0', fontWeight: '600' },
  button: { backgroundColor: '#3b82f6', borderRadius: 20, padding: 20, alignItems: 'center', marginTop: 40, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 6 },
  buttonDisabled: { backgroundColor: '#94a3b8', shadowOpacity: 0 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 },
  linkButton: { marginTop: 32, alignItems: 'center' },
  linkText: { fontSize: 15, color: '#64748b', fontWeight: '600' },
  linkHighlight: { color: '#3b82f6', fontWeight: '800' },
});

export default LoginScreen;
