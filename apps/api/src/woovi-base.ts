// Woovi descontinuará api.openpix.com.br/api.openpix.com e /api/openpix/v1.
// Os call sites já acrescentam /api/v1/...; a base nunca deve trazer sufixo
// /v1 nem /api/v1 (docs antigas ensinavam isso e geravam /v1/api/v1/...).
// Normaliza env antiga (WOOVI_API_BASE) defensivamente; sandbox preservado.
export function normalizeWooviApiBase(value?: string | null): string {
  const raw = String(value || '').trim();
  return (raw || 'https://api.woovi.com')
    .replace(/\/+$/, '')
    .replace(/\/api\/openpix\/v1$/, '')
    .replace(/\/api\/v1$/, '')
    .replace(/\/v1$/, '')
    .replace(/^https?:\/\/api\.openpix\.com(\.br)?(?=\/|$)/, 'https://api.woovi.com')
    .replace(/\/+$/, '');
}
