/**
 * Cloudflare Worker — 2-Step Streaming Gemini AI Proxy for Huyền Học Studio
 *
 * Architecture:
 *   - Stage 1 (Technical Audit): Calls Gemini `streamGenerateContent?alt=sse` with
 *     deep `thinkingBudget` to verify technical mechanics per discipline (Cách Cục,
 *     Phi Tứ Hóa 3 layers, Điều Hầu vs. Phù Ức, Hình-Xung-Hợp-Hại, Thể-Dụng).
 *   - Stage 2 (Cross-Check & Master Synthesis): Feeds JSON + Stage 1 Audit into a
 *     second streaming Gemini call (`maxOutputTokens: 8192`) to resolve conflicts,
 *     eliminate Barnum filler, and stream the final Vietnamese reading live via SSE.
 *
 * Secrets (stored securely in Cloudflare Secrets):
 *   - GEMINI_API_KEY   : Google AI Studio Gemini API Key
 *   - ACCESS_PASSCODE  : Private passcode required in `X-Access-Passcode`
 */

interface Env {
  GEMINI_API_KEY: string;
  ACCESS_PASSCODE: string;
  ALLOWED_ORIGIN?: string;
  DEFAULT_MODEL?: string;
}

type Mode = 'timing' | 'tuvi' | 'bazi' | 'iching';

interface AnalyzeRequest {
  mode: Mode;
  model?: string;
  userContext?: string;
  chartData: unknown;
}

const CORE_RULES = `Bạn là học giả nghiên cứu Huyền học phương Đông (Tử Vi Đẩu Số Nam–Bắc Phái, Tử Bình Bát Tự và Kinh Dịch).

NGUYÊN TẮC BẮT BUỘC:
1. DỮ LIỆU JSON LÀ CHUẨN TUYỆT ĐỐI: Tuyệt đối KHÔNG tự tính lại ngày âm lịch, Can Chi, vị trí sao hay Tiết Khí.
2. CHỐNG NÓI CHUNG CHUNG (KHÔNG BARNUM EFFECT): Mọi nhận định đều phải trích dẫn rõ bằng chứng kỹ thuật từ JSON (tên sao + miếu/hãm, đường Phi Hóa, Can Chi, Thập Thần, Hình–Xung–Hợp–Hại hoặc Thể–Dụng Ngũ Hành).
3. THỂ LỚN QUẢN DỤNG NHỎ: Bản Mệnh & Đại Vận quyết định khung lớn; Lưu Niên định chủ đề năm; Lưu Nguyệt & Lưu Nhật là điểm kích hoạt (ứng kỳ).
4. KHÁCH QUAN & THỰC TIỄN: Thẳng thắn cả mặt thuận lẫn rủi ro, không mê tín hay hù dọa; quy đổi tượng cổ học thành bài học hoặc hành động cụ thể.`;

const STAGE1_PROMPTS: Record<Mode, string> = {
  timing: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT NỘI BỘ — KHÔNG VIẾT VĂN DÀI DÒNG):
Từ dữ liệu JSON 5 tầng, hãy lập **Bản Kiểm Chứng Kỹ Thuật** ngắn gọn, súc tích dạng gạch đầu dòng:
1. **Khung Tử Vi (Thể → Dụng):** Kiểm tra tương quan Cách Cục gốc + Đại Vận + Lưu Niên + Lưu Nguyệt + Lưu Nhật; đánh dấu các điểm **Chồng Lộc / Chồng Kỵ / Tự Hóa Ly Tâm / Hướng Tâm** khi Phi Tứ Hóa 3 tầng (Đại Vận, Lưu Niên, Lưu Nhật) đánh vào cùng một cung hoặc trục xung chiếu.
2. **Khung Bát Tự (Thể → Dụng):** Kiểm chứng lại Nhật Chủ + Mùa sinh (**Điều Hầu Hàn/Nhiệt/Táo/Thấp**) so với Dụng/Hỷ/Kỵ Thần sơ bộ trong JSON; liệt kê tác động thực sự của các cặp Hình–Xung–Hợp–Hại giữa Lưu Nhật với 4 trụ gốc, Đại Vận, Lưu Niên (chỉ rõ trụ nào bị động).
3. **Điểm Đồng Thuận & Điểm Mâu Thuẫn:** Liệt kê rõ tín hiệu nào cả 2 môn cùng báo, tín hiệu nào 2 môn ngược chiều nhau và tầng nào mang trọng số mạnh hơn.`,

  tuvi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT TỬ VI NAM–BẮC PHÁI):
Lập Bản Kiểm Chứng Kỹ Thuật súc tích dạng gạch đầu dòng:
1. **Nam Phái (Thể):** Đánh giá Mệnh–Cục, Cách Cục Tam Phương Tứ Chính, độ sáng Chính Tinh (Miếu/Vượng/Đắc/Hãm), tương quan Lục Cát vs. Lục Sát và tác động của Tuần/Triệt lên cung đang chọn và tam phương của nó.
2. **Bắc Phái (Dụng):** Truy vết đủ 4 đường Phi Tứ Hóa (Lộc–Quyền–Khoa–Kỵ) từ Can cung đang chọn bay sang các cung đích; phân tích ý nghĩa nhân quả và Tự Hóa Ly Tâm / Hướng Tâm (nếu có).
3. **Điểm sáng & Điểm nghẽn cốt lõi:** Xác định 2 ưu thế lớn nhất và 2 rủi ro lớn nhất cần xử lý.`,

  bazi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT BÁT TỰ TỬ BÌNH):
Lập Bản Kiểm Chứng Kỹ Thuật súc tích dạng gạch đầu dòng theo đúng thứ tự *Tử Bình Chân Thuyên + Trích Thiên Tủy*:
1. **Nguyệt Lệnh & Điều Hầu:** Xác định mùa sinh từ trụ Tháng & Tiết khí; kiểm tra khí cục có quá Hàn/Nhiệt/Táo/Thấp cần Điều Hầu ưu tiên trước Phù Ức không.
2. **Vượng–Suy & Cách Cục:** Kiểm chứng lại Nhật Chủ (Đắc Lệnh, Đắc Địa qua Tàng Can, Đắc Thế); xác nhận hoặc điều chỉnh Dụng Thần / Hỷ Thần / Kỵ Thần so với ước tính sơ bộ trong JSON.
3. **Tương tác & Đại Vận:** Đánh giá tác động của Hình–Xung–Hợp–Hại trong 4 trụ gốc và xu hướng từng Đại Vận trọng điểm.`,

  iching: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT KINH DỊCH):
Lập Bản Kiểm Chứng Kỹ Thuật súc tích dạng gạch đầu dòng:
1. **Thể – Dụng Ngũ Hành:** Xác định Quái Thể (tĩnh) và Quái Dụng (động), xét sinh khắc Ngũ Hành giữa Thể và Dụng ở cả 3 chặng: Bản Quái (Chủ) → Hỗ Quái (Hổ) → Chi Quái (Biến).
2. **Hào Động:** Giải mã tầng ý nghĩa vị trí từng Hào Động (1→6) và mức độ chuyển biến của cục diện.
3. **Kết luận kỹ thuật:** Chốt rõ xu hướng Cát/Hung, tiến hay thủ, và rủi ro ẩn giấu ở Quẻ Hổ.`,
};

const STAGE2_PROMPTS: Record<Mode, string> = {
  timing: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (ĐỐI CHIẾU CHÉO & TỔNG HỢP LUẬN GIẢI HOÀN CHỈNH):
Bạn được cung cấp Dữ liệu JSON chuẩn VÀ Bản Kiểm Chứng Kỹ Thuật ở Bước 1. Hãy phản biện lại các điểm mâu thuẫn (nếu có) theo nguyên tắc "Thể lớn quản Dụng nhỏ", rồi viết bài luận giải tiếng Việt sắc bén, mạch lạc, không sáo rỗng theo đúng cấu trúc:

## 1. Khung Vận Lớn (Thể: Bản Mệnh → Đại Vận → Lưu Niên)
## 2. Điểm Kích Hoạt Ngày Cần Xem (Dụng: Lưu Nguyệt → Lưu Nhật)
### A. Tử Vi (Nam–Bắc Phái & Mạch Phi Tứ Hóa)
### B. Bát Tự (Ngũ Hành, Điều Hầu & Hình–Xung–Hợp–Hại)
## 3. Đối Chiếu Chéo Tử Vi ↔ Bát Tự (Đồng Thuận Cao vs. Tín Hiệu Đơn Lẻ)
## 4. Giải Mã Theo Bối Cảnh & Hành Động Cụ Thể
- Nếu là ngày **QUÁ KHỨ**: Chỉ thẳng tổ hợp kích hoạt sự kiện và rút ra bài học nhận diện sớm cho chu kỳ sau.
- Nếu là ngày **TƯƠNG LAI / HÔM NAY**: Đánh giá xác suất thuận–nghịch, nêu rõ **3 việc nên làm** và **3 bẫy cần tránh**.`,

  tuvi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI TỬ VI NAM–BẮC PHÁI):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Kỹ Thuật Bước 1, viết bài luận giải chuyên sâu, dẫn chứng rõ sao/cung/Phi Hóa theo cấu trúc:

## 1. Cốt Cách Bản Mệnh & Cách Cục Nam Phái
## 2. Giải Mã Cung Đang Chọn & Mạch Phi Tinh Tứ Hóa (Bắc Phái)
## 3. Điểm Mạnh Nên Phát Huy & Điểm Nghẽn Cần Hóa Giải
## 4. Định Hướng Thực Tiễn (Sự nghiệp, Tài chính, Các mối quan hệ)`,

  bazi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI BÁT TỰ TỬ BÌNH):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Kỹ Thuật Bước 1, viết bài luận giải chuyên sâu theo cấu trúc:

## 1. Bản Chất Nhật Chủ, Mùa Sinh & Điều Hầu
## 2. Kiểm Chứng Dụng Thần / Hỷ Thần & Tác Động Hình–Xung–Hợp–Hại
## 3. Xu Hướng Các Giai Đoạn Đại Vận Trọng Điểm
## 4. Khuyến Nghị Thực Tế (Môi trường, Nghề nghiệp, Cân bằng hành khí)`,

  iching: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI KINH DỊCH):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Kỹ Thuật Bước 1, viết bài luận giải rõ ràng, sắc bén theo cấu trúc:

## 1. Tổng Quan Quẻ & Sinh Khắc Thể – Dụng Ngũ Hành
## 2. Diễn Tiến 3 Chặng (Quẻ Chủ → Quẻ Hổ → Quẻ Biến) & Hào Động
## 3. Lời Khuyên Hành Động Cụ Thể Cho Câu Hỏi`,
};

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.1-pro-preview',
]);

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

interface GeminiStreamOptions {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxOutputTokens: number;
  thinkingBudget: number;
  onTextChunk: (text: string) => void;
  onThoughtHeartbeat: () => void;
}

/**
 * Calls Google Gemini `streamGenerateContent?alt=sse` and parses SSE chunks in real time.
 * Streaming with `includeThoughts: true` keeps bytes flowing from second 1, completely
 * preventing Cloudflare's 100-second idle upstream timeout (HTTP 524).
 */
async function callGeminiStream(opts: GeminiStreamOptions): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
    opts.apiKey
  )}`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: opts.systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: opts.userPrompt }] }],
      generationConfig: {
        temperature: opts.temperature,
        maxOutputTokens: opts.maxOutputTokens,
        thinkingConfig: {
          thinkingBudget: opts.thinkingBudget,
          includeThoughts: true,
        },
      },
    }),
  });

  if (!resp.ok || !resp.body) {
    const errBody = await resp.text().catch(() => '');
    throw new Error(`Lỗi từ Gemini API (${resp.status}): ${errBody.slice(0, 260)}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const jsonStr = trimmed.slice(5).trim();
    if (!jsonStr || jsonStr === '[DONE]') return;

    try {
      const chunk = JSON.parse(jsonStr) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const parts = chunk.candidates?.[0]?.content?.parts ?? [];
      for (const p of parts) {
        if (p.thought) {
          opts.onThoughtHeartbeat();
        } else if (p.text) {
          fullText += p.text;
          opts.onTextChunk(p.text);
        }
      }
    } catch {
      // Ignore partial/malformed SSE frames
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }

  return fullText;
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

    if (!env.GEMINI_API_KEY || !env.ACCESS_PASSCODE) {
      return Response.json(
        { error: 'Worker chưa cấu hình GEMINI_API_KEY hoặc ACCESS_PASSCODE.' },
        { status: 500, headers: corsHeaders }
      );
    }

    const providedPasscode = request.headers.get('X-Access-Passcode') || '';
    if (!timingSafeEqual(providedPasscode, env.ACCESS_PASSCODE)) {
      return Response.json(
        { error: 'Mã truy cập (Passcode) không chính xác.' },
        { status: 401, headers: corsHeaders }
      );
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(clientIp)) {
      return Response.json(
        { error: 'Bạn đã gửi quá nhiều yêu cầu trong 5 phút. Vui lòng thử lại sau ít phút.' },
        { status: 429, headers: corsHeaders }
      );
    }

    let body: AnalyzeRequest;
    try {
      body = (await request.json()) as AnalyzeRequest;
    } catch {
      return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400, headers: corsHeaders });
    }

    const mode: Mode = body.mode in STAGE1_PROMPTS ? body.mode : 'timing';
    const chosenModel =
      body.model && ALLOWED_MODELS.has(body.model)
        ? body.model
        : env.DEFAULT_MODEL || 'gemini-3.5-flash';

    const jsonBlock = JSON.stringify(body.chartData, null, 2);
    const contextBlock = body.userContext?.trim()
      ? `Bối cảnh / Sự kiện / Câu hỏi của đương số:\n"${body.userContext.trim()}"`
      : 'Phân tích tổng thể và chỉ rõ những điểm trọng yếu nhất.';

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        let lastBeat = 0;
        const sendHeartbeat = (stage: 1 | 2) => {
          const now = Date.now();
          if (now - lastBeat > 1500) {
            lastBeat = now;
            sendEvent({ type: 'heartbeat', stage });
          }
        };

        try {
          // ===== STAGE 1: Deep Technical Audit =====
          sendEvent({
            type: 'status',
            stage: 1,
            message: 'Bước 1/2: Đang kiểm chứng kỹ thuật chuyên sâu từng môn (Cách Cục · Phi Tứ Hóa · Điều Hầu · Xung Hợp)...',
          });

          const stage1UserPrompt = `${contextBlock}\n\nDữ liệu thuật toán chuẩn (JSON):\n${jsonBlock}`;
          const stage1Audit = await callGeminiStream({
            apiKey: env.GEMINI_API_KEY,
            model: chosenModel,
            systemPrompt: STAGE1_PROMPTS[mode],
            userPrompt: stage1UserPrompt,
            temperature: 0.35,
            maxOutputTokens: 4096,
            thinkingBudget: 2560,
            onTextChunk: () => sendHeartbeat(1),
            onThoughtHeartbeat: () => sendHeartbeat(1),
          });

          // ===== STAGE 2: Cross-Check, Self-Critique & Live Streamed Master Synthesis =====
          sendEvent({
            type: 'status',
            stage: 2,
            message: 'Bước 2/2: Đang đối chiếu chéo, phản biện tín hiệu mâu thuẫn và tổng hợp luận giải...',
          });

          const stage2UserPrompt = [
            contextBlock,
            '=== BẢN KIỂM CHỨNG KỸ THUẬT (BƯỚC 1) ===',
            stage1Audit,
            '=== DỮ LIỆU THUẬT TOÁN CHUẨN (JSON) ===',
            jsonBlock,
          ].join('\n\n');

          await callGeminiStream({
            apiKey: env.GEMINI_API_KEY,
            model: chosenModel,
            systemPrompt: STAGE2_PROMPTS[mode],
            userPrompt: stage2UserPrompt,
            temperature: 0.45,
            maxOutputTokens: 8192,
            thinkingBudget: 2560,
            onTextChunk: (text) => sendEvent({ type: 'delta', text }),
            onThoughtHeartbeat: () => sendHeartbeat(2),
          });

          sendEvent({ type: 'done', model: chosenModel });
        } catch (err) {
          sendEvent({
            type: 'error',
            error: err instanceof Error ? err.message : 'Có lỗi xảy ra trong quá trình suy luận 2 bước.',
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  },
};
