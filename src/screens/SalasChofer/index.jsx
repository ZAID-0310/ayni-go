import ChatPasajerosViaje from '../../components/ChatPasajerosViaje';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Animated,
  Linking,
  Modal,
} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSalasChofer } from '../../hooks/useSalasChofer';
import { useCalificaciones } from '../../hooks/useCalificaciones';
import ModalCalificar from '../../components/ModalCalificar';
import ResumenViajeChofer from '../../components/ResumenViajeChofer';
import useUbicacionesSala from '../../hooks/useUbicacionesSala';
import PinInicio from '../../components/PinInicio';
import PinFoto from '../../components/PinFoto';
import Avatar from '../../components/Avatar';
import styles, { colors } from './SalasChoferScreen.styles';

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN);

const TEXTO_ESTADO = {
  abierta_con_chofer: 'Sala abierta, sumando pasajeros',
  en_curso: 'Viaje en curso',
};

const km = (m) => (Number(m ?? 0) / 1000).toFixed(1);
const NOMBRE_PUNTO_PARTIDA = 'UTP Lima Sur'; // cámbialo si el punto definitivo es otro
const soles = (n) => `S/ ${Number(n ?? 0).toFixed(2)}`;

const mmss = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const TEXTO_PAGO = {
  pendiente: 'Sin marcar',
  pagado: 'Pagó',
  sin_pagar: 'No pagó',
};

function Cabecera({ titulo, subtitulo, onVolver }) {
  return (
    <View style={styles.cabecera}>
      {onVolver ? (
        <TouchableOpacity onPress={onVolver} activeOpacity={0.7} style={{ paddingVertical: 6, alignSelf: 'flex-start' }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.verde }}>← Volver</Text>
        </TouchableOpacity>
      ) : null}
      <Text style={styles.titulo}>{titulo}</Text>
      {subtitulo ? <Text style={styles.subtituloCabecera}>{subtitulo}</Text> : null}
    </View>
  );
}

function PuntoEstado({ color, pulsar }) {
  const opacidad = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!pulsar) {
      opacidad.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidad, { toValue: 0.25, duration: 700, useNativeDriver: true }),
        Animated.timing(opacidad, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulsar, opacidad]);

  return (
    <Animated.View
      style={[styles.puntoEstado, { backgroundColor: color, opacity: opacidad }]}
    />
  );
}

// Un color por tramo (evita azul = pasajeros, dorado/gris = estado de la parada)
const COLORES_TRAMO = ['#EA580C', '#7C3AED', '#0D9488', '#DB2777'];
const colorDeOrden = (orden) => COLORES_TRAMO[(Math.max(1, orden) - 1) % COLORES_TRAMO.length];

// Parte la ruta en tramos: origen → parada 1 → parada 2 → ...
function partirRuta(coordenadas, paradas) {
  if (!coordenadas?.length || !paradas?.length) return [];
  const masCercano = (p) => {
    let mejor = 0;
    let min = Infinity;
    coordenadas.forEach(([lng, lat], i) => {
      const d = (lng - p.lng) ** 2 + (lat - p.lat) ** 2;
      if (d < min) {
        min = d;
        mejor = i;
      }
    });
    return mejor;
  };
  const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);
  let desde = 0;
  return ordenadas.map((p, k) => {
    let hasta = masCercano(p);
    if (k === ordenadas.length - 1) hasta = coordenadas.length - 1; // la última llega hasta el final
    if (hasta <= desde) hasta = Math.min(desde + 1, coordenadas.length - 1);
    const tramo = { orden: p.orden, color: colorDeOrden(p.orden), coordenadas: coordenadas.slice(desde, hasta + 1) };
    desde = hasta;
    return tramo;
  });
}

// Distancia aproximada en metros entre dos puntos [lng, lat]
const distM = (a, b) => {
  const dx = (a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180) * 111320;
  const dy = (a[1] - b[1]) * 110574;
  return Math.sqrt(dx * dx + dy * dy);
};

// Corta los tramos en la posición del chofer: lo recorrido queda aparte.
// Solo busca hacia adelante (desdeIdx) y no corta si está a más de toleranciaM de la ruta.
function recortarTramos(tramos, pos, desdeIdx, toleranciaM = 150) {
  const todas = [];
  tramos.forEach((t, k) => t.coordenadas.forEach((c, j) => todas.push({ c, k, j })));
  if (todas.length === 0) return { restantes: tramos, recorrido: null, idx: 0 };

  let idx = Math.min(desdeIdx, todas.length - 1);
  if (pos) {
    let mejor = -1;
    let min = Infinity;
    for (let i = idx; i < todas.length; i++) {
      const d = distM(todas[i].c, [pos.lng, pos.lat]);
      if (d < min) {
        min = d;
        mejor = i;
      }
    }
    if (mejor >= 0 && min <= toleranciaM) idx = mejor;
  }
  if (idx === 0) return { restantes: tramos, recorrido: null, idx };

  const corte = todas[idx];
  const restantes = tramos
    .map((t, k) => {
      if (k < corte.k) return null;
      return k === corte.k ? { ...t, coordenadas: t.coordenadas.slice(corte.j) } : t;
    })
    .filter((t) => t && t.coordenadas.length >= 2);
  const recorrido = todas.slice(0, idx + 1).map((x) => x.c);
  return { restantes, recorrido: recorrido.length >= 2 ? recorrido : null, idx };
}
// Pin de una parada con foto; al cargar la foto se redibuja (Android la deja vacía la primera vez)
function PinParada({ parada, color, resaltado, atenuado }) {
  const ref = useRef(null);
  return (
    <Mapbox.PointAnnotation
      ref={ref}
            id={`parada-chofer-${parada.orden}-${resaltado ? 'a' : parada.bajo ? 'b' : 'n'}`}
      coordinate={[parada.lng, parada.lat]}
      anchor={{ x: 0.5, y: 1 }}
    >
      <PinFoto
        uri={parada.foto_url}
        orden={parada.orden}
        color={color}
        resaltado={resaltado}
        atenuado={atenuado}
        onCargada={() => ref.current?.refresh()}
      />
    </Mapbox.PointAnnotation>
  );
}

// Mapa del chofer: ruta real (GeoJSON) y paradas numeradas
function MapaChofer({ origen, ruta, paradas, actual, pasajeros = [], miUbicacion = null, recentrar = 0, estilo }) {
  const camara = useRef(null);

  const linea = useMemo(() => {
    try {
      return ruta ? JSON.parse(ruta) : null;
    } catch {
      return null;
    }
  }, [ruta]);

      // Clave estable: `paradas` llega como arreglo nuevo en cada refresco (2 s)
  const paradasKey = paradas.map((p) => `${p.orden}:${p.lat}:${p.lng}`).join('|');

  const tramos = useMemo(() => {
    const t = partirRuta(linea?.coordinates, paradas).filter((x) => x.coordenadas.length >= 2);
    if (t.length === 0 && linea?.coordinates?.length >= 2) {
      return [{ orden: 0, color: colors.verde, coordenadas: linea.coordinates }];
    }
    return t;
    }, [linea, paradasKey]); // eslint-disable-line react-hooks/exhaustive-deps

    const avance = useRef(0);
    const tramosPrevios = useRef(null);
    const corte = useMemo(() => {
      if (tramosPrevios.current !== tramos) {
        tramosPrevios.current = tramos; // ruta nueva: el avance vuelve a empezar
        avance.current = 0;
      }
      const r = recortarTramos(tramos, miUbicacion, avance.current);
      avance.current = r.idx;
      return r;
    }, [tramos, miUbicacion]);

  const clave = `${linea?.coordinates?.length ?? 0}-${paradas.length}`;

  useEffect(() => {
    const pts =
      linea?.coordinates ??
      [
        ...(origen ? [[origen.lng, origen.lat]] : []),
        ...paradas.map((p) => [p.lng, p.lat]),
      ];
    if (pts.length < 2) return;
    const todos = [...pts];
    if (recentrar > 0) {
      if (miUbicacion) todos.push([miUbicacion.lng, miUbicacion.lat]);
      pasajeros.forEach((p) => todos.push([p.lng, p.lat]));
    }
    const lngs = todos.map((p) => p[0]);
    const lats = todos.map((p) => p[1]);
    camara.current?.fitBounds(
      [Math.max(...lngs), Math.max(...lats)],
      [Math.min(...lngs), Math.min(...lats)],
      [40, 40, 40, 40],
      600
    );
    }, [clave, recentrar]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!origen) return null;

  return (
    <View style={[styles.mapa, estilo]}>
      <Mapbox.MapView style={{ flex: 1 }}>
        <Mapbox.Camera
          ref={camara}
          defaultSettings={{ centerCoordinate: [origen.lng, origen.lat], zoomLevel: 12 }}
        />
        {tramos.length > 0 ? (
          <Mapbox.ShapeSource
            id="rutaChofer"
            shape={{
              type: 'FeatureCollection',
                            features: [
                ...(corte.recorrido
                  ? [
                      {
                        type: 'Feature',
                        geometry: { type: 'LineString', coordinates: corte.recorrido },
                        properties: { color: '#C9C5B8' },
                      },
                    ]
                  : []),
                ...corte.restantes.map((t) => ({
                  type: 'Feature',
                  geometry: { type: 'LineString', coordinates: t.coordenadas },
                  properties: { color: t.color },
                })),
              ],
            }}
          >
            {/* Borde blanco para que la ruta resalte sobre las calles */}
            <Mapbox.LineLayer
              id="rutaChoferBorde"
              style={{ lineColor: '#FFFFFF', lineWidth: 9, lineCap: 'round', lineJoin: 'round' }}
            />
            <Mapbox.LineLayer
              id="rutaChoferLinea"
              aboveLayerID="rutaChoferBorde"
                style={{ lineColor: ['get', 'color'], lineWidth: 5, lineCap: 'round', lineJoin: 'round' }}
            />
          </Mapbox.ShapeSource>
        ) : null}

        <Mapbox.PointAnnotation
          id="origenChofer"
          coordinate={[origen.lng, origen.lat]}
          anchor={{ x: 0.5, y: 1 }}
        >
          <PinInicio />
        </Mapbox.PointAnnotation>

        <Mapbox.ShapeSource
          id="paradasChofer"
          shape={{
            type: 'FeatureCollection',
            features: paradas.map((p) => ({
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
              properties: {
                orden: String(p.orden),
                color: p.bajo
                  ? colors.gris
                  : actual?.pasajero_id === p.pasajero_id
                    ? colors.dorado
                    : colorDeOrden(p.orden),
                textoColor:
                  !p.bajo && actual?.pasajero_id === p.pasajero_id
                    ? colors.verdeProfundo
                    : '#FFFFFF',
              },
            })),
          }}
        >
        {paradas.map((p) => {
          const esActual = !p.bajo && actual?.pasajero_id === p.pasajero_id;
          return (
            <PinParada
              key={`${p.orden}-${esActual ? 'a' : p.bajo ? 'b' : 'n'}`}
              parada={p}
              color={p.bajo ? colors.gris : esActual ? colors.dorado : colorDeOrden(p.orden)}
              resaltado={esActual}
              atenuado={!!p.bajo}
            />
          );
        })}
        </Mapbox.ShapeSource>

          {miUbicacion ? (
          <Mapbox.ShapeSource
            id="miPosicion"
            shape={{
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [miUbicacion.lng, miUbicacion.lat] },
              properties: {},
            }}
          >
            <Mapbox.CircleLayer
              id="miHalo"
              style={{ circleRadius: 18, circleColor: colors.verde, circleOpacity: 0.2 }}
            />
            <Mapbox.CircleLayer
              id="miPunto"
              style={{
                circleRadius: 8,
                circleColor: colors.verde,
                circleStrokeColor: '#FFFFFF',
                circleStrokeWidth: 3,
              }}
            />
          </Mapbox.ShapeSource>
        ) : null}

        {pasajeros.length > 0 ? (
          <Mapbox.ShapeSource
            id="pasajerosEnVivo"
            shape={{
              type: 'FeatureCollection',
              features: pasajeros.map((p) => ({
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
                properties: { id: String(p.pasajero_id) },
              })),
            }}
          >
            <Mapbox.CircleLayer
              id="pasajerosHalo"
              style={{ circleRadius: 18, circleColor: '#2563EB', circleOpacity: 0.2 }}
            />
            <Mapbox.CircleLayer
              id="pasajerosPunto"
              style={{
                circleRadius: 8,
                circleColor: '#2563EB',
                circleStrokeColor: '#FFFFFF',
                circleStrokeWidth: 3,
              }}
            />
          </Mapbox.ShapeSource>
        ) : null}
      </Mapbox.MapView>
    </View>
  );
}

// Mapa pequeño del modal: ruta de la sala + destino del candidato
function MapaCandidato({ origen, ruta, destino, paradas = [] }) {
  const linea = useMemo(() => {
    try {
      return ruta ? JSON.parse(ruta) : null;
    } catch {
      return null;
    }
  }, [ruta]);

  const pts = [
    ...(linea?.coordinates ?? (origen ? [[origen.lng, origen.lat]] : [])),
    [destino.lng, destino.lat],
  ];
  const lngs = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  const ne = [Math.max(...lngs) + 0.0005, Math.max(...lats) + 0.0005];
  const sw = [Math.min(...lngs) - 0.0005, Math.min(...lats) - 0.0005];

  return (
    <View style={{ height: 240, borderRadius: 14, overflow: 'hidden', marginBottom: 12 }}>
      <Mapbox.MapView style={{ flex: 1 }} scrollEnabled zoomEnabled pitchEnabled={false} rotateEnabled={false}>
        <Mapbox.Camera
          bounds={{ ne, sw, paddingTop: 30, paddingBottom: 30, paddingLeft: 30, paddingRight: 30 }}
          animationDuration={0}
        />
        {linea?.coordinates?.length >= 2 ? (
          <Mapbox.ShapeSource
            id="rutaCandidato"
            shape={{
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: linea.coordinates },
              properties: {},
            }}
          >
            <Mapbox.LineLayer
              id="rutaCandidatoBorde"
              style={{ lineColor: '#FFFFFF', lineWidth: 8, lineCap: 'round', lineJoin: 'round' }}
            />
            <Mapbox.LineLayer
              id="rutaCandidatoLinea"
              aboveLayerID="rutaCandidatoBorde"
              style={{ lineColor: colors.verde, lineWidth: 4, lineCap: 'round', lineJoin: 'round' }}
            />
          </Mapbox.ShapeSource>
        ) : null}

        {paradas.length > 0 ? (
          <Mapbox.ShapeSource
            id="paradasCandidato"
            shape={{
              type: 'FeatureCollection',
              features: paradas.map((p) => ({
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
                properties: {},
              })),
            }}
          >
            <Mapbox.CircleLayer
              id="paradasCandidatoPunto"
              style={{
                circleRadius: 5,
                circleColor: colors.verde,
                circleStrokeColor: '#FFFFFF',
                circleStrokeWidth: 2,
              }}
            />
          </Mapbox.ShapeSource>
        ) : null}

        {origen ? (
          <Mapbox.PointAnnotation
            id="origenCandidato"
            coordinate={[origen.lng, origen.lat]}
            anchor={{ x: 0.5, y: 1 }}
          >
            <PinInicio />
          </Mapbox.PointAnnotation>
        ) : null}

        <Mapbox.ShapeSource
          id="destinoCandidato"
          shape={{
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [destino.lng, destino.lat] },
            properties: {},
          }}
        >
          <Mapbox.CircleLayer
            id="destinoCandidatoHalo"
            style={{ circleRadius: 16, circleColor: '#DC2626', circleOpacity: 0.25 }}
          />
          <Mapbox.CircleLayer
            id="destinoCandidatoPunto"
            style={{
              circleRadius: 8,
              circleColor: '#DC2626',
              circleStrokeColor: '#FFFFFF',
              circleStrokeWidth: 3,
            }}
          />
        </Mapbox.ShapeSource>
      </Mapbox.MapView>
    </View>
  );
}

export default function SalasChoferScreen({ onVolver }) {
  const insets = useSafeAreaInsets();
  const [recentrar, setRecentrar] = useState(0);
  const {
    solicitudes,
    viaje,
    candidatos,
    segundosRestantes,
    errorLista,
    errorAccion,
    cargandoInicial,
    procesando,
    permisoUbicacion,
    errorUbicacion,
    miUbicacion,
    aceptarSala,
    rechazarSala,
    aprobarCandidato,
    descartarCandidato,
    iniciarViaje,
    marcarBajada,
    finalizarViaje,
       resumen,
    cerrarResumen,
  } = useSalasChofer();

  const cal = useCalificaciones();

  useEffect(() => {
    if (resumen?.sala_id) cal.abrir(resumen.sala_id);
  }, [resumen?.sala_id]);

  const hayViajeActivo =
    viaje?.estado === 'abierta_con_chofer' || viaje?.estado === 'en_curso';
  const { pasajeros: pasajerosEnVivo } = useUbicacionesSala(
    
    viaje?.sala_id ?? viaje?.id ?? null,
    hayViajeActivo
  );
  

  const cerrarYVolver = () => {
    cal.cerrar();
    cerrarResumen();
    onVolver?.();
  };

  if (cargandoInicial) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color={colors.verde} />
        </View>
      </SafeAreaView>
    );
  }

  const mensajeError = errorAccion ?? errorLista;
  
  const avisoUbicacion =
    permisoUbicacion === 'denegado'
      ? 'Activa el permiso de ubicación para recibir solicitudes (Ajustes → Apps → Ayni Go → Permisos).'
      : errorUbicacion
        ? 'No pudimos obtener tu ubicación. Activa la ubicación del dispositivo para recibir solicitudes.'
        : null;

  // ---------- Resumen del viaje terminado (nuevo diseño) ----------
  if (resumen) {
    return (
      <>
        <ResumenViajeChofer
          resumen={resumen}
          textoPago={TEXTO_PAGO}
          onCerrar={cerrarYVolver}
        />
        <ModalCalificar
          visible={cal.visible}
          pendientes={cal.pendientes}
          error={cal.error}
          onCalificar={(usuarioId, estrellas, comentario) =>
            cal.calificar(resumen.sala_id, usuarioId, estrellas, comentario)
          }
          onCerrar={cal.cerrar}
        />
      </>
    );
  }

  // ---------- Resumen del viaje terminado (diseño anterior, sin uso) ----------
  if (resumen) {
    const lista = resumen.pasajeros ?? [];
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
                    contentContainerStyle={[styles.contenido, { paddingBottom: 48 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          <Cabecera onVolver={cerrarYVolver} titulo="Viaje finalizado" />
          <View style={styles.card}>
            <Text style={styles.seccionTitulo}>Resumen de cobro</Text>
            <View style={styles.resumenFila}>
              <Text style={styles.resumenLabel}>Total esperado</Text>
              <Text style={styles.resumenValor}>{soles(resumen.total_esperado)}</Text>
            </View>
            <View style={styles.resumenFila}>
              <Text style={styles.resumenLabel}>Cobrado</Text>
              <Text style={[styles.resumenValor, styles.resumenOk]}>{soles(resumen.total_cobrado)}</Text>
            </View>
            <View style={styles.resumenFila}>
              <Text style={styles.resumenLabel}>Sin cobrar</Text>
              <Text style={[styles.resumenValor, styles.resumenMal]}>{soles(resumen.total_sin_cobrar)}</Text>
            </View>
          </View>

          <Text style={styles.subtitulo}>Pasajeros</Text>
          <View style={styles.card}>
            {lista.map((p, i) => (
              <View key={i} style={styles.paradaCard}>
                <View style={styles.paradaTop}>
                  <View style={styles.paradaTextos}>
                    <Text style={styles.paradaDir}>{p.direccion || 'Sin referencia'}</Text>
                    <Text style={styles.paradaSub}>{p.nombre}</Text>
                    <Text
                      style={[
                        styles.etiqueta,
                        p.estado_pago === 'pagado' ? styles.etiquetaOk : styles.etiquetaMal,
                      ]}
                    >
                      {TEXTO_PAGO[p.estado_pago] ?? p.estado_pago}
                    </Text>
                  </View>
                  <Text style={styles.paradaMonto}>{soles(p.monto)}</Text>
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.btn, styles.btnPrimario, { flex: 0, marginTop: 14 }]}
            onPress={cerrarYVolver}
            activeOpacity={0.8}
          >
            <Text style={styles.btnTexto}>Listo</Text>
          </TouchableOpacity>
        </ScrollView>

        <ModalCalificar
          visible={cal.visible}
          pendientes={cal.pendientes}
          error={cal.error}
          onCalificar={(usuarioId, estrellas, comentario) =>
            cal.calificar(resumen.sala_id, usuarioId, estrellas, comentario)
          }
          onCerrar={cal.cerrar}
        />
      </SafeAreaView>
    );
  }

  // ---------- Con sala ----------
  if (viaje) {
    const libres = viaje.capacidad - viaje.pasajeros;
    const ventanaAbierta = segundosRestantes != null && segundosRestantes > 0;
    const paradas = viaje.paradas ?? [];
    const enCurso = viaje.estado === 'en_curso';
    const actual = paradas.find((p) => !p.bajo) ?? null;
    const candidato = candidatos[0] ?? null;

    const abrirWaze = (p) =>
      Linking.openURL(`https://waze.com/ul?ll=${p.lat},${p.lng}&navigate=yes`).catch(() => {});
    const abrirGoogle = (p) =>
      Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`
      ).catch(() => {});

    return (
      <SafeAreaView style={styles.safeArea}>
        {paradas.length > 0 ? (
          <MapaChofer
            origen={viaje.origen}
            ruta={viaje.ruta}
            paradas={paradas}
            actual={enCurso ? actual : null}
            pasajeros={pasajerosEnVivo ?? []}
                        miUbicacion={miUbicacion}
            recentrar={recentrar}
            estilo={{ height: 340, marginTop: 0, marginBottom: 0, marginHorizontal: 0, borderRadius: 0 }}
          />
        ) : null}
        {paradas.length > 0 ? (
          <TouchableOpacity
            style={{
              position: 'absolute',
              right: 16,
              top: 16,
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
              elevation: 6,
              zIndex: 10,
            }}
            onPress={() => setRecentrar((n) => n + 1)}
            activeOpacity={0.8}
          >
            <Ionicons name="locate" size={22} color={colors.verde} />
          </TouchableOpacity>
        ) : null}
                <ScrollView
          style={[
            styles.scroll,
            {
              marginTop: -24,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              overflow: 'hidden',
              backgroundColor: '#FAF7EE',
              elevation: 8,
            },
          ]}
          contentContainerStyle={[styles.contenido, { paddingTop: 20, paddingBottom: 48 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.estadoPildora, { marginTop: 0 }]}>
            <PuntoEstado color={colors.verde} pulsar={viaje.estado === 'abierta_con_chofer'} />
            <Text style={styles.estadoPildoraTexto}>
              {TEXTO_ESTADO[viaje.estado] ?? viaje.estado}
            </Text>
          </View>

          {viaje.estado === 'abierta_con_chofer' ? (
          <View style={styles.card}>
            <View style={styles.cuposEncabezado}>
              <Text style={styles.seccionTitulo}>Pasajeros</Text>
              <Text style={styles.cuposResumen}>
                {viaje.pasajeros} de {viaje.capacidad}
              </Text>
            </View>
            <View style={styles.asientosFila}>
              {Array.from({ length: viaje.capacidad }).map((_, i) => (
                <View
                key={i}
                style={[styles.asiento, i < viaje.pasajeros && styles.asientoLleno]}
              >
                {paradas[i] ? (
                  <Avatar
                    uri={paradas[i].foto_url}
                    nombre={String(paradas[i].orden)}
                    tamano={36}
                    style={{
                      borderWidth: 2,
                      borderColor: paradas[i].bajo ? colors.gris : colorDeOrden(paradas[i].orden),
                      opacity: paradas[i].bajo ? 0.4 : 1,
                    }}
                  />
                ) : (
                  <Text style={styles.asientoTexto}>{i < viaje.pasajeros ? '👤' : ''}</Text>
                )}
              </View>
              ))}
            </View>
            <Text style={styles.cuposDetalle}>
              {libres === 0
                ? 'Sala completa'
                : `${libres} ${libres === 1 ? 'cupo libre' : 'cupos libres'}`}
            </Text>

            {viaje.estado === 'abierta_con_chofer' && segundosRestantes != null ? (
              <View style={[styles.chipTiempo, !ventanaAbierta && styles.chipTiempoFin]}>
                <Text style={[styles.chipTiempoTexto, !ventanaAbierta && styles.chipTiempoFinTexto]}>
                  {ventanaAbierta
                    ? `⏱️ Tiempo para sumar pasajeros: ${mmss(segundosRestantes)}`
                    : 'La ventana para sumar pasajeros terminó'}
                </Text>
              </View>
            ) : null}

            <View style={styles.separador} />

            <Text style={styles.seccionTitulo}>
              {enCurso ? 'Total del viaje' : 'Total estimado'}
            </Text>
            <Text style={styles.precioGrande}>{soles(viaje.precio_general)}</Text>
          </View>


          ) : null}

        {viaje.estado === 'abierta_con_chofer' ? (
          <ChatPasajerosViaje salaId={viaje.sala_id ?? viaje.id} />
        ) : null}

        {/* Iniciar viaje */}
          {viaje.estado === 'abierta_con_chofer' ? (
            <TouchableOpacity
              style={[
                styles.btn,
                styles.btnPrimario,
                { flex: 0, marginBottom: 12 },
                (procesando || !viaje.ruta) && { opacity: 0.6 },
              ]}
              onPress={iniciarViaje}
              disabled={procesando || !viaje.ruta}
              activeOpacity={0.8}
            >
              <Text style={styles.btnTexto}>
                {viaje.ruta
                  ? `Iniciar viaje (${viaje.pasajeros} ${
                      viaje.pasajeros === 1 ? 'pasajero' : 'pasajeros'
                    })`
                  : 'Trazando ruta…'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Navegación a la parada actual */}
          {enCurso && actual ? (
            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>Siguiente parada ({actual.orden})</Text>
              <Text style={[styles.paradaDir, { fontSize: 16, marginTop: 4 }]}>
                {actual.direccion || 'Sin referencia'}
              </Text>
              <View style={styles.fila}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnContorno]}
                  onPress={() => abrirWaze(actual)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnTextoVerde}>Waze</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnContorno]}
                  onPress={() => abrirGoogle(actual)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnTextoVerde}>Google Maps</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Paradas */}
          {enCurso && paradas.length > 0 ? (
            <>
              <Text style={styles.subtitulo}>Paradas</Text>
              <View style={styles.card}>
                {paradas.map((p) => {
                  const esActual = enCurso && actual?.pasajero_id === p.pasajero_id;
                  return (
                    <View
                      key={p.pasajero_id}
                      style={[styles.paradaCard, esActual && styles.paradaCardActual]}
                    >
                      <View style={styles.paradaTop}>
                        <Avatar
                          uri={p.foto_url}
                          nombre={String(p.orden)}
                          tamano={40}
                          style={{
                            marginRight: 10,
                            borderWidth: esActual ? 3 : 2,
                            borderColor: p.bajo ? colors.gris : esActual ? colors.dorado : colorDeOrden(p.orden),
                            opacity: p.bajo ? 0.5 : 1,
                          }}
                        />
                        <View style={styles.paradaTextos}>
                          <Text
                            style={[styles.paradaDir, p.bajo && styles.paradaDirBajo]}
                            numberOfLines={2}
                          >
                            {p.direccion || 'Sin referencia'}
                          </Text>
                          <Text style={styles.paradaSub}>{p.nombre}</Text>
                          {p.comentario && !p.bajo ? (
                            <View style={{ marginTop: 6, padding: 8, borderRadius: 8, backgroundColor: '#FAF7EE' }}>
                              <Text style={styles.paradaSub}>{'💬 ' + p.comentario}</Text>
                            </View>
                          ) : null}
                          {p.bajo ? (
                            <Text
                              style={[
                                styles.etiqueta,
                                p.estado_pago === 'pagado' ? styles.etiquetaOk : styles.etiquetaMal,
                              ]}
                            >
                              {p.estado_pago === 'pagado' ? 'Bajó y pagó' : 'Bajó sin pagar'}
                            </Text>
                          ) : null}
                        </View>
                        <Text style={styles.paradaMonto}>{soles(p.monto)}</Text>
                      </View>

                      {enCurso && !p.bajo ? (
                        <View style={styles.fila}>
                          <TouchableOpacity
                            style={[styles.btn, styles.btnPrimario, procesando && { opacity: 0.6 }]}
                            onPress={() => marcarBajada(p.pasajero_id, true)}
                            disabled={procesando}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.btnTexto}>Bajó y pagó</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.btn, styles.btnPeligro, procesando && { opacity: 0.6 }]}
                            onPress={() => marcarBajada(p.pasajero_id, false)}
                            disabled={procesando}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.btnTextoPeligro}>Bajó sin pagar</Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Finalizar manual */}
          {enCurso ? (
            <TouchableOpacity
              style={[
                styles.btn,
                styles.btnSecundario,
                { flex: 0, marginTop: 4 },
                procesando && { opacity: 0.6 },
              ]}
              onPress={finalizarViaje}
              disabled={procesando}
              activeOpacity={0.8}
            >
              <Text style={styles.btnTextoVerde}>Finalizar viaje</Text>
            </TouchableOpacity>
          ) : null}

          {mensajeError ? <Text style={styles.textoError}>{mensajeError}</Text> : null}
          {avisoUbicacion ? <Text style={styles.textoError}>{avisoUbicacion}</Text> : null}

          {/* Candidato: modal estilo Uber, uno por uno */}
        <Modal
          visible={
            viaje.estado === 'abierta_con_chofer' && ventanaAbierta && libres > 0 && !!candidato
          }
          transparent
          animationType="slide"
          onRequestClose={() => {}}
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
            {candidato ? (
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 20,
                  paddingBottom: 20 + insets.bottom,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                  <Avatar
                    uri={candidato.foto_url}
                    nombre="📍"
                    tamano={56}
                    style={{ marginRight: 12, borderWidth: 2, borderColor: colors.verde }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.seccionTitulo}>Nuevo pasajero en tu ruta</Text>
                    {candidatos.length > 1 ? (
                      <Text style={styles.paradaSub}>
                        1 de {candidatos.length} solicitudes
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Text style={styles.seccionTitulo}>Punto de partida</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: colors.verde,
                      marginRight: 8,
                    }}
                  />
                  <Text style={[styles.solicitudDestino, { flex: 1 }]} numberOfLines={2}>
                    {viaje.origen_direccion || NOMBRE_PUNTO_PARTIDA}
                  </Text>
                </View>
                              

                <Text style={styles.seccionTitulo}>Destino</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: colors.verde,
                    marginRight: 8,
                  }}
                />
                <Text style={[styles.solicitudDestino, { flex: 1 }]} numberOfLines={3}>
                  {candidato.direccion || 'Sin referencia'}
                </Text>
              </View>

                <View style={styles.chip}>
                  <Text style={styles.chipTexto}>
                    A {km(candidato.distancia_al_origen_m)} km del punto de partida
                  </Text>
                </View>

                {candidato.precio_estimado != null ? (
                  <View style={[styles.chip, { marginTop: 8 }]}>
                    <Text style={styles.chipTexto}>
                      Pagaría aprox. {soles(candidato.precio_estimado)}
                    </Text>
                  </View>
                ) : null}

                {candidato.comentario ? (
                  <View style={{ marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: '#FAF7EE' }}>
                    <Text style={styles.seccionTitulo}>Comentario del pasajero</Text>
                    <Text style={styles.solicitudDestino}>{candidato.comentario}</Text>
                  </View>
                ) : null}

                <View style={[styles.filaBotones, { marginTop: 16 }]}>
                  <TouchableOpacity
                    style={[styles.botonMitad, styles.botonNeutro]}
                    onPress={() => descartarCandidato(candidato.solicitud_id)}
                    disabled={procesando}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.botonNeutroTexto}>Descartar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.botonMitad, styles.boton, procesando && { opacity: 0.6 }]}
                    onPress={() => aprobarCandidato(candidato.solicitud_id)}
                    disabled={procesando}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.botonTexto}>Aprobar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>
        </Modal>
          
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Sin sala: solicitudes que puede aceptar ----------
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
                  contentContainerStyle={[styles.contenido, { paddingBottom: 48 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <Cabecera
          onVolver={onVolver}
          titulo="Solicitudes"
          subtitulo="Pasajeros que esperan un chofer"
        />

        {mensajeError ? <Text style={styles.textoError}>{mensajeError}</Text> : null}
        {avisoUbicacion ? <Text style={styles.textoError}>{avisoUbicacion}</Text> : null}

        {!mensajeError && !avisoUbicacion && solicitudes.length === 0 ? (
          <View style={styles.vacio}>
            <View style={styles.vacioCirculo}>
              <Text style={styles.vacioEmoji}>🚗</Text>
            </View>
            <Text style={styles.vacioTitulo}>No hay solicitudes por ahora</Text>
            <View style={styles.buscandoFila}>
              <PuntoEstado color={colors.dorado} pulsar />
              <Text style={styles.buscandoTexto}>Se actualiza solo</Text>
            </View>
            <Text style={styles.buscandoTexto}>
              Recibes solicitudes cuando estás a menos de 5 km del punto de partida.
            </Text>
          </View>
        ) : null}

        {solicitudes.map((s) => {
          const destino = s.destinos?.[0];
          return (
            <View key={s.sala_id} style={styles.card}>
              <View style={styles.solicitudEncabezado}>
                <View style={styles.pinCirculo}>
                  <Text style={styles.pinEmoji}>📍</Text>
                </View>
                <View style={styles.solicitudInfo}>
                  <Text style={styles.seccionTitulo}>Destino</Text>
                  <Text style={styles.solicitudDestino} numberOfLines={2}>
                    {destino?.direccion || 'Sin referencia'}
                  </Text>
                </View>
              </View>
              {s.origen_direccion ? (
                <View style={[styles.chip, { marginBottom: 8 }]}>
                  <Text style={styles.chipTexto}>{'Recogida: ' + s.origen_direccion}</Text>
                </View>
              ) : null}
              <View style={styles.chip}>
                <Text style={styles.chipTexto}>
                  A {km(s.distancia_max_m)} km del punto de partida
                </Text>
              </View>
              {s.precio_estimado != null ? (
                <View style={[styles.chip, { marginTop: 8 }]}>
                  <Text style={styles.chipTexto}>
                    Precio estimado: {soles(s.precio_estimado)}
                  </Text>
                </View>
              ) : null}

              {s.comentario ? (
                <View style={{ marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: '#FAF7EE' }}>
                  <Text style={styles.seccionTitulo}>Comentario del pasajero</Text>
                  <Text style={styles.solicitudDestino}>{s.comentario}</Text>
                </View>
              ) : null}
              <View style={styles.filaBotones}>
                <TouchableOpacity
                  style={[styles.botonMitad, styles.botonNeutro]}
                  onPress={() => rechazarSala(s.sala_id)}
                  disabled={procesando}
                  activeOpacity={0.8}
                >
                  <Text style={styles.botonNeutroTexto}>Descartar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.botonMitad, styles.boton]}
                  onPress={() => aceptarSala(s.sala_id)}
                  disabled={procesando}
                  activeOpacity={0.8}
                >
                  <Text style={styles.botonTexto}>Aceptar</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}