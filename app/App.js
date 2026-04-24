import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';

import RoleSelectionScreen from './src/screens/RoleSelectionScreen';
import ElderLoginScreen from './src/screens/ElderLoginScreen';
import ElderDashboardScreen from './src/screens/ElderDashboardScreen';
import ElderProfileScreen from './src/screens/ElderProfileScreen';
import AlarmScreen from './src/screens/AlarmScreen';
import { LayoutDashboard, UserCircle } from 'lucide-react-native';

import FamilyLoginScreen from './src/screens/FamilyLoginScreen';
import FamilyRegisterScreen from './src/screens/FamilyRegisterScreen';
import FamilyDashboardScreen from './src/screens/FamilyDashboardScreen';
import ElderDetailScreen from './src/screens/ElderDetailScreen';
import AddMedicationScreen from './src/screens/AddMedicationScreen';
import AddElderScreen from './src/screens/AddElderScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ElderTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'Dashboard') {
            return <LayoutDashboard size={size} color={color} />;
          } else if (route.name === 'Profile') {
            return <UserCircle size={size} color={color} />;
          }
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          paddingBottom: 20,
          paddingTop: 10,
          height: 70,
          borderTopWidth: 1,
          borderTopColor: '#f1f5f9',
          elevation: 0,
          shadowOpacity: 0
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700'
        }
      })}
    >
      <Tab.Screen name="Dashboard" component={ElderDashboardScreen} />
      <Tab.Screen name="Profile" component={ElderProfileScreen} />
    </Tab.Navigator>
  );
};

const Navigation = () => {
  const { user, loading: authLoading } = useAuth();
  const [elderData, setElderData] = useState(null);
  const [loadingElder, setLoadingElder] = useState(true);

  useEffect(() => {
    const checkElder = async () => {
      try {
        const data = await AsyncStorage.getItem('patientData');
        if (data) {
          setElderData(JSON.parse(data));
        }
      } catch (err) {
        console.error('Failed to load elder data', err);
      } finally {
        setLoadingElder(false);
      }
    };
    checkElder();
  }, []);

  if (authLoading || loadingElder) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  // Determine initial route based on session logic
  let initialRoute = 'RoleSelection';
  if (user) {
    initialRoute = 'FamilyDashboard';
  } else if (elderData) {
    // We navigate to ElderDashboard instead of Dashboard in unified setup
    initialRoute = 'ElderDashboard';
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        {/* Onboarding */}
        <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
        
        {/* Elder Flow */}
        <Stack.Screen name="ElderLogin" component={ElderLoginScreen} />
        <Stack.Screen name="ElderDashboard" component={ElderTabs} />
        <Stack.Screen name="Alarm" component={AlarmScreen} options={{ presentation: 'fullScreenModal' }} />

        {/* Family Flow */}
        <Stack.Screen name="FamilyLogin" component={FamilyLoginScreen} />
        <Stack.Screen name="FamilyRegister" component={FamilyRegisterScreen} />
        <Stack.Screen name="FamilyDashboard" component={FamilyDashboardScreen} />
        <Stack.Screen name="ElderDetail" component={ElderDetailScreen} />
        <Stack.Screen name="AddElder" component={AddElderScreen} />
        <Stack.Screen name="AddMedication" component={AddMedicationScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <Navigation />
    </AuthProvider>
  );
}
