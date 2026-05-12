import React, { useEffect } from "react";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import socketService from "./src/services/socketService";

export const navigationRef = createNavigationContainerRef();
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from "@expo-google-fonts/montserrat";
import { RideProvider } from "./src/context/RideContext";
import { AuthProvider } from "./src/context/AuthContext";

// Screens import
import SplashScreen from "./src/screens/SplashScreen";
import LoginScreen from "./src/screens/LoginScreen";
import OtpScreen from "./src/screens/OtpScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SearchingDriverScreen from "./src/screens/SearchingDriverScreen";
import RideOptionsScreen from "./src/screens/RideOptionsScreen";
import DriverAssignedScreen from "./src/screens/DriverAssignedScreen";
import RideOngoingScreen from "./src/screens/RideOngoingScreen";
import PaymentScreen from "./src/screens/PaymentScreen";
import RatingScreen from "./src/screens/RatingScreen";
import ProfileScreen from "./src/screens/ProfileScreen";

import { SafeAreaProvider } from "react-native-safe-area-context";

const Stack = createNativeStackNavigator();

export default function App() {
  let [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  useEffect(() => {
    socketService.connect();

    socketService.on("ride_started", (data) => {
      console.log("Ride started received:", data);
      if (navigationRef.isReady()) {
        navigationRef.navigate("OnTripDetails");
      }
    });

    return () => {
      socketService.off("ride_started");
    };
  }, []);

  if (!fontsLoaded) {
    return null; // You could optionally return a SplashScreen view here
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RideProvider>
          <NavigationContainer ref={navigationRef}>
            <Stack.Navigator
              initialRouteName="Splash"
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen name="Splash" component={SplashScreen} />
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Otp" component={OtpScreen} />
              <Stack.Screen name="Home" component={HomeScreen} />
              <Stack.Screen name="SearchingDriver" component={SearchingDriverScreen} />
              <Stack.Screen name="RideOptions" component={RideOptionsScreen} />
              <Stack.Screen name="DriverAssigned" component={DriverAssignedScreen} />
              <Stack.Screen name="OnTripDetails" component={RideOngoingScreen} />
              <Stack.Screen name="PaymentScreen" component={PaymentScreen} />
              <Stack.Screen name="DriverRatingScreen" component={RatingScreen} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </RideProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}