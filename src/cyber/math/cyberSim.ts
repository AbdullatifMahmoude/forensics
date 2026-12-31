// Pure, synchronous, deterministic Cybersecurity computation & simulation helpers.
// Strictly aligned with Dr. Ahmed Tawfik's official Cybersecurity Lectures (2025/2026).

/* -------------------------------------------------------------------------- */
/* 1. Diffie-Hellman Key Exchange (Lecture 4)                                 */
/* -------------------------------------------------------------------------- */

export interface DhGroup {
  group: number;
  bits: number;
  note: string;
}

export const DH_GROUPS: DhGroup[] = [
  { group: 1, bits: 768, note: 'قديم وضعيف — لا يُنصح به' },
  { group: 2, bits: 1024, note: 'ضعيف نسبيًا — قيد الإيقاف' },
  { group: 5, bits: 1536, note: 'انتقالي — دون المستوى الموصى به' },
  { group: 14, bits: 2048, note: 'موثوق وموصى به (الحد الأدنى الآمن)' },
  { group: 15, bits: 3072, note: 'أمان عالٍ' },
  { group: 16, bits: 4096, note: 'أمان مرتفع جدًا' },
];

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

export function modPow(base: number, exp: number, mod: number): number {
  if (mod <= 0 || !Number.isFinite(base) || !Number.isFinite(exp) || !Number.isFinite(mod)) {
    return 0;
  }
  if (mod === 1) return 0;
  let b = BigInt(Math.floor(base));
  const m = BigInt(Math.floor(mod));
  let e = BigInt(Math.max(0, Math.floor(exp)));
  b = ((b % m) + m) % m;
  let result = 1n;
  while (e > 0n) {
    if (e & 1n) {
      result = (result * b) % m;
    }
    e >>= 1n;
    b = (b * b) % m;
  }
  return Number(result);
}

export interface DiffieHellmanResult {
  p: number;
  g: number;
  a: number;
  b: number;
  A: number;
  B: number;
  sharedAlice: number;
  sharedBob: number;
  pIsPrime: boolean;
  valid: boolean;
  steps: { label: string; expr: string; result: string }[];
}

export function solveDiffieHellman(p: number, g: number, a: number, b: number): DiffieHellmanResult {
  const sp = Math.max(2, Math.floor(p));
  const sg = Math.max(1, Math.floor(g));
  const sa = Math.max(1, Math.floor(a));
  const sb = Math.max(1, Math.floor(b));

  const pIsPrime = isPrime(sp);
  const A = modPow(sg, sa, sp);
  const B = modPow(sg, sb, sp);
  const sharedAlice = modPow(B, sa, sp);
  const sharedBob = modPow(A, sb, sp);
  const valid = pIsPrime && sg > 1 && sg < sp && sharedAlice === sharedBob;

  return {
    p: sp,
    g: sg,
    a: sa,
    b: sb,
    A,
    B,
    sharedAlice,
    sharedBob,
    pIsPrime,
    valid,
    steps: [
      { label: 'الاتفاق العام (Public)', expr: `p = ${sp}, g = ${sg}`, result: pIsPrime ? 'p عدد أولي ✓' : 'تنبيه: p ليس عددًا أوليًا' },
      { label: 'مفتاح Alice العام (A)', expr: `${sg}^${sa} mod ${sp}`, result: `A = ${A}` },
      { label: 'مفتاح Bob العام (B)', expr: `${sg}^${sb} mod ${sp}`, result: `B = ${B}` },
      { label: 'السر المشترك عند Alice', expr: `${B}^${sa} mod ${sp}`, result: `S = ${sharedAlice}` },
      { label: 'السر المشترك عند Bob', expr: `${A}^${sb} mod ${sp}`, result: `S = ${sharedBob}` },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Syslog PRI Encoder / Decoder (Lecture 5)                                */
/* -------------------------------------------------------------------------- */

export interface SyslogSeverity {
  code: number;
  name: string;
  ar: string;
  color: string;
}

export const SYSLOG_SEVERITIES: SyslogSeverity[] = [
  { code: 0, name: 'Emergency', ar: 'طوارئ — النظام غير صالح للاستخدام', color: '#b91c1c' },
  { code: 1, name: 'Alert', ar: 'إنذار — إجراء فوري مطلوب', color: '#dc2626' },
  { code: 2, name: 'Critical', ar: 'حرج — حالات حرجة', color: '#ea580c' },
  { code: 3, name: 'Error', ar: 'خطأ — حالات خطأ', color: '#d97706' },
  { code: 4, name: 'Warning', ar: 'تحذير — حالات تحذير', color: '#ca8a04' },
  { code: 5, name: 'Notice', ar: 'ملاحظة — طبيعي لكن مهم', color: '#2563eb' },
  { code: 6, name: 'Informational', ar: 'معلوماتي — رسائل إعلامية', color: '#059669' },
  { code: 7, name: 'Debug', ar: 'تصحيح — رسائل تتبّع للمطورين', color: '#64748b' },
];

export const SYSLOG_FACILITIES: { code: number; name: string; ar: string }[] = [
  { code: 0, name: 'kern', ar: 'رسائل النواة (Kernel)' },
  { code: 1, name: 'user', ar: 'مستوى المستخدم' },
  { code: 2, name: 'mail', ar: 'نظام البريد' },
  { code: 3, name: 'daemon', ar: 'خدمات النظام الخلفية' },
  { code: 4, name: 'auth', ar: 'الأمان والمصادقة' },
  { code: 5, name: 'syslog', ar: 'خدمة Syslog الداخلية' },
  { code: 6, name: 'lpr', ar: 'الطابعات' },
  { code: 10, name: 'authpriv', ar: 'مصادقة خاصة / حساسة' },
  { code: 16, name: 'local0', ar: 'استخدام محلي 0' },
  { code: 23, name: 'local7', ar: 'استخدام محلي 7 (Cisco/Routers)' },
];

export function encodeSyslogPri(facility: number, severity: number): number {
  const f = Math.max(0, Math.min(23, Math.floor(facility)));
  const s = Math.max(0, Math.min(7, Math.floor(severity)));
  return f * 8 + s;
}

export function decodeSyslogPri(pri: number): { facility: number; severity: number; valid: boolean } {
  const p = Math.floor(pri);
  if (!Number.isFinite(p) || p < 0 || p > 191) {
    return { facility: 0, severity: 0, valid: false };
  }
  return {
    facility: Math.floor(p / 8),
    severity: p % 8,
    valid: true,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Pure Synchronous SHA-256, HMAC & Password Policy (Lectures 4 & 9)       */
/* -------------------------------------------------------------------------- */

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function utf8Bytes(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      i++;
      code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return bytes;
}

function sha256Bytes(bytesInput: number[]): number[] {
  const bytes = bytesInput.slice();
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);

  const high = Math.floor(bitLen / 0x100000000);
  const low = bitLen >>> 0;
  bytes.push(
    (high >>> 24) & 0xff, (high >>> 16) & 0xff, (high >>> 8) & 0xff, high & 0xff,
    (low >>> 24) & 0xff, (low >>> 16) & 0xff, (low >>> 8) & 0xff, low & 0xff
  );

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Array<number>(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      const idx = i + t * 4;
      w[t] = ((bytes[idx] << 24) | (bytes[idx + 1] << 16) | (bytes[idx + 2] << 8) | bytes[idx + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e;
      e = (d + temp1) >>> 0;
      d = c; c = b; b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out: number[] = [];
  for (const val of [h0, h1, h2, h3, h4, h5, h6, h7]) {
    out.push((val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff);
  }
  return out;
}

function bytesToHex(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sha256Hex(input: string): string {
  return bytesToHex(sha256Bytes(utf8Bytes(input)));
}

export function simpleHmacHex(key: string, message: string): string {
  let kBytes = utf8Bytes(key);
  if (kBytes.length > 64) {
    kBytes = sha256Bytes(kBytes);
  }
  while (kBytes.length < 64) kBytes.push(0);
  const ipad = kBytes.map((b) => b ^ 0x36);
  const opad = kBytes.map((b) => b ^ 0x5c);
  const inner = sha256Bytes(ipad.concat(utf8Bytes(message)));
  return bytesToHex(sha256Bytes(opad.concat(inner)));
}

export function generateSaltHex(len = 16): string {
  const bytes = new Uint8Array(Math.max(4, Math.floor(len / 2)));
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface PasswordPolicyResult {
  lengthOk: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  categoriesMet: number;
  compliant: boolean;
}

export function checkPasswordPolicy(pwd: string): PasswordPolicyResult {
  const lengthOk = pwd.length >= 8;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasDigit = /[0-9]/.test(pwd);
  const hasSymbol = /[^A-Za-z0-9]/.test(pwd);
  const categoriesMet = [hasUpper, hasLower, hasDigit, hasSymbol].filter(Boolean).length;
  return {
    lengthOk,
    hasUpper,
    hasLower,
    hasDigit,
    hasSymbol,
    categoriesMet,
    compliant: lengthOk && categoriesMet >= 3,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Linux chmod & Windows NTFS Propagation (Lectures 7 & 9)                 */
/* -------------------------------------------------------------------------- */

const PERM_LABELS = [
  '---',
  '--x',
  '-w-',
  '-wx',
  'r--',
  'r-x',
  'rw-',
  'rwx',
];

const PERM_AR = [
  'بلا صلاحيات',
  'تنفيذ فقط (Execute)',
  'كتابة فقط (Write)',
  'كتابة وتنفيذ',
  'قراءة فقط (Read)',
  'قراءة وتنفيذ',
  'قراءة وكتابة',
  'قراءة وكتابة وتنفيذ',
];

export interface ChmodResult {
  octal: string;
  binary: string;
  symbolic: string;
  breakdown: {
    role: string;
    digit: number;
    bin: string;
    sym: string;
    ar: string;
  }[];
}

export function buildChmodString(u: number, g: number, o: number, isDir = false): ChmodResult {
  const clamp = (n: number) => Math.max(0, Math.min(7, Math.floor(n)));
  const cu = clamp(u), cg = clamp(g), co = clamp(o);
  const mk = (role: string, d: number) => ({
    role,
    digit: d,
    bin: d.toString(2).padStart(3, '0'),
    sym: PERM_LABELS[d],
    ar: PERM_AR[d],
  });
  const breakdown = [mk('Owner (u)', cu), mk('Group (g)', cg), mk('Others (o)', co)];
  return {
    octal: `${cu}${cg}${co}`,
    binary: breakdown.map((b) => b.bin).join(' '),
    symbolic: `${isDir ? 'd' : '-'}${breakdown.map((b) => b.sym).join('')}`,
    breakdown,
  };
}

export function parseOctalChmod(octal: string): ChmodResult | null {
  const clean = octal.trim();
  if (!/^[0-7]{3}$/.test(clean)) return null;
  return buildChmodString(Number(clean[0]), Number(clean[1]), Number(clean[2]), false);
}

export interface NtfsPropagationResult {
  result: 'keep' | 'inherit' | 'denied';
  titleAr: string;
  explainAr: string;
}

export function evaluateNtfsPropagation(
  op: 'move' | 'copy',
  sameVolume: boolean,
  explicitDeny: boolean
): NtfsPropagationResult {
  if (explicitDeny) {
    return {
      result: 'denied',
      titleAr: 'مرفوض (Explicit Deny Override)',
      explainAr: 'قاعدة المنع الصريح Deny تلغي جميع صلاحيات السماح Allow الأخرى حتى لو كان المستخدم Administrator أو ضمن مجموعة إدارية.',
    };
  }
  if (op === 'move' && sameVolume) {
    return {
      result: 'keep',
      titleAr: 'يحتفظ بالصلاحيات الأصلية',
      explainAr: 'النقل داخل نفس القرص/القسم (Move — Same Volume) يعدّل فقط مؤشر الموقع في MFT فتبقى صلاحيات الملف الأصلية كما هي.',
    };
  }
  return {
    result: 'inherit',
    titleAr: 'يرث صلاحيات المجلد الهدف',
    explainAr:
      op === 'copy'
        ? 'النسخ (Copy) سواء داخل نفس القسم أو لقسم مختلف ينشئ ملفًا جديدًا يرث صلاحيات المجلد الهدف تلقائيًا.'
        : 'النقل بين قسمين مختلفين (Move — Different Volume) يتم كعملية نسخ ثم حذف، لذا يرث صلاحيات المجلد الهدف.',
  };
}

/* -------------------------------------------------------------------------- */
/* 5. DMZ / ZPF Firewall Packet Simulator (Lecture 5)                         */
/* -------------------------------------------------------------------------- */

export type FirewallZone = 'private' | 'dmz' | 'public';
export type ZpfAction = 'inspect' | 'pass' | 'drop';

export interface ZpfEvalResult {
  allowedOutbound: boolean;
  allowedReturn: boolean;
  effectiveAction: ZpfAction | 'intra_allow' | 'default_deny';
  badge: string;
  explainAr: string;
}

export function evaluateZpfPacket(
  src: FirewallZone,
  dst: FirewallZone,
  action: ZpfAction,
  port: number
): ZpfEvalResult {
  if (src === dst) {
    return {
      allowedOutbound: true,
      allowedReturn: true,
      effectiveAction: 'intra_allow',
      badge: 'Intra-Zone: مسموح افتراضيًا',
      explainAr: `الحركة داخل نفس المنطقة (${src.toUpperCase()}) مسموحة افتراضيًا في ZPF ولا تمر عبر سياسة بين المناطق.`,
    };
  }

  // Standard DMZ Security rules (from Lec 5)
  const dmzBlocked = (src === 'public' && dst === 'private') || (src === 'dmz' && dst === 'private');
  if (dmzBlocked) {
    return {
      allowedOutbound: false,
      allowedReturn: false,
      effectiveAction: 'default_deny',
      badge: 'DMZ Policy: ممنوع (DROP)',
      explainAr:
        src === 'public'
          ? 'يُمنع أي اتصال مباشر من Public إلى Private لحماية الشبكة الداخلية.'
          : 'يُمنع أي اتصال مبادر من DMZ إلى Private حتى لا يتوسع الهجوم إذا اختُرق خادم الويب.',
    };
  }

  const publicToDmzServiceOk = port === 80 || port === 443 || port === 53 || port === 25;
  if (src === 'public' && dst === 'dmz' && !publicToDmzServiceOk) {
    return {
      allowedOutbound: false,
      allowedReturn: false,
      effectiveAction: 'drop',
      badge: `منفذ غير مصرح به (${port})`,
      explainAr: 'الاتصال من Public إلى DMZ مسموح انتقائيًا للخدمات العامة فقط (HTTP 80, HTTPS 443, DNS 53, SMTP 25).',
    };
  }

  if (action === 'drop') {
    return {
      allowedOutbound: false,
      allowedReturn: false,
      effectiveAction: 'drop',
      badge: 'ZPF Action: DROP',
      explainAr: 'تم إسقاط الحزمة بصمت ومنع الاتصال بين المنطقتين.',
    };
  }
  if (action === 'pass') {
    return {
      allowedOutbound: true,
      allowedReturn: false,
      effectiveAction: 'pass',
      badge: 'ZPF Action: PASS (اتجاه واحد)',
      explainAr: 'إجراء Pass غير متابع للحالة (Stateless): يسمح بالخروج فقط ولا يسمح تلقائيًا بعودة الرد إلا بقاعدة عكسية.',
    };
  }
  return {
    allowedOutbound: true,
    allowedReturn: true,
    effectiveAction: 'inspect',
    badge: 'ZPF Action: INSPECT (Stateful)',
    explainAr: 'إجراء Inspect متابع للحالة (Stateful): يسجّل الجلسة في State Table ويسمح بعودة حزم الرد تلقائيًا.',
  };
}

/* -------------------------------------------------------------------------- */
/* 6. SQL Injection & Input Validation Sandbox (Lectures 3 & 8)               */
/* -------------------------------------------------------------------------- */

export interface SqliEvalResult {
  query: string;
  bypassed: boolean;
  detectedPatterns: string[];
  validationChecks: { rule: string; ar: string; passed: boolean; detail: string }[];
}

export function evaluateSqliInput(username: string, mode: 'vulnerable' | 'parameterized'): SqliEvalResult {
  const detected: string[] = [];
  if (/('|"|;)/.test(username)) detected.push('علامات اقتباس أو فاصلة منقوطة');
  if (/\bor\b\s*'?[\w\d]+'?\s*=\s*'?[\w\d]+'?/i.test(username)) detected.push('شرط منطقي دائم التحقق (Tautology)');
  if (/(--|\/\*|#)/.test(username)) detected.push('تعليق SQL لتجاهل باقي الاستعلام');
  if (/\bunion\b/i.test(username)) detected.push('محاولة دمج نتائج (UNION)');

  const isVulnerableAttack = detected.length > 0;
  const query =
    mode === 'vulnerable'
      ? `SELECT * FROM users WHERE username = '${username}' AND password = '***';`
      : `PREPARE stmt: SELECT * FROM users WHERE username = ? AND password = ?;\n-- Bind Param [1] (literal string) = ${JSON.stringify(username)}`;

  const bypassed = mode === 'vulnerable' && (
    /\bor\b\s*'?1'?\s*=\s*'?1'?/i.test(username) ||
    /'\s*or\s*'[^']*'\s*=\s*'[^']*'/i.test(username) ||
    /'\s*--/.test(username) ||
    /;\s*--/.test(username)
  );

  return {
    query,
    bypassed,
    detectedPatterns: detected,
    validationChecks: [
      {
        rule: 'Size',
        ar: 'طول النص',
        passed: username.length >= 3 && username.length <= 20,
        detail: `${username.length} حرف (المسموح 3–20)`,
      },
      {
        rule: 'Format',
        ar: 'صيغة البيانات',
        passed: /^[a-zA-Z0-9._-]+$/.test(username),
        detail: /^[a-zA-Z0-9._-]+$/.test(username) ? 'أحرف وأرقام فقط ✓' : 'يحتوي رموزًا خاصة غير متوقعة',
      },
      {
        rule: 'Consistency',
        ar: 'الاتساق',
        passed: !isVulnerableAttack,
        detail: isVulnerableAttack ? 'المدخل يحاول تغيير بنية الاستعلام' : 'متسق كاسم مستخدم عادي',
      },
      {
        rule: 'Range',
        ar: 'النطاق',
        passed: username.length > 0 && username.length <= 20,
        detail: username.length === 0 ? 'فارغ' : 'ضمن الحد الأقصى للحقل',
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Risk Matrix (Lecture 2)                                                 */
/* -------------------------------------------------------------------------- */

export interface RiskResult {
  probability: number;
  impact: number;
  score: number;
  level: 'low' | 'medium' | 'high' | 'critical';
  labelAr: string;
  color: string;
}

export function calculateRisk(probability: number, impact: number): RiskResult {
  const p = Math.max(1, Math.min(5, Math.floor(probability)));
  const im = Math.max(1, Math.min(5, Math.floor(impact)));
  const score = p * im;
  if (score <= 4) return { probability: p, impact: im, score, level: 'low', labelAr: 'منخفض (Low)', color: '#16a34a' };
  if (score <= 9) return { probability: p, impact: im, score, level: 'medium', labelAr: 'متوسط (Medium)', color: '#ca8a04' };
  if (score <= 16) return { probability: p, impact: im, score, level: 'high', labelAr: 'مرتفع (High)', color: '#ea580c' };
  return { probability: p, impact: im, score, level: 'critical', labelAr: 'حرج (Critical)', color: '#dc2626' };
}

/* -------------------------------------------------------------------------- */
/* 8. Cloud Shared Responsibility Matrix (Lecture 8, Slide 15)                */
/* -------------------------------------------------------------------------- */

export type CloudOwner = 'Client' | 'Shared' | 'CSP';
export type CloudModel = 'onprem' | 'iaas' | 'paas' | 'saas';

export interface ResponsibilityRow {
  layer: string;
  ar: string;
  onprem: CloudOwner;
  iaas: CloudOwner;
  paas: CloudOwner;
  saas: CloudOwner;
}

export const SHARED_RESPONSIBILITY_MATRIX: ResponsibilityRow[] = [
  { layer: 'Data', ar: 'البيانات', onprem: 'Client', iaas: 'Client', paas: 'Client', saas: 'Client' },
  { layer: 'Endpoints', ar: 'الأجهزة الطرفية', onprem: 'Client', iaas: 'Client', paas: 'Client', saas: 'Shared' },
  { layer: 'Identity Management', ar: 'إدارة الهويات', onprem: 'Client', iaas: 'Client', paas: 'Shared', saas: 'Shared' },
  { layer: 'Application', ar: 'التطبيقات', onprem: 'Client', iaas: 'Client', paas: 'Shared', saas: 'CSP' },
  { layer: 'Network Control', ar: 'التحكم بالشبكة', onprem: 'Client', iaas: 'Client', paas: 'Shared', saas: 'CSP' },
  { layer: 'Operating System', ar: 'نظام التشغيل', onprem: 'Client', iaas: 'Client', paas: 'CSP', saas: 'CSP' },
  { layer: 'Physical Infrastructure', ar: 'البنية التحتية المادية', onprem: 'Client', iaas: 'CSP', paas: 'CSP', saas: 'CSP' },
];
