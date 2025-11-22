import React, { useState, useRef } from "react";
import {
  View,
  Button,
  TextInput,
  Image,
  Text,
  Alert,
  StyleSheet,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ref as refDB, push } from "firebase/database";
import { ref as refStorage, uploadBytes, getDownloadURL } from "firebase/storage";
import { database, storage } from "./firebaseConfig";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

export default function AdicionarProduto({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState(null);
  const [nomeProduto, setNomeProduto] = useState("");
  const cameraRef = useRef(null);
  const [zoom, setZoom] = useState(0);

  // ⚙️ Verifica permissões
  if (!permission) return <Text>Verificando permissões...</Text>;
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text>Permissão para usar a câmera não concedida.</Text>
        <Button title="Permitir" onPress={requestPermission} />
      </View>
    );
  }

  // 📸 Tirar foto
  async function tirarFoto() {
    if (cameraRef.current) {
      const foto = await cameraRef.current.takePictureAsync();
      setPhoto(foto.uri);
      console.log("📸 Foto capturada:", foto.uri);
    }
  }

  // 💾 Salvar no Firebase
  async function salvarProduto() {
    try {
      if (!photo || !nomeProduto) {
        Alert.alert("Atenção", "Preencha o nome e tire uma foto!");
        return;
      }

      const response = await fetch(photo);
      const blob = await response.blob();
      const nomeArquivo = `produtos/${Date.now()}.jpg`;

      const imagemRef = refStorage(storage, nomeArquivo);
      await uploadBytes(imagemRef, blob);
      const imageUrl = await getDownloadURL(imagemRef);

      const produtosRef = refDB(database, "produtos");
      await push(produtosRef, {
        nome: nomeProduto,
        imagem: imageUrl,
        criadoEm: new Date().toISOString(),
      });

      Alert.alert("✅ Produto salvo com sucesso!");
      setPhoto(null);
      setNomeProduto("");
      navigation.navigate("ListaDeProdutos");
    } catch (error) {
      console.error("❌ Erro ao salvar produto:", error);
      Alert.alert("Erro", "Falha ao salvar o produto.");
    }
  }

  // 🤏 Gesto de pinça (zoom real e suave)
  // Nota: Removi a linha incorreta "pinchGesture.scale = 1;" pois Gesture.Pinch não tem uma propriedade 'scale' mutável.
  // O zoom acumula corretamente no estado, e o gesto reseta automaticamente por evento.
  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      // e.scale começa em 1 a cada novo gesto
      var newZoom = zoom + (e.scale - 1) * 0.05; // Ajuste o multiplicador (0.05) para controlar a sensibilidade do zoom
      newZoom = Math.min(Math.max(newZoom, 0), 1);
      setZoom(newZoom);
    })

  return (
    <View style={styles.container}>
      {photo ? (
        <Image source={{ uri: photo }} style={styles.preview} />
      ) : (
        <GestureDetector gesture={pinchGesture}>
          <View style={{ flex: 1 }}>
            <CameraView
              style={{ flex: 1 }}
              ref={cameraRef}
              facing="back"
              zoom={zoom}
            />
            <Text style={styles.zoomText}>Zoom: {(zoom * 100).toFixed(0)}%</Text>
          </View>
        </GestureDetector>
      )}

      <View style={styles.controls}>
        <TextInput
          placeholder="Nome do Produto"
          value={nomeProduto}
          onChangeText={setNomeProduto}
          style={styles.input}
        />

        {!photo && <Button title="📸 Tirar Foto" onPress={tirarFoto} />}
        {photo && <Button title="🔄 Tirar Outra" onPress={() => setPhoto(null)} />}
        <Button title="💾 Salvar Produto" onPress={salvarProduto} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  preview: { flex: 2, width: "100%", height: 400 },
  controls: {
    position: "absolute",
    bottom: 40,
    width: "90%",
    alignSelf: "center",
    gap: 10,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 5,
    padding: 10,
  },
  zoomText: {
    color: "#fff",
    textAlign: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
    padding: 5,
    position: "absolute",
    top: 40,
    alignSelf: "center",
    borderRadius: 8,
  },
});