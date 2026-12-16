import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Flame, Scale } from 'lucide-react';
import { ELEMENTS } from '../engines/lunar';
import { type BaziInput, calculateBazi } from '../engines/bazi';
import type { Gender } from '../engines/tuvi';
import type { AiSettings } from '../services/gemini';
import { AiAnalysisBox } from './AiAnalysisBox';

interface BaziPanelProps {
  input: BaziInput;
  onChangeInput: (next: BaziInput) => void;
  onSaveHistory: (label: string, payload: BaziInput) => void;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

export const BaziPanel: React.FC<BaziPanelProps> = ({
  input,
  onChangeInput,
  onSaveHistory,
  aiSettings,
  onOpenSettings,
}) => {
  const [form, setForm] = useState<BaziInput>(input);

  React.useEffect(() => {
    setForm(input);
  }, [input]);

  const chart = useMemo(() => calculateBazi(input), [input]);
  const currentAge = Math.max(1, new Date().getFullYear() - input.year);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: BaziInput = {
      ...form,
      name: form.name.trim() || 'Đương số',
      day: Math.min(31, Math.max(1, Number(form.day) || 1)),
      month: Math.min(12, Math.max(1, Number(form.month) || 1)),
      year: Math.min(2100, Math.max(1900, Number(form.year) || 1995)),
      hour: Math.min(23, Math.max(0, Number(form.hour) || 0)),
      minute: Math.min(59, Math.max(0, Number(form.minute) || 0)),
    };
    setForm(next);
    onChangeInput(next);
  };

  const aiPayload = useMemo(
    () => ({
      duongSo: chart.input.name,
      tietKhi: chart.solarTerm,
      tuTru: chart.pillars.map((p) => ({
        tru: p.title,
        canChi: p.canChi.label,
        thapThan: p.canTenGod,
        tangCan: p.hiddenStems.map((h) => `${h.can}(${h.tenGod})`),
        napAm: p.canChi.napAm.name,
        truongSinh: p.truongSinh,
      })),
      nhatChu: `${chart.dayMaster.archetypeTitle} — ${chart.strength.level} (${chart.strength.supportRatio}%)`,
      dieuHau: chart.dieuHau,
      cachCuc: chart.structure,
      khongVong: chart.khongVong,
      thanSat: chart.thanSat.map((t) => `${t.name} tại ${t.pillars.join(', ')}`),
      nguHanh: chart.elementStats.map((e) => `${e.name}: ${e.percent}% (${e.status})`),
      hinhXungHopHai: chart.natalRelations.map((r) => `${r.type}: ${r.label}`),
      dungThan: chart.dungThan.dung.map((e) => ELEMENTS[e].name),
      kyThan: chart.dungThan.ky.map((e) => ELEMENTS[e].name),
      daiVan: chart.daiVan.map((d) => `${d.startAge}-${d.endAge}t: ${d.canChi.label} (${d.canTenGod})`),
    }),
    [chart]
  );

  return (
    <section aria-label="Bát Tự Tứ Trụ">
      <div className="panel-card">
        <div className="section-header">
          <h2>Bát Tự (Tứ Trụ)</h2>
          <button
            id="bazi-save-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              onSaveHistory(
                `${chart.input.name} · ${chart.dayMaster.can} ${ELEMENTS[chart.dayMaster.element].name}`,
                chart.input
              )
            }
          >
            <BookmarkPlus size={15} />
            Lưu Bát Tự
          </button>
        </div>

        <form className="input-form-grid bazi-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="bazi-name">Họ và tên</label>
            <input
              id="bazi-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nhập họ tên..."
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-day">Ngày (DL)</label>
            <input
              id="bazi-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={form.day}
              onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-month">Tháng (DL)</label>
            <input
              id="bazi-month"
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              value={form.month}
              onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-year">Năm (DL)</label>
            <input
              id="bazi-year"
              type="number"
              inputMode="numeric"
              min={1900}
              max={2100}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-hour">Giờ (0–23)</label>
            <input
              id="bazi-hour"
              type="number"
              inputMode="numeric"
              min={0}
              max={23}
              value={form.hour}
              onChange={(e) => setForm({ ...form, hour: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-minute">Phút</label>
            <input
              id="bazi-minute"
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              value={form.minute}
              onChange={(e) => setForm({ ...form, minute: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label htmlFor="bazi-gender">Giới tính</label>
            <select
              id="bazi-gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
            >
              <option value="nam">Nam</option>
              <option value="nu">Nữ</option>
            </select>
          </div>

          <button id="bazi-submit-btn" type="submit" className="btn btn-primary">
            <Flame size={15} />
            Lập Tứ Trụ
          </button>
        </form>
      </div>

      <div className="pillars-grid">
        {chart.pillars.map((p, idx) => {
          const isDay = idx === 2;
          const canEl = ELEMENTS[p.canChi.canElement];
          const chiEl = ELEMENTS[p.canChi.chiElement];
          return (
            <div key={p.title} className={`pillar-card ${isDay ? 'is-day' : ''}`}>
              <div className="pillar-header">
                <strong>{p.title}</strong>
                <span className={`tag ${isDay ? 'tag-vermilion' : ''}`}>{p.canTenGod}</span>
              </div>

              <div className="pillar-glyph-row">
                <span className="glyph-han" style={{ color: canEl.color }}>
                  {p.canChi.canHan}
                </span>
                <span className="glyph-vi" style={{ color: canEl.color }}>
                  {p.canChi.can} ({canEl.name})
                </span>
              </div>

              <div className="pillar-glyph-row" style={{ borderTop: '1px dotted var(--border-hairline)' }}>
                <span className="glyph-han" style={{ color: chiEl.color }}>
                  {p.canChi.chiHan}
                </span>
                <span className="glyph-vi" style={{ color: chiEl.color }}>
                  {p.canChi.chi} ({chiEl.name})
                </span>
              </div>

              <div className="hidden-stems-box">
                <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', marginBottom: 4, textTransform: 'uppercase' }}>
                  Tàng Can
                </div>
                {p.hiddenStems.map((hs) => (
                  <div key={hs.canIndex} className="hidden-stem-row">
                    <span style={{ color: ELEMENTS[hs.element].color, fontWeight: 600 }}>
                      {hs.can} ({hs.canHan})
                    </span>
                    <span style={{ color: 'var(--ink-secondary)' }}>{hs.tenGod}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-hairline)',
                  paddingTop: '0.45rem',
                  fontSize: '0.73rem',
                  color: 'var(--ink-secondary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{p.canChi.napAm.name}</span>
                <span>{p.truongSinh}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel-card" style={{ marginTop: '1.15rem' }}>
        <div className="section-header">
          <h2>
            <Scale size={17} style={{ color: 'var(--accent-vermilion)' }} />
            Nhật Chủ, Xung–Hợp &amp; Ngũ Hành
          </h2>
          <span className="section-meta">
            Tiết khí: <strong>{chart.solarTerm}</strong> · Nhật Chủ:{' '}
            <strong style={{ color: ELEMENTS[chart.dayMaster.element].color }}>
              {chart.dayMaster.can} ({chart.dayMaster.yinYang} {ELEMENTS[chart.dayMaster.element].name})
            </strong>
          </span>
        </div>

        <div className="analysis-grid">
          <div className="analysis-block">
            <h3>Tỷ Lệ Ngũ Hành</h3>
            <div className="elements-bar-list" style={{ marginTop: '0.75rem' }}>
              {chart.elementStats.map((el) => (
                <div key={el.key} className="element-bar-row">
                  <strong style={{ color: el.color }}>
                    {el.name} ({el.hanzi})
                  </strong>
                  <div className="element-track">
                    <div
                      className="element-fill"
                      style={{ width: `${Math.max(4, el.percent)}%`, background: el.color }}
                    />
                  </div>
                  <span style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                    {el.percent}% · {el.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="analysis-block">
            <h3>
              {chart.dayMaster.archetypeTitle} · <span className="tag tag-vermilion">{chart.strength.level}</span>
            </h3>
            <p>{chart.dayMaster.archetypeDesc}</p>
            <p style={{ marginTop: '0.6rem', color: 'var(--ink-secondary)' }}>{chart.strength.explanation}</p>
          </div>
        </div>

        <div className="analysis-grid" style={{ marginTop: '0.95rem' }}>
          <div className="analysis-block">
            <h3>
              Điều Hầu &amp; Cách Cục · <span className="tag tag-ochre">{chart.structure.type}</span>
            </h3>
            <p>
              <strong>Mùa sinh:</strong> {chart.dieuHau.season} ({chart.dieuHau.climate}). {chart.dieuHau.note}
              {'\n'}
              <strong>Cách cục:</strong> {chart.structure.name} — {chart.structure.note}
            </p>
          </div>

          <div className="analysis-block">
            <h3>
              Thần Sát &amp; Không Vong ({chart.khongVong.join(' – ')})
            </h3>
            {chart.thanSat.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>Không kích hoạt Thần Sát đặc biệt nổi bật trong 4 trụ gốc.</p>
            ) : (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                {chart.thanSat.map((ts) => (
                  <span key={ts.name} className="tag tag-thuy" title={ts.meaning}>
                    {ts.name}: {ts.pillars.join(', ')}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="analysis-block" style={{ marginTop: '0.95rem' }}>
          <h3>Hình – Xung – Hợp – Hại – Phá Trong Bản Mệnh</h3>
          {chart.natalRelations.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>Tứ Trụ bản mệnh thuần hòa, không có Xung/Hình/Hại nổi bật.</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
              {chart.natalRelations.map((r, i) => (
                <span key={i} className={`tag ${r.tendency === 'Hợp' ? 'tag-moc' : 'tag-vermilion'}`} title={r.detail}>
                  {r.type}: {r.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="analysis-grid" style={{ marginTop: '0.95rem' }}>
          <div className="analysis-block">
            <h3>Dụng Thần &amp; Hỷ Thần</h3>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
              {chart.dungThan.dung.map((el) => (
                <span key={el} className={`tag tag-${el}`}>
                  Dụng / Hỷ: {ELEMENTS[el].name} ({ELEMENTS[el].hanzi})
                </span>
              ))}
              {chart.dungThan.ky.map((el) => (
                <span key={el} className="tag">
                  Kỵ: {ELEMENTS[el].name}
                </span>
              ))}
            </div>
            <p>
              <strong>Màu sắc:</strong> {chart.dungThan.colors}
              {'\n'}
              <strong>Phương hướng:</strong> {chart.dungThan.directions}
            </p>
          </div>

          <div className="analysis-block">
            <h3>Lĩnh Vực Phù Hợp</h3>
            <p>{chart.dungThan.careers}</p>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="section-header">
          <h2>Chu Kỳ 8 Đại Vận</h2>
          <span className="section-meta">
            {chart.daiVanDirection} · Khởi vận: <strong>{chart.startAgeExact}</strong>
          </span>
        </div>

        <div className="daivan-strip">
          {chart.daiVan.map((dv) => {
            const isCurrent = currentAge >= dv.startAge && currentAge <= dv.endAge;
            return (
              <div key={dv.index} className={`daivan-item ${isCurrent ? 'is-current' : ''}`}>
                <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                  {dv.startAge}–{dv.endAge} tuổi
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    margin: '0.2rem 0',
                    color: ELEMENTS[dv.canChi.canElement].color,
                  }}
                >
                  {dv.canChi.canHan}
                  {dv.canChi.chiHan}
                </div>
                <div style={{ fontWeight: 600 }}>{dv.canChi.label}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', marginTop: 2 }}>{dv.canTenGod}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                  {dv.startYear}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AiAnalysisBox
        mode="bazi"
        title="Luận Giải Sâu Bát Tự"
        placeholder="Nhập câu hỏi về Điều Hầu, Cách Cục hoặc Đại Vận..."
        chartData={aiPayload}
        aiSettings={aiSettings}
        onOpenSettings={onOpenSettings}
      />
    </section>
  );
};
