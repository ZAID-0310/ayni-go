import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

export default function useAvisos(activo = true) {
  const [avisos, setAvisos] = useState([]);
  const [sinLeer, setSinLeer] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // Solo el contador (para el globo de la campana). Silencioso.
  const cargarSinLeer = useCallback(async () => {
    const { data, error: err } = await supabase.rpc('avisos_sin_leer');
    if (!err && typeof data === 'number') {
      setSinLeer(data);
    }
  }, []);

  // La lista completa (para la pantalla Notificaciones).
  const cargarAvisos = useCallback(async () => {
    setCargando(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('mis_avisos', {
      p_limite: 30,
      p_desde: 0,
    });
    if (err) {
      setError(err.message);
    } else {
      setAvisos(data || []);
    }
    setCargando(false);
  }, []);

  // Marca todo como visto y deja el globo en 0.
  const marcarVistos = useCallback(async () => {
    const { error: err } = await supabase.rpc('marcar_avisos_vistos');
    if (!err) {
      setSinLeer(0);
    }
  }, []);

  // El contador se consulta una vez al activarse, sin polling
  // (para no sumar invocaciones; se refresca al abrir la app o la bandeja).
  useEffect(() => {
    if (activo) {
      cargarSinLeer();
    }
  }, [activo, cargarSinLeer]);

  return {
    avisos,
    sinLeer,
    cargando,
    error,
    cargarAvisos,
    cargarSinLeer,
    marcarVistos,
  };
}