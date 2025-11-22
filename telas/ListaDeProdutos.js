import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Button,
} from "react-native";
import { database as db, storage } from "./firebaseConfig";
import { ref, onValue, remove, update } from "firebase/database";
import { ref as refStorage, deleteObject } from "firebase/storage";
import { Ionicons } from "@expo/vector-icons";

export default function ListaDeProdutos({ navigation }) {
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState(null);
  const [novoNome, setNovoNome] = useState("");
  const [salvando, setSalvando] = useState(false);

  // 🔹 Carrega produtos em tempo real
  useEffect(() => {
    console.log("📡 Conectando ao Realtime Database...");
    const produtosRef = ref(db, "produtos");
    const unsubscribe = onValue(produtosRef, (snapshot) => {
      const data = snapshot.val();
      const lista = data
        ? Object.entries(data).map(([id, item]) => ({ id, ...item }))
        : [];
      console.log("📦 Produtos carregados:", lista.length);
      setProdutos(lista);
      setCarregando(false);
    });

    return () => {
      console.log("🛑 Listener de produtos removido.");
      unsubscribe();
    };
  }, []);

  // 🧩 Função para depurar etapas
  const logEtapa = (etapa, valor = "") => {
    console.log(`🔍 [Remover] ${etapa}`, valor ? `→ ${valor}` : "");
  };

  // 🧪 Função manual para testar exclusão por URL
  const testarRemocaoManualPorUrl = async (url) => {
    console.log("🧪 Testando remoção manual de imagem via URL...");
    try {
      const regex = /\/o\/([^?]+)/;
      const match = url.match(regex);

      if (!match || !match[1]) {
        console.error("❌ Caminho inválido na URL:", url);
        return;
      }

      const caminho = decodeURIComponent(match[1]); // produtos/xxxx.jpg
      console.log("🧩 Caminho extraído:", caminho);

      const imagemRef = refStorage(storage, caminho);
      await deleteObject(imagemRef);

      console.log("✅ Imagem removida manualmente do Firebase Storage!");
      Alert.alert("✅ Sucesso", "Imagem removida manualmente com sucesso!");
    } catch (error) {
      console.error("❌ Erro ao remover manualmente:", error);
      Alert.alert("Erro", "Falha ao remover a imagem manualmente.");
    }
  };

  // 🗑️ Remover produto completo (Storage + Database)
  const removerProduto = (item) => {
    console.log("🗑️ Tentando remover produto:", JSON.stringify(item, null, 2));

    Alert.alert(
      "Remover Produto",
      `Deseja realmente excluir "${item.nome}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: async () => {
            try {
              logEtapa("Início da remoção");

              if (item.imagem) {
                try {
                  logEtapa("Verificando URL da imagem", item.imagem);
                  let path = null;

                  const regex = /\/o\/([^?]+)/;
                  const match = item.imagem.match(regex);
                  if (match && match[1]) {
                    path = decodeURIComponent(match[1]);
                  } else if (item.imagem.startsWith("gs://")) {
                    path = item.imagem.split("/").slice(3).join("/");
                  }

                  logEtapa("Caminho extraído", path);

                  if (path) {
                    const imagemRef = refStorage(storage, path);
                    await deleteObject(imagemRef);
                    logEtapa("✅ Imagem removida com sucesso do Storage");
                  } else {
                    logEtapa("⚠️ Caminho da imagem não identificado");
                  }
                } catch (err) {
                  console.warn("⚠️ Erro ao tentar excluir imagem:", err.message);
                }
              } else {
                logEtapa("⚠️ Nenhuma imagem associada ao produto");
              }

              const produtoRef = ref(db, `produtos/${item.id}`);
              await remove(produtoRef);
              logEtapa("✅ Produto removido do Realtime Database");

              Alert.alert("✅ Produto removido com sucesso!");
            } catch (error) {
              console.error("❌ Erro ao remover produto:", error);
              Alert.alert("Erro", "Não foi possível remover o produto.");
            }
          },
        },
      ]
    );
  };

  // ✏️ Abrir modal de edição
  const abrirEdicao = (item) => {
    console.log("✏️ Editando produto:", item);
    setProdutoEditando(item);
    setNovoNome(item.nome);
    setModalVisible(true);
  };

  // 💾 Atualizar nome (PATCH)
  const salvarEdicao = async () => {
    console.log("💾 Tentando atualizar produto:", produtoEditando);

    if (!novoNome.trim()) {
      Alert.alert("Atenção", "O nome não pode estar vazio!");
      return;
    }

    if (salvando) {
      console.log("⚠️ Salvamento já em andamento, ignorado.");
      return;
    }

    setSalvando(true);

    try {
      const produtoRef = ref(db, `produtos/${produtoEditando.id}`);
      await update(produtoRef, { nome: novoNome.trim() });
      console.log(`✅ Produto atualizado para: "${novoNome}"`);
      Alert.alert("✅ Produto atualizado com sucesso!");
      setModalVisible(false);
      setProdutoEditando(null);
    } catch (error) {
      console.error("❌ Erro ao atualizar produto:", error);
      Alert.alert("Erro", "Não foi possível atualizar o produto.");
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text>Carregando produtos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {produtos.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Nenhum produto cadastrado ainda</Text>
        </View>
      ) : (
        <FlatList
          data={produtos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {item.imagem ? (
                <Image source={{ uri: item.imagem }} style={styles.image} />
              ) : (
                <View style={styles.noImage}>
                  <Text>Sem imagem</Text>
                </View>
              )}

              <View style={styles.info}>
                <Text style={styles.nome}>{item.nome}</Text>
                {item.criadoEm && (
                  <Text style={styles.data}>
                    Criado em:{" "}
                    {new Date(item.criadoEm).toLocaleString("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </Text>
                )}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity onPress={() => abrirEdicao(item)}>
                  <Ionicons name="create-outline" size={22} color="#4CAF50" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => removerProduto(item)}>
                  <Ionicons name="trash-outline" size={22} color="#F44336" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* 🔹 Botão flutuante para adicionar produto */}
      <TouchableOpacity
        style={styles.addButton}
        activeOpacity={0.7}
        onPress={() => {
          console.log("➕ Navegando para AdicionarProduto");
          navigation.navigate("AdicionarProduto");
        }}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      {/* 🧪 Botão para testar remoção manual */}
      <TouchableOpacity
        style={[styles.addButton, { bottom: 100, backgroundColor: "#E91E63" }]}
        activeOpacity={0.8}
        onPress={() =>
          testarRemocaoManualPorUrl(
            "https://firebasestorage.googleapis.com/v0/b/desenvolvimento-mobile-a4e8b.firebasestorage.app/o/produtos%2F1762901970530.jpg?alt=media&token=0bcabd4d-d804-4bb5-8a11-6593a7dfb04a"
          )
        }
      >
        <Ionicons name="bug-outline" size={26} color="#fff" />
      </TouchableOpacity>

      {/* ✏️ Modal de edição */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Editar Produto</Text>
            <TextInput
              style={styles.modalInput}
              value={novoNome}
              onChangeText={setNovoNome}
              placeholder="Novo nome do produto"
            />
            <View style={styles.modalButtons}>
              <Button
                title="Cancelar"
                color="#888"
                onPress={() => {
                  console.log("❌ Edição cancelada");
                  setModalVisible(false);
                }}
              />
              <Button
                title={salvando ? "Salvando..." : "Salvar"}
                color="#2196F3"
                onPress={salvarEdicao}
                disabled={salvando}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10, backgroundColor: "#f5f5f5" },
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 3,
  },
  image: { width: 80, height: 80, borderRadius: 8, marginRight: 10 },
  noImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
  },
  info: { flex: 1 },
  nome: { fontWeight: "bold", fontSize: 16, color: "#333" },
  data: { color: "#666", fontSize: 12, marginTop: 4 },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginLeft: 5,
  },
  addButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "#2196F3",
    borderRadius: 50,
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
  emptyText: { fontSize: 16, color: "#888" },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
