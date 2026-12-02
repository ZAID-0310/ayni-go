import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function responder(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

const EXPO_URL = 'https://exp.host/--/api/v2/push/send';
const TANDA = 100;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ ok: false, detalle: 'Método no permitido' }, 405);

  // 1) Quién llama: sesión + debe ser administrador
  const authHeader = req.headers.get('Authorization') ?? '';
  const jwt = authHeader.replace(/^Bearer\s+/i, '');
  if (!jwt) return responder({ ok: false, detalle: 'No autenticado' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const clienteUsuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: dataUser, error: errUser } = await clienteUsuario.auth.getUser(jwt);
  if (errUser || !dataUser?.user) return responder({ ok: false, detalle: 'No autenticado' }, 401);

  const { data: esAdmin, error: errAdmin } = await clienteUsuario.rpc('es_admin');
  if (errAdmin || esAdmin !== true) return responder({ ok: false, detalle: 'Solo administradores' }, 403);

  // 2) Datos del aviso
  let body: any;
  try {
    body = await req.json();
  } catch {
    return responder({ ok: false, detalle: 'Cuerpo inválido' }, 400);
  }
  const titulo = String(body?.titulo ?? '').trim();
  const texto = String(body?.texto ?? '').trim();
  const destino = body?.destino ?? 'todos';
  const tipo = body?.tipo ?? 'promocion';
  if (titulo.length < 1 || titulo.length > 65) return responder({ ok: false, detalle: 'Título de 1 a 65 caracteres' }, 400);
  if (texto.length < 1 || texto.length > 240) return responder({ ok: false, detalle: 'Texto de 1 a 240 caracteres' }, 400);
  if (!['todos', 'pasajeros', 'choferes'].includes(destino)) return responder({ ok: false, detalle: 'Destino inválido' }, 400);
  if (!['promocion', 'servicio'].includes(tipo)) return responder({ ok: false, detalle: 'Tipo inválido' }, 400);

  // 3) Tokens de los destinatarios (clave de servicio: nunca sale a la app)
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const tokens = new Set<string>();
  const PAGINA = 1000;
  for (let desde = 0; ; desde += PAGINA) {
    let q = admin
      .from('tokens_push')
      .select('token, usuarios!inner(rol, recibir_promociones)')
      .range(desde, desde + PAGINA - 1);
    if (destino === 'pasajeros') q = q.eq('usuarios.rol', 'pasajero');
    if (destino === 'choferes') q = q.eq('usuarios.rol', 'chofer');
    if (tipo === 'promocion') q = q.eq('usuarios.recibir_promociones', true);

    const { data, error } = await q;
    if (error) {
      console.log('PUSH error leyendo tokens', error.message);
            return responder({ ok: false, detalle: 'No se pudieron leer los destinatarios: ' + error.message }, 500);
    }
    for (const fila of data ?? []) tokens.add(fila.token);
    if (!data || data.length < PAGINA) break;
  }

  const lista = [...tokens];
  if (lista.length === 0) return responder({ ok: true, enviados: 0, rechazados: 0, limpiados: 0 });

  // 4) Envío a Expo en tandas de 100
  let enviados = 0;
  let rechazados = 0;
  const muertos: string[] = [];
  const cabeceras: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const tokenExpo = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (tokenExpo) cabeceras.Authorization = `Bearer ${tokenExpo}`;

  for (let i = 0; i < lista.length; i += TANDA) {
    const tanda = lista.slice(i, i + TANDA);
    const mensajes = tanda.map((to) => ({
      to,
      title: titulo,
      body: texto,
      channelId: 'default',
      data: { tipo },
    }));
    try {
      const r = await fetch(EXPO_URL, { method: 'POST', headers: cabeceras, body: JSON.stringify(mensajes) });
      if (!r.ok) {
        console.log('PUSH Expo respondió', r.status);
        rechazados += tanda.length;
        continue;
      }
      const j = await r.json();
      const tickets = Array.isArray(j?.data) ? j.data : [];
      tickets.forEach((t: any, idx: number) => {
        if (t?.status === 'ok') {
          enviados++;
        } else {
          rechazados++;
          if (t?.details?.error === 'DeviceNotRegistered') muertos.push(tanda[idx]);
        }
      });
    } catch (e) {
      console.log('PUSH red', String(e));
      rechazados += tanda.length;
    }
  }

  // 5) Limpiar tokens muertos y guardar el historial
  if (muertos.length > 0) {
    await admin.from('tokens_push').delete().in('token', muertos);
  }
  const { error: errHist } = await admin.from('avisos_push').insert({
    titulo,
    texto,
    destino,
    tipo,
    enviado_por: dataUser.user.id,
    total_destinatarios: enviados,
  });
  if (errHist) console.log('PUSH historial fallo', errHist.message);

  return responder({ ok: true, enviados, rechazados, limpiados: muertos.length });
});