import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, Coins, RefreshCw, Search, Sliders, BookmarkPlus } from 'lucide-react';
import { ELEMENTS } from '../engines/lunar';
import {
  type DivinationResult,
  HEXAGRAMS,
  type Hexagram,
  type LineValue,
  analyzeDivination,
  castByTime,
  tossThreeCoins,
} from '../engines/iching';
import type { AiSettings } from '../services/gemini';
import { AiAnalysisBox } from './AiAnalysisBox';

interface IChingPanelProps {
  onSaveHistory: (label: string, result: DivinationResult) => void;
  loadedResult: DivinationResult | null;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

const LINE_OPTIONS: { value: LineValue; label: string }[] = [
  { value: 7, label: '7 · Thiếu Dương (— tĩnh)' },
  { value: 8, label: '8 · Thiếu Âm (-- tĩnh)' },
  { value: 9, label: '9 · Lão Dương (— động ○)' },
  { value: 6, label: '6 · Lão Âm (-- động ✕)' },
];

const HexagramFigure: React.FC<{
  bits: string;
  movingLines?: number[];
  rawLines?: LineValue[];
}> = ({ bits, movingLines = [], rawLines }) => {
  const indices = [5, 4, 3, 2, 1, 0];
  return (
    <div className="hex-lines" aria-label="Hình tượng 6 hào">
      {indices.map((idx) => {
        const isYang = bits[idx] === '1';
        const isMoving = movingLines.includes(idx + 1);
        const raw = rawLines?.[idx];
        const mark = isMoving ? (raw === 9 ? '○' : '✕') : '';
        return (
          <div key={idx} className={`hex-line-row ${isMoving ? 'is-moving' : ''}`}>
            <span style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', width: 16, textAlign: 'right' }}>
              {idx + 1}
            </span>
            <div className="hex-line-bar">
              {isYang ? (
                <div className="yang-bar" />
              ) : (
                <>
                  <div className="yin-half" />
                  <div className="yin-half" />
                </>
              )}
            </div>
            <span className="hex-line-mark">{mark}</span>
          </div>
        );
      })}
    </div>
  );
};

export const IChingPanel: React.FC<IChingPanelProps> = ({
  onSaveHistory,
  loadedResult,
  aiSettings,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<'coins' | 'time' | 'manual' | 'lookup'>('coins');
  const [question, setQuestion] = useState('Công việc và kế hoạch sắp tới nên tiến hay thủ?');
  const [castLines, setCastLines] = useState<LineValue[]>(() => castByTime(new Date()));
  const [castDate, setCastDate] = useState<Date>(() => new Date());
  const [manualLines, setManualLines] = useState<LineValue[]>([7, 8, 7, 9, 8, 7]);
  const [lastCoins, setLastCoins] = useState<[number, number, number]>([3, 2, 3]);
  const [isTossing, setIsTossing] = useState(false);
  const [inProgressLines, setInProgressLines] = useState<LineValue[]>([]);
  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedLookup, setSelectedLookup] = useState<Hexagram>(HEXAGRAMS[10]);

  React.useEffect(() => {
    if (loadedResult) {
      setQuestion(loadedResult.question);
      setCastLines(loadedResult.lines);
      setInProgressLines([]);
      setMode('coins');
    }
  }, [loadedResult]);

  const activeLines = mode === 'manual' ? manualLines : castLines;
  const result = useMemo(
    () =>
      analyzeDivination(
        activeLines,
        question,
        mode === 'manual' ? 'manual' : mode === 'time' ? 'time' : 'coins',
        castDate
      ),
    [activeLines, question, mode, castDate]
  );

  const handleTossOneLine = () => {
    setIsTossing(true);
    const { coins, value } = tossThreeCoins();
    setLastCoins(coins);
    setTimeout(() => setIsTossing(false), 260);

    const next = [...inProgressLines, value];
    if (next.length >= 6) {
      setCastLines(next);
      setCastDate(new Date());
      setInProgressLines([]);
    } else {
      setInProgressLines(next);
    }
  };

  const handleQuickCast = () => {
    setIsTossing(true);
    const six: LineValue[] = [];
    let finalCoins: [number, number, number] = [3, 2, 3];
    for (let i = 0; i < 6; i++) {
      const res = tossThreeCoins();
      six.push(res.value);
      finalCoins = res.coins;
    }
    setLastCoins(finalCoins);
    setInProgressLines([]);
    setCastLines(six);
    setCastDate(new Date());
    setTimeout(() => setIsTossing(false), 260);
  };

  const handleCastByTime = () => {
    const now = new Date();
    setCastLines(castByTime(now));
    setCastDate(now);
    setInProgressLines([]);
  };

  const filteredHexagrams = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return HEXAGRAMS;
    return HEXAGRAMS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.shortName.toLowerCase().includes(q) ||
        String(h.number) === q ||
        h.hanzi.includes(q)
    );
  }, [lookupQuery]);

  const tendencyTagClass = (t: Hexagram['tendency']) => {
    if (t === 'Đại Cát') return 'tag-moc';
    if (t === 'Cát') return 'tag-thuy';
    if (t === 'Cẩn Trọng') return 'tag-vermilion';
    return 'tag-ochre';
  };

  const lucHaoTopToBottom = useMemo(() => [...result.lucHao.lines].reverse(), [result.lucHao.lines]);

  const aiPayload = useMemo(
    () => ({
      cauHoi: result.question,
      phuongPhap: result.method,
      thoiDiemGieo: {
        nguyetKien: result.lucHao.nguyetKien.label,
        nhatThan: result.lucHao.nhatThan.label,
        tuanKhong: result.lucHao.tuanKhong,
      },
      batCungTheUng: {
        cung: result.lucHao.palaceName,
        loaiQue: result.lucHao.rankName,
        haoThe: result.lucHao.thePos,
        haoUng: result.lucHao.ungPos,
      },
      queChu: {
        ten: `#${result.primary.number} ${result.primary.name} (${result.primary.hanzi})`,
        thuongQuai: `${result.primary.upperTrigram.name} (${result.primary.upperTrigram.nature}, hành ${ELEMENTS[result.primary.upperTrigram.element].name})`,
        haQuai: `${result.primary.lowerTrigram.name} (${result.primary.lowerTrigram.nature}, hành ${ELEMENTS[result.primary.lowerTrigram.element].name})`,
      },
      queHo: {
        ten: `#${result.nuclear.number} ${result.nuclear.name}`,
        thuongQuai: `${result.nuclear.upperTrigram.name} (hành ${ELEMENTS[result.nuclear.upperTrigram.element].name})`,
        haQuai: `${result.nuclear.lowerTrigram.name} (hành ${ELEMENTS[result.nuclear.lowerTrigram.element].name})`,
      },
      queBien: result.changed
        ? {
            ten: `#${result.changed.number} ${result.changed.name}`,
            thuongQuai: `${result.changed.upperTrigram.name} (hành ${ELEMENTS[result.changed.upperTrigram.element].name})`,
            haQuai: `${result.changed.lowerTrigram.name} (hành ${ELEMENTS[result.changed.lowerTrigram.element].name})`,
          }
        : 'Quẻ tĩnh',
      bangNapGiapLucHao: lucHaoTopToBottom.map((ln) => ({
        hao: ln.position,
        lucThu: ln.lucThu,
        lucThan: ln.lucThan,
        diaChi: `${ln.chi} (${ELEMENTS[ln.element].name})`,
        theUng: ln.isThe ? 'Thế' : ln.isUng ? 'Ứng' : '',
        trangThai: [
          ln.isMoving ? (ln.raw === 9 ? 'Lão Dương Động' : 'Lão Âm Động') : 'Tĩnh',
          ln.isKhongVong ? 'Tuần Không' : '',
          ln.isNguyetPha ? 'Nguyệt Phá' : '',
          ln.isNhatXung ? 'Nhật Xung' : '',
        ].filter(Boolean),
        phucThan: ln.phucThan ? `${ln.phucThan.lucThan} ${ln.phucThan.chi} (${ELEMENTS[ln.phucThan.element].name})` : null,
        haoBien: ln.changedChi
          ? `${ln.changedLucThan} ${ln.changedChi} (${ELEMENTS[ln.changedElement!].name}) · ${ln.movingTransform}`
          : null,
      })),
      haoDong: result.movingLines,
    }),
    [result, lucHaoTopToBottom]
  );

  return (
    <section aria-label="Gieo quẻ Lục Hào Nạp Giáp và 64 Quẻ Kinh Dịch">
      <div className="panel-card">
        <div className="section-header">
          <h2>Kinh Dịch · Lục Hào Nạp Giáp &amp; 64 Quẻ</h2>
          {mode !== 'lookup' && (
            <button
              id="iching-save-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSaveHistory(`${result.primary.name} — ${result.question.slice(0, 32)}`, result)}
            >
              <BookmarkPlus size={15} />
              Lưu quẻ
            </button>
          )}
        </div>

        <div className="iching-mode-bar" role="tablist">
          <button
            id="iching-mode-coins"
            type="button"
            className={`btn btn-sm ${mode === 'coins' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('coins')}
          >
            <Coins size={15} />
            Gieo 3 Đồng Xu
          </button>
          <button
            id="iching-mode-time"
            type="button"
            className={`btn btn-sm ${mode === 'time' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setMode('time');
              handleCastByTime();
            }}
          >
            <Clock size={15} />
            Mai Hoa (Âm lịch)
          </button>
          <button
            id="iching-mode-manual"
            type="button"
            className={`btn btn-sm ${mode === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('manual')}
          >
            <Sliders size={15} />
            Nhập Hào Thủ Công
          </button>
          <button
            id="iching-mode-lookup"
            type="button"
            className={`btn btn-sm ${mode === 'lookup' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('lookup')}
          >
            <BookOpen size={15} />
            Tra Cứu 64 Quẻ
          </button>
        </div>

        {mode !== 'lookup' && (
          <div className="field">
            <label htmlFor="iching-question">Việc cần hỏi</label>
            <input
              id="iching-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Nhập câu hỏi rõ ràng, cụ thể..."
            />
          </div>
        )}

        {mode === 'coins' && (
          <div className="coin-stage">
            <div className="coins-row">
              {lastCoins.map((c, idx) => (
                <div key={idx} className={`coin-disc ${isTossing ? 'is-tossing' : ''}`}>
                  {c === 3 ? 'Ngửa' : 'Sấp'}
                </div>
              ))}
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginLeft: '0.35rem' }}>
                {inProgressLines.length > 0 ? (
                  <>
                    Đã gieo <strong>{inProgressLines.length}/6</strong> hào (Hào 1 → Hào 6)
                  </>
                ) : (
                  <>Gieo từng hào hoặc gieo nhanh trọn bộ 6 hào</>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button id="iching-toss-one" type="button" className="btn btn-secondary" onClick={handleTossOneLine}>
                <Coins size={15} />
                Gieo Hào {inProgressLines.length + 1}
              </button>
              <button id="iching-toss-all" type="button" className="btn btn-primary" onClick={handleQuickCast}>
                <RefreshCw size={15} />
                Gieo Nhanh 6 Hào
              </button>
            </div>
          </div>
        )}

        {mode === 'time' && (
          <div className="coin-stage">
            <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
              Lập quẻ Mai Hoa Dịch Số theo Địa Chi Năm/Giờ và Ngày/Tháng Âm lịch hiện tại.
            </div>
            <button id="iching-cast-now" type="button" className="btn btn-primary" onClick={handleCastByTime}>
              <Clock size={15} />
              Lập Quẻ Theo Giờ Hiện Tại
            </button>
          </div>
        )}

        {mode === 'manual' && (
          <div className="manual-lines-grid">
            {[5, 4, 3, 2, 1, 0].map((idx) => (
              <div key={idx} className="field">
                <label htmlFor={`manual-line-${idx}`}>
                  Hào {idx + 1} {idx === 5 ? '(Thượng)' : idx === 0 ? '(Sơ)' : ''}
                </label>
                <select
                  id={`manual-line-${idx}`}
                  value={manualLines[idx]}
                  onChange={(e) => {
                    const copy = [...manualLines];
                    copy[idx] = Number(e.target.value) as LineValue;
                    setManualLines(copy);
                  }}
                >
                  {LINE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {mode === 'lookup' && (
          <div>
            <div className="field" style={{ marginBottom: '0.9rem' }}>
              <label htmlFor="hex-search">Tìm theo tên quẻ, chữ Hán hoặc số thứ tự (1–64)</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 10, top: 12, color: 'var(--ink-muted)' }}
                />
                <input
                  id="hex-search"
                  type="text"
                  style={{ paddingLeft: 32 }}
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="VD: Thái, Càn, 11, Ký Tế..."
                />
              </div>
            </div>

            <div className="lookup-grid">
              {filteredHexagrams.map((h) => (
                <button
                  key={h.number}
                  type="button"
                  className="lookup-item"
                  style={{
                    borderColor: selectedLookup.number === h.number ? 'var(--accent-vermilion)' : undefined,
                    background: selectedLookup.number === h.number ? 'var(--accent-vermilion-soft)' : undefined,
                  }}
                  onClick={() => setSelectedLookup(h)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                      #{h.number}
                    </span>
                    <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', fontWeight: 700 }}>
                      {h.hanzi}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', marginTop: 2 }}>{h.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-secondary)' }}>
                    {h.upperTrigram.symbol} {h.upperTrigram.nature} / {h.lowerTrigram.symbol} {h.lowerTrigram.nature}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {mode !== 'lookup' ? (
        <>
          <div className="panel-card" style={{ marginTop: '1.15rem' }}>
            <div className="section-header">
              <h2>
                Bảng Nạp Giáp Lục Hào · {result.lucHao.palaceName} ({result.lucHao.rankName})
              </h2>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="tag">Nguyệt Kiến: {result.lucHao.nguyetKien.label}</span>
                <span className="tag tag-vermilion">Nhật Thần: {result.lucHao.nhatThan.label}</span>
                <span className="tag tag-ochre">Tuần Không: {result.lucHao.tuanKhong.join('–')}</span>
              </div>
            </div>

            <div className="luchao-table-wrap">
              <table className="luchao-table">
                <thead>
                  <tr>
                    <th>Lục Thú</th>
                    <th>Phục Thần</th>
                    <th>Quẻ Chủ · {result.primary.name}</th>
                    <th>Hào</th>
                    <th>Quẻ Biến · {result.changed ? result.changed.name : 'Quẻ tĩnh'}</th>
                  </tr>
                </thead>
                <tbody>
                  {lucHaoTopToBottom.map((ln) => (
                    <tr key={ln.position} className={ln.isMoving ? 'is-moving-row' : ''}>
                      <td className="lh-lucthu">{ln.lucThu}</td>
                      <td className="lh-phucthan">
                        {ln.phucThan ? (
                          <span style={{ color: ELEMENTS[ln.phucThan.element].color }}>
                            {ln.phucThan.lucThan} {ln.phucThan.chi}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span className="lh-lucthan">{ln.lucThan}</span>{' '}
                        <strong style={{ color: ELEMENTS[ln.element].color }}>
                          {ln.chi} ({ELEMENTS[ln.element].name})
                        </strong>
                        {ln.isThe && <span className="lh-badge is-the">Thế</span>}
                        {ln.isUng && <span className="lh-badge is-ung">Ứng</span>}
                        {ln.isKhongVong && <span className="lh-badge is-warn">Không</span>}
                        {ln.isNguyetPha && <span className="lh-badge is-warn">Nguyệt Phá</span>}
                        {ln.isNhatXung && <span className="lh-badge is-info">Nhật Xung</span>}
                      </td>
                      <td className="lh-bar-cell">
                        <div className={`lh-mini-bar ${ln.isMoving ? 'is-moving' : ''}`}>
                          {ln.isYang ? (
                            <span className="yang-bar" />
                          ) : (
                            <>
                              <span className="yin-half" />
                              <span className="yin-half" />
                            </>
                          )}
                        </div>
                        <span className="lh-move-sym">
                          {ln.isMoving ? (ln.raw === 9 ? '○' : '✕') : ''}
                        </span>
                      </td>
                      <td>
                        {ln.changedChi ? (
                          <>
                            <span className="lh-lucthan">{ln.changedLucThan}</span>{' '}
                            <strong style={{ color: ELEMENTS[ln.changedElement!].color }}>
                              {ln.changedChi} ({ELEMENTS[ln.changedElement!].name})
                            </strong>
                            <span className="lh-transform">{ln.movingTransform}</span>
                          </>
                        ) : (
                          <span style={{ color: 'var(--ink-muted)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hexagram-trio">
            <div className="hex-card is-primary">
              <span className="tag tag-vermilion">Quẻ Chủ (Hiện Tại)</span>
              <span className="hex-hanzi">{result.primary.hanzi}</span>
              <h3>
                #{result.primary.number} {result.primary.name}
              </h3>
              <HexagramFigure
                bits={result.primary.bits}
                movingLines={result.movingLines}
                rawLines={result.lines}
              />
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Thượng: {result.primary.upperTrigram.symbol} {result.primary.upperTrigram.name} (
                {result.primary.upperTrigram.nature}) · Hạ: {result.primary.lowerTrigram.symbol}{' '}
                {result.primary.lowerTrigram.name} ({result.primary.lowerTrigram.nature})
              </div>
              <span className={`tag ${tendencyTagClass(result.primary.tendency)}`}>{result.primary.tendency}</span>
            </div>

            <div className="hex-card">
              <span className="tag tag-ochre">Quẻ Hổ (Diễn Biến Ngầm)</span>
              <span className="hex-hanzi">{result.nuclear.hanzi}</span>
              <h3>
                #{result.nuclear.number} {result.nuclear.name}
              </h3>
              <HexagramFigure bits={result.nuclear.bits} />
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Thượng: {result.nuclear.upperTrigram.symbol} {result.nuclear.upperTrigram.name} · Hạ:{' '}
                {result.nuclear.lowerTrigram.symbol} {result.nuclear.lowerTrigram.name}
              </div>
              <span className={`tag ${tendencyTagClass(result.nuclear.tendency)}`}>{result.nuclear.tendency}</span>
            </div>

            <div className="hex-card">
              <span className="tag">Quẻ Biến (Xu Hướng Kết Cục)</span>
              {result.changed ? (
                <>
                  <span className="hex-hanzi">{result.changed.hanzi}</span>
                  <h3>
                    #{result.changed.number} {result.changed.name}
                  </h3>
                  <HexagramFigure bits={result.changed.bits} />
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                    Thượng: {result.changed.upperTrigram.symbol} {result.changed.upperTrigram.name} · Hạ:{' '}
                    {result.changed.lowerTrigram.symbol} {result.changed.lowerTrigram.name}
                  </div>
                  <span className={`tag ${tendencyTagClass(result.changed.tendency)}`}>{result.changed.tendency}</span>
                </>
              ) : (
                <div style={{ margin: 'auto 0', color: 'var(--ink-muted)', fontSize: '0.86rem', padding: '1rem' }}>
                  Quẻ tĩnh — không có hào động, cục diện giữ nguyên theo Quẻ Chủ.
                </div>
              )}
            </div>
          </div>

          <div className="panel-card" style={{ marginTop: '1.15rem' }}>
            <div className="section-header">
              <h2>Luận Giải Quẻ Dịch</h2>
              <span className="section-meta">Câu hỏi: “{result.question}”</span>
            </div>

            <p style={{ margin: '0 0 1rem', fontSize: '0.92rem' }}>{result.readingSummary}</p>

            <div className="analysis-grid">
              <div className="analysis-block">
                <h3>Ý Nghĩa Quẻ Chủ · {result.primary.name}</h3>
                <p>{result.primary.summary}</p>
              </div>
              <div className="analysis-block">
                <h3>Công Việc &amp; Sự Nghiệp</h3>
                <p>{result.primary.workAdvice}</p>
              </div>
              <div className="analysis-block">
                <h3>Tài Lộc &amp; Đầu Tư</h3>
                <p>{result.primary.financeAdvice}</p>
              </div>
              <div className="analysis-block">
                <h3>Tình Cảm &amp; Quan Hệ</h3>
                <p>{result.primary.loveAdvice}</p>
              </div>
            </div>

            {result.changed && (
              <div className="analysis-block" style={{ marginTop: '0.95rem' }}>
                <h3>Xu Hướng Chuyển Biến Sang {result.changed.name}</h3>
                <p>{result.changed.summary}</p>
              </div>
            )}
          </div>

          <AiAnalysisBox
            mode="iching"
            title="Luận Giải Sâu Lục Hào &amp; Mai Hoa"
            placeholder="Nhập thêm bối cảnh câu hỏi để định đúng Dụng Thần Lục Thân..."
            chartData={aiPayload}
            aiSettings={aiSettings}
            onOpenSettings={onOpenSettings}
          />
        </>
      ) : (
        <div className="panel-card">
          <div className="section-header">
            <h2>
              Quẻ #{selectedLookup.number} · {selectedLookup.name} ({selectedLookup.hanzi})
            </h2>
            <span className={`tag ${tendencyTagClass(selectedLookup.tendency)}`}>{selectedLookup.tendency}</span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
            <HexagramFigure bits={selectedLookup.bits} />
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginBottom: '0.4rem' }}>
                Thượng Quái:{' '}
                <strong>
                  {selectedLookup.upperTrigram.symbol} {selectedLookup.upperTrigram.name} (
                  {selectedLookup.upperTrigram.nature})
                </strong>{' '}
                · Hạ Quái:{' '}
                <strong>
                  {selectedLookup.lowerTrigram.symbol} {selectedLookup.lowerTrigram.name} (
                  {selectedLookup.lowerTrigram.nature})
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>{selectedLookup.summary}</p>
            </div>
          </div>

          <div className="analysis-grid">
            <div className="analysis-block">
              <h3>Công Việc</h3>
              <p>{selectedLookup.workAdvice}</p>
            </div>
            <div className="analysis-block">
              <h3>Tài Lộc</h3>
              <p>{selectedLookup.financeAdvice}</p>
            </div>
            <div className="analysis-block">
              <h3>Tình Cảm</h3>
              <p>{selectedLookup.loveAdvice}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
