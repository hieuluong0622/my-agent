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
import { type ContactSettings, loadContactSettings, saveContactSettings } from './services/contact';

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
  name: 'Đương số',
  day: 1,
  month: 1,
  year: 1995,
  hourIndex: 4,
  gender: 'nam',
  viewYear: 2026,
};

const DEFAULT_BAZI: BaziInput = {
  name: 'Đương số',
  day: 1,
  month: 1,
  year: 1995,
  hour: 8,
  minute: 0,
  gender: 'nam',
};

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: typeof Compass }[] = [
  { id: 'tuvi', label: 'Tử Vi', shortLabel: 'Tử Vi', icon: Compass },
  { id: 'bazi', label: 'Bát Tự', shortLabel: 'Bát Tự', icon: Flame },
  { id: 'timing', label: 'Ứng Kỳ 5 Tầng', shortLabel: 'Ứng Kỳ', icon: Layers },
  { id: 'iching', label: 'Kinh Dịch', shortLabel: 'Kinh Dịch', icon: BookOpen },
];

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tuvi');
  const [tuviInput, setTuviInput] = useState<TuViInput>(DEFAULT_TUVI);
  const [baziInput, setBaziInput] = useState<BaziInput>(DEFAULT_BAZI);
  const [loadedIChing, setLoadedIChing] = useState<DivinationResult | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [aiDraft, setAiDraft] = useState<AiSettings>(() => loadAiSettings());
  const [contactSettings, setContactSettings] = useState<ContactSettings>(() => loadContactSettings());
  const [contactDraft, setContactDraft] = useState<ContactSettings>(() => loadContactSettings());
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
    }
  }, [history]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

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
    showToast('Đã lưu vào lịch sử');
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

  const openSettingsModal = () => {
    setAiDraft(aiSettings);
    setContactDraft(contactSettings);
    setSettingsModalOpen(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setAiSettings(aiDraft);
    saveAiSettings(aiDraft);
    setContactSettings(contactDraft);
    saveContactSettings(contactDraft);
    setSettingsModalOpen(false);
    showToast('Đã lưu cài đặt trên thiết bị');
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
              <h1>My Agent</h1>
            </div>
          </div>

          <nav className="main-nav" aria-label="Điều hướng">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`tab-${id}`}
                type="button"
                className={`nav-tab ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              id="open-ai-settings-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={openSettingsModal}
            >
              <Settings size={14} />
              <span className="btn-label-hide-xs">Cài đặt</span>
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
              <span className="btn-label-hide-xs">Lịch sử</span> ({history.length})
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
            contactSettings={contactSettings}
            onOpenSettings={openSettingsModal}
          />
        )}
        {activeTab === 'bazi' && (
          <BaziPanel
            input={baziInput}
            onChangeInput={handleBaziChange}
            onSaveHistory={(label, payload) => handleSave('bazi', label, payload)}
            aiSettings={aiSettings}
            onOpenSettings={openSettingsModal}
          />
        )}
        {activeTab === 'timing' && (
          <TimingPanel
            tuviInput={tuviInput}
            baziInput={baziInput}
            aiSettings={aiSettings}
            onOpenSettings={openSettingsModal}
          />
        )}
        {activeTab === 'iching' && (
          <IChingPanel
            loadedResult={loadedIChing}
            onSaveHistory={(label, payload) => handleSave('iching', label, payload)}
            aiSettings={aiSettings}
            onOpenSettings={openSettingsModal}
          />
        )}
      </main>

      <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
        {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => (
          <button
            key={id}
            id={`mobile-tab-${id}`}
            type="button"
            className={`mobile-nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={18} />
            <span>{shortLabel}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div role="status" className="toast-banner">
          {toast}
        </div>
      )}

      {settingsModalOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Cài đặt">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3>Cài Đặt</h3>
              <button
                id="close-ai-settings-btn"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSettingsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="settings-group-title">Thông tin liên hệ hiển thị trên lá số (lưu cục bộ)</div>
              <div className="field">
                <label htmlFor="contact-name">Tên tư vấn</label>
                <input
                  id="contact-name"
                  type="text"
                  value={contactDraft.name}
                  onChange={(e) => setContactDraft({ ...contactDraft, name: e.target.value })}
                  placeholder="Nhập tên hiển thị..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div className="field">
                  <label htmlFor="contact-phone">Số điện thoại</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={contactDraft.phone}
                    onChange={(e) => setContactDraft({ ...contactDraft, phone: e.target.value })}
                    placeholder="Số điện thoại..."
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactDraft.email}
                    onChange={(e) => setContactDraft({ ...contactDraft, email: e.target.value })}
                    placeholder="Email..."
                  />
                </div>
              </div>

              <div className="settings-group-title" style={{ marginTop: '0.35rem' }}>
                Kết nối AI
              </div>

              <div className="field">
                <label htmlFor="ai-worker-url">Endpoint URL</label>
                <input
                  id="ai-worker-url"
                  type="url"
                  value={aiDraft.workerUrl}
                  onChange={(e) => setAiDraft({ ...aiDraft, workerUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>

              <div className="field">
                <label htmlFor="ai-passcode">Mã truy cập</label>
                <input
                  id="ai-passcode"
                  type="password"
                  value={aiDraft.passcode}
                  onChange={(e) => setAiDraft({ ...aiDraft, passcode: e.target.value })}
                  placeholder="Nhập mã truy cập..."
                />
              </div>

              <div className="field">
                <label htmlFor="ai-model">Model</label>
                <select
                  id="ai-model"
                  value={aiDraft.model}
                  onChange={(e) => setAiDraft({ ...aiDraft, model: e.target.value as AiSettings['model'] })}
                >
                  <option value="gemini-3.5-flash">gemini-3.5-flash</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                  <option value="gemini-flash-latest">gemini-flash-latest</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSettingsModalOpen(false)}>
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
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>Chưa có dữ liệu lưu trữ.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {history.map((item) => (
                  <div key={item.id} className="history-item">
                    <div style={{ cursor: 'pointer', flex: 1, minWidth: 0 }} onClick={() => handleLoadEntry(item)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: 2 }}>
                        <span className="tag tag-vermilion">
                          {item.type === 'tuvi' ? 'Tử Vi' : item.type === 'bazi' ? 'Bát Tự' : 'Kinh Dịch'}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{item.savedAt}</span>
                      </div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: '0.86rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.label}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Xóa"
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
