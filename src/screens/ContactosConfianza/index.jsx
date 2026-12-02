import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
  ScrollView,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useContactoConfianza, { MAX_CONTACTOS } from '../../hooks/useContactoConfianza';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';
const ROJO = '#B42318';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

export default function ContactosConfianzaScreen({ onVolver, perfil }) {
  const { contactos, cargando, agregar, actualizar, borrar } = useContactoConfianza(perfil?.id);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [celular, setCelular] = useState('');

  const abrirNuevo = () => {
    setEditandoId(null);
    setNombre('');
    setCelular('');
    setFormAbierto(true);
  };

  const abrirEditar = (c) => {
    setEditandoId(c.id);
    setNombre(c.nombre);
    setCelular(c.celular);
    setFormAbierto(true);
  };

  const cerrarForm = () => {
    setFormAbierto(false);
    setEditandoId(null);
    setNombre('');
    setCelular('');
  };

  const guardarForm = async () => {
    const err = editandoId
      ? await actualizar(editandoId, nombre, celular)
      : await agregar(nombre, celular);
    if (err) {
      Alert.alert('Revisa los datos', err);
      return;
    }
    cerrarForm();
  };

  const confirmarBorrar = (c) => {
    Alert.alert('Quitar contacto', `¿Quitar a ${c.nombre}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => borrar(c.id) },
    ]);
  };

  const llena = contactos.length >= MAX_CONTACTOS;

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
        <Text style={styles.headerTitulo}>Contactos de confianza</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.descripcion}>
          Al tocar «Compartir mi viaje» se abre el WhatsApp de tu contacto con los datos del viaje ya escritos.
          Tú solo tocas «Enviar». Puedes guardar hasta {MAX_CONTACTOS}.
        </Text>

        <Text style={styles.seccion}>MIS CONTACTOS ({contactos.length}/{MAX_CONTACTOS})</Text>

        {!cargando && contactos.length === 0 ? (
          <View style={styles.vacio}>
            <Ionicons name="people-outline" size={36} color={VERDE} />
            <Text style={styles.vacioTexto}>Aún no tienes contactos guardados</Text>
          </View>
        ) : null}

        {contactos.map((c) => (
          <View key={c.id} style={styles.fila}>
            <View style={styles.avatar}>
              <Text style={styles.avatarTexto}>{(c.nombre || '?').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.filaTitulo} numberOfLines={1}>{c.nombre}</Text>
              <Text style={styles.filaDetalle}>+51 {c.celular}</Text>
            </View>
            <TouchableOpacity
              onPress={() => abrirEditar(c)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={{ marginRight: 16 }}
            >
              <Ionicons name="create-outline" size={22} color={VERDE} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => confirmarBorrar(c)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="trash-outline" size={22} color={ROJO} />
            </TouchableOpacity>
          </View>
        ))}

        {formAbierto ? (
          <View style={[styles.fila, { flexDirection: 'column', alignItems: 'stretch', marginTop: 8 }]}>
            <Text style={styles.filaTitulo}>{editandoId ? 'Editar contacto' : 'Nuevo contacto'}</Text>
            <TextInput
              style={styles.input}
              placeholder="Nombre"
              value={nombre}
              onChangeText={setNombre}
            />
            <TextInput
              style={styles.input}
              placeholder="Celular (9 dígitos)"
              value={celular}
              onChangeText={setCelular}
              keyboardType="number-pad"
              maxLength={9}
            />
            <TouchableOpacity style={styles.btnGuardar} onPress={guardarForm} activeOpacity={0.8}>
              <Text style={styles.btnGuardarTexto}>{editandoId ? 'Guardar cambios' : 'Guardar contacto'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cerrarForm} style={{ marginTop: 10, alignItems: 'center' }}>
              <Text style={{ color: '#666', fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.btnAgregar, llena && { opacity: 0.4 }]}
            onPress={abrirNuevo}
            disabled={llena}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={22} color={VERDE} />
            <Text style={styles.btnAgregarTexto}>
              {llena ? `Máximo ${MAX_CONTACTOS} contactos` : 'Agregar contacto'}
            </Text>
          </TouchableOpacity>
        )}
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
  descripcion: { fontSize: 14, color: '#444', marginBottom: 8 },
  seccion: { fontSize: 12, fontWeight: '700', color: VERDE, marginTop: 16, marginBottom: 8 },
  vacio: {
    alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14,
    padding: 22, marginBottom: 8,
  },
  vacioTexto: { fontSize: 14, color: '#666', marginTop: 8 },
  fila: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 14, padding: 14, marginBottom: 8,
  },
  avatar: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: VERDE_SUAVE,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarTexto: { fontSize: 18, fontWeight: '800', color: VERDE },
  filaTitulo: { fontSize: 15, fontWeight: '700', color: '#222' },
  filaDetalle: { fontSize: 13, color: '#666', marginTop: 2 },
  input: {
    borderWidth: 1, borderColor: '#DDD', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, marginTop: 10, fontSize: 15,
    backgroundColor: '#FAFAFA',
  },
  btnGuardar: {
    backgroundColor: VERDE, borderRadius: 12, paddingVertical: 12,
    alignItems: 'center', marginTop: 12,
  },
  btnGuardarTexto: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  btnAgregar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderColor: VERDE, borderRadius: 12, paddingVertical: 12, marginTop: 8,
  },
  btnAgregarTexto: { color: VERDE, fontWeight: '700', fontSize: 15 },
});