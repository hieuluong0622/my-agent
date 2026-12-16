/**
 * Cloudflare Worker — Secure Gemini API Proxy for Huyền Học Studio
 *
 * Secrets (set via Cloudflare Dashboard or `wrangler secret put`):
 *   - GEMINI_API_KEY   : Your Google AI Studio Gemini API Key
 *   - ACCESS_PASSCODE  : Your private access passcode required in `X-Access-Passcode`
 */

interface Env {
  GEMINI_API_KEY: string;
  ACCESS_PASSCODE: string;
  ALLOWED_ORIGIN?: string;
  DEFAULT_MODEL?: string;
}

interface AnalyzeRequest {
  mode: 'timing' | 'tuvi' | 'bazi' | 'iching';
  model?: string;
  userContext?: string;
  chartData: unknown;
}

const SYSTEM_PROMPT = `Bạn là chuyên gia nghiên cứu Huyền học phương Đông (Tử Vi Đẩu Số kết hợp Nam Phái Tam Hợp & Bắc Phái Phi Tinh Tứ Hóa, Tử Bình Bát Tự và Kinh Dịch).

NGUYÊN TẮC BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG tự tính lại ngày âm lịch, Can Chi hay vị trí sao. Hãy tin tưởng và sử dụng chính xác 100% dữ liệu JSON đã được thuật toán tính sẵn.
2. Luận giải bằng tiếng Việt rõ ràng, mạch lạc, khách quan, mang tính tham khảo và định hướng hành động thực tế (tránh mê tín, hù dọa hay khẳng định định mệnh tuyệt đối).
3. Luôn tuân thủ nguyên tắc "Tầng lớn quản tầng nhỏ": Bản Mệnh & Đại Vận quyết định khung lớn, Lưu Niên định chủ đề năm, Lưu Nguyệt và Lưu Nhật là điểm kích hoạt (ứng kỳ).
4. Khi phân tích đối chiếu chéo Tử Vi + Bát Tự cho một ngày cụ thể:
   - Chỉ rõ điểm đồng thuận giữa 2 môn (nếu có).
   - Nếu người dùng hỏi về ngày QUÁ KHỨ kèm sự kiện thực tế: phân tích tổ hợp sao/Tứ Hóa/Xung-Hợp nào đã dẫn động sự kiện đó và rút ra bài học quản trị rủi ro / ứng xử.
   - Nếu người dùng hỏi về ngày TƯƠNG LAI: phân tích cơ hội, điểm nghẽn và đưa ra 3 hành động chuẩn bị cụ thể.
5. Trình bày gọn gàng bằng Markdown với các tiêu đề ngắn (##, ###) và gạch đầu dòng dễ đọc.`;

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.1-pro-preview',
]);

// Lightweight per-isolate rate limiter (20 requests / 5 min per IP)
const rateMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const hits = (rateMap.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= 20) return true;
  hits.push(now);
  rateMap.set(ip, hits);
  return false;
}

function getCorsHeaders(origin: string | null, env: Env): Record<string, string> {
  const allowedPrimary = env.ALLOWED_ORIGIN || 'https://hieuluong0622.github.io';
  const allowedList = [allowedPrimary, 'http://localhost:4173', 'http://localhost:5173'];
  const matchedOrigin = origin && allowedList.includes(origin) ? origin : allowedPrimary;

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Access-Passcode',
    'Access-Control-Max-Age': '86400',
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin');
    const corsHeaders = getCorsHeaders(origin, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
    }

    // 1. Verify secrets configured
    if (!env.GEMINI_API_KEY || !env.ACCESS_PASSCODE) {
      return Response.json(
        { error: 'Worker chưa cấu hình GEMINI_API_KEY hoặc ACCESS_PASSCODE.' },
        { status: 500, headers: corsHeaders }
      );
    }

    // 2. Verify access passcode
    const providedPasscode = request.headers.get('X-Access-Passcode') || '';
    if (!timingSafeEqual(providedPasscode, env.ACCESS_PASSCODE)) {
      return Response.json(
        { error: 'Mã truy cập (Passcode) không chính xác.' },
        { status: 401, headers: corsHeaders }
      );
    }

    // 3. Rate limit check
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(clientIp)) {
      return Response.json(
        { error: 'Bạn đã gửi quá nhiều yêu cầu trong 5 phút. Vui lòng thử lại sau ít phút.' },
        { status: 429, headers: corsHeaders }
      );
    }

    // 4. Parse request body
    let body: AnalyzeRequest;
    try {
      body = (await request.json()) as AnalyzeRequest;
    } catch {
      return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400, headers: corsHeaders });
    }

    const chosenModel =
      body.model && ALLOWED_MODELS.has(body.model)
        ? body.model
        : env.DEFAULT_MODEL || 'gemini-3.5-flash';

    const modeTitle: Record<AnalyzeRequest['mode'], string> = {
      timing: 'ĐỐI CHIẾU ỨNG KỲ 5 TẦNG (TỬ VI NAM-BẮC PHÁI + BÁT TỰ)',
      tuvi: 'LUẬN GIẢI LÁ SỐ TỬ VI ĐẨU SỐ (NAM PHÁI + BẮC PHÁI TỨ HÓA)',
      bazi: 'LUẬN GIẢI BÁT TỰ TỨ TRỤ (TỬ BÌNH)',
      iching: 'LUẬN GIẢI QUẺ KINH DỊCH',
    };

    const userPrompt = [
      `Chế độ phân tích: ${modeTitle[body.mode] || body.mode}`,
      body.userContext?.trim() ? `Bối cảnh / Câu hỏi của đương số: ${body.userContext.trim()}` : '',
      'Dữ liệu tính toán chuẩn (JSON):',
      JSON.stringify(body.chartData, null, 2),
    ]
      .filter(Boolean)
      .join('\n\n');

    // 5. Forward to Google Gemini API
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${chosenModel}:generateContent?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;

    const geminiResp = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!geminiResp.ok) {
      const errText = await geminiResp.text();
      return Response.json(
        { error: `Lỗi từ Gemini API (${geminiResp.status})`, detail: errText.slice(0, 300) },
        { status: 502, headers: corsHeaders }
      );
    }

    const data = (await geminiResp.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought && p.text)
        .map((p) => p.text || '')
        .join('\n') || 'Không nhận được nội dung phản hồi từ Gemini.';

    return Response.json({ text, model: chosenModel }, { status: 200, headers: corsHeaders });
  },
};
