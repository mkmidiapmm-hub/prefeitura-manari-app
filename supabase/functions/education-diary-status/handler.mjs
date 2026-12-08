const SOURCE = 'fuinhvqwmwmjxxjvmhfs';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = new Set(['source_project','event_id','revision','request_id','protocol','school_id','status','note','event_at','enrollment_confirmed']);
const STATUSES = new Set(['em_analise','pendencia','matriculada','cancelada']);
const LIMIT = 12000;

async function boundedJSON(request) {
  if (Number(request.headers.get('Content-Length')) > LIMIT) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const parts = [];
  let length = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > LIMIT) { await reader.cancel(); throw new RangeError(); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
}

export function validDecision(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => FIELDS.has(key))
    && value.source_project === SOURCE
    && ['event_id','request_id','school_id'].every(key => UUID.test(value[key] || ''))
    && Number.isSafeInteger(value.revision) && value.revision > 0
    && typeof value.protocol === 'string' && value.protocol.length > 0 && value.protocol.length <= 80
    && STATUSES.has(value.status)
    && typeof value.note === 'string' && value.note.length <= 2000
    && typeof value.event_at === 'string' && Number.isFinite(Date.parse(value.event_at))
    && typeof value.enrollment_confirmed === 'boolean'
    && (value.status !== 'matriculada' || value.enrollment_confirmed === true);
}

// Authentication is checked in the database, with a dedicated key and a service-only RPC.
export function createHandler(receive) {
  return async function handle(request) {
    const reply = (body, status = 200) => Response.json(body, {
      status, headers:{'Cache-Control':'no-store', 'Allow':'POST'}
    });
    if (request.method !== 'POST') return reply({error:'Método inválido'},405);
    const key = request.headers.get('X-Integration-Key') || '';
    if (!/^[0-9a-f]{64}$/.test(key)) return reply({error:'Não autorizado'},401);
    let payload;
    try { payload = await boundedJSON(request); }
    catch (error) { return reply({error:'Solicitação inválida'}, error instanceof RangeError ? 413 : 400); }
    if (!validDecision(payload)) return reply({error:'Decisão inválida'},400);
    try {
      const {data,error} = await receive(payload,key);
      if (error) {
        if (error.code === '28000') return reply({error:'Não autorizado'},401);
        if (error.code === '22023' || error.code === '22P02') return reply({error:'Decisão inválida'},400);
        return reply({error:'Não foi possível registrar a decisão'},503);
      }
      if (data?.received !== true) return reply({error:'Recebimento não confirmado'},503);
      return reply(data);
    } catch { return reply({error:'Serviço temporariamente indisponível'},503); }
  };
}
