import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

export default function useSaldo() {
  const [saldo, setSaldo] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

    const [refrescando, setRefrescando] = useState(false);

  const refrescar = useCallback(async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  }, [cargar]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    const [resSaldo, resMov] = await Promise.all([
      supabase.rpc('mi_saldo'),
      supabase.rpc('mis_movimientos', { p_limite: 30, p_desde: 0 }),
    ]);
    if (resSaldo.error) {
      setError(resSaldo.error.message);
    } else {
      setSaldo(resSaldo.data);
    }
    if (!resMov.error) {
      setMovimientos(resMov.data || []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

    const recargarConYape = useCallback(
    async ({ celular, codigo, monto }) => {
      const publicKey = process.env.EXPO_PUBLIC_MERCADOPAGO_PUBLIC_KEY;
      if (!publicKey) {
        return { ok: false, detalle: 'Falta la clave de pagos en la app.' };
      }

      let token = null;
      try {
        const resp = await fetch(
          'https://api.mercadopago.com/platforms/pci/yape/v1/payment?public_key=' +
            encodeURIComponent(publicKey),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phoneNumber: celular,
              otp: codigo,
              requestId: String(Date.now()) + String(Math.floor(Math.random() * 100000)),
            }),
          }
        );
        const json = await resp.json();
        token = json?.id || null;
        console.log('RECARGA token', resp.status, token ? 'ok' : Object.keys(json || {}).join(','));
        if (!token) {
          return { ok: false, detalle: json?.message || 'No se pudo validar tu Yape. Revisa el celular y el código.' };
        }
      } catch (e) {
        console.log('RECARGA red token', e?.message);
        return { ok: false, detalle: 'No hay conexión. Intenta de nuevo.' };
      }

      try {
        const { data, error: errFn } = await supabase.functions.invoke('recargar-yape', {
          body: { token, monto },
        });
        let resultado = data;
        if (errFn) {
          try {
            resultado = await errFn.context.json();
          } catch (e2) {
            resultado = null;
          }
          console.log('RECARGA funcion error', errFn.message);
        }
        if (resultado?.ok) {
          await cargar();
          return { ok: true, monto: resultado.monto };
        }
        return { ok: false, detalle: resultado?.detalle || resultado?.error || 'El pago no fue aprobado.' };
      } catch (e) {
        console.log('RECARGA fallo', e?.message);
        return { ok: false, detalle: 'No se pudo completar la recarga.' };
      }
    },
    [cargar]
  );

  return { saldo, movimientos, cargando, error, recargar: cargar, recargarConYape };
}