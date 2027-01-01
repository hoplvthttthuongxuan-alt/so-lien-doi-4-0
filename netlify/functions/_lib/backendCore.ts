import crypto from 'crypto';
import firebaseConfigJson from '../../../firebase-applet-config.json' with { type: 'json' };

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
  authDomain?: string;
}

const firebaseCfg = (firebaseConfigJson || {}) as FirebaseAppletConfig;

export function getBackendConfig() {
  const firebaseProjectId = (
    process.env.FIREBASE_PROJECT_ID ||
    firebaseCfg.projectId ||
    ''
  ).trim();
  const firestoreDatabaseId = (
    process.env.FIRESTORE_DATABASE_ID ||
    firebaseCfg.firestoreDatabaseId ||
    '(default)'
  ).trim();
  const isFirebaseConfigured = Boolean(
    firebaseProjectId && firebaseProjectId !== 'remixed-project-id'
  );
  const bootstrappedAdminEmail = (
    process.env.ADMIN_BOOTSTRAP_EMAIL || 'hoplv.thttthuongxuan@gmail.com'
  )
    .trim()
    .toLowerCase();
  const requireAuthForAi = process.env.REQUIRE_AUTH_FOR_AI === 'true';
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  return {
    firebaseProjectId,
    firestoreDatabaseId,
    isFirebaseConfigured,
    bootstrappedAdminEmail,
    requireAuthForAi,
    apiKey,
    aiConfigured,
  };
}

// ==================== RATE LIMITING ====================
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

// ==================== FIREBASE ID TOKEN VERIFICATION ====================
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts: Record<string, string> = {};
let cachedCertsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < cachedCertsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Không thể tải chứng chỉ xác thực Google (${resp.status}).`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = certs;
  cachedCertsExpiresAt = now + Math.max(60, maxAgeSec) * 1000;
  return certs;
}

function base64UrlToBuffer(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  isOwnerAdmin: boolean;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const cfg = getBackendConfig();
  if (!cfg.isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình trên máy chủ.');
  }
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Token xác thực không hợp lệ.');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  try {
    header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf-8'));
    payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf-8'));
  } catch {
    throw new Error('Token xác thực sai định dạng.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Thuật toán ký token không được hỗ trợ.');
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Không tìm thấy chứng chỉ khóa công khai tương ứng.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureBuf = base64UrlToBuffer(sigB64);
  const validSig = verifier.verify(certPem, signatureBuf);
  if (!validSig) {
    throw new Error('Chữ ký token xác thực không hợp lệ.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${cfg.firebaseProjectId}`;
  if (payload.aud !== cfg.firebaseProjectId || payload.iss !== expectedIss) {
    throw new Error('Token không thuộc dự án Firebase của ứng dụng.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    throw new Error('Token thiếu mã định danh người dùng.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Thời gian phát hành token không hợp lệ.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  if (!email || !emailVerified) {
    throw new Error('Tài khoản Google chưa xác minh email.');
  }

  return {
    uid: payload.sub,
    email,
    emailVerified,
    name: typeof payload.name === 'string' ? payload.name : email,
    isOwnerAdmin: email === cfg.bootstrappedAdminEmail,
  };
}

interface FirestoreFieldValue {
  stringValue?: string;
  booleanValue?: boolean;
  arrayValue?: { values?: Array<{ stringValue?: string }> };
}

function extractStringArray(field?: FirestoreFieldValue): string[] {
  const vals = field?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals.map((v) => v.stringValue).filter((s): s is string => typeof s === 'string');
}

export interface AuthoritativeRoleInfo {
  authorized: boolean;
  active: boolean;
  role: string;
  assignedClassIds: string[];
  source: 'owner_admin' | 'firestore_user' | 'firestore_invite' | 'none';
}

export async function fetchAuthoritativeRole(
  idToken: string,
  verified: VerifiedFirebaseToken
): Promise<AuthoritativeRoleInfo> {
  const cfg = getBackendConfig();
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.firebaseProjectId
  )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents`;

  const headers = { Authorization: `Bearer ${idToken}` };

  const userResp = await fetch(`${baseUrl}/users/${encodeURIComponent(verified.uid)}`, { headers });
  if (userResp.ok) {
    const docData = (await userResp.json()) as {
      fields?: Record<string, FirestoreFieldValue>;
    };
    const fields = docData.fields || {};
    const role = verified.isOwnerAdmin ? 'admin' : fields.role?.stringValue || 'none';
    const active = verified.isOwnerAdmin ? true : fields.active?.booleanValue === true;
    return {
      authorized: active && role !== 'none',
      active,
      role,
      assignedClassIds: extractStringArray(fields.assignedClassIds),
      source: verified.isOwnerAdmin ? 'owner_admin' : 'firestore_user',
    };
  }

  if (verified.isOwnerAdmin) {
    return {
      authorized: true,
      active: true,
      role: 'admin',
      assignedClassIds: [],
      source: 'owner_admin',
    };
  }

  const inviteResp = await fetch(
    `${baseUrl}/userInvites/${encodeURIComponent(verified.email)}`,
    { headers }
  );
  if (inviteResp.ok) {
    const docData = (await inviteResp.json()) as {
      fields?: Record<string, FirestoreFieldValue>;
    };
    const fields = docData.fields || {};
    const active = fields.active?.booleanValue === true;
    const role = fields.role?.stringValue || 'none';
    return {
      authorized: active && role !== 'none',
      active,
      role,
      assignedClassIds: extractStringArray(fields.assignedClassIds),
      source: 'firestore_invite',
    };
  }

  return {
    authorized: false,
    active: false,
    role: 'none',
    assignedClassIds: [],
    source: 'none',
  };
}

export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

// ==================== CHILD PII GUARDRAIL ====================
export function detectChildPiiRisk(text: string): string | null {
  const dobMatches = text.match(/\b\d{1,2}[/-]\d{1,2}[/-](201\d|202\d)\b/g);
  if (dobMatches && dobMatches.length >= 2) {
    return 'Phát hiện nhiều ngày sinh học sinh trong nội dung gửi đi. Vì quy định bảo vệ dữ liệu trẻ em, vui lòng ẩn danh hoặc chỉ gửi số liệu tổng hợp.';
  }
  const phoneMatches = text.match(/\b(03|05|07|08|09)\d{8}\b/g);
  if (phoneMatches && phoneMatches.length >= 2) {
    return 'Phát hiện nhiều số điện thoại cá nhân trong nội dung. Vui lòng xóa thông tin liên hệ cá nhân trước khi gửi AI.';
  }
  const idMatches = text.match(/\b\d{12}\b/g);
  if (idMatches && idMatches.length >= 1) {
    return 'Phát hiện dãy 12 chữ số (nghi vấn số định danh cá nhân/CCCD). Vui lòng loại bỏ trước khi sử dụng Trợ lý AI.';
  }
  return null;
}

async function getGeminiClient() {
  const cfg = getBackendConfig();
  if (!cfg.aiConfigured) return null;
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({
    apiKey: cfg.apiKey,
    httpOptions: { headers: { 'User-Agent': 'so-lien-doi-4.0' } },
  });
}

// ==================== SHARED ROUTE HANDLERS ====================
export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export function handleHealthCheck(runtime: 'express' | 'netlify-functions'): ApiResult {
  const cfg = getBackendConfig();
  return {
    status: 200,
    body: {
      ok: true,
      service: 'so-lien-doi-4.0',
      runtime,
      environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      firebaseConfigured: cfg.isFirebaseConfigured,
      firebaseProjectId: cfg.firebaseProjectId || null,
      aiConfigured: cfg.aiConfigured,
      requireAuthForAi: cfg.requireAuthForAi,
      timestamp: new Date().toISOString(),
    },
  };
}

export function handleAiStatus(): ApiResult {
  const cfg = getBackendConfig();
  return {
    status: 200,
    body: {
      configured: cfg.aiConfigured,
      model: 'gemini-helium',
      message: cfg.aiConfigured
        ? 'Trợ lý AI Liên đội 4.0 đã sẵn sàng kết nối qua máy chủ bảo mật.'
        : 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Chức năng tạo nội dung AI tạm thời chưa kích hoạt.',
    },
  };
}

export async function handleAuthVerify(
  authorizationHeader: string | null | undefined
): Promise<ApiResult> {
  const token = extractBearerToken(authorizationHeader);
  if (!token) {
    return {
      status: 401,
      body: { verified: false, error: 'Thiếu token xác thực Google Firebase.' },
    };
  }
  try {
    const verified = await verifyFirebaseIdToken(token);
    const authz = await fetchAuthoritativeRole(token, verified);
    if (!authz.authorized) {
      return {
        status: 403,
        body: {
          verified: true,
          authorized: false,
          email: verified.email,
          active: authz.active,
          error:
            authz.active === false && authz.source !== 'none'
              ? 'Tài khoản của bạn đang bị Quản trị viên tạm khóa.'
              : 'Tài khoản chưa được Quản trị viên Liên đội cấp quyền truy cập.',
        },
      };
    }
    return {
      status: 200,
      body: {
        verified: true,
        authorized: true,
        uid: verified.uid,
        email: verified.email,
        isOwnerAdmin: verified.isOwnerAdmin,
        role: authz.role,
        active: authz.active,
        assignedClassIds: authz.assignedClassIds,
        source: authz.source,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Xác thực token thất bại.';
    return { status: 401, body: { verified: false, error: message } };
  }
}

const AI_ALLOWED_ROLES = new Set(['admin', 'bgh', 'tpt', 'gvcn', 'bch']);

export async function handleAiGenerate(params: {
  authorizationHeader?: string | null;
  appModeHeader?: string | null;
  clientIp?: string;
  body: Record<string, unknown>;
}): Promise<ApiResult> {
  try {
    const cfg = getBackendConfig();
    const clientIp = params.clientIp || 'unknown';
    const appModeHeader = String(params.appModeHeader || '').toLowerCase();
    const bearerToken = extractBearerToken(params.authorizationHeader);
    const mustVerifyAuth =
      cfg.requireAuthForAi || appModeHeader === 'firebase' || Boolean(bearerToken);

    let rateKey = `ip:${clientIp}`;
    let maxReq = 12;

    if (mustVerifyAuth) {
      if (!bearerToken) {
        return {
          status: 401,
          body: {
            error:
              'Phiên làm việc chính thức yêu cầu đăng nhập tài khoản Google hợp lệ để sử dụng Trợ lý AI.',
          },
        };
      }
      let verified: VerifiedFirebaseToken;
      try {
        verified = await verifyFirebaseIdToken(bearerToken);
      } catch (authErr: unknown) {
        const msg =
          authErr instanceof Error ? authErr.message : 'Xác thực tài khoản không hợp lệ.';
        return { status: 401, body: { error: msg } };
      }

      const authz = await fetchAuthoritativeRole(bearerToken, verified);
      if (!authz.authorized) {
        return {
          status: 403,
          body: { error: 'Tài khoản chưa được cấp quyền hoặc đang bị Quản trị viên tạm khóa.' },
        };
      }
      if (!AI_ALLOWED_ROLES.has(authz.role)) {
        return {
          status: 403,
          body: { error: 'Vai trò hiện tại không có quyền sử dụng Trợ lý AI Liên đội.' },
        };
      }
      rateKey = `uid:${verified.uid}`;
      maxReq = 30;
    } else if (appModeHeader !== 'demo') {
      return {
        status: 401,
        body: { error: 'Yêu cầu không hợp lệ. Vui lòng đăng nhập để sử dụng Trợ lý AI.' },
      };
    }

    if (!checkRateLimit(rateKey, maxReq)) {
      return {
        status: 429,
        body: {
          error:
            'Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau vài phút.',
        },
      };
    }

    const ai = await getGeminiClient();
    if (!ai) {
      return {
        status: 503,
        body: {
          error:
            'Dịch vụ Gemini AI chưa được cấu hình (thiếu GEMINI_API_KEY trên máy chủ). Vui lòng thiết lập biến môi trường GEMINI_API_KEY trên Netlify hoặc máy chủ để kích hoạt Trợ lý AI.',
        },
      };
    }

    const body = params.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const taskTitle =
      typeof body.taskTitle === 'string'
        ? body.taskTitle.trim().slice(0, 160)
        : 'Hỗ trợ công tác Đội';
    const actionMode = typeof body.actionMode === 'string' ? body.actionMode : 'generate';
    const existingDraft =
      typeof body.existingDraft === 'string' ? body.existingDraft.trim().slice(0, 8000) : '';
    const schoolContext =
      typeof body.schoolContext === 'string' ? body.schoolContext.trim().slice(0, 1200) : '';

    if (!prompt && !existingDraft) {
      return {
        status: 400,
        body: { error: 'Vui lòng nhập yêu cầu hoặc nội dung cần hỗ trợ.' },
      };
    }

    if (prompt.length > 6000) {
      return {
        status: 400,
        body: { error: 'Nội dung yêu cầu vượt quá giới hạn 6.000 ký tự.' },
      };
    }

    const piiWarning = detectChildPiiRisk(`${prompt}\n${existingDraft}`);
    if (piiWarning) {
      return { status: 422, body: { error: piiWarning, code: 'PII_BLOCKED' } };
    }

    let modeInstruction = 'Tạo bản nháp hoàn chỉnh, trình bày khoa học, rõ mục I, II, III...';
    if (actionMode === 'rewrite') {
      modeInstruction =
        'Viết lại văn bản dưới đây theo văn phong trang trọng, mạch lạc, chuẩn mực công tác Đội tiểu học hơn.';
    } else if (actionMode === 'shorten') {
      modeInstruction =
        'Rút gọn văn bản dưới đây thành phiên bản súc tích, giữ nguyên các ý cốt lõi và số liệu tổng hợp.';
    } else if (actionMode === 'expand') {
      modeInstruction =
        'Mở rộng chi tiết văn bản dưới đây với các bước tổ chức, phân công và gợi ý sinh động hơn cho học sinh tiểu học.';
    }

    const systemInstruction = [
      'Bạn là TRỢ LÝ AI LIÊN ĐỘI 4.0, chuyên gia hỗ trợ Tổng phụ trách Đội TNTP Hồ Chí Minh tại bậc tiểu học Việt Nam.',
      'Đơn vị mặc định: Liên đội Trường Tiểu học Thường Xuân, xã Thường Xuân, tỉnh Thanh Hóa.',
      'Văn phong: Tiếng Việt chuẩn mực, tự nhiên, trong sáng, giàu tính giáo dục, phù hợp học sinh tiểu học và nghiệp vụ Hội đồng Đội.',
      'Nguyên tắc bắt buộc:',
      '1. Chỉ sử dụng số liệu tổng hợp do người dùng cung cấp; tuyệt đối không tự bịa đặt số liệu, tên giáo viên hay thành tích không có thật.',
      '2. Không đề nghị cung cấp dữ liệu cá nhân nhạy cảm của học sinh.',
      '3. Luôn ghi chú ngắn ở cuối: "[Bản nháp do Trợ lý AI tạo – Cần Tổng phụ trách Đội/Ban Giám hiệu rà soát và phê duyệt trước khi ban hành chính thức]".',
    ].join('\n');

    const fullInput = [
      `Nhiệm vụ: ${taskTitle}`,
      `Chế độ xử lý: ${modeInstruction}`,
      schoolContext ? `Bối cảnh số liệu tổng hợp của Liên đội:\n${schoolContext}` : '',
      existingDraft ? `Văn bản hiện có:\n${existingDraft}` : '',
      prompt ? `Yêu cầu cụ thể của Tổng phụ trách:\n${prompt}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: fullInput,
      system_instruction: systemInstruction,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      return {
        status: 502,
        body: { error: 'Không nhận được nội dung phản hồi từ Gemini. Vui lòng thử lại.' },
      };
    }

    return {
      status: 200,
      body: {
        text,
        model: 'gemini-helium',
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Lỗi không xác định khi kết nối Gemini API.';
    console.error('Gemini API error:', message);
    return {
      status: 500,
      body: { error: `Không thể tạo nội dung lúc này: ${message}` },
    };
  }
}
