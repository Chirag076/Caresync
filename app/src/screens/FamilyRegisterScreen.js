import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { HeartPulse } from 'lucide-react-native';

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phoneNumber: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const handleRegister = async () => {
    if (!formData.name || !formData.email || !formData.password || !formData.phoneNumber) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    const result = await register(formData.name, formData.email, formData.password, formData.phoneNumber);
    setLoading(false);
    if (!result.success) {
      Alert.alert('Registration Failed', result.msg);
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
          <Text style={styles.subtitle}>Join Our Community</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="John Doe"
            value={formData.name}
            onChangeText={(v) => setFormData({ ...formData, name: v })}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="example@email.com"
            value={formData.email}
            onChangeText={(v) => setFormData({ ...formData, email: v })}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="+1 234 567 890"
            value={formData.phoneNumber}
            onChangeText={(v) => setFormData({ ...formData, phoneNumber: v })}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            value={formData.password}
            onChangeText={(v) => setFormData({ ...formData, password: v })}
            secureTextEntry={true}
          />

          <TouchableOpacity style={[styles.button, loading ? styles.buttonDisabled : null]} onPress={handleRegister} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Creating Account...' : 'Register'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('FamilyLogin')}>
            <Text style={styles.linkText}>Already have an account? <Text style={styles.linkHighlight}>Login</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fa' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingVertical: 40 },
  header: { alignItems: 'center', marginBottom: 32 },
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

export default RegisterScreen;
