// 관리 화면 로그인 확인 (Cloudflare Access).
// Cloudflare Access가 /manage 와 관리용 /api/* 앞에서 로그인을 받고, 통과한 요청에
// Cf-Access-Jwt-Assertion 토큰을 붙여 보냅니다. 여기서는 그 토큰이 진짜인지 확인합니다.
// 필요한 설정: ACCESS_TEAM_DOMAIN (예: xxx.cloudflareaccess.com), ACCESS_AUD (Access 앱의 AUD 값)
const textDecoder = new TextDecoder();
const base64UrlBytes = value => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
};
const base64UrlJson = value => JSON.parse(textDecoder.decode(base64UrlBytes(value)));

let cachedKeys = null;
let cachedAt = 0;
async function accessKeys(teamDomain, refresh) {
  if (!refresh && cachedKeys && Date.now() - cachedAt < 60 * 60 * 1000) return cachedKeys;
  const response = await fetch('https://' + teamDomain + '/cdn-cgi/access/certs');
  if (!response.ok) throw new Error('Could not load Access certificates');
  cachedKeys = (await response.json()).keys || [];
  cachedAt = Date.now();
  return cachedKeys;
}

export async function accessUser(req, env) {
  // 로컬 미리보기(preview.mjs)에서만 쓰는 가짜 로그인
  if (env.DEV_USER && typeof env.DEV_USER === 'object') return env.DEV_USER;
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  try {
    const [headerPart, payloadPart, signaturePart] = token.split('.');
    const header = base64UrlJson(headerPart);
    const payload = base64UrlJson(payloadPart);
    if (header.alg !== 'RS256') return null;
    let jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find(key => key.kid === header.kid);
    if (!jwk) jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN, true)).find(key => key.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, base64UrlBytes(signaturePart),
      new TextEncoder().encode(headerPart + '.' + payloadPart));
    if (!valid) return null;
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    const now = Math.floor(Date.now() / 1000);
    if (!audiences.includes(env.ACCESS_AUD)) return null;
    if (payload.iss !== 'https://' + env.ACCESS_TEAM_DOMAIN) return null;
    if (!payload.exp || payload.exp < now) return null;
    if (payload.nbf && payload.nbf > now + 60) return null;
    if (!payload.email) return null;
    return { id: payload.sub || payload.email, email: String(payload.email).toLowerCase() };
  } catch {
    return null;
  }
}

export function isReviewer(user, env) {
  return Boolean(user && user.email && env.LIBRARY_REVIEWER_EMAIL &&
    env.LIBRARY_REVIEWER_EMAIL.split(',').map(email => email.trim().toLowerCase()).includes(user.email));
}
