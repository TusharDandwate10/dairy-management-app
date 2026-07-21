import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import SplashScreen from '../screens/auth/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import DrawerNavigator from './DrawerNavigator';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isLoading ? (
        // Initializing loading screen
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : user === null ? (
        // Unauthenticated auth stack
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        // Authenticated drawer stack
        <Stack.Screen name="MainDrawer" component={DrawerNavigator} />
      )}
    </Stack.Navigator>
  );
}
