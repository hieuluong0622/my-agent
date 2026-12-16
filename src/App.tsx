import { useEffect, useState } from 'react';
import { BookOpen, Compass, Flame, History, Trash2, X } from 'lucide-react';
import { TuViPanel } from './components/TuViPanel';
import { BaziPanel } from './components/BaziPanel';
import { IChingPanel } from './components/IChingPanel';
import type { TuViInput } from './engines/tuvi';
import type { BaziInput } from './engines/bazi';
import type { DivinationResult } from './engines/iching';

type ActiveTab = 'tuvi' | 'bazi' | 'iching';

interface SavedEntry {
  id: string;
  type: ActiveTab;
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

  const handleSave = (type: ActiveTab, label: string, payload: SavedEntry['payload']) => {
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
      setTuviInput(entry.payload as TuViInput);
      setActiveTab('tuvi');
    } else if (entry.type === 'bazi') {
      setBaziInput(entry.payload as BaziInput);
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
              <span className="brand-subtitle">Tử Vi Đẩu Số · Bát Tự Tứ Trụ · Kinh Dịch</span>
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
              Tử Vi Đẩu Số
            </button>
            <button
              id="tab-bazi"
              type="button"
              className={`nav-tab ${activeTab === 'bazi' ? 'active' : ''}`}
              onClick={() => setActiveTab('bazi')}
            >
              <Flame size={16} />
              Bát Tự (Tứ Trụ)
            </button>
            <button
              id="tab-iching"
              type="button"
              className={`nav-tab ${activeTab === 'iching' ? 'active' : ''}`}
              onClick={() => setActiveTab('iching')}
            >
              <BookOpen size={16} />
              Kinh Dịch (64 Quẻ)
            </button>
          </nav>

          <div className="header-actions">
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
            onChangeInput={setTuviInput}
            onSaveHistory={(label, payload) => handleSave('tuvi', label, payload)}
          />
        )}
        {activeTab === 'bazi' && (
          <BaziPanel
            input={baziInput}
            onChangeInput={setBaziInput}
            onSaveHistory={(label, payload) => handleSave('bazi', label, payload)}
          />
        )}
        {activeTab === 'iching' && (
          <IChingPanel
            loadedResult={loadedIChing}
            onSaveHistory={(label, payload) => handleSave('iching', label, payload)}
          />
        )}
      </main>

      <footer className="app-footer">
        Huyền Học Studio · Tính toán lịch Âm–Dương Việt Nam (UTC+7) &amp; 24 Tiết Khí chạy 100% trên trình duyệt · Dữ liệu
        chỉ lưu cục bộ trên thiết bị của bạn.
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
