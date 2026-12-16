import React, { useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import {
  BookmarkPlus,
  Check,
  Compass,
  Copy,
  Download,
  GitBranch,
  Loader2,
  Mail,
  Phone,
  Printer,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { type ElementKey, HOUR_LABELS } from '../engines/lunar';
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
import type { ContactSettings } from '../services/contact';
import { AiAnalysisBox } from './AiAnalysisBox';

const BOARD_ORDER = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];

const CHART_EL_COLOR: Record<ElementKey, string> = {
  moc: '#15803d',
  hoa: '#dc2626',
  tho: '#b45309',
  kim: '#6b7280',
  thuy: '#111827',
};

const CENTER_ANCHOR: Record<number, [number, number]> = {
  5: [0, 0],
  6: [25, 0],
  7: [75, 0],
  8: [100, 0],
  9: [100, 25],
  10: [100, 75],
  11: [100, 100],
  0: [75, 100],
  1: [25, 100],
  2: [0, 100],
  3: [0, 75],
  4: [0, 25],
};

const BOUNDARY_ANCHOR: Record<string, { hostChi: number; edgeClass: string }> = {
  '0-1': { hostChi: 1, edgeClass: 'tv-edge-tr' },
  '2-3': { hostChi: 2, edgeClass: 'tv-edge-tc' },
  '4-5': { hostChi: 4, edgeClass: 'tv-edge-tc' },
  '6-7': { hostChi: 6, edgeClass: 'tv-edge-br' },
  '8-9': { hostChi: 9, edgeClass: 'tv-edge-tc' },
  '10-11': { hostChi: 11, edgeClass: 'tv-edge-tc' },
};

function getPairKey(pair: [number, number]): string {
  const sorted = [...pair].sort((a, b) => a - b);
  return `${sorted[0]}-${sorted[1]}`;
}

interface TuViPanelProps {
  input: TuViInput;
  onChangeInput: (next: TuViInput) => void;
  onSaveHistory: (label: string, payload: TuViInput) => void;
  aiSettings: AiSettings;
  contactSettings: ContactSettings;
  onOpenSettings: () => void;
}

export const TuViPanel: React.FC<TuViPanelProps> = ({
  input,
  onChangeInput,
  onSaveHistory,
  aiSettings,
  contactSettings,
  onOpenSettings,
}) => {
  const [form, setForm] = useState<TuViInput>(input);
  const [selectedChi, setSelectedChi] = useState<number | null>(null);
  const [showPhiHoa, setShowPhiHoa] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportedPng, setExportedPng] = useState<{ url: string; filename: string } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setForm(input);
    setSelectedChi(null);
  }, [input]);

  const chart = useMemo(() => calculateTuVi(input), [input]);
  const activeChi = selectedChi ?? chart.menhChiIndex;
  const activePalace: Palace = chart.palaces[activeChi];
  const related = useMemo(() => getRelatedPalaceIndices(activeChi), [activeChi]);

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

  const boundaryByChi = useMemo(() => {
    const map = new Map<number, { label: string; edgeClass: string }[]>();
    const pushItem = (key: string, label: string) => {
      const anchor = BOUNDARY_ANCHOR[key];
      if (!anchor) return;
      const list = map.get(anchor.hostChi) ?? [];
      list.push({ label, edgeClass: anchor.edgeClass });
      map.set(anchor.hostChi, list);
    };
    const tuanKey = getPairKey(chart.tuanPair);
    const trietKey = getPairKey(chart.trietPair);
    if (tuanKey === trietKey) {
      pushItem(tuanKey, 'Tuần-Triệt');
    } else {
      pushItem(tuanKey, 'Tuần');
      pushItem(trietKey, 'Triệt');
    }
    return map;
  }, [chart.tuanPair, chart.trietPair]);

  const hasContact = Boolean(
    contactSettings.name.trim() || contactSettings.phone.trim() || contactSettings.email.trim()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: TuViInput = {
      ...form,
      name: form.name.trim() || 'Đương số',
      day: Math.min(31, Math.max(1, Number(form.day) || 1)),
      month: Math.min(12, Math.max(1, Number(form.month) || 1)),
      year: Math.min(2100, Math.max(1900, Number(form.year) || 1995)),
      viewYear: Math.min(2100, Math.max(1900, Number(form.viewYear) || new Date().getFullYear())),
    };
    setForm(next);
    onChangeInput(next);
    setSelectedChi(null);
  };

  const triggerFileDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.download = filename;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPng = async () => {
    const node = sheetRef.current;
    if (!node || exporting) return;
    setExporting(true);
    let wrapper: HTMLDivElement | null = null;
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const clone = node.cloneNode(true) as HTMLDivElement;
      clone.classList.add('tv-export-snapshot');
      clone.style.width = '920px';
      clone.style.maxWidth = '920px';
      clone.style.margin = '0';
      clone.querySelectorAll('.is-selected, .is-tamhop, .is-xungchieu').forEach((el) => {
        el.classList.remove('is-selected', 'is-tamhop', 'is-xungchieu');
      });

      wrapper = document.createElement('div');
      wrapper.style.position = 'absolute';
      wrapper.style.left = '0';
      wrapper.style.top = '0';
      wrapper.style.width = '948px';
      wrapper.style.padding = '14px';
      wrapper.style.background = '#ffffff';
      wrapper.style.zIndex = '-1';
      wrapper.style.pointerEvents = 'none';
      wrapper.appendChild(clone);
      document.body.appendChild(wrapper);

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const captureW = wrapper.offsetWidth;
      const captureH = wrapper.scrollHeight;

      const canvas = await html2canvas(wrapper, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        width: captureW,
        height: captureH,
        windowWidth: 1200,
        windowHeight: captureH + 100,
      });

      const safeName = chart.input.name
        .replace(/[đĐ]/g, 'd')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
      const filename = `la-so-tu-vi-${safeName || 'duong-so'}-${chart.viewYear}.png`;
      const dataUrl = canvas.toDataURL('image/png');

      setExportedPng({ url: dataUrl, filename });
    } catch {
    } finally {
      if (wrapper && wrapper.parentNode) {
        wrapper.parentNode.removeChild(wrapper);
      }
      setExporting(false);
    }
  };

  const handleCopySummary = async () => {
    const text = [
      `LÁ SỐ TỬ VI — ${chart.input.name.toUpperCase()}`,
      `Dương lịch: ${chart.input.day}/${chart.input.month}/${chart.input.year} | Âm lịch: ${chart.lunar.day}/${chart.lunar.month}/${chart.lunar.year}`,
      `${chart.amDuong} · ${chart.banMenh.name} · ${chart.cuc.name} · ${chart.batTrach.cungPhi} Mệnh`,
      `Năm xem: ${chart.viewYear} (${chart.viewYearCanChi.label}) - ${chart.viewAge} tuổi`,
      `Cách cục: ${chart.cachCuc.map((c) => c.name).join(', ')}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
    }
  };

  const aiPayload = useMemo(
    () => ({
      duongSo: chart.input.name,
      amDuong: chart.amDuong,
      duongLich: `${chart.input.day}/${chart.input.month}/${chart.input.year}`,
      amLich: `${chart.lunar.day}/${chart.lunar.month}/${chart.lunar.year}`,
      namXem: `${chart.viewYear} (${chart.viewYearCanChi.label}, ${chart.viewAge} tuổi)`,
      banMenh: chart.banMenh.name,
      cuc: chart.cuc.name,
      cungPhi: chart.batTrach.cungPhi,
      cachCuc: chart.cachCuc.map((c) => c.name),
      cungDangChon: `${activePalace.palaceName} (${activePalace.can} ${activePalace.chi})`,
      phiHoaCungDangChon: activePhiHoa.map(
        (l) =>
          `Phi ${l.hoaType} (${l.starName}) → ${l.toPalaceName}${
            l.selfType !== 'none'
              ? ` [${l.selfType === 'lyTam' ? 'Tự Hóa Ly Tâm' : 'Tự Hóa Hướng Tâm'}]`
              : ''
          }`
      ),
      cacCung: chart.palaces.map((p) => ({
        cung: p.palaceName,
        canChi: `${p.can} ${p.chi}`,
        daiVan: p.daiVan,
        chinhTinh: p.stars
          .filter((s) => s.category === 'chinh')
          .map((s) => `${s.name}(${s.brightness}${s.tuHoa ? `,H.${s.tuHoa}` : ''})`),
        catSat: p.stars.filter((s) => s.category === 'cat' || s.category === 'sat').map((s) => s.name),
        luuTinh: p.luuStars,
        tuanTriet: [p.hasTuan ? 'Tuần' : '', p.hasTriet ? 'Triệt' : ''].filter(Boolean),
      })),
    }),
    [chart, activePalace, activePhiHoa]
  );

  const thanPalaceName = chart.palaces[chart.thanChiIndex].palaceName;
  const thanLineText =
    chart.menhChiIndex === chart.thanChiIndex ? 'Thân Mệnh đồng cung' : `Thân cư ${thanPalaceName}`;

  const goodLeft = chart.batTrach.goodDirections.slice(0, 2);
  const goodRight = chart.batTrach.goodDirections.slice(2, 4);
  const badLeft = chart.batTrach.badDirections.slice(0, 2);
  const badRight = chart.batTrach.badDirections.slice(2, 4);

  const formatPalaceHeader = (p: Palace) => {
    const base = p.palaceName.toUpperCase();
    if (p.isMenh && p.isThan) return 'MỆNH/THÂN';
    if (p.isThan) {
      const compact =
        p.palaceName === 'Quan Lộc'
          ? 'QUAN'
          : p.palaceName === 'Tài Bạch'
            ? 'TÀI'
            : p.palaceName === 'Phúc Đức'
              ? 'PHÚC'
              : p.palaceName === 'Thiên Di'
                ? 'DI'
                : base;
      return `${compact}/THÂN`;
    }
    return base;
  };

  const rayOrigin = CENTER_ANCHOR[activeChi];
  const rayTargets = [
    CENTER_ANCHOR[related.tamHop[0]],
    CENTER_ANCHOR[related.tamHop[1]],
    CENTER_ANCHOR[related.xungChieu],
  ];

  const hourDisplay = HOUR_LABELS[chart.input.hourIndex]
    .replace(/.*\(([^–]+)–.*/, '$1')
    .replace(':', ' giờ ');

  return (
    <section aria-label="Tử Vi Đẩu Số">
      <div className="panel-card tv-form-card">
        <div className="section-header">
          <h2>Tử Vi Đẩu Số</h2>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              id="tuvi-phihoa-toggle"
              type="button"
              className={`btn btn-sm ${showPhiHoa ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowPhiHoa((v) => !v)}
            >
              <GitBranch size={14} />
              {showPhiHoa ? 'Phi Tinh: Bật' : 'Phi Tinh: Tắt'}
            </button>
          </div>
        </div>

        <form className="input-form-grid tv-form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="tuvi-name">Họ và tên</label>
            <input
              id="tuvi-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nhập họ tên..."
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-day">Ngày</label>
            <input
              id="tuvi-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={form.day}
              onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-month">Tháng</label>
            <input
              id="tuvi-month"
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              value={form.month}
              onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="tuvi-year">Năm sinh</label>
            <input
              id="tuvi-year"
              type="number"
              inputMode="numeric"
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

          <div className="field">
            <label htmlFor="tuvi-view-year">Năm xem</label>
            <input
              id="tuvi-view-year"
              type="number"
              inputMode="numeric"
              min={1900}
              max={2100}
              value={form.viewYear}
              onChange={(e) => setForm({ ...form, viewYear: Number(e.target.value) })}
            />
          </div>

          <button id="tuvi-submit-btn" type="submit" className="btn btn-primary">
            <Sparkles size={15} />
            Lập lá số
          </button>
        </form>
      </div>

      <div ref={sheetRef} className="tv-chart-sheet">
        <div className="tv-board-frame" role="grid" aria-label="Thiên Bàn 12 Cung">
          <div className="tv-center">
            <svg
              className="tv-center-rays"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {rayTargets.map(([tx, ty], i) => (
                <line
                  key={i}
                  x1={rayOrigin[0]}
                  y1={rayOrigin[1]}
                  x2={tx}
                  y2={ty}
                  stroke="rgba(30, 27, 24, 0.14)"
                  strokeWidth="0.45"
                />
              ))}
            </svg>

            <div className="tv-center-inner">
              {hasContact && (
                <div className="tv-contact-box">
                  {contactSettings.name.trim() && (
                    <div className="tv-contact-title">
                      <User size={11} />
                      LIÊN HỆ TƯ VẤN - {contactSettings.name.trim().toUpperCase()}
                    </div>
                  )}
                  <div className="tv-contact-meta">
                    {contactSettings.phone.trim() && (
                      <span>
                        <Phone size={10} />
                        <strong>{contactSettings.phone.trim()}</strong>
                      </span>
                    )}
                    {contactSettings.email.trim() && (
                      <span>
                        <Mail size={10} />
                        <span>{contactSettings.email.trim()}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="tv-person-head">
                <div className="tv-person-name">{chart.input.name.toUpperCase()}</div>
                <div className="tv-person-sub">
                  {chart.amDuong} · {chart.banMenh.name} · {chart.batTrach.cungPhi} Mệnh
                </div>
              </div>

              <div className="tv-info-rows">
                <div className="tv-info-row">
                  <span className="tv-info-lbl">Dương lịch</span>
                  <span className="tv-info-val">
                    <strong>
                      {hourDisplay} · {chart.input.day}/{chart.input.month}/{chart.input.year} · GMT+7
                    </strong>
                  </span>
                </div>
                <div className="tv-info-row">
                  <span className="tv-info-lbl">Âm lịch</span>
                  <span className="tv-info-val">
                    <strong>
                      {chart.lunar.day}/{chart.lunar.month}/{chart.lunar.year}
                      {chart.lunar.leap ? ' (Nhuận)' : ''}
                    </strong>
                  </span>
                </div>
                <div className="tv-info-row">
                  <span className="tv-info-lbl">Năm xem</span>
                  <span className="tv-info-val">
                    <strong>
                      {chart.viewYear} ({chart.viewYearCanChi.label}) · {chart.viewAge} tuổi
                    </strong>
                  </span>
                </div>
              </div>

              <div className="tv-mini-bazi">
                <div className="tv-mini-title">TỨ TRỤ (THEO LỊCH TIẾT KHÍ)</div>
                <div className="tv-mini-bazi-grid">
                  {chart.baziPillars.map((bp) => (
                    <div key={bp.label} className="tv-mini-pillar">
                      <span className="tv-mini-plbl">{bp.label}</span>
                      <strong className="tv-mini-pcc">{bp.canChi.label}</strong>
                      <span className="tv-mini-pna">{bp.canChi.napAm.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tv-cuc-strip">
                <span className="tv-info-lbl">Cục</span>
                <strong>{chart.cuc.name}</strong>
              </div>
              <div className="tv-summary-tags">
                <span>{chart.menhCucShort}</span>
                <span>·</span>
                <span>{chart.amDuongShort}</span>
                <span>·</span>
                <span>{chart.daiVanDirShort}</span>
              </div>
              <div className="tv-than-line">{thanLineText}</div>

              <div className="tv-battrach-box">
                <div className="tv-mini-title">
                  PHONG THỦY · BÁT TRẠCH (MỆNH {chart.batTrach.cungPhi.toUpperCase()})
                </div>
                <div className="tv-bt-grid">
                  <div className="tv-bt-col">
                    {goodLeft.map((d) => (
                      <div key={d.direction} className="tv-bt-row">
                        <span>{d.direction}</span>
                        <strong className="tv-bt-good">{d.star}</strong>
                      </div>
                    ))}
                    {badLeft.map((d) => (
                      <div key={d.direction} className="tv-bt-row">
                        <span>{d.direction}</span>
                        <strong className="tv-bt-bad">{d.star}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="tv-bt-col">
                    {goodRight.map((d) => (
                      <div key={d.direction} className="tv-bt-row">
                        <span>{d.direction}</span>
                        <strong className="tv-bt-good">{d.star}</strong>
                      </div>
                    ))}
                    {badRight.map((d) => (
                      <div key={d.direction} className="tv-bt-row">
                        <span>{d.direction}</span>
                        <strong className="tv-bt-bad">{d.star}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="tv-han-row">
                  <span>
                    Kim Lâu{' '}
                    <strong className={chart.batTrach.kimLauOk ? 'tv-ok' : 'tv-warn'}>
                      {chart.batTrach.kimLauOk ? '✓' : '✗'}
                    </strong>
                  </span>
                  <span>
                    Hoang Ốc{' '}
                    <strong className={chart.batTrach.hoangOcOk ? 'tv-ok' : 'tv-warn'}>
                      {chart.batTrach.hoangOcOk ? '✓' : '✗'}
                    </strong>
                  </span>
                  <span>
                    Tam Tai{' '}
                    <strong className={chart.batTrach.tamTaiOk ? 'tv-ok' : 'tv-warn'}>
                      {chart.batTrach.tamTaiOk ? '✓' : '✗'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {BOARD_ORDER.map((chiIndex) => {
            const p = chart.palaces[chiIndex];
            const isSelected = activeChi === chiIndex;
            const isTamHop = related.tamHop.includes(chiIndex);
            const isXungChieu = related.xungChieu === chiIndex;
            const incomingPhi = phiHoaByTargetChi.get(chiIndex) ?? [];
            const cellMarkers = boundaryByChi.get(chiIndex) ?? [];
            const hasTopPill = cellMarkers.some((m) => m.edgeClass === 'tv-edge-tc');

            const majors = p.stars.filter((s) => s.category === 'chinh');
            const leftStars = p.stars.filter(
              (s) =>
                s.category !== 'chinh' &&
                s.category !== 'trangSinh' &&
                s.category !== 'thaiTue' &&
                s.category !== 'bacSi' &&
                s.column === 'left'
            );
            const rightStars = p.stars.filter(
              (s) =>
                s.category !== 'chinh' &&
                s.category !== 'trangSinh' &&
                s.category !== 'thaiTue' &&
                s.category !== 'bacSi' &&
                s.column === 'right'
            );

            const watermark = p.isActiveDaiVan
              ? String(p.daiVan)
              : p.isLuuNien
                ? String(chart.viewAge)
                : p.isMenh && p.isThan
                  ? '命/身'
                  : p.isMenh
                    ? '命'
                    : p.isThan
                      ? '身'
                      : null;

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
                className={`tv-cell tv-chi-${chiIndex} ${hasTopPill ? 'has-top-pill' : ''} ${
                  p.isActiveDaiVan ? 'is-active-dv' : ''
                } ${p.isLuuNien && !p.isActiveDaiVan ? 'is-ln-tint' : ''} ${
                  isSelected ? 'is-selected' : ''
                } ${isTamHop ? 'is-tamhop' : ''} ${isXungChieu ? 'is-xungchieu' : ''}`}
              >
                {cellMarkers.map((m) => (
                  <span key={m.label} className={`tv-boundary-pill ${m.edgeClass}`}>
                    {m.label}
                  </span>
                ))}

                {watermark && (
                  <span className="tv-watermark" aria-hidden="true">
                    {watermark}
                  </span>
                )}

                <div className="tv-cell-body">
                  <div className="tv-cell-head">
                    <span className={`tv-pname ${p.isMenh ? 'is-menh' : ''}`}>{formatPalaceHeader(p)}</span>
                    <span
                      className={`tv-age-tag ${p.isLuuNien ? 'is-ln-age' : ''} ${
                        p.isTieuHan ? 'is-th-age' : ''
                      }`}
                    >
                      {p.tieuHanAge}t
                    </span>
                  </div>

                  {incomingPhi.length > 0 && (
                    <div className="tv-phi-row no-export">
                      {incomingPhi.map((lbl) => (
                        <span key={lbl} className={`phi-chip ${lbl.includes('Kỵ') ? 'is-ky' : 'is-cat'}`}>
                          {lbl}
                        </span>
                      ))}
                    </div>
                  )}

                  {majors.length > 0 && (
                    <div className="tv-majors">
                      {majors.map((s) => (
                        <div key={s.name} className="tv-major-item" style={{ color: CHART_EL_COLOR[s.element] }}>
                          <span>{s.name.toUpperCase()}</span>
                          {s.brightness && <sup className="tv-bright-sup">{s.brightness}</sup>}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="tv-aux-cols">
                    <div className="tv-aux-left">
                      {leftStars.map((s) => (
                        <div key={s.name} className="tv-aux-star" style={{ color: CHART_EL_COLOR[s.element] }}>
                          {s.name}
                          {s.brightness && <sup className="tv-aux-sup">{s.brightness}</sup>}
                        </div>
                      ))}
                      {p.luuStars.length > 0 && (
                        <div className="tv-luu-list">
                          {p.luuStars.map((ls) => (
                            <div key={ls} className="tv-luu-item">
                              {ls}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="tv-aux-right">
                      {rightStars.map((s) => (
                        <div key={s.name} className="tv-aux-star" style={{ color: CHART_EL_COLOR[s.element] }}>
                          {s.name}
                          {s.brightness && <sup className="tv-aux-sup">{s.brightness}</sup>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="tv-cell-bottom">
                  <div className="tv-foot-row1">
                    <span className="tv-bs">{p.bacSiName}</span>
                    <span className="tv-ts">{p.trangSinhShort}</span>
                    <span className="tv-tt">{p.thaiTueName}</span>
                  </div>
                  <div className="tv-foot-row2">
                    <span className="tv-canchi">{p.can} {p.chi}</span>
                    <span className={`tv-dv ${p.isActiveDaiVan ? 'is-active' : ''}`}>ĐV-{p.daiVan}</span>
                    <span className="tv-ln">{p.luuNguyetLabel}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="tv-sheet-legend">
          <div className="tv-legend-group">
            <span><i className="tv-line-swatch" style={{ background: '#e59a16' }} /> Đại vận</span>
            <span><i className="tv-line-swatch" style={{ background: '#15803d' }} /> Lưu niên</span>
            <span><i className="tv-line-swatch" style={{ background: '#7c3aed' }} /> Tiểu hạn</span>
          </div>
          <div className="tv-legend-group">
            <span><i className="tv-dot-swatch" style={{ background: CHART_EL_COLOR.moc }} /> Mộc</span>
            <span><i className="tv-dot-swatch" style={{ background: CHART_EL_COLOR.hoa }} /> Hỏa</span>
            <span><i className="tv-dot-swatch" style={{ background: CHART_EL_COLOR.kim }} /> Kim</span>
            <span><i className="tv-dot-swatch" style={{ background: CHART_EL_COLOR.tho }} /> Thổ</span>
            <span><i className="tv-dot-swatch" style={{ background: CHART_EL_COLOR.thuy }} /> Thủy</span>
          </div>
          <div className="tv-legend-group">
            <span>M=Miếu · V=Vượng · Đ=Đắc · B=Bình · H=Hãm</span>
          </div>
        </div>
      </div>

      <div className="tv-action-bar">
        <button
          id="tuvi-download-png-btn"
          type="button"
          className="btn btn-primary btn-sm"
          disabled={exporting}
          onClick={handleDownloadPng}
        >
          {exporting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
          {exporting ? 'Đang xuất ảnh...' : 'Tải ảnh lá số'}
        </button>
        <button
          id="tuvi-copy-summary-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleCopySummary}
        >
          {copiedSummary ? <Check size={15} /> : <Copy size={15} />}
          {copiedSummary ? 'Đã sao chép' : 'Sao chép tóm tắt'}
        </button>
        <button
          id="tuvi-print-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => window.print()}
        >
          <Printer size={15} />
          In lá số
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

      <div className="panel-card" style={{ marginTop: '1.1rem' }}>
        <div className="section-header">
          <h2>
            <Compass size={17} style={{ color: 'var(--accent-vermilion)' }} />
            Cung {activePalace.palaceName} ({activePalace.can} {activePalace.chi} · ĐV {activePalace.daiVan}–
            {activePalace.daiVan + 9} tuổi)
          </h2>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {activePalace.isMenh && <span className="tag tag-vermilion">Mệnh</span>}
            {activePalace.isThan && <span className="tag tag-ochre">Thân</span>}
            {activePalace.isActiveDaiVan && <span className="tag tag-tho">Đại Vận hiện tại</span>}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
          {getPalaceCommentary(activePalace, chart.palaces)}
        </p>

        <div style={{ marginTop: '0.95rem', paddingTop: '0.8rem', borderTop: '1px dashed var(--border-hairline)' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: '0.5rem' }}>
            PHI TINH TỨ HÓA TỪ CAN CUNG {activePalace.palaceName.toUpperCase()} ({activePalace.can}):
          </div>
          <div className="phihoa-grid">
            {activePhiHoa.map((link) => (
              <div key={link.hoaType} className="phihoa-pill">
                <strong style={{ color: link.hoaType === 'Kỵ' ? 'var(--accent-vermilion)' : 'var(--el-moc)' }}>
                  Phi {link.hoaType}
                </strong>{' '}
                ({link.starName}) → <strong>{link.toPalaceName}</strong> ({link.toChi})
                {link.selfType === 'lyTam' && (
                  <span className="tag tag-vermilion" style={{ marginLeft: 6 }}>
                    Tự Hóa Ly Tâm
                  </span>
                )}
                {link.selfType === 'huongTam' && (
                  <span className="tag tag-ochre" style={{ marginLeft: 6 }}>
                    Tự Hóa Hướng Tâm
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="section-header">
          <h2>Cách Cục &amp; Tổng Quan</h2>
          <span className="section-meta">{chart.overview.amDuongNote}</span>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          {chart.cachCuc.map((cc) => (
            <span
              key={cc.name}
              className={`tag ${
                cc.tendency === 'Cát' ? 'tag-moc' : cc.tendency === 'Thử thách' ? 'tag-vermilion' : 'tag-ochre'
              }`}
              title={cc.description}
            >
              {cc.name}
            </span>
          ))}
        </div>

        <div className="analysis-grid">
          <div className="analysis-block">
            <h3>Mệnh – Cục</h3>
            <p>{chart.overview.menhCucRelation}</p>
          </div>
          <div className="analysis-block">
            <h3>Cung Mệnh</h3>
            <p>{chart.overview.menhSummary}</p>
          </div>
          <div className="analysis-block">
            <h3>Cung Thân</h3>
            <p>{chart.overview.thanSummary}</p>
          </div>
          <div className="analysis-block">
            <h3>Tài · Quan · Phu Thê</h3>
            <p>
              {chart.overview.taiQuanSummary}
              {'\n'}
              {chart.overview.phuTheSummary}
            </p>
          </div>
        </div>
      </div>

      <AiAnalysisBox
        mode="tuvi"
        title="Luận Giải Sâu Tử Vi"
        placeholder="Nhập câu hỏi hoặc cung cần đào sâu..."
        chartData={aiPayload}
        aiSettings={aiSettings}
        onOpenSettings={onOpenSettings}
      />

      {exportedPng && (
        <div className="modal-backdrop" onClick={() => setExportedPng(null)}>
          <div
            className="modal-panel tv-png-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Ảnh lá số PNG"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <h3>Ảnh Lá Số PNG</h3>
              <button
                id="close-png-preview-btn"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setExportedPng(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="tv-png-preview-wrap">
              <img id="exported-chart-img" src={exportedPng.url} alt="Ảnh lá số Tử Vi" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                Trên điện thoại: có thể nhấn giữ vào ảnh để Lưu vào Thư viện ảnh.
              </span>
              <button
                id="confirm-download-png-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => triggerFileDownload(exportedPng.url, exportedPng.filename)}
              >
                <Download size={14} />
                Tải file PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
