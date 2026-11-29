import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  FlatList,
  ActivityIndicator,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import useChatViaje from '../../hooks/useChatViaje';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';
const ROJO = '#B42318';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

const hora = (iso) => {
  try {
    return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};

// salaId: sala del viaje. pasajeroId: solo el chofer lo manda. titulo: nombre de la otra persona.
export default function ChatViajeScreen({ salaId, pasajeroId = null, titulo = 'Chat del viaje', onVolver }) {
  const { mensajes, cargando, enviando, error, enviar, miId } = useChatViaje(salaId, pasajeroId);
  const [texto, setTexto] = useState('');
  const lista = useRef(null);

  useEffect(() => {
    if (mensajes.length > 0) {
      setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [mensajes.length]);

  const manejarEnviar = async () => {
    if (!texto.trim() || enviando) return;
    const copia = texto;
    setTexto('');
    const ok = await enviar(copia);
    if (!ok) setTexto(copia);
  };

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
        <Text style={styles.headerTitulo} numberOfLines={1}>{titulo}</Text>
        <View style={{ width: 26 }} />
      </View>

      <View style={styles.aviso}>
        <Ionicons name="lock-closed-outline" size={14} color={VERDE} />
        <Text style={styles.avisoTexto}>
          Chat privado. No se comparten números de celular.
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {cargando ? (
          <ActivityIndicator size="large" color={VERDE} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={lista}
            data={mensajes}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.listaContenido}
            ListEmptyComponent={
              <Text style={styles.vacio}>
                Escribe un mensaje para coordinar tu recogida.
              </Text>
            }
            renderItem={({ item }) => {
              const mio = item.emisor_id === miId;
              return (
                <View style={[styles.burbuja, mio ? styles.burbujaYo : styles.burbujaOtro]}>
                  <Text style={[styles.mensaje, mio && { color: '#FFF' }]}>{item.texto}</Text>
                  <Text style={[styles.hora, mio && { color: '#CFE3D6' }]}>
                    {hora(item.creado_en)}
                  </Text>
                </View>
              );
            }}
          />
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.barra}>
          <TextInput
            style={styles.input}
            placeholder="Escribe tu mensaje"
            placeholderTextColor="#999"
            value={texto}
            onChangeText={setTexto}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[styles.enviar, (!texto.trim() || enviando) && { opacity: 0.5 }]}
            onPress={manejarEnviar}
            disabled={!texto.trim() || enviando}
            activeOpacity={0.8}
          >
            {enviando ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Ionicons name="send" size={20} color="#FFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  headerTitulo: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800', color: VERDE, marginHorizontal: 10 },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VERDE_SUAVE,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  avisoTexto: { color: VERDE, fontSize: 12, fontWeight: '600', marginLeft: 6 },
  listaContenido: { padding: 14, paddingBottom: 8, flexGrow: 1 },
  vacio: { textAlign: 'center', color: '#666', fontSize: 14, marginTop: 30, paddingHorizontal: 20 },
  burbuja: { maxWidth: '80%', borderRadius: 16, padding: 10, marginBottom: 8 },
  burbujaYo: { alignSelf: 'flex-end', backgroundColor: VERDE, borderBottomRightRadius: 4 },
  burbujaOtro: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderBottomLeftRadius: 4 },
  mensaje: { fontSize: 15, color: '#222' },
  hora: { fontSize: 11, color: '#999', marginTop: 4, alignSelf: 'flex-end' },
  error: { color: ROJO, fontSize: 12, textAlign: 'center', paddingHorizontal: 14, paddingBottom: 4 },
  barra: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: CREMA,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    maxHeight: 110,
    fontSize: 15,
    color: '#222',
  },
  enviar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: VERDE,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});