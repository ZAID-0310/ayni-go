import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';

// Cómo se muestra un aviso si llega con la app abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function obtenerToken() {
  // En Android 13+ el aviso de permiso solo sale si ya existe un canal
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Avisos de Ayni Go',
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const pedido = await Notifications.requestPermissionsAsync();
    status = pedido.status;
  }
  if (status !== 'granted') {
    console.log('PUSH permiso no concedido');
    return null;
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) {
    console.log('PUSH sin projectId');
    return null;
  }

  const respuesta = await Notifications.getExpoPushTokenAsync({ projectId });
  return respuesta.data;
}

// activo = true cuando hay sesión iniciada
export default function usePush(activo) {
  const ultimoToken = useRef(null);

  useEffect(() => {
    if (!activo) {
      ultimoToken.current = null;
      return;
    }
    let cancelado = false;

    (async () => {
      try {
        const token = await obtenerToken();
        if (cancelado || !token || token === ultimoToken.current) return;

        const { error } = await supabase.rpc('guardar_token_push', {
          p_token: token,
          p_plataforma: Platform.OS === 'ios' ? 'ios' : 'android',
        });
        if (error) {
          console.log('PUSH fallo al guardar', error.message);
          return;
        }
        ultimoToken.current = token;
        console.log('PUSH token guardado');
      } catch (e) {
        console.log('PUSH fallo', String(e));
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [activo]);
}