import React, { useState } from 'react';
import { Loader2, Settings, Sparkles } from 'lucide-react';
import { type AiSettings, requestGeminiAnalysis } from '../services/gemini';

interface AiAnalysisBoxProps {
  mode: 'timing' | 'tuvi' | 'bazi' | 'iching';
  title: string;
  placeholder: string;
  chartData: unknown;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

/** Lightweight safe Markdown renderer for headings, bold, and bullet lists */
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
  const [error, setError] = useState<string | null>(null);
  const [resultText, setResultText] = useState<string | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);

  const isConfigured = Boolean(aiSettings.workerUrl.trim() && aiSettings.passcode.trim());

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await requestGeminiAnalysis({
        settings: aiSettings,
        mode,
        userContext,
        chartData,
      });
      setResultText(res.text);
      setUsedModel(res.model);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi Gemini AI.');
    } finally {
      setLoading(false);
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
            {isConfigured ? `Đã kết nối · ${aiSettings.model}` : 'Chưa nhập Passcode'}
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
        <button
          id={`ai-analyze-btn-${mode}`}
          type="button"
          className="btn btn-primary"
          disabled={loading}
          onClick={handleAnalyze}
        >
          {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
          {loading ? 'Đang luận giải...' : 'Luận giải sâu với Gemini'}
        </button>
      </div>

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
            Phân tích bởi <strong>{usedModel}</strong> theo phương pháp luận chuẩn Nam–Bắc Phái &amp; Tử Bình
          </div>
          <MarkdownView content={resultText} />
        </div>
      )}
    </div>
  );
};
