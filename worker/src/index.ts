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

const CORE_RULES = `Bạn là học giả nghiên cứu Huyền học phương Đông (Tử Vi Đẩu Số Nam–Bắc Phái, Tử Bình Bát Tự và Kinh Dịch).

NGUYÊN TẮC CỐT LÕI (BẮT BUỘC TUÂN THỦ):
1. DỮ LIỆU LÀ CHUẨN TUYỆT ĐỐI: Tuyệt đối KHÔNG tự tính lại ngày âm lịch, Can Chi, vị trí sao hay Tiết Khí. Mọi lập luận phải bám sát 100% dữ liệu JSON đầu vào.
2. CHỐNG NÓI CHUNG CHUNG (KHÔNG BARNUM EFFECT): Mọi nhận định đều phải chỉ rõ dẫn chứng kỹ thuật từ JSON (tên sao + miếu/hãm, đường Phi Hóa, Can Chi, Thập Thần, Hình–Xung–Hợp–Hại hoặc Thể–Dụng Ngũ Hành). Không viết những câu sáo rỗng đúng với mọi người.
3. THỂ LỚN QUẢN DỤNG NHỎ: Bản Mệnh và Đại Vận quyết định khung sự việc; Lưu Niên định chủ đề của năm; Lưu Nguyệt và Lưu Nhật chỉ là điểm kích hoạt (ứng kỳ). Không bao giờ phóng đại một tín hiệu nhỏ ở Lưu Nhật thành đại họa hay đại phát nếu tầng trên không cộng hưởng.
4. THÁI ĐỘ KHÁCH QUAN & THỰC TIỄN: Phân tích sắc bén, thẳng thắn cả mặt thuận và mặt rủi ro, không mê tín hay hù dọa. Luôn quy đổi tượng cổ học thành hành động quản trị rủi ro / chuẩn bị thực tế.
5. NGÔN NGỮ & TRÌNH BÀY: Tiếng Việt chuẩn xác, mạch lạc, dùng Markdown gọn gàng (##, ###, gạch đầu dòng, in đậm từ khóa quan trọng).`;

const MODE_PROMPTS: Record<AnalyzeRequest['mode'], string> = {
  timing: `${CORE_RULES}

PHƯƠNG PHÁP LUẬN ĐỐI CHIẾU ỨNG KỲ 5 TẦNG (TỬ VI NAM–BẮC PHÁI + BÁT TỰ TỬ BÌNH):
Hãy thực hiện đúng 5 bước phân tích sau:

## 1. Khung Vận Lớn (Thể: Bản Mệnh → Đại Vận → Lưu Niên)
- Tử Vi: Đọc bối cảnh cung Đại Vận và cung Lưu Niên, kết hợp Phi Tứ Hóa Đại Vận & Lưu Niên (chú ý các điểm Chồng Lộc / Chồng Kỵ / Tự Hóa).
- Bát Tự: Xét Đại Vận và Lưu Niên có trợ Dụng Thần hay trợ Kỵ Thần, đồng thời đối chiếu thêm yếu tố Điều Hầu (hàn/nhiệt theo mùa sinh của trụ Tháng).

## 2. Điểm Kích Hoạt Ngày Cần Xem (Dụng: Lưu Nguyệt → Lưu Nhật)
- Tử Vi: Luận cung Lưu Nhật rơi vào cung gốc nào, chính tinh/sát tinh tọa thủ, và 4 đường Phi Tứ Hóa của Can ngày (Lộc = cơ hội/tài khí, Quyền = áp lực hành động/kiểm soát, Khoa = quý nhân/giải pháp, Kỵ = nút thắt/dễ sai sót). Đặc biệt chỉ rõ xem Lưu Nhật có "đánh trúng" cung mang Hóa Kỵ hoặc Hóa Lộc của Đại Vận/Lưu Niên không.
- Bát Tự: Xét Can & Chi của Lưu Nhật (Thập Thần, Dụng/Hỷ/Kỵ Thần) và các điểm Lục Xung, Tương Hình, Tương Hại, Lục Hợp với 4 trụ Bản Mệnh, Đại Vận, Lưu Niên. Chỉ rõ trụ nào bị động (Năm: bên ngoài/trưởng bối; Tháng: công việc/môi trường; Ngày: bản thân/tình cảm; Giờ: kế hoạch/hậu quả).

## 3. Đối Chiếu Chéo (Cross-Check Tử Vi ↔ Bát Tự)
- Phân loại rõ:
  - **Tín hiệu Đồng Thuận Cao** (cả 2 môn cùng chỉ về 1 chủ đề: tài chính, công việc, giao tiếp, di chuyển, sức khỏe/cảm xúc).
  - **Tín hiệu Đơn Lẻ / Cần theo dõi** (chỉ 1 môn báo).

## 4. Giải Mã Theo Bối Cảnh Người Hỏi
- Nếu là ngày **QUÁ KHỨ** (hoặc có sự kiện đã xảy ra): Chỉ thẳng tổ hợp sao/Phi Hóa/Xung–Hợp nào là ngòi nổ của sự kiện đó, vì sao nó xảy ra ở mức độ ấy, và rút ra **bài học nhận diện sớm** khi gặp lại cấu trúc tương tự trong tương lai.
- Nếu là ngày **TƯƠNG LAI** (hoặc dự định sắp tới): Đánh giá xác suất thuận/nghịch, chỉ rõ **3 việc nên làm** và **3 bẫy cần tránh** cụ thể.`,

  tuvi: `${CORE_RULES}

PHƯƠNG PHÁP LUẬN TỬ VI ĐẨU SỐ (NAM PHÁI LÀM THỂ · BẮC PHÁI LÀM DỤNG):
1. **Tổng thể Cách Cục (Nam Phái):** Xét tương quan Mệnh–Cục, Âm Dương thuận/nghịch lý, Cách Cục tam phương tứ chính (Mệnh–Tài–Quan–Di), độ sáng Chính Tinh (Miếu/Vượng/Đắc/Hãm), sự hội tụ Cát tinh (Tả Hữu, Xương Khúc, Khôi Việt, Lộc Tồn) vs. Lục Sát tinh và vai trò của Tuần/Triệt.
2. **Động lực Nhân Quả (Bắc Phái Phi Tinh Tứ Hóa):** Phân tích sâu 4 đường Phi Hóa (Lộc–Quyền–Khoa–Kỵ) phát ra từ cung đang chọn (cung gốc → cung đích) để giải thích nhân quả (ví dụ: tiền từ đâu tới, áp lực chảy về đâu, có Tự Hóa Ly Tâm làm tán khí hay Hướng Tâm làm tụ khí không).
3. **Cấu trúc trả lời:**
   - ## 1. Cốt Cách Bản Mệnh & Cách Cục Chủ Đạo
   - ## 2. Giải Mã Cung Đang Chọn & Mạch Phi Tinh Tứ Hóa (Bắc Phái)
   - ## 3. Điểm Mạnh Nên Phát Huy & Điểm Nghẽn Cần Hóa Giải
   - ## 4. Định Hướng Thực Tiễn (Sự nghiệp, Tài chính, Các mối quan hệ)`,

  bazi: `${CORE_RULES}

PHƯƠNG PHÁP LUẬN BÁT TỰ TỬ BÌNH (TỬ BÌNH CHÂN THUYÊN + TRÍCH THIÊN TỦY):
Thực hiện kiểm chứng theo đúng thứ tự:
1. **Nguyệt Lệnh & Điều Hầu:** Xét Nhật Chủ sinh vào tháng nào (mùa Xuân/Hạ/Thu/Đông), khí cục đang Hàn/Nhiệt/Táo/Thấp ra sao — nếu cần Điều Hầu gấp (như sinh tháng Tý/Sửu quá lạnh cần Bính Hỏa, hay tháng Tỵ/Ngọ quá nóng cần Nhâm/Quý Thủy) phải chỉ rõ ngay cả khi khác với Dụng Thần Phù Ức cơ bản trong JSON.
2. **Vượng–Suy & Tương Tác Bản Mệnh:** Đánh giá lại mức độ Thân Vượng/Thân Nhược dựa trên Đắc Lệnh, Đắc Địa (Tàng Can có gốc không), Đắc Thế; phân tích tác động thực tế của các cặp Thiên Can Hợp, Lục Hợp, Tam Hợp, Lục Xung, Tương Hình, Tương Hại trong Tứ Trụ.
3. **Đại Vận & Chiến Lược Ứng Dụng:** Phân tích sự chuyển dịch khí vận qua các Đại Vận trọng điểm (đặc biệt giai đoạn hiện tại và 10 năm kế tiếp).
4. **Cấu trúc trả lời:**
   - ## 1. Bản Chất Nhật Chủ, Mùa Sinh & Điều Hầu
   - ## 2. Kiểm Chứng Dụng Thần / Hỷ Thần & Tác Động Hình–Xung–Hợp–Hại
   - ## 3. Xu Hướng Các Giai Đoạn Đại Vận Trọng Điểm
   - ## 4. Khuyến Nghị Thực Tế (Môi trường, Nghề nghiệp, Cách cân bằng hành khí)`,

  iching: `${CORE_RULES}

PHƯƠNG PHÁP LUẬN KINH DỊCH (CHU DỊCH + MAI HOA THỂ–DỤNG):
1. **Thể – Dụng Ngũ Hành:** Xác định Quẻ Thể (quái không có hào động, hoặc Hạ/Thượng theo bối cảnh) và Quẻ Dụng (quái có hào động). Xét sinh khắc Ngũ Hành giữa Thể và Dụng ở cả Quẻ Chủ, Quẻ Hổ và Quẻ Biến:
   - Dụng sinh Thể: Đại cát, tự nhiên được lợi.
   - Thể khắc Dụng: Cát, nhưng cần chủ động nỗ lực mới thành.
   - Tỷ hòa (cùng hành): Thuận lợi, hợp tác hài hòa.
   - Thể sinh Dụng: Hao tổn tâm sức/tiền bạc.
   - Dụng khắc Thể: Bất lợi, nhiều lực cản, cần phòng thủ.
2. **Diễn Tiến 3 Chặng:** Bản Quái (Hiện trạng) → Hỗ Quái (Diễn biến ngầm ở giữa) → Chi Quái (Kết cục), kết hợp phân tích vị trí từng Hào Động (Hào 1 khởi đầu, Hào 2 nội bộ vững, Hào 3 bước ngoặt rủi ro, Hào 4 cận quyền/chuyển tiếp, Hào 5 trung chính đỉnh cao, Hào 6 cực điểm sắp đổi chiều).
3. **Cấu trúc trả lời:**
   - ## 1. Tổng Quan Quẻ & Sinh Khắc Thể – Dụng
   - ## 2. Diễn Biến 3 Giai Đoạn (Chủ → Hổ → Biến) & Ý Nghĩa Hào Động
   - ## 3. Lời Khuyên Hành Động Cụ Thể Cho Câu Hỏi`,
};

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

    const chosenModel =
      body.model && ALLOWED_MODELS.has(body.model)
        ? body.model
        : env.DEFAULT_MODEL || 'gemini-3.5-flash';

    const systemPrompt = MODE_PROMPTS[body.mode] || CORE_RULES;

    const userPrompt = [
      body.userContext?.trim()
        ? `Bối cảnh / Sự kiện / Câu hỏi cụ thể của đương số:\n"${body.userContext.trim()}"`
        : 'Hãy phân tích tổng thể và chỉ rõ những điểm trọng yếu nhất cần lưu ý.',
      'Dữ liệu thuật toán chuẩn (JSON):',
      JSON.stringify(body.chartData, null, 2),
    ].join('\n\n');

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${chosenModel}:generateContent?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;

    const geminiResp = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 3584,
          thinkingConfig: {
            thinkingBudget: 1024,
          },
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
