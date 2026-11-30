import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
    Image,
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const VERDE = '#4E9A5B';
const OSCURO = '#1F2A24';
const CREMA = '#FAF7EE';

const SLIDES = [
  {
    id: '1',
    titulo: 'Muévete de forma',
    resaltado: 'más segura',
        texto: 'Comparte tu ruta con personas verificadas y llega a tu destino de forma confiable.',
    extra: 'Tu viaje queda registrado y puedes compartir tu ubicación en tiempo real.',
        imagen: require('../../../assets/pres1.png'),
    fondo: '#262B73',
    claves: [
      { icono: 'people-outline', texto: 'Ruta compartida' },
      { icono: 'alert-circle-outline', texto: 'Botón de emergencia' },
      { icono: 'location-outline', texto: 'Seguimiento del viaje' },
    ],
  },
  {
    id: '2',
    titulo: 'Viaja, comparte',
    resaltado: 'y ahorra',
        texto: 'Conecta con conductores y pasajeros que van en tu misma dirección.',
    extra: 'El precio se reparte entre quienes comparten tu ruta, así pagas menos.',
        imagen: require('../../../assets/pres2.png'),
    fondo: '#3B3F8F',
    claves: [
      { icono: 'eye-outline', texto: 'Ves el precio antes' },
      { icono: 'pricetag-outline', texto: 'Se reparte por tramo' },
      { icono: 'cash-outline', texto: 'Pagas en efectivo' },
    ],
  },
  {
    id: '3',
    titulo: 'Una comunidad',
    resaltado: 'confiable',
        texto: 'Viaja con personas verificadas y muévete con tranquilidad en tu día a día.',
    extra: 'Estudiantes con correo institucional y choferes con documentos revisados.',
        imagen: require('../../../assets/pres3.png'),
    fondo: '#242B73',
    claves: [
      { icono: 'mail-outline', texto: 'Correo institucional' },
      { icono: 'person-circle-outline', texto: 'Foto de perfil' },
      { icono: 'shield-checkmark-outline', texto: 'Choferes verificados' },
    ],
  },
];

function Aparece({ activo, orden = 0, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (activo) {
      v.setValue(0);
      Animated.timing(v, {
        toValue: 1,
        duration: 450,
        delay: 120 + orden * 110,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      v.setValue(0);
    }
  }, [activo, orden, v]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

function ImagenZoom({ activo, style, source }) {
  const z = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    z.setValue(1);
    if (activo) {
      Animated.timing(z, {
        toValue: 1.06,
        duration: 5000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [activo, z]);
  return (
    <Animated.Image
      source={source}
      style={[style, { transform: [{ scale: z }] }]}
      resizeMode="cover"
    />
  );
}

export default function PresentacionScreen({ onTerminar }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [indice, setIndice] = useState(0);
  const lista = useRef(null);
  const ultimo = indice === SLIDES.length - 1;

  // La imagen ocupa ~58 % del alto, pero deja al menos 380 px para el texto
    const altoImagen = Math.min(height * 0.46, Math.max(height - 440, height * 0.35));

  const siguiente = () => {
    if (ultimo) onTerminar();
    else lista.current?.scrollToIndex({ index: indice + 1, animated: true });
  };

  return (
    <View style={s.safe}>
      <FlatList
        ref={lista}
        data={SLIDES}
        keyExtractor={(it) => it.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) =>
          setIndice(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item, index }) => (
          <View style={{ width, flex: 1 }}>
                        <View style={{ width, height: altoImagen, backgroundColor: item.fondo, overflow: 'hidden' }}>
            <Image
                activo={index === indice}
                source={item.imagen}
                style={{ width, height: altoImagen }}
              />
            </View>
            <View style={[s.tarjeta, { paddingBottom: insets.bottom + 20 }]}>
            <Aparece activo={index === indice} orden={0}>
              <Text style={s.titulo}>
                {item.titulo}
                {'\n'}
                <Text style={s.resaltado}>{item.resaltado}</Text>
                </Text>
              </Aparece>
              <Aparece activo={index === indice} orden={1}>
              <Text style={s.texto}>{item.texto}</Text>
            <Text style={s.extra}>{item.extra}</Text>
              </Aparece>

                <Aparece activo={index === indice} orden={2}>
              <View style={s.clavesFila}>
                {item.claves.map((c) => (
                  <View key={c.texto} style={s.clave}>
                    <Ionicons name={c.icono} size={22} color={VERDE} />
                    <Text style={s.claveTexto}>{c.texto}</Text>
                  </View>
                ))}
            </View>
              </Aparece>

              <View style={s.espacio} />

              <View style={s.puntos}>
                {SLIDES.map((it, i) => (
                  <View key={it.id} style={[s.punto, i === index && s.puntoActivo]} />
                ))}
              </View>

              <TouchableOpacity style={s.boton} onPress={siguiente} activeOpacity={0.85}>
                <Text style={s.botonTexto}>{index === SLIDES.length - 1 ? 'Comenzar' : 'Continuar'}</Text>
                <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {!ultimo ? (
        <TouchableOpacity
          style={[s.omitir, { top: insets.top + 12 }]}
          onPress={onTerminar}
          hitSlop={10}
          activeOpacity={0.8}
        >
          <Text style={s.omitirTexto}>Omitir</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: CREMA },
  tarjeta: {
    flex: 1,
        marginTop: -40,
    backgroundColor: CREMA,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 28,
    paddingTop: 26,
  },
  titulo: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: OSCURO,
  },
  resaltado: { color: VERDE },
  texto: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: '#3A4A40',
  },
    extra: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: VERDE,
    fontWeight: '600',
  },
    clavesFila: { flexDirection: 'row', marginTop: 16 },
  clave: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#EEF4EA',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    marginHorizontal: 4,
  },
  claveTexto: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    color: OSCURO,
    textAlign: 'center',
  },
  espacio: { flex: 1 },
  puntos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  punto: {
    width: 9, height: 9, borderRadius: 5,
    backgroundColor: '#D5DBD2', marginHorizontal: 5,
  },
  puntoActivo: { backgroundColor: VERDE },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: VERDE,
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 28,
  },
  botonTexto: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  omitir: {
    position: 'absolute',
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  omitirTexto: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});