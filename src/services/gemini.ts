/**
 * Frontend client for calling the user's Cloudflare Worker Gemini Proxy
 */

export type GeminiModelId =
  | 'gemini-3.5-flash'
  | 'gemini-3.5-flash-lite'
  | 'gemini-flash-latest'
  | 'gemini-3.1-pro-preview';

export interface AiSettings {
  workerUrl: string;
  passcode: string;
  model: GeminiModelId;
}

const AI_SETTINGS_KEY = 'huyen-hoc-ai-settings-v1';

const VALID_MODELS: GeminiModelId[] = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.1-pro-preview',
];

export const DEFAULT_WORKER_URL = 'https://huyen-hoc-gemini-proxy.hieuluong220600.workers.dev';

export const DEFAULT_AI_SETTINGS: AiSettings = {
  workerUrl: DEFAULT_WORKER_URL,
  passcode: '',
  model: 'gemini-3.5-flash',
};

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    const model =
      parsed.model && VALID_MODELS.includes(parsed.model as GeminiModelId)
        ? (parsed.model as GeminiModelId)
        : DEFAULT_AI_SETTINGS.model;
    return {
      workerUrl: parsed.workerUrl?.trim() || DEFAULT_WORKER_URL,
      passcode: parsed.passcode || '',
      model,
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export async function requestGeminiAnalysis(params: {
  settings: AiSettings;
  mode: 'timing' | 'tuvi' | 'bazi' | 'iching';
  userContext?: string;
  chartData: unknown;
}): Promise<{ text: string; model: string }> {
  const url = params.settings.workerUrl.trim();
  if (!url) {
    throw new Error('Bạn chưa cấu hình URL Cloudflare Worker. Hãy nhấn nút "Cài đặt AI" ở góc trên bên phải.');
  }
  if (!params.settings.passcode.trim()) {
    throw new Error('Bạn chưa nhập Mã truy cập (Passcode) trong mục "Cài đặt AI".');
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Access-Passcode': params.settings.passcode.trim(),
    },
    body: JSON.stringify({
      mode: params.mode,
      model: params.settings.model,
      userContext: params.userContext,
      chartData: params.chartData,
    }),
  });

  const payload = (await resp.json().catch(() => ({}))) as {
    text?: string;
    model?: string;
    error?: string;
    detail?: string;
  };

  if (!resp.ok) {
    throw new Error(payload.error || `Không thể kết nối tới Worker (HTTP ${resp.status})`);
  }

  return {
    text: payload.text || 'Không nhận được nội dung phân tích.',
    model: payload.model || params.settings.model,
  };
}
