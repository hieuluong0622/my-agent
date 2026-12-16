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

const CORE_RULES = `Bạn là học giả nghiên cứu Huyền học phương Đông (Tử Vi Đẩu Số Nam–Bắc Phái, Tử Bình Bát Tự và Kinh Dịch Lục Hào Nạp Giáp / Mai Hoa).

NGUYÊN TẮC BẮT BUỘC:
1. DỮ LIỆU JSON LÀ CHUẨN TUYỆT ĐỐI: Tuyệt đối KHÔNG tự tính lại ngày âm lịch, Can Chi, vị trí sao, Tiết Khí hay Nạp Giáp.
2. CHỐNG NÓI CHUNG CHUNG (KHÔNG BARNUM EFFECT): Mọi nhận định đều phải trích dẫn rõ dẫn chứng kỹ thuật từ JSON (tên sao + miếu/hãm, Cung Chức Chồng Tầng, 4 tầng Phi Tứ Hóa, Can Chi, Thập Thần, Điều Hầu, Hình–Xung–Hợp–Hại–Phá, Không Vong, Thần Sát, hoặc Lục Thân / Thế–Ứng / Nguyệt Kiến / Nhật Thần).
3. THỂ LỚN QUẢN DỤNG NHỎ: Bản Mệnh & Đại Vận quyết định khung lớn; Lưu Niên định chủ đề năm; Lưu Nguyệt & Lưu Nhật là điểm kích hoạt (ứng kỳ).
4. KHÁCH QUAN & THỰC TIỄN: Thẳng thắn cả mặt thuận lẫn rủi ro, không mê tín hay hù dọa; quy đổi tượng cổ học thành bài học hoặc hành động cụ thể.`;

const STAGE1_PROMPTS: Record<Mode, string> = {
  timing: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT 5 TẦNG — SÚC TÍCH DẠNG GẠCH ĐẦU DÒNG):
1. **Tử Vi Tam Bàn Trùng Điệp & 4 Tầng Phi Tứ Hóa:**
   - Đọc rõ **Cung Chức Chồng Tầng** của Lưu Niên, Lưu Nguyệt và Lưu Nhật (ví dụ cùng 1 cung vừa là Tài Bạch Bản Mệnh vừa là Quan Lộc Đại Vận vừa là Phu Thê Lưu Niên).
   - Xét **Tam Phương Tứ Chính** của Lưu Niên và Lưu Nhật (nếu Bản Cung Vô Chính Diệu bắt buộc lấy chính tinh Xung Chiếu để luận).
   - Rà soát **4 tầng Phi Tứ Hóa** (Đại Vận, Lưu Niên, Lưu Nguyệt, Lưu Nhật) và danh sách **Chồng Lộc / Chồng Kỵ / Tự Hóa** — chỉ rõ điểm nghẽn hoặc cơ hội bị dẫn động mạnh nhất.
2. **Bát Tự 5 Tầng (Tử Bình):**
   - Kiểm chứng Nhật Chủ, **Điều Hầu (Hàn/Nhiệt/Táo/Thấp)** và **Cách Cục (Chính Cách / Tòng Cách / Chuyên Vượng)**.
   - Phân tầng tương tác theo đúng thứ tự: **Lưu Niên** (nền năm) → **Lưu Nguyệt** (nhịp tháng) → **Lưu Nhật** (ngòi nổ ngày). Chú ý đặc biệt tới **Thiên Khắc Địa Xung, Tam Hội, Tam Hợp, Bán Tam Hợp, Tam Hình, Tự Hình, Không Vong** và **Thần Sát** kích hoạt (Thiên Ất Quý Nhân, Lộc Thần, Dương Nhận, Dịch Mã, Đào Hoa).
3. **Đối Chiếu Chéo:** Liệt kê tín hiệu Đồng Thuận Cao (2 môn cùng báo) và tín hiệu Mâu Thuẫn (giải thích tầng nào thắng thế).`,

  tuvi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT TỬ VI NAM–BẮC PHÁI):
1. **Nam Phái (Thể):** Đánh giá Mệnh–Cục, Cách Cục Tam Phương Tứ Chính, độ sáng Chính Tinh, tương quan Lục Cát vs. Lục Sát, Lưu Tinh năm xem và vai trò Tuần/Triệt.
2. **Bắc Phái (Dụng):** Truy vết đủ 4 đường Phi Tứ Hóa (Lộc–Quyền–Khoa–Kỵ) từ Can cung đang chọn bay sang cung đích; phân tích nhân quả và Tự Hóa Ly Tâm / Hướng Tâm.
3. **Chốt kỹ thuật:** 2 ưu thế cốt lõi và 2 điểm nghẽn lớn nhất cần hóa giải.`,

  bazi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT BÁT TỰ TỬ BÌNH):
1. **Nguyệt Lệnh & Điều Hầu:** Kiểm tra mùa sinh và yêu cầu Điều Hầu (Hàn cần Hỏa, Nhiệt cần Thủy).
2. **Cách Cục & Vượng–Suy:** Kiểm chứng lại Chính Cách vs. Tòng Cách / Chuyên Vượng (dựa trên gốc Tàng Can và tỷ lệ trợ thân), xác nhận hoặc điều chỉnh Dụng Thần / Hỷ Thần / Kỵ Thần.
3. **Tương Tác, Không Vong & Thần Sát:** Phân tích Thiên Khắc Địa Xung, Tam Hội/Tam Hợp/Bán Tam Hợp, Tam Hình/Tự Hình, Lục Phá, trụ bị Không Vong, Thần Sát cốt lõi và Đại Vận trọng điểm.`,

  iching: `${CORE_RULES}

NHIỆM VỤ BƯỚC 1 (KIỂM CHỨNG KỸ THUẬT LỤC HÀO NẠP GIÁP + MAI HOA):
1. **Định Dụng Thần Lục Hào (Bốc Phệ Chính Tông):**
   - Dựa vào câu hỏi của đương số, chọn đúng **Dụng Thần Lục Thân** (tiền bạc/kinh doanh → Thê Tài; công danh/pháp lý/áp lực/bệnh → Quan Quỷ; hợp đồng/nhà đất/học hành/giấy tờ → Phụ Mẫu; con cái/giải lo/khách hàng → Tử Tôn; bạn bè/cạnh tranh/hao tài → Huynh Đệ; bản thân → Hào Thế).
   - Xét độ vượng suy của Dụng Thần, Nguyên Thần (sinh Dụng), Kỵ Thần (khắc Dụng) và Hào Thế/Ứng so với **Nguyệt Kiến** & **Nhật Thần** (có bị Nguyệt Phá, Nhật Xung Ám Động hay Nhật Phá, Tuần Không Chân/Giả Không, hoặc Phục Thần ẩn tàng không).
   - Xét biến hóa của từng **Hào Động** (Hồi Đầu Sinh, Hồi Đầu Khắc, Hóa Tiến Thần, Hóa Thoái Thần, Phản Ngâm) và sắc thái của **Lục Thú**.
2. **Đối Chiếu Mai Hoa Thể–Dụng:** Xét sinh khắc Ngũ Hành giữa Quái Thể và Quái Dụng qua 3 chặng Quẻ Chủ → Quẻ Hổ → Quẻ Biến.
3. **Kết luận kỹ thuật:** Chốt rõ xu hướng Cát/Hung, tiến hay thủ, và mốc ứng kỳ (nếu rõ).`,
};

const STAGE2_PROMPTS: Record<Mode, string> = {
  timing: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (ĐỐI CHIẾU CHÉO & TỔNG HỢP LUẬN GIẢI 5 TẦNG):
Dựa trên Dữ liệu JSON chuẩn VÀ Bản Kiểm Chứng Kỹ Thuật Bước 1, phản biện các tín hiệu mâu thuẫn theo nguyên tắc "Thể lớn quản Dụng nhỏ", rồi trình bày bài luận giải sắc bén, giàu dẫn chứng kỹ thuật theo đúng cấu trúc:

## 1. Khung Vận Lớn (Thể: Bản Mệnh → Đại Vận → Lưu Niên)
## 2. Điểm Kích Hoạt Tháng & Ngày (Dụng: Lưu Nguyệt → Lưu Nhật)
### A. Tử Vi (Cung Chức Chồng Tầng · Tam Phương · 4 Tầng Phi Tứ Hóa & Chồng Lộc/Kỵ)
### B. Bát Tự (Điều Hầu · Cách Cục · Xung/Hợp/Hình/Hại · Không Vong & Thần Sát)
## 3. Đối Chiếu Chéo Tử Vi ↔ Bát Tự (Tín Hiệu Đồng Thuận Cao vs. Tín Hiệu Đơn Lẻ)
## 4. Giải Mã Theo Bối Cảnh & Hành Động Cụ Thể
- Nếu là ngày **QUÁ KHỨ**: Chỉ thẳng tổ hợp kích hoạt sự kiện và rút ra bài học nhận diện sớm khi gặp lại cấu trúc tương tự.
- Nếu là ngày **TƯƠNG LAI / HÔM NAY**: Đánh giá xác suất thuận–nghịch, nêu rõ **3 việc nên làm** và **3 bẫy cần tránh**.`,

  tuvi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI TỬ VI NAM–BẮC PHÁI):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Bước 1, viết bài luận giải chuyên sâu theo cấu trúc:

## 1. Cốt Cách Bản Mệnh & Cách Cục Nam Phái
## 2. Giải Mã Cung Đang Chọn & Mạch Phi Tinh Tứ Hóa (Bắc Phái)
## 3. Điểm Mạnh Nên Phát Huy & Điểm Nghẽn Cần Hóa Giải
## 4. Định Hướng Thực Tiễn (Sự nghiệp, Tài chính, Quan hệ & Lưu Niên Năm Xem)`,

  bazi: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI BÁT TỰ TỬ BÌNH):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Bước 1, viết bài luận giải chuyên sâu theo cấu trúc:

## 1. Bản Chất Nhật Chủ, Mùa Sinh & Điều Hầu
## 2. Kiểm Chứng Cách Cục, Dụng Thần & Tác Động Hình–Xung–Hợp–Hại–Không Vong
## 3. Thần Sát Nổi Bật & Xu Hướng Các Đại Vận Trọng Điểm
## 4. Khuyến Nghị Thực Tế (Môi trường, Nghề nghiệp, Cân bằng hành khí)`,

  iching: `${CORE_RULES}

NHIỆM VỤ BƯỚC 2 (TỔNG HỢP LUẬN GIẢI LỤC HÀO NẠP GIÁP & MAI HOA):
Dựa trên Dữ liệu JSON và Bản Kiểm Chứng Bước 1, viết bài luận giải sắc bén, bám chặt Dụng Thần Lục Thân theo cấu trúc:

## 1. Định Dụng Thần, Thế–Ứng & Độ Vượng Suy Theo Nguyệt Kiến – Nhật Thần
## 2. Giải Mã Hào Động, Phục Thần, Tuần Không, Lục Thú & Mai Hoa Thể–Dụng
## 3. Diễn Biến 3 Chặng (Quẻ Chủ → Quẻ Hổ → Quẻ Biến) & Lời Khuyên Hành Động`,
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
          sendEvent({
            type: 'status',
            stage: 1,
            message: 'Bước 1/2: Kiểm chứng kỹ thuật chuyên sâu (Tam Bàn · 4 Tầng Tứ Hóa · Điều Hầu · Lục Hào Nạp Giáp)...',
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

          sendEvent({
            type: 'status',
            stage: 2,
            message: 'Bước 2/2: Đối chiếu chéo, phản biện tín hiệu mâu thuẫn và tổng hợp luận giải...',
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
