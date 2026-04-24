import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAudioPlayer, AudioModule } from 'expo-audio';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing } from 'lucide-react-native';
import { API_URL } from '../api';

export default function AlarmScreen({ route, navigation }) {
  const { medication, doseLogId, patientCode } = route.params;

  const player = useAudioPlayer('https://cdn.freecodecamp.org/testable-projects-fcc/audio/BeepSound.wav');

  useEffect(() => {
    // Basic auto-play configuration
    if (player) {
      player.loop = true;
      player.play();
    }

    return () => {
      try {
        if (player && player.playing) {
          player.pause();
        }
      } catch (e) {
        console.log('Cleanup pause error:', e);
      }
    };
  }, [player]);

  const stopAlarm = () => {
    try {
      if (player && player.playing) {
        player.pause();
      }
    } catch (e) {
      console.log('Stop alarm error:', e);
    }
  };

  const handleTakeMedication = async () => {
    try {
      stopAlarm();

      await axios.post(`${API_URL}/medications/take-dose`, {
        connectionCode: patientCode,
        doseLogId
      });

      navigation.goBack();
    } catch (err) {
      console.log('Error taking med:', err);
      // Fallback close the screen anyway to stop the ringing
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <BellRing color="#EF4444" size={80} style={styles.icon} />

        <Text style={styles.alertTitle}>Time for Medication!</Text>

        <View style={styles.card}>
          <Text style={styles.medTime}>{medication.scheduleTime}</Text>
          <Text style={styles.medName}>{medication.name}</Text>
          <Text style={styles.medDosage}>{medication.dosage}</Text>
        </View>

        <TouchableOpacity style={styles.takeButton} onPress={handleTakeMedication}>
          <Text style={styles.takeButtonText}>I HAVE TAKEN IT</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.missButton} onPress={() => {
          stopAlarm();
          navigation.goBack();
        }}>
          <Text style={styles.missButtonText}>Dismiss (Skip for now)</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff1f2',
  },
  content: {
    flex: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginBottom: 24,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  alertTitle: {
    fontSize: 42,
    fontWeight: '900',
    color: '#be123c',
    textAlign: 'center',
    marginBottom: 40,
    letterSpacing: -1,
  },
  card: {
    backgroundColor: '#fff',
    padding: 36,
    borderRadius: 36,
    width: '100%',
    alignItems: 'center',
    marginBottom: 48,
    shadowColor: '#9f1239',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 12,
  },
  medTime: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fb7185',
    marginBottom: 16,
    letterSpacing: 1,
  },
  medName: {
    fontSize: 48,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: -1,
  },
  medDosage: {
    fontSize: 28,
    color: '#475569',
    textAlign: 'center',
    fontWeight: '800',
  },
  takeButton: {
    backgroundColor: '#10b981',
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: 36,
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  },
  takeButtonText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1,
  },
  missButton: {
    padding: 20,
    backgroundColor: '#ffe4e6',
    borderRadius: 24,
    width: '100%',
    alignItems: 'center',
  },
  missButtonText: {
    color: '#e11d48',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  }
});
