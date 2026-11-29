import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

// Provisionales: confirmar los montos reales de recarga
const MONTO_MIN = 10;
const MONTO_MAX = 200;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  // 1. Verificar sesión
  const cabecera = req.headers.get('Authorization') ?? '';
  const jwt = cabecera.replace(/^Bearer\s+/i, '');
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: cabecera } } },
  );
  const { data: { user } } = await supabase.auth.getUser(jwt);
  if (!user) return json({ error: 'No autenticado' }, 401);
  if (!user.email) return json({ error: 'Tu cuenta no tiene correo' }, 400);

  // 2. Validar datos
  let cuerpo: any;
  try {
    cuerpo = await req.json();
  } catch {
    return json({ error: 'Datos inválidos' }, 400);
  }
  const tokenYape = cuerpo?.token;
  const monto = Math.round(Number(cuerpo?.monto) * 100) / 100;
  if (typeof tokenYape !== 'string' || tokenYape.length < 8 || tokenYape.length > 100) {
    return json({ error: 'Token inválido' }, 400);
  }
  if (!Number.isFinite(monto) || monto < MONTO_MIN || monto > MONTO_MAX) {
    return json({ error: `El monto debe estar entre S/ ${MONTO_MIN} y S/ ${MONTO_MAX}` }, 400);
  }

  // 3. Solo choferes (antes de cobrar)
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const { data: perfil } = await admin.from('usuarios').select('rol').eq('id', user.id).maybeSingle();
  if (perfil?.rol !== 'chofer') return json({ error: 'Solo los choferes pueden recargar saldo' }, 403);

  // 4. Crear el pago en Mercado Pago
  let pago: any;
  let respuestaOk = false;
  try {
    const r = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}`,
        'X-Idempotency-Key': `yape-${tokenYape}`,
      },
      body: JSON.stringify({
        transaction_amount: monto,
        token: tokenYape,
        description: 'Recarga de saldo Ayni Go',
        installments: 1,
        payment_method_id: 'yape',
        payer: { email: user.email },
      }),
    });
    respuestaOk = r.ok;
    pago = await r.json();
  } catch (e) {
    console.log('RECARGA red:', (e as Error).message);
    return json({ error: 'No pudimos comunicarnos con Mercado Pago' }, 502);
  }
  if (!respuestaOk) {
    console.log('RECARGA mp error:', pago?.status, pago?.message, JSON.stringify(pago?.cause ?? null));
    return json({ error: 'No se pudo procesar el pago', detalle: pago?.message ?? null }, 502);
  }
  if (pago.status !== 'approved') {
    return json({ ok: false, estado: pago.status, detalle: pago.status_detail });
  }

  // 5. Acreditar el saldo (una sola vez por pago)
  const { data: nuevo, error: errAcr } = await admin.rpc('acreditar_recarga', {
    p_chofer_id: user.id,
    p_mp_payment_id: String(pago.id),
    p_monto: Number(pago.transaction_amount),
  });
  if (errAcr) {
    console.log('RECARGA sin acreditar, pago', pago.id, errAcr.message);
    return json(
      { error: 'Tu pago se aprobó pero no se pudo acreditar. Escríbenos a soporte.', pago_id: String(pago.id) },
      500,
    );
  }
  return json({
    ok: true,
    estado: 'approved',
    monto: Number(pago.transaction_amount),
    acreditado: nuevo === true,
  });
});