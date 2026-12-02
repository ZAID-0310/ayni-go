import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const VERDE = '#0F5132';
const CREMA = '#FAF7EE';
const VERDE_SUAVE = '#DCEBDD';

// BORRADOR: debe revisarlo un abogado. Completar los textos entre corchetes.
const TERMINOS = [
  { t: '1. Objeto', p: 'Ayni Go es una aplicación que conecta a estudiantes que necesitan movilizarse con choferes que ofrecen el servicio, y permite compartir el viaje y repartir su costo. Ayni Go facilita el contacto y el registro del viaje; el servicio de transporte lo presta el chofer.' },
  { t: '2. Cuenta y requisitos', p: 'Para usar la app debes registrarte con datos verdaderos. Los pasajeros usan un correo válido y los choferes presentan su vehículo y documentos, que son revisados. Eres responsable de la actividad de tu cuenta y de mantener tu contraseña en reserva.' },
  { t: '3. Uso del servicio', p: 'Debes usar la app de buena fe, tratar con respeto a las demás personas y cumplir las normas de tránsito. Está prohibido suplantar a otra persona, usar la app para fines ilegales o dañar el servicio.' },
  { t: '4. Precios y pagos', p: 'El precio de cada viaje se muestra antes de solicitarlo y puede bajar si se suman más pasajeros en la misma ruta; nunca sube por compartir. El pasajero paga al chofer en efectivo y la app solo registra el pago. El monto final puede variar por pocos céntimos.' },
  { t: '5. Comisión y recargas del chofer', p: 'Por cada viaje finalizado, el chofer paga a Ayni Go una comisión que se descuenta de su saldo prepagado. El porcentaje vigente se muestra en la pantalla «Mi saldo». El chofer puede recargar su saldo con Yape a través de Mercado Pago. El saldo es de uso interno en la app. El saldo recargado no es reembolsable ni retirable, salvo error de cobro comprobado, que se revisa por soporte.' },
  { t: '6. Seguridad', p: 'La app ofrece funciones como botón de emergencia, seguimiento del viaje y chat previo al viaje. No sustituyen a los servicios de emergencia. Ante un peligro real, llama a las autoridades.' },
  { t: '7. Responsabilidad', p: 'Ayni Go no es responsable por pérdidas, daños o incidentes ocurridos durante el viaje, en la medida que la ley lo permita. Los objetos perdidos pueden reportarse desde la app, sin garantía de recuperación.' },
  { t: '8. Suspensión de cuentas', p: 'Podemos suspender o cerrar cuentas que incumplan estos términos, por ejemplo por pagos pendientes reiterados, información falsa o conductas que pongan en riesgo a otras personas.' },
  { t: '9. Notificaciones y promociones', p: 'Ayni Go te envía avisos del servicio, como chofer cerca o mensajes nuevos, que no se pueden desactivar mientras uses la app. También puede enviarte promociones por notificación. Puedes desactivarlas cuando quieras en Configuración, con el interruptor «Recibir promociones».' },
  { t: '10. Contactos de confianza y compartir tu viaje', p: 'Puedes guardar contactos de confianza en tu celular. Esos datos no se envían a nuestros servidores. Al tocar «Compartir mi viaje», la app abre WhatsApp con los datos del viaje ya escritos y tú decides si los envías. Antes de guardar a una persona, asegúrate de que está de acuerdo en recibir esa información.' },
  { t: '11. Ubicación', p: 'Para conectar pasajeros y choferes usamos la ubicación del celular. En el chofer, la ubicación puede seguir activa en segundo plano mientras tenga un viaje en curso, y se muestra una notificación fija mientras ocurre. El chofer puede dejar de compartirla finalizando el viaje o cerrando sesión.' },
  { t: '12. Cambios', p: 'Podemos actualizar estos términos. Si el cambio es importante, te pediremos aceptarlos de nuevo. Contacto: soporte.aynigo@gmail.com.' },
];

const PRIVACIDAD = [
  { t: '1. Responsable', p: 'Ayni Go (RUC 20000000001, dato de PRUEBA) es responsable del tratamiento de tus datos personales en Ayni Go. Contacto: soporte.aynigo@gmail.com.' },
  { t: '2. Datos que recopilamos', p: 'Nombre, correo, celular y rol (pasajero o chofer); foto de perfil; documentos y datos del vehículo del chofer; ubicación del dispositivo; direcciones de origen y destino; historial de viajes y pagos registrados; mensajes del chat del viaje y de soporte; y los datos de recarga del chofer.' },
  { t: '3. Ubicación', p: 'Usamos tu ubicación para buscar viajes, mostrar el recorrido y avisarte cuando estés cerca de tu destino. El chofer comparte su ubicación mientras trabaja, incluso con la app en segundo plano. El pasajero la comparte solo mientras espera a su chofer.' },
  { t: '4. Para qué usamos tus datos', p: 'Para crear tu cuenta, ofrecer y mejorar el servicio, calcular precios, registrar pagos, dar soporte, atender reportes de objetos perdidos, y cuidar la seguridad de las personas usuarias.' },
  { t: '5. Con quién los compartimos', p: 'Tu nombre, foto y destino se muestran a la otra parte del viaje. No mostramos tu número de celular a otros usuarios. Usamos proveedores para operar la app (alojamiento y base de datos, mapas y procesamiento de recargas con Mercado Pago). Podemos entregar datos a las autoridades cuando la ley lo exija.' },
  { t: '6. Conservación', p: 'Conservamos tus datos mientras tengas cuenta y el tiempo necesario para cumplir obligaciones legales. Tras cerrar tu cuenta, algunos datos pueden conservarse el tiempo que exija la ley aplicable.' },
  { t: '7. Tus derechos', p: 'Puedes pedir acceso, rectificación, cancelación u oposición sobre tus datos escribiendo a soporte.aynigo@gmail.com, conforme a la normativa peruana de protección de datos personales.' },
    { t: '8. Seguridad de la información', p: 'Aplicamos medidas técnicas para proteger tus datos, pero ningún sistema es totalmente infalible. Protege tu contraseña y tu dispositivo.' },
  { t: '9. Notificaciones y promociones', p: 'Usamos tu token de notificaciones para enviarte avisos del servicio, como chofer cerca o mensajes nuevos. También podemos enviarte promociones por notificación. Puedes desactivarlas en Configuración, con el interruptor «Recibir promociones». Los avisos del servicio no se pueden desactivar mientras uses la app.' },
  { t: '10. Contactos de confianza', p: 'Los contactos de confianza que guardas (nombre y celular) se almacenan solo en tu celular y no se envían a nuestros servidores. Al compartir tu viaje, la app abre WhatsApp con los datos del viaje y tú decides si los envías. WhatsApp tiene su propia política de privacidad.' },
  { t: '11. Ubicación en segundo plano', p: 'Mientras un chofer tiene un viaje en curso, su ubicación puede seguir compartiéndose con la app en segundo plano, y se muestra una notificación fija. Esa ubicación se muestra al pasajero de ese viaje. Al finalizar el viaje o cerrar sesión, deja de compartirse.' },
];

const PASOS = {
  1: {
    icono: 'document-text-outline',
    titulo: 'Términos y Condiciones',
    secciones: TERMINOS,
    acepto: 'He leído y acepto los Términos y Condiciones',
    boton: 'Aceptar y continuar',
  },
  2: {
    icono: 'shield-checkmark-outline',
    titulo: 'Política de Privacidad',
    secciones: PRIVACIDAD,
    acepto: 'He leído y acepto la Política de Privacidad',
    boton: 'Aceptar y comenzar',
  },
};

export default function TerminosScreen({ onAceptar }) {
  const insets = useSafeAreaInsets();
  const [paso, setPaso] = useState(1);
  const [marcado, setMarcado] = useState(false);
  const d = PASOS[paso];

  const continuar = () => {
    if (!marcado) return;
    if (paso === 1) {
      setPaso(2);
      setMarcado(false);
    } else {
      onAceptar();
    }
  };

  return (
    <View style={s.raiz}>
      <View style={[s.cabecera, { paddingTop: insets.top + 16 }]}>
        <View style={s.icono}>
          <Ionicons name={d.icono} size={26} color="#FFFFFF" />
        </View>
        <Text style={s.paso}>PASO {paso} DE 2</Text>
        <Text style={s.titulo}>{d.titulo}</Text>
      </View>

      <View style={s.tarjeta}>
        <ScrollView key={paso} showsVerticalScrollIndicator contentContainerStyle={s.tarjetaInterior}>
          <Text style={s.intro}>Lee con atención antes de continuar.</Text>
          {d.secciones.map((sec) => (
            <View key={sec.t} style={s.seccion}>
              <Text style={s.seccionTitulo}>{sec.t}</Text>
              <Text style={s.seccionTexto}>{sec.p}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={s.pie}>
        <TouchableOpacity style={s.acepto} onPress={() => setMarcado(!marcado)} activeOpacity={0.7}>
          <Ionicons
            name={marcado ? 'checkbox' : 'square-outline'}
            size={26}
            color={marcado ? VERDE : '#8A8A8A'}
          />
          <Text style={s.aceptoTexto}>{d.acepto}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.boton, !marcado && s.botonOff]}
          onPress={continuar}
          disabled={!marcado}
          activeOpacity={0.85}
        >
          <Text style={s.botonTexto}>{d.boton}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: CREMA },
  cabecera: {
    backgroundColor: VERDE,
    alignItems: 'center',
    paddingBottom: 56,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  icono: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  paso: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.75)', letterSpacing: 1.5 },
  titulo: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 4, textAlign: 'center' },
  tarjeta: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: -36,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    overflow: 'hidden',
  },
  tarjetaInterior: { padding: 20 },
  intro: { fontSize: 13, color: '#777', marginBottom: 14 },
  seccion: { marginBottom: 18 },
  seccionTitulo: { fontSize: 15, fontWeight: '800', color: VERDE, marginBottom: 4 },
  seccionTexto: { fontSize: 14, color: '#333', lineHeight: 21 },
  pie: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: CREMA,
  },
  acepto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: VERDE_SUAVE,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  aceptoTexto: { flex: 1, fontSize: 14, color: VERDE, fontWeight: '600', marginLeft: 10 },
  boton: {
    backgroundColor: VERDE,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  botonOff: { backgroundColor: '#B8BDB9' },
  botonTexto: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});