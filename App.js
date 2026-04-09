import { useState, useEffect } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  List,
  PaperProvider,
  Switch,
  Text,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as SQLite from "expo-sqlite";

import myColors from "./assets/colors.json";
import myColorsDark from "./assets/colorsDark.json";

const db = SQLite.openDatabaseSync("locations.db");

export default function App() {
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locations, setLocations] = useState([]);

  const [theme, setTheme] = useState({
    ...DefaultTheme,
    colors: myColors.colors,
  });

  function createTable() {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS locations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        latitude REAL,
        longitude REAL
      );
    `);
  }


  async function loadDarkMode() {
    try {
      const savedMode = await AsyncStorage.getItem("darkMode");

      if (savedMode !== null) {
        setIsSwitchOn(JSON.parse(savedMode));
      }
    } catch (error) {
      console.log(error);
    }
  }


  async function onToggleSwitch() {
    try {
      const newValue = !isSwitchOn;

      setIsSwitchOn(newValue);

      await AsyncStorage.setItem(
        "darkMode",
        JSON.stringify(newValue)
      );
    } catch (error) {
      console.log(error);
    }
  }


  async function getLocation() {
    setIsLoading(true);

    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        alert("Permissão negada!");
        setIsLoading(false);
        return;
      }

      const location =
        await Location.getCurrentPositionAsync({});

      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      saveLocation(coords);
    } catch (error) {
      console.log(error);
    }

    setIsLoading(false);
  }


  function saveLocation(coords) {
    db.runSync(
      `INSERT INTO locations (latitude, longitude)
       VALUES (?, ?)`,
      [coords.latitude, coords.longitude]
    );

    loadLocations();
  }


  function loadLocations() {
    setIsLoading(true);

    const result =
      db.getAllSync("SELECT * FROM locations");

    setLocations(result);

    setIsLoading(false);
  }


  useEffect(() => {
    createTable();
    loadDarkMode();
    loadLocations();
  }, []);

  useEffect(() => {
    if (isSwitchOn) {
      setTheme({
        ...DefaultTheme,
        colors: myColorsDark.colors,
      });
    } else {
      setTheme({
        ...DefaultTheme,
        colors: myColors.colors,
      });
    }
  }, [isSwitchOn]);

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.Content title="My Location BASE" />
      </Appbar.Header>

      <View style={{ backgroundColor: theme.colors.background }}>
        <View style={styles.containerDarkMode}>
          <Text>Dark Mode</Text>

          <Switch
            value={isSwitchOn}
            onValueChange={onToggleSwitch}
          />
        </View>

        <Button
          style={styles.containerButton}
          icon="map"
          mode="contained"
          loading={isLoading}
          onPress={getLocation}
        >
          Capturar localização
        </Button>

        <FlatList
          style={styles.containerList}
          data={locations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <List.Item
              title={`Localização ${item.id}`}
              description={`Latitude: ${item.latitude} | Longitude: ${item.longitude}`}
            />
          )}
        />
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  containerDarkMode: {
    margin: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  containerButton: {
    margin: 10,
  },

  containerList: {
    margin: 10,
    height: "100%",
  },
});