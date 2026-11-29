import { StyleSheet } from 'react-native';

const GREEN = '#0F5132';
const CREAM = '#FAF7EE';
const GREEN_SOFT = '#DCEBDD';

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CREAM },

  container: {
    flex: 1,
    backgroundColor: CREAM,
    paddingHorizontal: 28,
    overflow: 'hidden',
  },

  // Logo (el paddingTop se suma en el JSX)
  header: { alignItems: 'center', flexShrink: 0 },
  logo: { width: 270, height: 165 },

  // Ilustración: centrada en el espacio libre entre logo y botones
  illustrationContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mancha: {
  position: 'absolute',
  width: '125%',
  height: '90%',
  alignSelf: 'center',
},
illustration: {
    width: '100%',
    height: '115%',
    alignSelf: 'center',
  },

  // Botones inferiores
  actions: { flexShrink: 0, paddingTop: 8, paddingBottom: 28 },
  subtitulo: {
    fontSize: 15, color: GREEN, opacity: 0.8,
    textAlign: 'center', marginBottom: 16,
  },

  // Botones con estado activo / inactivo
  btnBase: {
    borderRadius: 20,
paddingHorizontal: 16,
    paddingVertical: 15,
    minHeight: 66,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: GREEN,
  },
  btnActivo: { backgroundColor: GREEN },
  btnInactivo: { backgroundColor: '#FFFDF6' },
  btnTexto: { fontSize: 16, fontWeight: '700' },
  textoActivo: { color: '#FFFFFF' },
  textoInactivo: { color: GREEN },
  hintActivo: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 3 },
  hintInactivo: { color: GREEN, opacity: 0.7, fontSize: 12, marginTop: 3 },
btnFila: { flexDirection: 'row', alignItems: 'center', width: '100%' },
btnTextos: { flex: 1, marginLeft: 12 },
btnIcono: {
  width: 40, height: 40, borderRadius: 20,
  alignItems: 'center', justifyContent: 'center',
},
btnIconoLleno: { backgroundColor: 'rgba(255,255,255,0.16)' },
btnIconoClaro: { backgroundColor: GREEN_SOFT },


  // Animación de progreso dentro del botón
  relleno: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  capaCentro: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCarga: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  perilla: {
    position: 'absolute',
    left: 0,
    top: 9,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
});