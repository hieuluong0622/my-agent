import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Compass, GitBranch, Sparkles } from 'lucide-react';
import { ELEMENTS, HOUR_LABELS } from '../engines/lunar';
import {
  type Gender,
  type Palace,
  type TuViInput,
  calculateTuVi,
  getPalaceCommentary,
  getPhiHoaFromCan,
  getRelatedPalaceIndices,
} from '../engines/tuvi';
import type { AiSettings } from '../services/gemini';
import { AiAnalysisBox } from './AiAnalysisBox';

const BOARD_LAYOUT: { chiIndex: number; col: number; row: number }[] = [
  { chiIndex: 5, col: 1, row: 1 },
  { chiIndex: 6, col: 2, row: 1 },
  { chiIndex: 7, col: 3, row: 1 },
  { chiIndex: 8, col: 4, row: 1 },
  { chiIndex: 4, col: 1, row: 2 },
  { chiIndex: 9, col: 4, row: 2 },
  { chiIndex: 3, col: 1, row: 3 },
  { chiIndex: 10, col: 4, row: 3 },
  { chiIndex: 2, col: 1, row: 4 },
  { chiIndex: 1, col: 2, row: 4 },
  { chiIndex: 0, col: 3, row: 4 },
  { chiIndex: 11, col: 4, row: 4 },
];

interface TuViPanelProps {
  input: TuViInput;
  onChangeInput: (next: TuViInput) => void;
  onSaveHistory: (label: string, payload: TuViInput) => void;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

export const TuViPanel: React.FC<TuViPanelProps> = ({
  input,
  onChangeInput,
  onSaveHistory,
  aiSettings,
  onOpenSettings,
}) => {
  const [form, setForm] = useState<TuViInput>(input);
  const [selectedChi, setSelectedChi] = useState<number | null>(null);
  const [showPhiHoa, setShowPhiHoa] = useState<boolean>(true);

  React.useEffect(() => {
    setForm(input);
    setSelectedChi(null);
  }, [input]);

  const chart = useMemo(() => calculateTuVi(input), [input]);
  const activeChi = selectedChi ?? chart.menhChiIndex;
  const activePalace: Palace = chart.palaces[activeChi];
  const related = useMemo(() => getRelatedPalaceIndices(activeChi), [activeChi]);

  // Bắc Phái Phi Tinh Tứ Hóa from the currently selected palace's Can
  const activePhiHoa = useMemo(
    () => getPhiHoaFromCan(activePalace.canIndex, activePalace.chiIndex, chart.palaces),
    [activePalace, chart.palaces]
  );

  const phiHoaByTargetChi = useMemo(() => {
    const map = new Map<number, string[]>();
    if (!showPhiHoa) return map;
    activePhiHoa.forEach((link) => {
      const list = map.get(link.toChiIndex) ?? [];
      list.push(`Phi ${link.hoaType}`);
      map.set(link.toChiIndex, list);
    });
    return map;
  }, [activePhiHoa, showPhiHoa]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: TuViInput = {
      ...form,
      name: form.name.trim() || 'Đương Số',
      day: Math.min(31, Math.max(1, Number(form.day) || 1)),
      month: Math.min(12, Math.max(1, Number(form.month) || 1)),
      year: Math.min(2100, Math.max(1900, Number(form.year) || 1995)),
    };
    setForm(next);
    onChangeInput(next);
    setSelectedChi(null);
  };

  const aiPayload = useMemo(
    () => ({
      duongSo: chart.input.name,
      amDuong: chart.amDuong,
      duongLich: `${chart.input.day}/${chart.input.month}/${chart.input.year}`,
      amLich: `${chart.lunar.day}/${chart.lunar.month}/${chart.lunar.year}`,
      banMenh: chart.banMenh.name,
      cuc: chart.cuc.name,
      cachCuc: chart.cachCuc.map((c) => c.name),
      cungDangChon: `${activePalace.palaceName} (${activePalace.can} ${activePalace.chi})`,
      phiHoaCungDangChon: activePhiHoa.map(
        (l) => `Phi ${l.hoaType} (${l.starName}) → ${l.toPalaceName}${l.selfType !== 'none' ? ` [${l.selfType === 'lyTam' ? 'Tự Hóa Ly Tâm' : 'Tự Hóa Hướng Tâm'}]` : ''}`
      ),
      cacCung: chart.palaces.map((p) => ({
        cung: p.palaceName,
        canChi: `${p.can} ${p.chi}`,
        daiVan: p.daiVan,
        chinhTinh: p.stars.filter((s) => s.category === 'chinh').map((s) => `${s.name}(${s.brightness}${s.tuHoa ? `,H.${s.tuHoa}` : ''})`),
        catSat: p.stars.filter((s) => s.category === 'cat' || s.category === 'sat').map((s) => s.name),
        tuanTriet: [p.hasTuan ? 'Tuần' : '', p.hasTriet ? 'Triệt' : ''].filter(Boolean),
      })),
    }),
    [chart, activePalace, activePhiHoa]
  );

  return (
    <section aria-label="Lập lá số Tử Vi Đẩu Số">
      {/* Form Bar */}
      <div className="panel-card">
        <div className="section-header">
          <h2>Lập Lá Số Tử Vi Đẩu Số (Nam Phái + Bắc Phái Tứ Hóa)</h2>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              id="tuvi-phihoa-toggle"
              type="button"
              className={`btn btn-sm ${showPhiHoa ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowPhiHoa((v) => !v)}
            >
              <GitBranch size={14} />
              {showPhiHoa ? 'Đang bật Phi Tinh Tứ Hóa' : 'Bật Phi Tinh Tứ Hóa'}
            </button>
            <button
              id="tuvi-save-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                onSaveHistory(
                  `${chart.input.name} · ${chart.input.day}/${chart.input.month}/${chart.input.year}`,
                  chart.input
                )
              }
            >
              <BookmarkPlus size={15} />
              Lưu lá số
            </button>
          </div>
        </div>

        <form className="input-form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="tuvi-name">Họ và tên</label>
            <input
              id="tuvi-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Nguyễn Minh Hiếu"
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-day">Ngày (DL)</label>
            <input
              id="tuvi-day"
              type="number"
              min={1}
              max={31}
              value={form.day}
              onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-month">Tháng (DL)</label>
            <input
              id="tuvi-month"
              type="number"
              min={1}
              max={12}
              value={form.month}
              onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-year">Năm (DL)</label>
            <input
              id="tuvi-year"
              type="number"
              min={1900}
              max={2100}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-hour">Giờ sinh</label>
            <select
              id="tuvi-hour"
              value={form.hourIndex}
              onChange={(e) => setForm({ ...form, hourIndex: Number(e.target.value) })}
            >
              {HOUR_LABELS.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tuvi-gender">Giới tính</label>
            <select
              id="tuvi-gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
            >
              <option value="nam">Nam</option>
              <option value="nu">Nữ</option>
            </select>
          </div>

          <button id="tuvi-submit-btn" type="submit" className="btn btn-primary">
            <Sparkles size={15} />
            Lập lá số
          </button>
        </form>
      </div>

      {/* 4x4 Thiên Bàn 12 Cung */}
      <div className="tuvi-board" role="grid" aria-label="Thiên Bàn 12 Cung Tử Vi">
        {BOARD_LAYOUT.map(({ chiIndex, col, row }) => {
          const p = chart.palaces[chiIndex];
          const isSelected = activeChi === chiIndex;
          const isTamHop = related.tamHop.includes(chiIndex);
          const isXungChieu = related.xungChieu === chiIndex;
          const incomingPhi = phiHoaByTargetChi.get(chiIndex) ?? [];

          const majors = p.stars.filter((s) => s.category === 'chinh');
          const cats = p.stars.filter((s) => s.category === 'cat');
          const sats = p.stars.filter((s) => s.category === 'sat');
          const thaiTue = p.stars.find((s) => s.category === 'thaiTue');
          const bacSi = p.stars.find((s) => s.category === 'bacSi');
          const trangSinh = p.stars.find((s) => s.category === 'trangSinh');

          return (
            <div
              key={chiIndex}
              id={`palace-${chiIndex}`}
              role="gridcell"
              tabIndex={0}
              onClick={() => setSelectedChi(chiIndex)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedChi(chiIndex);
                }
              }}
              className={`palace-cell ${isSelected ? 'is-selected' : ''} ${isTamHop ? 'is-tamhop' : ''} ${isXungChieu ? 'is-xungchieu' : ''}`}
              style={{ gridColumn: col, gridRow: row }}
            >
              <div>
                <div className="palace-top">
                  <span className="palace-can-chi">
                    {p.can} {p.chi}
                  </span>
                  <span className={`palace-name ${p.isMenh ? 'is-menh' : ''}`}>{p.palaceName}</span>
                  <span className="palace-daivan">{p.daiVan}</span>
                </div>

                {/* Incoming Bắc Phái Phi Hóa badges */}
                {incomingPhi.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 4 }}>
                    {incomingPhi.map((lbl) => (
                      <span
                        key={lbl}
                        className={`phi-chip ${lbl.includes('Kỵ') ? 'is-ky' : 'is-cat'}`}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                )}

                {/* 14 Major Stars */}
                <div className="palace-stars-major">
                  {majors.length > 0 ? (
                    majors.map((s) => (
                      <div key={s.name} className="star-major" style={{ color: ELEMENTS[s.element].color }}>
                        <span>
                          {s.name}
                          {s.tuHoa && <span className="star-hoa-badge">H.{s.tuHoa}</span>}
                        </span>
                        {s.brightness && <span className="star-bright">({s.brightness})</span>}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                      Vô Chính Diệu
                    </div>
                  )}
                </div>

                {/* Auxiliary Stars */}
                <div className="palace-stars-aux">
                  <div>
                    {cats.map((s) => (
                      <div key={s.name} className="star-cat">
                        {s.name}
                        {s.tuHoa && <span className="star-hoa-badge">H.{s.tuHoa}</span>}
                      </div>
                    ))}
                  </div>
                  <div>
                    {sats.map((s) => (
                      <div key={s.name} className="star-sat">
                        {s.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="palace-footer">
                <span title="Vòng Thái Tuế · Bác Sĩ · Tràng Sinh">
                  {thaiTue?.name} · {bacSi?.name} · {trangSinh?.name}
                </span>
                <div className="palace-markers">
                  {p.isThan && <span className="marker-pill marker-than">Thân</span>}
                  {p.hasTuan && <span className="marker-pill">Tuần</span>}
                  {p.hasTriet && <span className="marker-pill">Triệt</span>}
                </div>
              </div>
            </div>
          );
        })}

        {/* Center 2x2 Thiên Bàn Info */}
        <div className="tuvi-center">
          <div className="center-title">
            <h3>Lá Số Tử Vi Đẩu Số</h3>
            <p>
              <strong>{chart.input.name}</strong> · {chart.amDuong}
            </p>
          </div>

          <div className="center-grid">
            <div className="center-row">
              <span className="center-label">Dương lịch</span>
              <span className="center-value">
                {String(chart.input.day).padStart(2, '0')}/{String(chart.input.month).padStart(2, '0')}/
                {chart.input.year}
              </span>
            </div>
            <div className="center-row">
              <span className="center-label">Âm lịch</span>
              <span className="center-value">
                {String(chart.lunar.day).padStart(2, '0')}/{String(chart.lunar.month).padStart(2, '0')}/
                {chart.lunar.year} {chart.lunar.leap ? '(Nhuận)' : ''}
              </span>
            </div>
            <div className="center-row">
              <span className="center-label">Năm · Tháng</span>
              <span className="center-value">
                {chart.yearCanChi.label} · {chart.monthCanChi.label}
              </span>
            </div>
            <div className="center-row">
              <span className="center-label">Ngày · Giờ</span>
              <span className="center-value">
                {chart.dayCanChi.label} · {chart.hourCanChi.label}
              </span>
            </div>
            <div className="center-row">
              <span className="center-label">Bản Mệnh</span>
              <span className="center-value" style={{ color: ELEMENTS[chart.banMenh.element].color }}>
                {chart.banMenh.name}
              </span>
            </div>
            <div className="center-row">
              <span className="center-label">Cục</span>
              <span className="center-value" style={{ color: ELEMENTS[chart.cuc.element].color }}>
                {chart.cuc.name}
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
            Nhấn vào cung bất kỳ để xem Tam Hợp, Xung Chiếu &amp; Phi Tinh Tứ Hóa (Bắc Phái)
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="tuvi-legend">
        <span>
          <span className="legend-swatch" style={{ background: 'var(--accent-vermilion)' }} />
          Cung đang chọn
        </span>
        <span>
          <span className="legend-swatch" style={{ background: 'rgba(156, 107, 33, 0.45)' }} />
          Tam Hợp
        </span>
        <span>
          <span className="legend-swatch" style={{ background: 'rgba(35, 87, 137, 0.45)' }} />
          Xung Chiếu
        </span>
        <span style={{ marginLeft: 'auto' }}>
          (M) Miếu · (V) Vượng · (Đ) Đắc · (B) Bình · (H) Hãm
        </span>
      </div>

      {/* Selected Palace Commentary + Bắc Phái Phi Tinh Tứ Hóa */}
      <div className="panel-card" style={{ marginTop: '1.25rem' }}>
        <div className="section-header">
          <h2>
            <Compass size={18} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--accent-vermilion)' }} />
            Cung {activePalace.palaceName} ({activePalace.can} {activePalace.chi} · Đại vận {activePalace.daiVan}–
            {activePalace.daiVan + 9} tuổi)
          </h2>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {activePalace.isMenh && <span className="tag tag-vermilion">Cung Mệnh</span>}
            {activePalace.isThan && <span className="tag tag-ochre">Cung Thân</span>}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
          {getPalaceCommentary(activePalace, chart.palaces)}
        </p>

        {showPhiHoa && (
          <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px dashed var(--border-hairline)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: '0.5rem' }}>
              BẮC PHÁI PHI TINH TỨ HÓA TỪ CAN CUNG {activePalace.palaceName.toUpperCase()} ({activePalace.can}):
            </div>
            <div className="phihoa-grid">
              {activePhiHoa.map((link) => (
                <div key={link.hoaType} className="phihoa-pill">
                  <strong style={{ color: link.hoaType === 'Kỵ' ? 'var(--accent-vermilion)' : 'var(--el-moc)' }}>
                    Phi {link.hoaType}
                  </strong>{' '}
                  ({link.starName}) → <strong>{link.toPalaceName}</strong> ({link.toChi})
                  {link.selfType === 'lyTam' && <span className="tag tag-vermilion" style={{ marginLeft: 6 }}>Tự Hóa Ly Tâm</span>}
                  {link.selfType === 'huongTam' && <span className="tag tag-ochre" style={{ marginLeft: 6 }}>Tự Hóa Hướng Tâm</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cách Cục & Overview */}
      <div className="panel-card">
        <div className="section-header">
          <h2>Cách Cục Nam Phái &amp; Tổng Quan Lá Số</h2>
          <span className="section-meta">{chart.overview.amDuongNote}</span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          {chart.cachCuc.map((cc) => (
            <span
              key={cc.name}
              className={`tag ${cc.tendency === 'Cát' ? 'tag-moc' : cc.tendency === 'Thử thách' ? 'tag-vermilion' : 'tag-ochre'}`}
              title={cc.description}
            >
              {cc.name}
            </span>
          ))}
        </div>

        <div className="analysis-grid">
          <div className="analysis-block">
            <h3>Tương Quan Mệnh – Cục</h3>
            <p>{chart.overview.menhCucRelation}</p>
          </div>
          <div className="analysis-block">
            <h3>Cốt Cách Cung Mệnh</h3>
            <p>{chart.overview.menhSummary}</p>
          </div>
          <div className="analysis-block">
            <h3>Hậu Vận &amp; Cung Thân</h3>
            <p>{chart.overview.thanSummary}</p>
          </div>
          <div className="analysis-block">
            <h3>Tài Bạch · Quan Lộc · Phu Thê</h3>
            <p>
              {chart.overview.taiQuanSummary}
              {'\n'}
              {chart.overview.phuTheSummary}
            </p>
          </div>
        </div>
      </div>

      {/* Gemini AI Box */}
      <AiAnalysisBox
        mode="tuvi"
        title="Luận Giải Sâu Lá Số Tử Vi Với Gemini AI"
        placeholder="VD: Phân tích sâu cung Quan Lộc & Tài Bạch kết hợp Phi Tinh Tứ Hóa..."
        chartData={aiPayload}
        aiSettings={aiSettings}
        onOpenSettings={onOpenSettings}
      />
    </section>
  );
};
