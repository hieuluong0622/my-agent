import React, { useRef, useState } from 'react';
import { Loader2, Settings, Sparkles, Square } from 'lucide-react';
import { type AiSettings, requestGeminiAnalysisStream } from '../services/gemini';

interface AiAnalysisBoxProps {
  mode: 'timing' | 'tuvi' | 'bazi' | 'iching';
  title: string;
  placeholder: string;
  chartData: unknown;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

/** Lightweight safe Markdown renderer for headings, bold, horizontal rules, and bullet lists */
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const MarkdownView: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyPrefix}`} className="ai-md-list">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h4 key={`h4-${idx}`} className="ai-md-h4">
          {renderInline(line.slice(4))}
        </h4>
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h3 key={`h3-${idx}`} className="ai-md-h3">
          {renderInline(line.slice(3))}
        </h3>
      );
      return;
    }
    if (line.startsWith('# ')) {
      flushList(idx);
      blocks.push(
        <h3 key={`h2-${idx}`} className="ai-md-h3">
          {renderInline(line.slice(2))}
        </h3>
      );
      return;
    }
    if (line === '---' || line === '***') {
      flushList(idx);
      blocks.push(<hr key={`hr-${idx}`} className="ai-md-hr" />);
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*]\s+/, ''));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="ai-md-p">
        {renderInline(line)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="ai-md-content">{blocks}</div>;
};

export const AiAnalysisBox: React.FC<AiAnalysisBoxProps> = ({
  mode,
  title,
  placeholder,
  chartData,
  aiSettings,
  onOpenSettings,
}) => {
  const [userContext, setUserContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<1 | 2 | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultText, setResultText] = useState<string>('');
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isConfigured = Boolean(aiSettings.workerUrl.trim() && aiSettings.passcode.trim());

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStatusMessage(null);
  };

  const handleAnalyze = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setResultText('');
    setUsedModel(null);
    setStage(1);
    setStatusMessage('Đang kết nối tới Cloudflare Worker...');
    setLoading(true);

    try {
      await requestGeminiAnalysisStream(
        {
          settings: aiSettings,
          mode,
          userContext,
          chartData,
          signal: controller.signal,
        },
        {
          onStatus: (st, msg) => {
            setStage(st);
            setStatusMessage(msg);
          },
          onDelta: (chunk) => {
            setResultText((prev) => prev + chunk);
          },
          onDone: (model) => {
            setUsedModel(model);
            setStatusMessage(null);
            setStage(null);
          },
        }
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi Gemini AI.');
    } finally {
      setLoading(false);
      setStatusMessage(null);
      setStage(null);
    }
  };

  return (
    <div className="panel-card ai-box">
      <div className="section-header">
        <h2>
          <Sparkles size={17} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--accent-vermilion)' }} />
          {title}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className={`tag ${isConfigured ? 'tag-moc' : 'tag-ochre'}`}>
            {isConfigured ? `Suy luận 2 bước · ${aiSettings.model}` : 'Chưa nhập Passcode'}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
            <Settings size={14} />
            Cài đặt AI
          </button>
        </div>
      </div>

      <div className="ai-controls">
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor={`ai-context-${mode}`}>Bối cảnh, sự kiện quá khứ hoặc kế hoạch cần hỏi (tùy chọn)</label>
          <input
            id={`ai-context-${mode}`}
            type="text"
            value={userContext}
            onChange={(e) => setUserContext(e.target.value)}
            placeholder={placeholder}
          />
        </div>
        {loading ? (
          <button type="button" className="btn btn-secondary" onClick={handleStop}>
            <Square size={14} />
            Dừng lại
          </button>
        ) : (
          <button
            id={`ai-analyze-btn-${mode}`}
            type="button"
            className="btn btn-primary"
            onClick={handleAnalyze}
          >
            <Sparkles size={15} />
            Luận giải sâu với Gemini
          </button>
        )}
      </div>

      {loading && statusMessage && (
        <div className="ai-progress-bar" role="status">
          <Loader2 size={15} className="spin" style={{ color: 'var(--accent-vermilion)', flexShrink: 0 }} />
          <div>
            <strong>{stage === 2 ? 'Giai đoạn 2/2' : 'Giai đoạn 1/2'}</strong> · {statusMessage}
          </div>
        </div>
      )}

      {error && (
        <div className="ai-error-banner" role="alert">
          <span>{error}</span>
          {!isConfigured && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
              Mở Cài đặt AI
            </button>
          )}
        </div>
      )}

      {resultText && (
        <div className="ai-result-body">
          <div className="ai-result-meta">
            {loading
              ? 'Đang nhận kết quả luận giải trực tiếp (Streaming)...'
              : `Hoàn tất suy luận 2 bước bởi ${usedModel || aiSettings.model} (Kiểm chứng kỹ thuật → Đối chiếu chéo)`}
          </div>
          <MarkdownView content={resultText} />
        </div>
      )}
    </div>
  );
};
