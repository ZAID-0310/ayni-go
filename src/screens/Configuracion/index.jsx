import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
  ActivityIndicator,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import usePromos from '../../hooks/usePromos';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';
const ROJO = '#B42318';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

export default function ConfiguracionScreen({ onVolver }) {
  const { recibir, cargando, guardando, error, cambiar } = usePromos(true);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.header, { paddingTop: STATUS_BAR + 8 }]}>
        <TouchableOpacity
          onPress={onVolver}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={26} color={VERDE} />
        </TouchableOpacity>
        <Text style={styles.headerTitulo}>Configuración</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
        <Text style={styles.seccion}>NOTIFICACIONES</Text>

        <View style={styles.fila}>
          <Ionicons name="megaphone-outline" size={26} color={VERDE} />
          <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
            <Text style={styles.filaTitulo}>Recibir promociones</Text>
            <Text style={styles.filaDetalle}>
              Ofertas y novedades de Ayni Go. Los avisos del servicio (chofer cerca, mensajes) siempre te llegan.
            </Text>
          </View>
          {recibir === null && cargando ? (
            <ActivityIndicator color={VERDE} />
          ) : (
            <Switch
              value={recibir === true}
              onValueChange={cambiar}
              disabled={recibir === null || guardando}
              trackColor={{ false: '#CFCFCF', true: VERDE_SUAVE }}
              thumbColor={recibir ? VERDE : '#F4F3F4'}
            />
          )}
        </View>

        {error ? <Text style={styles.error}>No se pudo guardar: {error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CREMA },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerTitulo: { fontSize: 18, fontWeight: '800', color: VERDE },
  contenido: { padding: 18, paddingBottom: 40 },
  seccion: { fontSize: 12, fontWeight: '700', color: VERDE, marginTop: 8, marginBottom: 8 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  filaTitulo: { fontSize: 15, fontWeight: '700', color: '#222' },
  filaDetalle: { fontSize: 13, color: '#666', marginTop: 2 },
  error: { fontSize: 13, color: ROJO, marginTop: 6 },
});