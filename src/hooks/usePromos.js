import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

export default function usePromos(activo = true) {
  // null = todavía no se sabe
  const [recibir, setRecibir] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('mi_preferencia_promos');
    if (err) {
      setError(err.message);
    } else if (typeof data === 'boolean') {
      setRecibir(data);
    }
    setCargando(false);
  }, []);

  // Cambia el interruptor al instante y lo revierte si falla el guardado.
  const cambiar = useCallback(async (nuevo) => {
    const anterior = recibir;
    setRecibir(nuevo);
    setGuardando(true);
    setError(null);
    const { error: err } = await supabase.rpc('cambiar_preferencia_promos', {
      p_valor: nuevo,
    });
    if (err) {
      setRecibir(anterior);
      setError(err.message);
    }
    setGuardando(false);
  }, [recibir]);

  useEffect(() => {
    if (activo) cargar();
  }, [activo, cargar]);

  return { recibir, cargando, guardando, error, cargar, cambiar };
}