// ⚠️ Estes imports DEVEM vir no topo, antes de qualquer outra coisa:
import "react-native-gesture-handler";
import "react-native-reanimated";

import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";

// Telas
import ListaDeProdutos from "./telas/ListaDeProdutos";
import AdicionarProduto from "./telas/AdicionarProduto";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="ListaDeProdutos"
          screenOptions={{
            headerStyle: { backgroundColor: "#1976D2" },
            headerTintColor: "#fff",
            headerTitleStyle: { fontWeight: "bold" },
          }}
        >
          <Stack.Screen
            name="ListaDeProdutos"
            component={ListaDeProdutos}
            options={{ title: "📋 Catálogo de Produtos" }}
          />
          <Stack.Screen
            name="AdicionarProduto"
            component={AdicionarProduto}
            options={{ title: "📸 Novo Produto" }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
