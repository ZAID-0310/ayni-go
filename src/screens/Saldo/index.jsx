import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  Modal,
  RefreshControl,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useSaldo from '../../hooks/useSaldo';
import { SafeAreaView as SafeAreaInferior } from 'react-native-safe-area-context';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';
const ROJO = '#B42318';
const ROJO_SUAVE = '#FDE4E1';
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

const MEDIOS = [
  { nombre: 'Yape', icono: 'phone-portrait-outline' },
];

// Provisionales: deben coincidir con MONTO_MIN y MONTO_MAX de la Edge Function recargar-yape (Q5)
const MONTO_MIN = 10;
const MONTO_MAX = 200;
const MONTOS_RAPIDOS = [10, 20, 50, 100];

const soles = (n) => 'S/ ' + Math.abs(Number(n) || 0).toFixed(2);

const fecha = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  } catch (e) {
    return '';
  }
};

export default function SaldoScreen({ onVolver }) {
  const { saldo, movimientos, cargando, error, recargar, recargarConYape } = useSaldo();
  const [verMedios, setVerMedios] = useState(false);
  const [formYape, setFormYape] = useState(false);
  const [montoTxt, setMontoTxt] = useState('');
  const [celular, setCelular] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensajeRecarga, setMensajeRecarga] = useState(null);

  const monto = Number(saldo?.saldo) || 0;
  const minimo = Number(saldo?.minimo) || 0;
  const bajo = monto < minimo;
  const negativo = monto < 0;

  const montoNum = Number(String(montoTxt).replace(',', '.'));
  const montoValido = Number.isFinite(montoNum) && montoNum >= MONTO_MIN && montoNum <= MONTO_MAX;
  const aprobado = !!mensajeRecarga?.ok;

  const cerrarFormYape = () => {
    if (enviando) return;
    setFormYape(false);
    setCelular('');
    setCodigo('');
    setMontoTxt('');
    setMensajeRecarga(null);
  };

  const confirmarRecarga = async () => {
    if (!montoValido) {
      setMensajeRecarga({ ok: false, texto: 'El monto debe estar entre S/ ' + MONTO_MIN + ' y S/ ' + MONTO_MAX + '.' });
      return;
    }
        // TEMPORAL: Yape de prueba (quitar antes de producción)
    if (!/^9[0-9]{8}$/.test(celular) && !(celular === '111111111')) {
      setMensajeRecarga({ ok: false, texto: 'El celular de Yape debe tener 9 dígitos y empezar con 9.' });
      return;
    }
    if (!/^[0-9]{6}$/.test(codigo)) {
      setMensajeRecarga({ ok: false, texto: 'El código de aprobación tiene 6 dígitos.' });
      return;
    }
    setEnviando(true);
    setMensajeRecarga(null);
    try {
      const r = await recargarConYape({ celular, codigo, monto: montoNum });
      if (r.ok) {
        setMensajeRecarga({ ok: true, monto: r.monto ?? montoNum });
        setMontoTxt('');
        setCelular('');
        setCodigo('');
      } else {
        setCodigo('');
        setMensajeRecarga({ ok: false, texto: r.detalle || 'El pago no fue aprobado.' });
      }
    } finally {
      setEnviando(false);
    }
  };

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
        <Text style={styles.headerTitulo}>Mi saldo</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={cargando && !!saldo}
            onRefresh={recargar}
            tintColor={VERDE}
            colors={[VERDE]}
          />
        }
      >
        {cargando && !saldo ? (
          <ActivityIndicator size="large" color={VERDE} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.errorCaja}>
            <Text style={styles.errorTexto}>No se pudo cargar tu saldo. {error}</Text>
            <TouchableOpacity onPress={recargar} style={styles.reintentar} activeOpacity={0.8}>
              <Text style={styles.reintentarTexto}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={[styles.tarjeta, bajo && styles.tarjetaBaja]}>
              <Text style={[styles.tarjetaEtiqueta, bajo && { color: ROJO }]}>Saldo disponible</Text>
              <Text style={[styles.tarjetaMonto, bajo && { color: ROJO }]}>
                {negativo ? '-' : ''}
                {soles(monto)}
              </Text>
              {negativo ? (
                <Text style={styles.tarjetaAviso}>
                  Debes {soles(monto)}. Tu próxima recarga lo cubrirá.
                </Text>
              ) : bajo ? (
                <Text style={styles.tarjetaAviso}>
                  Necesitas al menos {soles(minimo)} para aceptar viajes.
                </Text>
              ) : (
                <Text style={styles.tarjetaOk}>Puedes aceptar viajes</Text>
              )}
              <Text style={styles.comision}>Comisión por viaje finalizado: {saldo?.comision_pct}%</Text>
            </View>

            <TouchableOpacity style={styles.botonRecargar} onPress={() => setVerMedios(true)} activeOpacity={0.85}>
              <Ionicons name="add-circle-outline" size={22} color="#FFF" />
              <Text style={styles.botonRecargarTexto}>Recargar saldo</Text>
            </TouchableOpacity>

            <Text style={styles.seccion}>MOVIMIENTOS</Text>
            {movimientos.length === 0 ? (
              <Text style={styles.vacio}>Aún no tienes movimientos.</Text>
            ) : (
              movimientos.map((m, i) => {
                const suma = Number(m.monto) >= 0;
                return (
                  <View key={i} style={styles.fila}>
                    <Ionicons
                      name={suma ? 'arrow-down-circle' : 'arrow-up-circle'}
                      size={28}
                      color={suma ? VERDE : ROJO}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.filaTitulo}>
                        {m.tipo === 'recarga' ? 'Recarga' : m.tipo === 'comision' ? 'Comisión' : 'Ajuste'}
                      </Text>
                      {!!m.nota && <Text style={styles.filaDetalle}>{m.nota}</Text>}
                      <Text style={styles.filaFecha}>{fecha(m.creado_en)}</Text>
                    </View>
                    <Text style={[styles.filaMonto, { color: suma ? VERDE : ROJO }]}>
                      {suma ? '+' : '-'}
                      {soles(m.monto)}
                    </Text>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={verMedios} transparent animationType="slide" onRequestClose={() => setVerMedios(false)}>
        <View style={styles.fondoModal}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setVerMedios(false)}
          />
          <View style={styles.hoja}>
            <Text style={styles.hojaTitulo}>Recargar saldo</Text>
            <Text style={styles.hojaTexto}>Elige cómo quieres recargar.</Text>
            {MEDIOS.map((med) => (
              <TouchableOpacity
                key={med.nombre}
                style={styles.medio}
                activeOpacity={0.85}
                onPress={() => {
                  setVerMedios(false);
                  setMensajeRecarga(null);
                  setFormYape(true);
                }}
              >
                <Ionicons name={med.icono} size={24} color={VERDE} />
                <Text style={styles.medioNombre}>{med.nombre}</Text>
                <Ionicons name="chevron-forward" size={20} color={VERDE} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cerrar} onPress={() => setVerMedios(false)} activeOpacity={0.85}>
              <Text style={styles.cerrarTexto}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={formYape} animationType="slide" onRequestClose={cerrarFormYape}>
        <SafeAreaInferior edges={['bottom']} style={styles.yFondo}>
        <KeyboardAvoidingView
          style={styles.yFondo}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.yHeader, { paddingTop: STATUS_BAR + 8 }]}>
            <TouchableOpacity
              onPress={cerrarFormYape}
              disabled={enviando}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={26} color={VERDE} />
            </TouchableOpacity>
            <Text style={styles.headerTitulo}>Recargar con Yape</Text>
            <View style={{ width: 26 }} />
          </View>

          {aprobado ? (
            <>
              <View style={styles.yExito}>
                <View style={styles.yExitoCirculo}>
                  <Ionicons name="checkmark" size={56} color={VERDE} />
                </View>
                <Text style={styles.yExitoTitulo}>Recarga aprobada</Text>
                <Text style={styles.yExitoMonto}>{soles(mensajeRecarga.monto)}</Text>
                <Text style={styles.yExitoTexto}>
                  Ya sumamos el monto a tu saldo. Puedes volver a aceptar viajes.
                </Text>
              </View>
              <View style={styles.yPie}>
                <TouchableOpacity style={styles.botonPagar} onPress={cerrarFormYape} activeOpacity={0.85}>
                  <Text style={styles.botonRecargarTexto}>Listo</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <ScrollView
                contentContainerStyle={styles.yScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <View style={[styles.yPaso, { marginTop: 4 }]}>
                  <View style={styles.yPasoNum}>
                    <Text style={styles.yPasoNumTexto}>1</Text>
                  </View>
                  <Text style={styles.yPasoTitulo}>¿Cuánto quieres recargar?</Text>
                </View>
                <View style={styles.yChips}>
                  {MONTOS_RAPIDOS.map((n) => {
                    const sel = montoTxt === String(n);
                    return (
                      <TouchableOpacity
                        key={n}
                        style={[styles.yChip, sel && styles.yChipSel]}
                        onPress={() => setMontoTxt(String(n))}
                        disabled={enviando}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.yChipTexto, sel && styles.yChipTextoSel]}>S/ {n}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput
                  style={styles.input}
                  value={montoTxt}
                  onChangeText={setMontoTxt}
                  keyboardType="decimal-pad"
                  placeholder={'Otro monto (S/ ' + MONTO_MIN + ' a ' + MONTO_MAX + ')'}
                  placeholderTextColor="#999"
                  editable={!enviando}
                />

                <View style={styles.yPaso}>
                  <View style={styles.yPasoNum}>
                    <Text style={styles.yPasoNumTexto}>2</Text>
                  </View>
                  <Text style={styles.yPasoTitulo}>Tu celular de Yape</Text>
                </View>
                <TextInput
                  style={styles.input}
                  value={celular}
                  onChangeText={(t) => setCelular(t.replace(/[^0-9]/g, ''))}
                  keyboardType="phone-pad"
                  maxLength={9}
                  placeholder="9 dígitos"
                  placeholderTextColor="#999"
                  editable={!enviando}
                />

                <View style={styles.yPaso}>
                  <View style={styles.yPasoNum}>
                    <Text style={styles.yPasoNumTexto}>3</Text>
                  </View>
                  <Text style={styles.yPasoTitulo}>Código de aprobación</Text>
                </View>
                <View style={styles.yTarjeta}>
                  <View style={styles.yLinea}>
                    <Ionicons name="menu-outline" size={20} color={VERDE} />
                    <Text style={styles.yLineaTexto}>Abre tu app de Yape y toca el menú.</Text>
                  </View>
                  <View style={styles.yLinea}>
                    <Ionicons name="key-outline" size={20} color={VERDE} />
                    <Text style={styles.yLineaTexto}>Entra a «Código de aprobación» y copia el número.</Text>
                  </View>
                  <View style={[styles.yLinea, { marginBottom: 0 }]}>
                    <Ionicons name="time-outline" size={20} color={VERDE} />
                    <Text style={styles.yLineaTexto}>
                      Escríbelo aquí enseguida: dura unos 2 minutos y sirve una sola vez.
                    </Text>
                  </View>
                </View>
                <TextInput
                  style={styles.input}
                  value={codigo}
                  onChangeText={(t) => setCodigo(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="6 dígitos"
                  placeholderTextColor="#999"
                  editable={!enviando}
                />

                <View style={styles.yAviso}>
                  <Ionicons name="warning-outline" size={20} color="#8A4B08" />
                  <Text style={styles.yAvisoTexto}>
                    Con 3 intentos fallidos, Yape bloquea las compras por internet hasta mañana. Revisa que esté
                    activa la opción «Compras por internet y POS» en los Ajustes de Yape.
                  </Text>
                </View>

                {true && (
                  <Text style={styles.yExitoTexto}>Prueba: celular 111111111 y código 123456.</Text>
                )}
              </ScrollView>

              <View style={styles.yPie}>
                {!!mensajeRecarga && !mensajeRecarga.ok && (
                  <View style={[styles.mensajeCaja, styles.mensajeError, { marginTop: 0, marginBottom: 12 }]}>
                    <Text style={[styles.mensajeTexto, { color: ROJO }]}>{mensajeRecarga.texto}</Text>
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.botonPagar, { marginTop: 0 }, enviando && { opacity: 0.6 }]}
                  onPress={confirmarRecarga}
                  disabled={enviando}
                  activeOpacity={0.85}
                >
                  {enviando ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.botonRecargarTexto}>
                      {montoValido ? 'Pagar ' + soles(montoNum) + ' con Yape' : 'Pagar con Yape'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
          </KeyboardAvoidingView>
        </SafeAreaInferior>
      </Modal>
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
  tarjeta: { backgroundColor: VERDE_SUAVE, borderRadius: 18, padding: 22, alignItems: 'center' },
  tarjetaBaja: { backgroundColor: ROJO_SUAVE },
  tarjetaEtiqueta: { fontSize: 14, fontWeight: '700', color: VERDE },
  tarjetaMonto: { fontSize: 40, fontWeight: '800', color: VERDE, marginTop: 6 },
  tarjetaAviso: { fontSize: 14, color: ROJO, marginTop: 8, textAlign: 'center', fontWeight: '600' },
  tarjetaOk: { fontSize: 14, color: VERDE, marginTop: 8, fontWeight: '600' },
  comision: { fontSize: 12, color: '#555', marginTop: 12 },
  botonRecargar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VERDE,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 14,
  },
  botonRecargarTexto: { color: '#FFF', fontSize: 16, fontWeight: '800', marginLeft: 8 },
  seccion: { fontSize: 12, fontWeight: '700', color: VERDE, marginTop: 24, marginBottom: 8 },
  vacio: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 12 },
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
  filaFecha: { fontSize: 12, color: '#999', marginTop: 2 },
  filaMonto: { fontSize: 15, fontWeight: '800' },
  errorCaja: { backgroundColor: ROJO_SUAVE, borderRadius: 14, padding: 16, alignItems: 'center' },
  errorTexto: { color: ROJO, fontSize: 14, textAlign: 'center' },
  reintentar: { marginTop: 10, paddingVertical: 8, paddingHorizontal: 18, backgroundColor: VERDE, borderRadius: 10 },
  reintentarTexto: { color: '#FFF', fontWeight: '700' },
  fondoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  hoja: { backgroundColor: CREMA, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: 30 },
  hojaTitulo: { fontSize: 18, fontWeight: '800', color: VERDE },
  hojaTexto: { fontSize: 14, color: '#555', marginTop: 4, marginBottom: 14 },
  medio: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  medioNombre: { flex: 1, fontSize: 15, fontWeight: '700', color: '#222', marginLeft: 12 },
  cerrar: { marginTop: 8, alignItems: 'center', paddingVertical: 12 },
  cerrarTexto: { color: VERDE, fontWeight: '800', fontSize: 15 },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9D4C3',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#222',
  },
  mensajeCaja: { borderRadius: 12, padding: 12, marginTop: 12 },
  mensajeError: { backgroundColor: ROJO_SUAVE },
  mensajeTexto: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  botonPagar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VERDE,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 14,
  },
  yFondo: { flex: 1, backgroundColor: CREMA },
  yHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  yScroll: { padding: 18, paddingBottom: 24 },
  yPaso: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 8 },
  yPasoNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: VERDE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yPasoNumTexto: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  yPasoTitulo: { marginLeft: 10, fontSize: 15, fontWeight: '800', color: VERDE },
  yChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  yChip: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D9D4C3',
  },
  yChipSel: { backgroundColor: VERDE_SUAVE, borderColor: VERDE },
  yChipTexto: { fontSize: 15, fontWeight: '700', color: '#222' },
  yChipTextoSel: { color: VERDE },
  yTarjeta: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 10 },
  yLinea: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  yLineaTexto: { flex: 1, marginLeft: 10, fontSize: 14, color: '#444' },
  yAviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF1E0',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  yAvisoTexto: { flex: 1, marginLeft: 10, fontSize: 13, color: '#8A4B08', fontWeight: '600' },
  yPie: {
    padding: 18,
    paddingBottom: 24,
    backgroundColor: CREMA,
    borderTopWidth: 1,
    borderTopColor: '#E8E3D2',
  },
  yExito: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  yExitoCirculo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: VERDE_SUAVE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yExitoTitulo: { fontSize: 22, fontWeight: '800', color: VERDE, marginTop: 20 },
  yExitoMonto: { fontSize: 38, fontWeight: '800', color: VERDE, marginTop: 6 },
  yExitoTexto: { fontSize: 14, color: '#555', marginTop: 8, textAlign: 'center' },
});