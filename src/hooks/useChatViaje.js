import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';

const INTERVALO_MS = 5000;

// salaId: sala del viaje. pasajeroId: solo lo manda el chofer (con qué pasajero habla).
// El pasajero lo deja en null y siempre lee su propio chat.
export default function useChatViaje(salaId, pasajeroId = null) {
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [miId, setMiId] = useState(null);
  const activo = useRef(true);
  const leyendo = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (activo.current) setMiId(data?.session?.user?.id ?? null);
    });
  }, []);

  const cargar = useCallback(async () => {
    if (!salaId || leyendo.current) return;
    leyendo.current = true;
    try {
      const { data, error: err } = await supabase.rpc('mis_mensajes_viaje', {
        p_sala_id: salaId,
        p_pasajero_id: pasajeroId,
        p_limite: 100,
      });
      if (!activo.current) return;
      if (err) {
        setError(err.message);
      } else {
        setError(null);
        setMensajes(data || []);
      }
    } catch (e) {
      if (activo.current) setError(e?.message || 'Error de red');
    } finally {
      leyendo.current = false;
      if (activo.current) setCargando(false);
    }
  }, [salaId, pasajeroId]);

  useEffect(() => {
    activo.current = true;
    cargar();
    const t = setInterval(cargar, INTERVALO_MS);
    return () => {
      activo.current = false;
      clearInterval(t);
    };
  }, [cargar]);

  const enviar = useCallback(
    async (texto) => {
      const limpio = (texto || '').trim();
      if (!limpio || !salaId) return false;
      setEnviando(true);
      try {
        const { error: err } = await supabase.rpc('enviar_mensaje_viaje', {
          p_sala_id: salaId,
          p_texto: limpio,
          p_pasajero_id: pasajeroId,
        });
        if (err) {
          setError(err.message);
          return false;
        }
        await cargar();
        return true;
      } catch (e) {
        setError(e?.message || 'Error de red');
        return false;
      } finally {
        setEnviando(false);
      }
    },
    [salaId, pasajeroId, cargar]
  );

  return { mensajes, cargando, enviando, error, enviar, miId };
}