import { useEffect, useState } from 'react';
import { BookOpen, Compass, Flame, History, Layers, Settings, Trash2, X } from 'lucide-react';
import { TuViPanel } from './components/TuViPanel';
import { BaziPanel } from './components/BaziPanel';
import { IChingPanel } from './components/IChingPanel';
import { TimingPanel } from './components/TimingPanel';
import type { TuViInput } from './engines/tuvi';
import type { BaziInput } from './engines/bazi';
import type { DivinationResult } from './engines/iching';
import { type AiSettings, loadAiSettings, saveAiSettings } from './services/gemini';

type ActiveTab = 'tuvi' | 'bazi' | 'timing' | 'iching';

interface SavedEntry {
  id: string;
  type: 'tuvi' | 'bazi' | 'iching';
  label: string;
  savedAt: string;
  payload: TuViInput | BaziInput | DivinationResult;
}

const STORAGE_KEY = 'huyen-hoc-studio-history-v1';

const DEFAULT_TUVI: TuViInput = {
  name: 'Nguyễn Minh Hiếu',
  day: 22,
  month: 6,
  year: 1996,
  hourIndex: 4, // Thìn (07:00-08:59)
  gender: 'nam',
  viewYear: 2026,
};

const DEFAULT_BAZI: BaziInput = {
  name: 'Nguyễn Minh Hiếu',
  day: 22,
  month: 6,
  year: 1996,
  hour: 8,
  minute: 30,
  gender: 'nam',
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tuvi');
  const [tuviInput, setTuviInput] = useState<TuViInput>(DEFAULT_TUVI);
  const [baziInput, setBaziInput] = useState<BaziInput>(DEFAULT_BAZI);
  const [loadedIChing, setLoadedIChing] = useState<DivinationResult | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [aiDraft, setAiDraft] = useState<AiSettings>(() => loadAiSettings());
  const [toast, setToast] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedEntry[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  // Sync birth info between Tử Vi & Bát Tự so Ứng Kỳ 5-layer cross-check stays aligned
  const handleTuViChange = (next: TuViInput) => {
    setTuviInput(next);
    setBaziInput((prev) => ({
      ...prev,
      name: next.name,
      day: next.day,
      month: next.month,
      year: next.year,
      gender: next.gender,
      hour: next.hourIndex === 0 ? 0 : next.hourIndex * 2 - 1,
    }));
  };

  const handleBaziChange = (next: BaziInput) => {
    setBaziInput(next);
    const hourIdx = Math.floor(((next.hour + 1) % 24) / 2);
    setTuviInput((prev) => ({
      ...prev,
      name: next.name,
      day: next.day,
      month: next.month,
      year: next.year,
      gender: next.gender,
      hourIndex: hourIdx,
    }));
  };

  const handleSave = (type: SavedEntry['type'], label: string, payload: SavedEntry['payload']) => {
    const entry: SavedEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      label,
      savedAt: new Date().toLocaleString('vi-VN'),
      payload,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 30));
    showToast('Đã lưu vào lịch sử trên trình duyệt');
  };

  const handleLoadEntry = (entry: SavedEntry) => {
    if (entry.type === 'tuvi') {
      handleTuViChange(entry.payload as TuViInput);
      setActiveTab('tuvi');
    } else if (entry.type === 'bazi') {
      handleBaziChange(entry.payload as BaziInput);
      setActiveTab('bazi');
    } else {
      setLoadedIChing(entry.payload as DivinationResult);
      setActiveTab('iching');
    }
    setDrawerOpen(false);
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const openAiSettingsModal = () => {
    setAiDraft(aiSettings);
    setAiModalOpen(true);
  };

  const handleSaveAiSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setAiSettings(aiDraft);
    saveAiSettings(aiDraft);
    setAiModalOpen(false);
    showToast('Đã lưu cài đặt Cloudflare Worker & Mã truy cập');
  };

  const aiConnected = Boolean(aiSettings.workerUrl.trim() && aiSettings.passcode.trim());

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="seal-mark" aria-hidden="true">
              玄
            </div>
            <div className="brand-text">
              <h1>Huyền Học Studio</h1>
              <span className="brand-subtitle">Tử Vi Nam–Bắc Phái · Bát Tự · Ứng Kỳ 5 Tầng · Kinh Dịch</span>
            </div>
          </div>

          <nav className="main-nav" aria-label="Chuyển đổi phân hệ">
            <button
              id="tab-tuvi"
              type="button"
              className={`nav-tab ${activeTab === 'tuvi' ? 'active' : ''}`}
              onClick={() => setActiveTab('tuvi')}
            >
              <Compass size={16} />
              Tử Vi
            </button>
            <button
              id="tab-bazi"
              type="button"
              className={`nav-tab ${activeTab === 'bazi' ? 'active' : ''}`}
              onClick={() => setActiveTab('bazi')}
            >
              <Flame size={16} />
              Bát Tự
            </button>
            <button
              id="tab-timing"
              type="button"
              className={`nav-tab ${activeTab === 'timing' ? 'active' : ''}`}
              onClick={() => setActiveTab('timing')}
            >
              <Layers size={16} />
              Ứng Kỳ 5 Tầng
            </button>
            <button
              id="tab-iching"
              type="button"
              className={`nav-tab ${activeTab === 'iching' ? 'active' : ''}`}
              onClick={() => setActiveTab('iching')}
            >
              <BookOpen size={16} />
              Kinh Dịch
            </button>
          </nav>

          <div className="header-actions">
            <button
              id="open-ai-settings-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={openAiSettingsModal}
            >
              <Settings size={14} />
              Cài đặt AI
              <span
                className="status-dot"
                style={{ background: aiConnected ? 'var(--el-moc)' : 'var(--accent-ochre)' }}
                aria-hidden="true"
              />
            </button>
            <button
              id="open-history-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDrawerOpen(true)}
            >
              <History size={15} />
              Lịch sử ({history.length})
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'tuvi' && (
          <TuViPanel
            input={tuviInput}
            onChangeInput={handleTuViChange}
            onSaveHistory={(label, payload) => handleSave('tuvi', label, payload)}
            aiSettings={aiSettings}
            onOpenSettings={openAiSettingsModal}
          />
        )}
        {activeTab === 'bazi' && (
          <BaziPanel
            input={baziInput}
            onChangeInput={handleBaziChange}
            onSaveHistory={(label, payload) => handleSave('bazi', label, payload)}
            aiSettings={aiSettings}
            onOpenSettings={openAiSettingsModal}
          />
        )}
        {activeTab === 'timing' && (
          <TimingPanel
            tuviInput={tuviInput}
            baziInput={baziInput}
            aiSettings={aiSettings}
            onOpenSettings={openAiSettingsModal}
          />
        )}
        {activeTab === 'iching' && (
          <IChingPanel
            loadedResult={loadedIChing}
            onSaveHistory={(label, payload) => handleSave('iching', label, payload)}
            aiSettings={aiSettings}
            onOpenSettings={openAiSettingsModal}
          />
        )}
      </main>

      <footer className="app-footer">
        Huyền Học Studio · Thuật toán lịch Âm–Dương Việt Nam (UTC+7), 24 Tiết Khí &amp; 5 tầng Ứng Kỳ · Hỗ trợ luận giải
        sâu qua Cloudflare Worker Gemini Proxy.
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            background: 'var(--ink-primary)',
            color: '#fbf9f4',
            padding: '0.65rem 1rem',
            borderRadius: '8px',
            fontSize: '0.84rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            zIndex: 80,
          }}
        >
          {toast}
        </div>
      )}

      {/* AI Settings Modal */}
      {aiModalOpen && (
        <div className="modal-backdrop" onClick={() => setAiModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Cài đặt kết nối Gemini AI">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3>Cài Đặt Kết Nối Gemini AI (Cloudflare Worker)</h3>
              <button
                id="close-ai-settings-btn"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAiModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              API Key Gemini của bạn được giữ bí mật hoàn toàn trong Cloudflare Worker Secrets. Trình duyệt chỉ lưu URL
              Worker và Mã truy cập (Passcode) cục bộ trên thiết bị này.
            </p>

            <form onSubmit={handleSaveAiSettings} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div className="field">
                <label htmlFor="ai-worker-url">Cloudflare Worker URL</label>
                <input
                  id="ai-worker-url"
                  type="url"
                  value={aiDraft.workerUrl}
                  onChange={(e) => setAiDraft({ ...aiDraft, workerUrl: e.target.value })}
                  placeholder="https://huyen-hoc-gemini-proxy.<ten>.workers.dev"
                />
              </div>

              <div className="field">
                <label htmlFor="ai-passcode">Mã truy cập (ACCESS_PASSCODE)</label>
                <input
                  id="ai-passcode"
                  type="password"
                  value={aiDraft.passcode}
                  onChange={(e) => setAiDraft({ ...aiDraft, passcode: e.target.value })}
                  placeholder="Nhập mã truy cập bạn đã cài trên Cloudflare..."
                />
              </div>

              <div className="field">
                <label htmlFor="ai-model">Model Gemini</label>
                <select
                  id="ai-model"
                  value={aiDraft.model}
                  onChange={(e) => setAiDraft({ ...aiDraft, model: e.target.value as AiSettings['model'] })}
                >
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Khuyên dùng · Nhanh &amp; sâu)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Siêu nhanh · Free Tier cao)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest (Tự động bản Flash mới nhất)</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Chuyên sâu · Gói trả phí)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.35rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAiModalOpen(false)}>
                  Hủy
                </button>
                <button id="save-ai-settings-btn" type="submit" className="btn btn-primary">
                  Lưu cài đặt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Saved History Drawer */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Lịch Sử Đã Lưu</h3>
              <button
                id="close-history-btn"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {history.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                Chưa có lá số hoặc quẻ nào được lưu. Nhấn nút “Lưu lá số” / “Lưu quẻ” ở mỗi mục để lưu nhanh trên trình
                duyệt.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {history.map((item) => (
                  <div key={item.id} className="history-item">
                    <div
                      style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}
                      onClick={() => handleLoadEntry(item)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: 2 }}>
                        <span className="tag tag-vermilion">
                          {item.type === 'tuvi' ? 'Tử Vi' : item.type === 'bazi' ? 'Bát Tự' : 'Kinh Dịch'}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{item.savedAt}</span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Xóa mục này"
                      onClick={() => handleDeleteEntry(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
