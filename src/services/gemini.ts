/**
 * Frontend client for calling the user's 2-Step Streaming Cloudflare Worker Gemini Proxy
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

export interface StreamCallbacks {
  onStatus?: (stage: 1 | 2, message: string) => void;
  onDelta: (chunk: string) => void;
  onDone?: (model: string) => void;
}

export async function requestGeminiAnalysisStream(
  params: {
    settings: AiSettings;
    mode: 'timing' | 'tuvi' | 'bazi' | 'iching';
    userContext?: string;
    chartData: unknown;
    signal?: AbortSignal;
  },
  callbacks: StreamCallbacks
): Promise<void> {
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
    signal: params.signal,
  });

  if (!resp.ok) {
    const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || `Không thể kết nối tới Worker (HTTP ${resp.status})`);
  }

  const contentType = resp.headers.get('Content-Type') || '';
  if (!contentType.includes('text/event-stream') || !resp.body) {
    // Fallback for plain JSON response
    const data = (await resp.json()) as { text?: string; model?: string; error?: string };
    if (data.error) throw new Error(data.error);
    if (data.text) callbacks.onDelta(data.text);
    callbacks.onDone?.(data.model || params.settings.model);
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const handleEventLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const rawJson = trimmed.slice(5).trim();
    if (!rawJson) return;

    const evt = JSON.parse(rawJson) as {
      type: 'status' | 'heartbeat' | 'delta' | 'done' | 'error';
      stage?: 1 | 2;
      message?: string;
      text?: string;
      model?: string;
      error?: string;
    };

    if (evt.type === 'status' && evt.stage && evt.message) {
      callbacks.onStatus?.(evt.stage, evt.message);
    } else if (evt.type === 'delta' && evt.text) {
      callbacks.onDelta(evt.text);
    } else if (evt.type === 'done') {
      callbacks.onDone?.(evt.model || params.settings.model);
    } else if (evt.type === 'error') {
      throw new Error(evt.error || 'Lỗi trong quá trình suy luận 2 bước.');
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      handleEventLine(line);
    }
  }

  if (buffer.trim()) {
    handleEventLine(buffer);
  }
}
