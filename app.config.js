require("dotenv").config();

module.exports = {
  expo: {
    extra: {
      googleMapsApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      eas: {
        projectId: "979db577-c4ad-4fe7-b31d-13cacb93f8ea",
      },
    },
    name: "Mapinery",
    slug: "Mapinery",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },
    ios: {
      bundleIdentifier: "com.mapinery.app",
      supportsTablet: true,
      config: {
        googleMapsApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "Allow Mapinery to use your location to show nearby places.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "Allow Mapinery to use your location to show nearby places.",
      },
    },
    android: {
      package: "com.mapinery.app",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff",
      },
      edgeToEdgeEnabled: true,
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
        },
      },
      permissions: ["ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION"],
    },
    web: {
      favicon: "./assets/favicon.png",
      bundler: "metro",
      output: "single",
    },
    plugins: [
      "@react-native-google-signin/google-signin",
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Allow Mapinery to use your location to show nearby places.",
        },
      ],
    ],
  },
};
