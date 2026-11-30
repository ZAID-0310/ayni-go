import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const VERDE = '#0F5132';
const ACENTO = '#4E9A5B';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';

const TEXTO = 'Bienvenido\na Ayni Go';
const INICIO_RESALTE = TEXTO.indexOf('Ayni');
const LETRAS = TEXTO.split('');
const MS_POR_LETRA = 90;
const ESPERA_INICIAL = 600;

const CHIPS = [
  { icono: 'shield-checkmark-outline', texto: 'Seguro' },
  { icono: 'people-outline', texto: 'Compartido' },
  { icono: 'wallet-outline', texto: 'Ahorro' },
];

export default function BienvenidoAnimadoScreen({ onContinuar }) {
  const [n, setN] = useState(0);
  const [listo, setListo] = useState(false);
  const logoAp = useRef(new Animated.Value(0)).current;
  const aparece = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(logoAp, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    let t;
    const inicio = setTimeout(() => {
      t = setInterval(() => {
        setN((v) => {
          if (v + 1 >= LETRAS.length) {
            clearInterval(t);
            setListo(true);
          }
          return v + 1;
        });
      }, MS_POR_LETRA);
    }, ESPERA_INICIAL);
    return () => {
      clearTimeout(inicio);
      if (t) clearInterval(t);
    };
  }, [logoAp]);

  useEffect(() => {
    if (!listo) return;
    Animated.timing(aparece, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [listo, aparece]);

  const sube = aparece.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <View style={s.raiz}>
      <View style={s.circuloA} />
      <View style={s.circuloB} />
      <View style={s.circuloC} />

      <Animated.View style={[s.logoCaja, { opacity: logoAp }]}>
        <Image source={require('../../../assets/logo-texto.png')} style={s.logo} resizeMode="contain" />
      </Animated.View>

      <View style={s.centro}>
        <Text style={s.titulo}>
          {LETRAS.map((c, i) => (
            <Text
              key={i}
              style={{ color: i < n ? (i >= INICIO_RESALTE ? ACENTO : VERDE) : 'transparent' }}
            >
              {c}
            </Text>
          ))}
        </Text>

        <Animated.Text style={[s.subtitulo, { opacity: aparece, transform: [{ translateY: sube }] }]}>
          Viaja, comparte y ahorra
        </Animated.Text>

        <Animated.View style={[s.chips, { opacity: aparece, transform: [{ translateY: sube }] }]}>
          {CHIPS.map((c) => (
            <View key={c.texto} style={s.chip}>
              <Ionicons name={c.icono} size={16} color={VERDE} />
              <Text style={s.chipTexto}>{c.texto}</Text>
            </View>
          ))}
        </Animated.View>
      </View>

      <Animated.View
        pointerEvents={listo ? 'auto' : 'none'}
        style={[s.pie, { opacity: aparece, transform: [{ translateY: sube }] }]}
      >
        <TouchableOpacity style={s.boton} onPress={onContinuar} activeOpacity={0.85}>
          <Text style={s.botonTexto}>Continuar</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: CREMA, paddingHorizontal: 28, overflow: 'hidden' },
  circuloA: {
    position: 'absolute', top: -90, right: -70, width: 260, height: 260,
    borderRadius: 130, backgroundColor: VERDE_SUAVE, opacity: 0.8,
  },
  circuloB: {
    position: 'absolute', top: 70, right: 40, width: 70, height: 70,
    borderRadius: 35, backgroundColor: VERDE_SUAVE, opacity: 0.6,
  },
  circuloC: {
    position: 'absolute', bottom: -110, left: -90, width: 300, height: 300,
    borderRadius: 150, backgroundColor: VERDE_SUAVE, opacity: 0.7,
  },
  logoCaja: { alignItems: 'center', marginTop: 70 },
  logo: { width: 200, height: 120 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 40, fontWeight: '800', textAlign: 'center', lineHeight: 50 },
  subtitulo: { fontSize: 17, color: '#5B6B60', marginTop: 14, textAlign: 'center' },
  chips: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  chip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginHorizontal: 4,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  chipTexto: { fontSize: 13, fontWeight: '700', color: VERDE, marginLeft: 6 },
  pie: { paddingBottom: 28 },
  boton: {
    flexDirection: 'row', backgroundColor: VERDE, borderRadius: 16,
    paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
  },
  botonTexto: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});