import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  SafeAreaView,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import ChatViajeScreen from '../screens/ChatViaje';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const NARANJA = '#D9690B';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;
const INTERVALO_MS = 6000;

// Solo para el chofer. salaId: sala en estado abierta_con_chofer.
export default function ChatPasajerosViaje({ salaId }) {
  const [lista, setLista] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const [elegido, setElegido] = useState(null);
  const activo = useRef(true);
  const leyendo = useRef(false);

  const cargar = useCallback(async () => {
    if (!salaId || leyendo.current) return;
    leyendo.current = true;
    try {
      const { data, error } = await supabase.rpc('pasajeros_chat_viaje', { p_sala_id: salaId });
      if (activo.current && !error) setLista(data || []);
    } catch (e) {
      // sin red: se conserva la lista anterior
    } finally {
      leyendo.current = false;
    }
  }, [salaId]);

  useEffect(() => {
    activo.current = true;
    cargar();
    const t = setInterval(cargar, INTERVALO_MS);
    return () => {
      activo.current = false;
      clearInterval(t);
    };
  }, [cargar]);

  const totalSinLeer = lista.reduce((suma, p) => suma + (p.sin_leer || 0), 0);

  const cerrar = () => {
    setElegido(null);
    setAbierto(false);
    cargar();
  };

  const volverALista = () => {
    setElegido(null);
    cargar();
  };

  if (!salaId || lista.length === 0) return null;

  return (
    <>
      <TouchableOpacity style={styles.boton} onPress={() => setAbierto(true)} activeOpacity={0.8}>
        <Text style={styles.botonTexto}>💬 Mensajes con pasajeros</Text>
        {totalSinLeer > 0 ? (
          <View style={styles.globo}>
            <Text style={styles.globoTexto}>{totalSinLeer}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      <Modal visible={abierto} animationType="slide" statusBarTranslucent onRequestClose={cerrar}>
        {elegido ? (
          <ChatViajeScreen
            salaId={salaId}
            pasajeroId={elegido.pasajero_id}
            titulo={elegido.nombre}
            onVolver={volverALista}
          />
        ) : (
          <SafeAreaView style={styles.safeArea}>
            <View style={[styles.header, { paddingTop: STATUS_BAR + 8 }]}>
              <TouchableOpacity
                onPress={cerrar}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={26} color={VERDE} />
              </TouchableOpacity>
              <Text style={styles.headerTitulo}>Tus pasajeros</Text>
              <View style={{ width: 26 }} />
            </View>
            <FlatList
              data={lista}
              keyExtractor={(p) => String(p.pasajero_id)}
              contentContainerStyle={{ padding: 14 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.fila} onPress={() => setElegido(item)} activeOpacity={0.8}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nombre}>{item.nombre}</Text>
                    <Text style={styles.direccion} numberOfLines={1}>
                      {item.direccion || 'Sin referencia'}
                    </Text>
                  </View>
                  {item.sin_leer > 0 ? (
                    <View style={styles.globo}>
                      <Text style={styles.globoTexto}>{item.sin_leer}</Text>
                    </View>
                  ) : null}
                  <Ionicons name="chevron-forward" size={20} color="#999" />
                </TouchableOpacity>
              )}
            />
          </SafeAreaView>
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: VERDE,
        marginTop: 12,
    marginBottom: 12,
  },
  botonTexto: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  globo: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: NARANJA,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  globoTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: CREMA },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerTitulo: { fontSize: 18, fontWeight: '800', color: VERDE },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  nombre: { fontSize: 16, fontWeight: '800', color: '#222' },
  direccion: { fontSize: 13, color: '#666', marginTop: 2 },
});