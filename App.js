import usePush from './src/hooks/usePush';
import useAvisos from './src/hooks/useAvisos';
import React, { useState, useEffect, useRef } from 'react';
import { Appearance, View, StatusBar, ActivityIndicator, BackHandler, ToastAndroid } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from './lib/supabase';
import BienvenidaScreen from './src/screens/Bienvenida';
import PresentacionScreen from './src/screens/Presentacion';
import { leerPresentacionVista, guardarPresentacionVista } from './lib/presentacion';
import TerminosScreen from './src/screens/Terminos';
import BienvenidoAnimadoScreen from './src/screens/BienvenidoAnimado';
import { leerTerminosAceptados, guardarTerminosAceptados } from './lib/terminos';
import LoginScreen from './src/screens/Login';
import RegisterScreen from './src/screens/Register';
import HomeScreen from './src/screens/Home';
import VehicleScreen from './src/screens/Vehicle';
import DocumentsScreen from './src/screens/Documents';
import CalificacionesScreen from './src/screens/Calificaciones';
import ObjetosPerdidosScreen from './src/screens/ObjetosPerdidos';
import SeguridadScreen from './src/screens/Seguridad';
import ConfiguracionScreen from './src/screens/Configuracion';
import ContactosConfianzaScreen from './src/screens/ContactosConfianza';
import NotificacionesScreen from './src/screens/Notificaciones';
import SaldoScreen from './src/screens/Saldo';
import SoporteScreen from './src/screens/Soporte';
import ChatSoporteScreen from './src/screens/ChatSoporte';
import PreguntasFrecuentesScreen from './src/screens/PreguntasFrecuentes';
import RespuestaFAQScreen from './src/screens/RespuestaFAQ';
import PedirViajeScreen from './src/screens/PedirViaje';
import SalasChoferScreen from './src/screens/SalasChofer';
import ProgramadosScreen from './src/screens/Programados';
import ProgramadoNuevoScreen from './src/screens/ProgramadoNuevo';
import ProgramadosChoferScreen from './src/screens/ProgramadosChofer';
import HistorialScreen from './src/screens/Historial';
import CuentaScreen from './src/screens/Cuenta';
import RecuperarClaveScreen from './src/screens/RecuperarClave';
import BarraInferior from './src/components/BarraInferior';
import { detenerUbicacionSegundoPlano } from './src/tasks/ubicacionSegundoPlano';
import * as SplashScreen from 'expo-splash-screen';

const TABS_PASAJERO = [
  { id: 'inicio', label: 'Inicio', icono: 'home' },
  { id: 'programados', label: 'Programados', icono: 'calendar' },
  { id: 'historial', label: 'Historial', icono: 'time' },
  { id: 'cuenta', label: 'Mi cuenta', icono: 'person' },
];

const TABS_CHOFER = [
  { id: 'inicio', label: 'Solicitudes', icono: 'list' },
  { id: 'programados', label: 'Programados', icono: 'calendar' },
  { id: 'historial', label: 'Historial', icono: 'time' },
  { id: 'cuenta', label: 'Mi cuenta', icono: 'person' },
];

const TAB_DE_PANTALLA = {
  home: 'inicio',
  programados: 'programados',
  programadosChofer: 'programados',
  historial: 'historial',
  cuenta: 'cuenta',
};

// Fuerza el tema claro: en modo oscuro algunos teléfonos pintaban los inputs con texto blanco
Appearance.setColorScheme('light');

// Mantiene el splash visible hasta saber si hay sesión guardada
SplashScreen.preventAutoHideAsync().catch(() => {});


export default function App() {
  return (
    <SafeAreaProvider>
      <Marco>
        <AppContenido />
      </Marco>
    </SafeAreaProvider>
  );
}

// Deja libre el espacio de la barra de navegación del sistema en todas las pantallas
function Marco({ children }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingBottom: insets.bottom, backgroundColor: '#FAF7EE' }}>
      <StatusBar barStyle="dark-content" />
      {children}
    </View>
  );
}

// Mantiene montada la pestaña una vez abierta y solo la oculta cuando no está activa
function Capa({ activa, visitada, children }) {
  if (!visitada) return null;
  return (
    <View
      style={{ flex: 1, display: activa ? 'flex' : 'none' }}
      pointerEvents={activa ? 'auto' : 'none'}
    >
      {children}
    </View>
  );
}

function AppContenido() {
  // 'bienvenida' | 'login' | 'registro' | 'home' | 'vehiculo' | 'documentos'
  // | 'pedirViaje' | 'salasChofer'
  const [pantalla, setPantalla] = useState('bienvenida');
  const [rolElegido, setRolElegido] = useState(null); // 'pasajero' | 'chofer'
  const [perfil, setPerfil] = useState(null);
  const [viajeEditar, setViajeEditar] = useState(null);
  const [faqId, setFaqId] = useState(null); // viaje programado que se está editando
  const [visitadas, setVisitadas] = useState({});

  const [restaurando, setRestaurando] = useState(true);
  const [presentacionVista, setPresentacionVista] = useState(null);
    const [terminosAceptados, setTerminosAceptados] = useState(null);
  const [bienvenidoVisto, setBienvenidoVisto] = useState(false);


//    useEffect(() => {
    //setPresentacionVista(false); // TEMPORAL: fuerza la presentación
    //setTerminosAceptados(false); // TEMPORAL: fuerza los términos
  //}, []);
    useEffect(() => {
    (async () => {
      setPresentacionVista(await leerPresentacionVista());
      setTerminosAceptados(await leerTerminosAceptados());
    })();
  }, []);

   const ultimoAtras = useRef(0);

  // Oculta el splash al terminar de restaurar la sesión (tope de 6 s por si la red es lenta)
  useEffect(() => {
    if (!restaurando) {
      SplashScreen.hideAsync().catch(() => {});
      return;
    }
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 6000);
    return () => clearTimeout(t);
  }, [restaurando]);

  // Botón atrás del celular: retrocede una pantalla; en Inicio/Bienvenida pide pulsar dos veces para salir
  useEffect(() => {
    const ATRAS = {
      vehiculo: 'cuenta',
      documentos: 'home',
      calificaciones: 'home',
      objetosPerdidos: 'home',
      seguridad: 'home',
      configuracion: 'home',
      contactosConfianza: 'configuracion',
      notificaciones: 'home',
      saldo: 'home',
      soporte: 'home',
      faq: 'soporte',
      chatSoporte: 'soporte',
      faqRespuesta: 'faq',
      salasChofer: 'home',
      pedirViaje: 'home',
      programados: 'home',
      programadosChofer: 'home',
      historial: 'home',
      cuenta: 'home',
      programadoNuevo: 'programados',
      registro: 'bienvenida',
      login: 'bienvenida',
      recuperar: 'login',
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const destino = ATRAS[pantalla];
      if (destino) {
        setPantalla(destino);
        return true;
      }
      const ahora = Date.now();
      if (ahora - ultimoAtras.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      ultimoAtras.current = ahora;
      ToastAndroid.show('Pulsa de nuevo atrás para salir', ToastAndroid.SHORT);
      return true;
    });

    return () => sub.remove();
  }, [pantalla]);

  // Al abrir: si hay sesión guardada, entrar directo; si la sesión termina, volver a Bienvenida
  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data } = await supabase
            .from('usuarios')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();
          if (activo && data) {
            setPerfil(data);
            setPantalla('home');
          }
        }
      } catch (e) {
        console.log('SESION restaurar falló', e.message);
      } finally {
        if (activo) setRestaurando(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') {
        detenerUbicacionSegundoPlano();
        setPerfil(null);
        setPantalla((p) =>
          ['bienvenida', 'login', 'registro', 'recuperar'].includes(p) ? p : 'bienvenida'
        );
      }
    });
    return () => {
      activo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const manejarLoginExitoso = async (usuario) => {
    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', usuario.id)
      .maybeSingle();

    if (error) {
      console.error('Error al obtener perfil:', error.message);
    }

    setPerfil(data);
    setPantalla('home');
  };

    const esChofer = perfil?.rol === 'chofer';
    const tabActual = TAB_DE_PANTALLA[pantalla]; // undefined si no es pantalla con barra

useEffect(() => {
  if (tabActual) setVisitadas((v) => (v[tabActual] ? v : { ...v, [tabActual]: true }));
}, [tabActual]);

// Al cerrar sesión se olvidan las pestañas para no mostrar datos de otro usuario
useEffect(() => {
  if (!perfil) setVisitadas({});
}, [perfil]);

usePush(!!perfil);
const { sinLeer: avisosSinLeer, cargarSinLeer: recargarAvisos } = useAvisos(!!perfil);

  const irATab = (id) => {
    if (id === 'inicio') setPantalla('home');
    else if (id === 'programados') setPantalla(esChofer ? 'programadosChofer' : 'programados');
    else setPantalla(id); // 'historial' | 'cuenta'
  };

  // Envuelve una pantalla principal con la barra inferior
  const conBarra = (pantallaJsx) => (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{pantallaJsx}</View>
      <BarraInferior
        activa={TAB_DE_PANTALLA[pantalla]}
        onCambiar={irATab}
        tabs={esChofer ? TABS_CHOFER : TABS_PASAJERO}
      />
    </View>
  );


  const manejarCerrarSesion = () => {
    detenerUbicacionSegundoPlano();
    setPerfil(null);
    setRolElegido(null);
    setPantalla('bienvenida');
  };

    if (restaurando || presentacionVista === null || terminosAceptados === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF7EE' }}>
        <ActivityIndicator color="#0F5132" />
      </View>
    );
  }

  if (tabActual) {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <Capa activa={tabActual === 'inicio'} visitada={tabActual === 'inicio' || visitadas.inicio}>
            <HomeScreen
              perfil={perfil}
              onCerrarSesion={manejarCerrarSesion}
              onIrAVehiculo={() => setPantalla('vehiculo')}
              onIrADocumentos={() => setPantalla('documentos')}
              onIrACalificaciones={() => setPantalla('calificaciones')}
              onIrAObjetosPerdidos={() => setPantalla('objetosPerdidos')}
              onIrASeguridad={() => setPantalla('seguridad')}
              onIrASaldo={() => setPantalla('saldo')}
              onIrANotificaciones={() => setPantalla('notificaciones')}
              onIrAConfiguracion={() => setPantalla('configuracion')}
              avisosSinLeer={avisosSinLeer}
              onIrASoporte={() => setPantalla('soporte')}
              onIrAPedirViaje={() => setPantalla('pedirViaje')}
              onIrASalasChofer={() => setPantalla('salasChofer')}
              onIrAProgramados={() => setPantalla('programados')}
              onIrAProgramadosChofer={() => setPantalla('programadosChofer')}
              onIrAHistorial={() => setPantalla('historial')}
            />
          </Capa>

          <Capa activa={tabActual === 'programados'} visitada={tabActual === 'programados' || visitadas.programados}>
            {esChofer ? (
              <ProgramadosChoferScreen
                onVolver={() => setPantalla('home')}
                onIrAlViaje={() => setPantalla('salasChofer')}
                activa={tabActual === 'programados'}
              />
            ) : (
              <ProgramadosScreen
                onVolver={() => setPantalla('home')}
                onIrAlViaje={() => setPantalla('pedirViaje')}
                activa={tabActual === 'programados'}
                onNuevo={() => { setViajeEditar(null); setPantalla('programadoNuevo'); }}
                onEditar={(p) => { setViajeEditar(p); setPantalla('programadoNuevo'); }}
              />
            )}
          </Capa>

          <Capa activa={tabActual === 'historial'} visitada={tabActual === 'historial' || visitadas.historial}>
            <HistorialScreen onVolver={() => setPantalla('home')} activa={tabActual === 'historial'} />
          </Capa>

          <Capa activa={tabActual === 'cuenta'} visitada={tabActual === 'cuenta' || visitadas.cuenta}>
            <CuentaScreen
              perfil={perfil}
              onIrAVehiculo={() => setPantalla('vehiculo')}
              onCerrarSesion={manejarCerrarSesion}
              onFotoActualizada={(url) => setPerfil((p) => (p ? { ...p, foto_url: url } : p))}
            />
          </Capa>
        </View>
        <BarraInferior activa={tabActual} onCambiar={irATab} tabs={esChofer ? TABS_CHOFER : TABS_PASAJERO} />
      </View>
    );
  }

  if (pantalla === 'vehiculo') {
    return (
      <VehicleScreen
        usuario={perfil}
        onVolver={() => setPantalla('cuenta')}
      />
    );
  }

  if (pantalla === 'documentos') {
    return (
      <DocumentsScreen
        usuario={perfil}
        onVolver={() => setPantalla('home')}
      />
    );
  }

  if (pantalla === 'calificaciones') {
        return <CalificacionesScreen perfil={perfil} onVolver={() => setPantalla('home')} />;
  }

    if (pantalla === 'soporte') {
    return (
      <SoporteScreen
        onVolver={() => setPantalla('home')}
        onIrAFaq={() => setPantalla('faq')}
        onIrAChat={() => setPantalla('chatSoporte')}
      />
    );
  }

  if (pantalla === 'chatSoporte') {
    return <ChatSoporteScreen onVolver={() => setPantalla('soporte')} />;
  }

  if (pantalla === 'faq') {
    return (
      <PreguntasFrecuentesScreen
        onVolver={() => setPantalla('soporte')}
        onElegir={(id) => {
          setFaqId(id);
          setPantalla('faqRespuesta');
        }}
      />
    );
  }

  if (pantalla === 'faqRespuesta') {
    return <RespuestaFAQScreen faqId={faqId} onVolver={() => setPantalla('faq')} />;
  }

    if (pantalla === 'saldo') {
    return <SaldoScreen onVolver={() => setPantalla('home')} />;
  }

  if (pantalla === 'notificaciones') {
        return <NotificacionesScreen onVolver={() => setPantalla('home')} onVistos={recargarAvisos} />;
  }

    if (pantalla === 'configuracion') {
      return <ConfiguracionScreen perfil={perfil} onVolver={() => setPantalla('home')} onIrAContactos={() => setPantalla('contactosConfianza')} />;
  }
    if (pantalla === 'contactosConfianza') {
    return <ContactosConfianzaScreen perfil={perfil} onVolver={() => setPantalla('configuracion')} />;
  }
  if (pantalla === 'seguridad') {
    return <SeguridadScreen perfil={perfil} onVolver={() => setPantalla('home')} />;
  }

  if (pantalla === 'objetosPerdidos') {
    return <ObjetosPerdidosScreen onVolver={() => setPantalla('home')} />;
  }

  if (pantalla === 'salasChofer') {
    return <SalasChoferScreen onVolver={() => setPantalla('home')} />;
  }

  if (pantalla === 'pedirViaje') {
    return <PedirViajeScreen 
    perfil={perfil} onVolver={() => setPantalla('home')} 
    onIrAConfiguracion={() => setPantalla('configuracion')}
    onIrACalificaciones={() => setPantalla('calificaciones')} 
    onIrAObjetosPerdidos={() => setPantalla('objetosPerdidos')} 
    onIrASeguridad={() => setPantalla('seguridad')} 
    onIrASoporte={() => setPantalla('soporte')} 
    onCampana={() => setPantalla('notificaciones')} 
    avisosSinLeer={avisosSinLeer} />;
  }

  if (pantalla === 'programados') {
        return conBarra(
      <ProgramadosScreen
        onVolver={() => setPantalla('home')}
        onIrAlViaje={() => setPantalla('pedirViaje')}
          onNuevo={() => {
          setViajeEditar(null);
          setPantalla('programadoNuevo');
        }}
        onEditar={(p) => {
          setViajeEditar(p);
          setPantalla('programadoNuevo');
        }}
      />
    );
  }

  if (pantalla === 'programadosChofer') {
        return conBarra(
      <ProgramadosChoferScreen
        onVolver={() => setPantalla('home')}
        onIrAlViaje={() => setPantalla('salasChofer')}
      />
    );
  }

    if (pantalla === 'historial') {
    return conBarra(<HistorialScreen onVolver={() => setPantalla('home')} activa={tabActual === 'historial'} />);
  }

  if (pantalla === 'programadoNuevo') {
    return (
      <ProgramadoNuevoScreen
        viaje={viajeEditar}
        onVolver={() => setPantalla('programados')}
        onGuardado={() => setPantalla('programados')}
      />
    );
  }

    if (pantalla === 'cuenta') {
    return conBarra(
      <CuentaScreen
        perfil={perfil}
        onIrAVehiculo={() => setPantalla('vehiculo')}
        onCerrarSesion={manejarCerrarSesion}
        onFotoActualizada={(url) => setPerfil((p) => (p ? { ...p, foto_url: url } : p))}
      />
    );
  }

  if (pantalla === 'home') {
    return conBarra(
      <HomeScreen
        perfil={perfil}
        onCerrarSesion={manejarCerrarSesion}
        onIrAVehiculo={() => setPantalla('vehiculo')}
        onIrADocumentos={() => setPantalla('documentos')}
        onIrACalificaciones={() => setPantalla('calificaciones')}
        onIrAObjetosPerdidos={() => setPantalla('objetosPerdidos')}
        onIrASeguridad={() => setPantalla('seguridad')}
        onIrASaldo={() => setPantalla('saldo')}
        onIrASoporte={() => setPantalla('soporte')}
        onIrAPedirViaje={() => setPantalla('pedirViaje')}
        onIrASalasChofer={() => setPantalla('salasChofer')}
        onIrAProgramados={() => setPantalla('programados')}
        onIrAProgramadosChofer={() => setPantalla('programadosChofer')}
        onIrAHistorial={() => setPantalla('historial')}
      />
    );
  }

  if (pantalla === 'registro') {
    return (
      <RegisterScreen
        rol={rolElegido}
        onRegistroExitoso={() => setPantalla('login')}
        onIrALogin={() => setPantalla('login')}
        onVolver={() => setPantalla('bienvenida')}
      />
    );
  }

    if (pantalla === 'recuperar') {
    return (
      <RecuperarClaveScreen
        onVolver={() => setPantalla('login')}
        onTerminado={() => setPantalla('login')}
      />
    );
  }

  if (pantalla === 'login') {
    return (
      <LoginScreen
        rol={rolElegido}
        onLoginExitoso={manejarLoginExitoso}
        onIrARegistro={() => setPantalla('registro')}
        onIrARecuperar={() => setPantalla('recuperar')}
        onVolver={() => setPantalla('bienvenida')}
      />
    );
  }

     // Bienvenida animada: lo primero que se ve después del splash
  if (!bienvenidoVisto && pantalla === 'bienvenida') {
    return <BienvenidoAnimadoScreen onContinuar={() => setBienvenidoVisto(true)} />;
  }

    // Presentación de primera vez (solo tras instalar o reinstalar)
  if (presentacionVista === false && pantalla === 'bienvenida') {
    return (
      <PresentacionScreen
        onTerminar={() => {
          guardarPresentacionVista();
          setPresentacionVista(true);
        }}
      />
    );
  }

    // Términos y Política de Privacidad (obligatorios, solo la primera vez)
  if (terminosAceptados === false && pantalla === 'bienvenida') {
    return (
      <TerminosScreen
        onAceptar={() => {
          guardarTerminosAceptados();
          setTerminosAceptados(true);
        }}
        onRechazar={() => BackHandler.exitApp()}
      />
    );
  }


  // Pantalla inicial
  return (
    <BienvenidaScreen
      onElegirRol={(rol) => {
        setRolElegido(rol);
        setPantalla('login');
      }}
    />
  );
}