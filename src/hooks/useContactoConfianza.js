import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIJO_V1 = 'contacto_confianza_v1_';
const PREFIJO = 'contactos_confianza_v2_';
const REGEX_CELULAR = /^9[0-9]{8}$/;
export const MAX_CONTACTOS = 5;

export default function useContactoConfianza(usuarioId) {
  const [contactos, setContactos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const persistir = useCallback(async (lista) => {
    await AsyncStorage.setItem(PREFIJO + usuarioId, JSON.stringify(lista));
    setContactos(lista);
  }, [usuarioId]);

  const cargar = useCallback(async () => {
    if (!usuarioId) {
      setContactos([]);
      setCargando(false);
      return;
    }
    try {
      const txt = await AsyncStorage.getItem(PREFIJO + usuarioId);
      if (txt) {
        setContactos(JSON.parse(txt));
      } else {
        // Migra el contacto único de la versión anterior, si existe
        const viejo = await AsyncStorage.getItem(PREFIJO_V1 + usuarioId);
        if (viejo) {
          const c = JSON.parse(viejo);
          const lista = [{ id: String(Date.now()), nombre: c.nombre, celular: c.celular }];
          await AsyncStorage.setItem(PREFIJO + usuarioId, JSON.stringify(lista));
          setContactos(lista);
        } else {
          setContactos([]);
        }
      }
    } catch (e) {
      console.log('CONTACTOS leer falló', e.message);
      setContactos([]);
    }
    setCargando(false);
  }, [usuarioId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const validar = (nombre, celular) => {
    const n = (nombre || '').trim();
    const c = (celular || '').replace(/\D/g, '');
    if (!n) return { error: 'Escribe el nombre del contacto' };
    if (!REGEX_CELULAR.test(c)) return { error: 'El celular debe tener 9 dígitos y empezar con 9' };
    return { n, c };
  };

  // Todas devuelven null si salió bien, o un texto de error.
  const agregar = useCallback(async (nombre, celular) => {
    const v = validar(nombre, celular);
    if (v.error) return v.error;
    if (contactos.length >= MAX_CONTACTOS) return `Máximo ${MAX_CONTACTOS} contactos`;
    if (contactos.some((x) => x.celular === v.c)) return 'Ese celular ya está en tu lista';
    try {
      await persistir([...contactos, { id: String(Date.now()), nombre: v.n, celular: v.c }]);
      return null;
    } catch (e) {
      return 'No se pudo guardar';
    }
  }, [contactos, persistir]);

  const actualizar = useCallback(async (id, nombre, celular) => {
    const v = validar(nombre, celular);
    if (v.error) return v.error;
    if (contactos.some((x) => x.id !== id && x.celular === v.c)) return 'Ese celular ya está en tu lista';
    try {
      await persistir(contactos.map((x) => (x.id === id ? { ...x, nombre: v.n, celular: v.c } : x)));
      return null;
    } catch (e) {
      return 'No se pudo guardar';
    }
  }, [contactos, persistir]);

  const borrar = useCallback(async (id) => {
    try {
      await persistir(contactos.filter((x) => x.id !== id));
    } catch (e) {}
  }, [contactos, persistir]);

  // contacto = el primero, para que PedirViaje siga funcionando hasta el paso 4
  return { contactos, contacto: contactos[0] || null, cargando, agregar, actualizar, borrar, cargar };
}