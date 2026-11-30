import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useAvisos from '../../hooks/useAvisos';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';
const NARANJA = '#D9690B';
const ROJO = '#B42318';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

const fecha = (iso) => {
  try {
    return new Date(iso).toLocaleString('es-PE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return '';
  }
};

export default function NotificacionesScreen({ onVolver, onVistos }) {
  const { avisos, cargando, error, cargarAvisos, marcarVistos } = useAvisos(false);

  // Al abrir: cargar la lista y marcar todo como visto.
  // La lista conserva el campo "visto" de la carga, así los nuevos se ven resaltados.
  useEffect(() => {
    (async () => {
      await cargarAvisos();
      await marcarVistos();
      if (onVistos) onVistos();
    })();
  }, []);

  const renderItem = ({ item }) => (
    <View style={[styles.card, !item.visto && styles.cardNueva]}>
      <View style={styles.cardTop}>
        <Ionicons
          name={item.tipo === 'promocion' ? 'pricetag-outline' : 'notifications-outline'}
          size={18}
          color={item.tipo === 'promocion' ? NARANJA : VERDE}
        />
        <Text style={styles.cardTitulo} numberOfLines={2}>
          {item.titulo}
        </Text>
        {!item.visto && <View style={styles.punto} />}
      </View>
      <Text style={styles.cardTexto}>{item.texto}</Text>
      <Text style={styles.cardFecha}>{fecha(item.creado_en)}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View style={[styles.header, { paddingTop: STATUS_BAR + 8 }]}>
        <TouchableOpacity
          onPress={onVolver}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={26} color={VERDE} />
        </TouchableOpacity>
        <Text style={styles.headerTitulo}>Notificaciones</Text>
        <View style={{ width: 26 }} />
      </View>

      {cargando && avisos.length === 0 ? (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={VERDE} />
        </View>
      ) : error ? (
        <View style={styles.centro}>
          <Text style={styles.error}>No se pudieron cargar los avisos.</Text>
          <TouchableOpacity style={styles.boton} onPress={cargarAvisos} activeOpacity={0.8}>
            <Text style={styles.botonTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={avisos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={cargando && avisos.length > 0}
              onRefresh={cargarAvisos}
              colors={[VERDE]}
            />
          }
          ListEmptyComponent={
            <View style={styles.centro}>
              <Ionicons name="notifications-off-outline" size={40} color={VERDE} />
              <Text style={styles.vacio}>Aún no tienes avisos.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CREMA },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: CREMA,
  },
  headerTitulo: { fontSize: 18, fontWeight: '700', color: VERDE },
  lista: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8E2D0',
  },
  cardNueva: { backgroundColor: VERDE_SUAVE, borderColor: VERDE },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitulo: { flex: 1, fontSize: 15, fontWeight: '700', color: VERDE },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: NARANJA },
  cardTexto: { marginTop: 8, fontSize: 14, color: '#333', lineHeight: 20 },
  cardFecha: { marginTop: 8, fontSize: 12, color: '#777' },
  vacio: { marginTop: 12, fontSize: 15, color: '#555' },
  error: { fontSize: 14, color: ROJO, textAlign: 'center' },
  boton: {
    marginTop: 14,
    backgroundColor: VERDE,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
  },
  botonTexto: { color: '#FFFFFF', fontWeight: '700' },
});