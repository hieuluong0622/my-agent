import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Compass, Flame, Layers } from 'lucide-react';
import { ELEMENTS } from '../engines/lunar';
import { type TuViInput, calculateTuVi, calculateTuViTiming } from '../engines/tuvi';
import { type BaziInput, calculateBazi, calculateBaziTiming } from '../engines/bazi';
import type { AiSettings } from '../services/gemini';
import { AiAnalysisBox } from './AiAnalysisBox';

interface TimingPanelProps {
  tuviInput: TuViInput;
  baziInput: BaziInput;
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): { day: number; month: number; year: number; dateObj: Date } {
  const [y, m, d] = iso.split('-').map(Number);
  const safeY = y || new Date().getFullYear();
  const safeM = m || 1;
  const safeD = d || 1;
  return { day: safeD, month: safeM, year: safeY, dateObj: new Date(safeY, safeM - 1, safeD) };
}

export const TimingPanel: React.FC<TimingPanelProps> = ({
  tuviInput,
  baziInput,
  aiSettings,
  onOpenSettings,
}) => {
  const [targetIso, setTargetIso] = useState<string>(() => toIsoDate(new Date()));

  const parsed = useMemo(() => parseIsoDate(targetIso), [targetIso]);

  const tuviChart = useMemo(
    () => calculateTuVi({ ...tuviInput, viewYear: parsed.year }),
    [tuviInput, parsed.year]
  );
  const baziChart = useMemo(() => calculateBazi(baziInput), [baziInput]);

  const tuviTiming = useMemo(
    () => calculateTuViTiming(tuviChart, parsed.day, parsed.month, parsed.year),
    [tuviChart, parsed]
  );

  const baziTiming = useMemo(
    () => calculateBaziTiming(baziChart, parsed.day, parsed.month, parsed.year),
    [baziChart, parsed]
  );

  const sevenDayScan = useMemo(() => {
    return [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
      const dt = new Date(parsed.dateObj);
      dt.setDate(dt.getDate() + offset);
      const iso = toIsoDate(dt);
      const tv = calculateTuViTiming(tuviChart, dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
      const bz = calculateBaziTiming(baziChart, dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
      const combined = tv.score + bz.score;
      const badge: 'Thuận' | 'Cân bằng' | 'Cẩn trọng' =
        combined >= 2 ? 'Thuận' : combined <= -2 ? 'Cẩn trọng' : 'Cân bằng';
      return {
        iso,
        shortDate: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`,
        canChi: bz.luuNhat.canChi.label,
        badge,
        isSelected: offset === 0,
      };
    });
  }, [parsed, tuviChart, baziChart]);

  const shiftDays = (delta: number) => {
    const dt = new Date(parsed.dateObj);
    dt.setDate(dt.getDate() + delta);
    setTargetIso(toIsoDate(dt));
  };

  const consensus = useMemo(() => {
    if (tuviTiming.tone === 'Thuận lợi' && baziTiming.tone === 'Thuận lợi') {
      return {
        label: 'Đồng thuận cao — Thuận lợi',
        tagClass: 'tag-moc',
        desc: 'Cả Tử Vi (5 tầng) và Bát Tự (5 tầng) đều ghi nhận khí vận hỗ trợ tích cực. Phù hợp triển khai việc quan trọng, gặp gỡ đối tác hoặc ra quyết định.',
      };
    }
    if (tuviTiming.tone === 'Cẩn trọng' && baziTiming.tone === 'Cẩn trọng') {
      return {
        label: 'Đồng thuận cao — Cần cẩn trọng',
        tagClass: 'tag-vermilion',
        desc: 'Cả hai môn cùng phát tín hiệu áp lực hoặc biến động. Nên kiểm tra kỹ giấy tờ, tiết chế cảm xúc và chuẩn bị phương án dự phòng.',
      };
    }
    return {
      label: 'Tín hiệu đan xen — Cân bằng',
      tagClass: 'tag-ochre',
      desc: `Tử Vi nghiêng về "${tuviTiming.tone}" trong khi Bát Tự ở mức "${baziTiming.tone}". Cơ hội và thử thách đi kèm nhau — nên tận dụng điểm thuận và giữ chừng mực ở điểm xung.`,
    };
  }, [tuviTiming.tone, baziTiming.tone]);

  const aiPayload = useMemo(() => {
    const formatPhiHoa = (links: typeof tuviTiming.luuNhatPhiHoa) =>
      links.map(
        (l) =>
          `Hóa ${l.hoaType} (${l.starName}) → ${l.toPalaceName} (${l.toChi})${
            l.selfType === 'lyTam'
              ? ' [Tự Hóa Ly Tâm]'
              : l.selfType === 'huongTam'
                ? ' [Tự Hóa Hướng Tâm]'
                : ''
          }`
      );

    return {
      duongSo: {
        hoTen: tuviInput.name,
        gioiTinh: tuviInput.gender,
        ngaySinhDuongLich: `${tuviInput.day}/${tuviInput.month}/${tuviInput.year}`,
        ngaySinhAmLich: `${tuviChart.lunar.day}/${tuviChart.lunar.month}/${tuviChart.lunar.year}${tuviChart.lunar.leap ? ' (Nhuận)' : ''}`,
        tietKhiSinh: baziChart.solarTerm,
        amDuong: tuviChart.amDuong,
        banMenh: tuviChart.banMenh.name,
        cuc: tuviChart.cuc.name,
        cachCucNamPhai: tuviChart.cachCuc.map((c) => c.name),
        tuTruGoc: baziChart.pillars.map((p) => `${p.title}: ${p.canChi.label} (${p.canTenGod}${p.isKhongVong ? ', Không Vong' : ''})`),
        khongVongBanMenh: baziChart.khongVong,
        thanSatBanMenh: baziChart.thanSat.map((t) => `${t.name} tại ${t.pillars.join(', ')}`),
        dieuHau: baziChart.dieuHau,
        cachCucBatTu: baziChart.structure,
        hinhXungHopHaiBanMenh: baziChart.natalRelations.map((r) => `${r.type}: ${r.label}`),
        nhatChu: `${baziChart.dayMaster.can} (${baziChart.dayMaster.yinYang} ${ELEMENTS[baziChart.dayMaster.element].name}) — ${baziChart.strength.level} (${baziChart.strength.supportRatio}%)`,
        dungThan: baziChart.dungThan.dung.map((e) => ELEMENTS[e].name),
        kyThan: baziChart.dungThan.ky.map((e) => ELEMENTS[e].name),
      },
      ngayTraCuu: {
        duongLich: tuviTiming.targetDateStr,
        amLich: `${tuviTiming.targetLunar.day}/${tuviTiming.targetLunar.month}/${tuviTiming.targetLunar.year}${tuviTiming.targetLunar.leap ? ' (Nhuận)' : ''}`,
        tietKhi: baziTiming.solarTerm,
        canChiNgay: baziTiming.luuNhat.canChi.label,
        laQuaKhuHayTuongLai:
          parsed.dateObj.getTime() < new Date().setHours(0, 0, 0, 0)
            ? 'Ngày trong quá khứ'
            : parsed.dateObj.getTime() > new Date().setHours(23, 59, 59, 999)
              ? 'Ngày trong tương lai'
              : 'Hôm nay',
      },
      tuVi5Tang: {
        tuoiAm: tuviTiming.age,
        daiVan: {
          cung: `${tuviTiming.daiVanPalace.palaceName} (${tuviTiming.daiVanPalace.can} ${tuviTiming.daiVanPalace.chi})`,
          khoangTuoi: `${tuviTiming.daiVanPalace.daiVan}-${tuviTiming.daiVanPalace.daiVan + 9} tuổi`,
          phiTuHoa: formatPhiHoa(tuviTiming.daiVanPhiHoa),
        },
        luuNien: {
          namCanChi: tuviTiming.targetYearCanChi.label,
          cungChucChongTang: tuviTiming.luuNienLayeredRole,
          tamPhuongTuChinh: tuviTiming.luuNienTamPhuong,
          phiTuHoa: formatPhiHoa(tuviTiming.luuNienPhiHoa),
        },
        luuNguyet: {
          thangCanChi: tuviTiming.targetMonthCanChi.label,
          cungChucChongTang: tuviTiming.luuNguyetLayeredRole,
          phiTuHoa: formatPhiHoa(tuviTiming.luuNguyetPhiHoa),
        },
        luuNhat: {
          ngayCanChi: tuviTiming.targetDayCanChi.label,
          cungChucChongTang: tuviTiming.luuNhatLayeredRole,
          tamPhuongTuChinh: tuviTiming.luuNhatTamPhuong,
          phiTuHoa: formatPhiHoa(tuviTiming.luuNhatPhiHoa),
        },
        chongLocChongKy: tuviTiming.convergences,
        diemKichHoat: tuviTiming.activations,
        trangThaiSoBo: tuviTiming.tone,
      },
      batTu5Tang: {
        daiVan: baziTiming.daiVan ? `${baziTiming.daiVan.canChi.label} (${baziTiming.daiVan.canTenGod})` : 'Chưa nhập vận',
        luuNien: `${baziTiming.luuNien.canChi.label} (${baziTiming.luuNien.tenGod})`,
        luuNguyet: `${baziTiming.luuNguyet.canChi.label} (${baziTiming.luuNguyet.tenGod})`,
        luuNhat: `${baziTiming.luuNhat.canChi.label} (${baziTiming.luuNhat.tenGod})`,
        vaiTroNguHanhLuuNhat: { can: baziTiming.canRole, chi: baziTiming.chiRole },
        tuongTacLuuNien: baziTiming.luuNienInteractions.map((i) => `[${i.type}] ${i.label}`),
        tuongTacLuuNguyet: baziTiming.luuNguyetInteractions.map((i) => `[${i.type}] ${i.label}`),
        tuongTacLuuNhat: baziTiming.interactions.map((i) => `[${i.type}] ${i.label}`),
        thanSatLuuNhat: baziTiming.luuNhatThanSat,
        khongVongKichHoat: baziTiming.khongVongHits,
        trangThaiSoBo: baziTiming.tone,
      },
      doiChieuCheo: consensus.label,
    };
  }, [tuviInput, tuviChart, baziChart, tuviTiming, baziTiming, consensus.label, parsed.dateObj]);

  return (
    <section aria-label="Tra cứu ứng kỳ 5 tầng quá khứ và tương lai">
      <div className="panel-card">
        <div className="section-header">
          <h2>
            <Layers size={18} style={{ color: 'var(--accent-vermilion)' }} />
            Tra Cứu Ứng Kỳ 5 Tầng
          </h2>
          <span className="section-meta">
            Đương số: <strong>{tuviInput.name}</strong> ({tuviInput.day}/{tuviInput.month}/{tuviInput.year})
          </span>
        </div>

        <div className="timing-date-bar">
          <div className="field" style={{ maxWidth: 220 }}>
            <label htmlFor="timing-date-input">Chọn ngày Dương lịch</label>
            <input
              id="timing-date-input"
              type="date"
              value={targetIso}
              onChange={(e) => e.target.value && setTargetIso(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button id="timing-prev-day" type="button" className="btn btn-secondary btn-sm" onClick={() => shiftDays(-1)}>
              <ChevronLeft size={15} />
              Ngày trước
            </button>
            <button
              id="timing-today"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setTargetIso(toIsoDate(new Date()))}
            >
              <Calendar size={14} />
              Hôm nay
            </button>
            <button id="timing-next-day" type="button" className="btn btn-secondary btn-sm" onClick={() => shiftDays(1)}>
              Ngày sau
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div className="week-scan-strip" aria-label="Quét nhanh 7 ngày">
          {sevenDayScan.map((d) => (
            <button
              key={d.iso}
              type="button"
              className={`week-scan-card ${d.isSelected ? 'is-selected' : ''}`}
              onClick={() => setTargetIso(d.iso)}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600 }}>{d.shortDate}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)', margin: '2px 0' }}>{d.canChi}</div>
              <span
                className={`tag ${
                  d.badge === 'Thuận' ? 'tag-moc' : d.badge === 'Cẩn trọng' ? 'tag-vermilion' : 'tag-ochre'
                }`}
              >
                {d.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div className="section-header">
          <h2>
            Đối Chiếu Chéo Ngày {tuviTiming.targetDateStr} ({baziTiming.luuNhat.canChi.label})
          </h2>
          <span className={`tag ${consensus.tagClass}`}>{consensus.label}</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem' }}>
          Âm lịch: <strong>{tuviTiming.targetLunar.day}/{tuviTiming.targetLunar.month}/{tuviTiming.targetLunar.year}{tuviTiming.targetLunar.leap ? ' (Nhuận)' : ''}</strong> · Tiết
          khí: <strong>{baziTiming.solarTerm}</strong> · Tuổi âm: <strong>{tuviTiming.age} tuổi</strong>.
          <br />
          {consensus.desc}
        </p>
      </div>

      <div className="analysis-grid" style={{ marginTop: '1.15rem' }}>
        <div className="panel-card" style={{ marginTop: 0 }}>
          <div className="section-header">
            <h2>
              <Compass size={17} style={{ color: 'var(--accent-vermilion)' }} />
              Tử Vi 5 Tầng (Nam–Bắc Phái)
            </h2>
            <span
              className={`tag ${
                tuviTiming.tone === 'Thuận lợi'
                  ? 'tag-moc'
                  : tuviTiming.tone === 'Cẩn trọng'
                    ? 'tag-vermilion'
                    : 'tag-ochre'
              }`}
            >
              {tuviTiming.tone}
            </span>
          </div>

          <div className="layer-stack">
            <div className="layer-row">
              <span className="layer-badge">Đại Vận</span>
              <strong>
                {tuviTiming.daiVanPalace.palaceName} ({tuviTiming.daiVanPalace.can} {tuviTiming.daiVanPalace.chi})
              </strong>
              <span className="section-meta">
                {tuviTiming.daiVanPalace.daiVan}–{tuviTiming.daiVanPalace.daiVan + 9}t
              </span>
            </div>
            <div className="layer-row">
              <span className="layer-badge">Lưu Niên</span>
              <strong>
                {tuviTiming.luuNienLayeredRole.banMenh} BM / {tuviTiming.luuNienLayeredRole.daiVan} ĐV
              </strong>
              <span className="section-meta">{tuviTiming.targetYearCanChi.label}</span>
            </div>
            <div className="layer-row">
              <span className="layer-badge">Lưu Nguyệt</span>
              <strong>
                {tuviTiming.luuNguyetLayeredRole.banMenh} BM / {tuviTiming.luuNguyetLayeredRole.luuNien} LN
              </strong>
              <span className="section-meta">{tuviTiming.targetMonthCanChi.label}</span>
            </div>
            <div className="layer-row is-active">
              <span className="layer-badge">Lưu Nhật</span>
              <strong>
                {tuviTiming.luuNhatLayeredRole.banMenh} BM · {tuviTiming.luuNhatLayeredRole.daiVan} ĐV ·{' '}
                {tuviTiming.luuNhatLayeredRole.luuNien} LN
              </strong>
              <span className="section-meta">{tuviTiming.luuNhatPalace.can} {tuviTiming.luuNhatPalace.chi}</span>
            </div>
          </div>

          <div style={{ marginTop: '0.85rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 5 }}>
              PHI TỨ HÓA LƯU NGUYỆT ({tuviTiming.targetMonthCanChi.can}) &amp; LƯU NHẬT ({tuviTiming.targetDayCanChi.can}):
            </div>
            <div className="phihoa-grid">
              {tuviTiming.luuNhatPhiHoa.map((link) => (
                <div key={`d-${link.hoaType}`} className="phihoa-pill">
                  <strong style={{ color: link.hoaType === 'Kỵ' ? 'var(--accent-vermilion)' : 'var(--el-moc)' }}>
                    Ngày {link.hoaType}
                  </strong>{' '}
                  {link.starName} → <strong>{link.toPalaceName}</strong> ({link.toChi})
                </div>
              ))}
            </div>
            <div className="phihoa-grid" style={{ marginTop: '0.4rem' }}>
              {tuviTiming.luuNguyetPhiHoa.map((link) => (
                <div key={`m-${link.hoaType}`} className="phihoa-pill" style={{ opacity: 0.9 }}>
                  <strong style={{ color: link.hoaType === 'Kỵ' ? 'var(--accent-vermilion)' : 'var(--el-thuy)' }}>
                    Tháng {link.hoaType}
                  </strong>{' '}
                  {link.starName} → <strong>{link.toPalaceName}</strong> ({link.toChi})
                </div>
              ))}
            </div>
          </div>

          {tuviTiming.convergences.length > 0 && (
            <div style={{ marginTop: '0.8rem' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-vermilion)', marginBottom: 4 }}>
                HỘI TỤ CHỒNG LỘC / CHỒNG KỴ ĐA TẦNG:
              </div>
              <ul className="signal-list" style={{ marginTop: 0 }}>
                {tuviTiming.convergences.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <ul className="signal-list">
            {tuviTiming.activations.map((act, i) => (
              <li key={i}>{act}</li>
            ))}
          </ul>
        </div>

        <div className="panel-card" style={{ marginTop: 0 }}>
          <div className="section-header">
            <h2>
              <Flame size={17} style={{ color: 'var(--accent-vermilion)' }} />
              Bát Tự 5 Tầng (Tử Bình)
            </h2>
            <span
              className={`tag ${
                baziTiming.tone === 'Thuận lợi'
                  ? 'tag-moc'
                  : baziTiming.tone === 'Cẩn trọng'
                    ? 'tag-vermilion'
                    : 'tag-ochre'
              }`}
            >
              {baziTiming.tone}
            </span>
          </div>

          <div className="layer-stack">
            <div className="layer-row">
              <span className="layer-badge">Đại Vận</span>
              <strong>{baziTiming.daiVan ? baziTiming.daiVan.canChi.label : 'Chưa nhập vận'}</strong>
              <span className="section-meta">{baziTiming.daiVan?.canTenGod || ''}</span>
            </div>
            <div className="layer-row">
              <span className="layer-badge">Lưu Niên</span>
              <strong>{baziTiming.luuNien.canChi.label}</strong>
              <span className="section-meta">{baziTiming.luuNien.tenGod}</span>
            </div>
            <div className="layer-row">
              <span className="layer-badge">Lưu Nguyệt</span>
              <strong>{baziTiming.luuNguyet.canChi.label}</strong>
              <span className="section-meta">{baziTiming.luuNguyet.tenGod}</span>
            </div>
            <div className="layer-row is-active">
              <span className="layer-badge">Lưu Nhật</span>
              <strong>{baziTiming.luuNhat.canChi.label}</strong>
              <span className="section-meta">{baziTiming.luuNhat.tenGod}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.8rem' }}>
            <span className={`tag ${baziTiming.canRole === 'Dụng/Hỷ Thần' ? 'tag-moc' : baziTiming.canRole === 'Kỵ Thần' ? 'tag-vermilion' : ''}`}>
              Can {baziTiming.luuNhat.canChi.can} ({ELEMENTS[baziTiming.luuNhat.canChi.canElement].name}): {baziTiming.canRole}
            </span>
            <span className={`tag ${baziTiming.chiRole === 'Dụng/Hỷ Thần' ? 'tag-moc' : baziTiming.chiRole === 'Kỵ Thần' ? 'tag-vermilion' : ''}`}>
              Chi {baziTiming.luuNhat.canChi.chi} ({ELEMENTS[baziTiming.luuNhat.canChi.chiElement].name}): {baziTiming.chiRole}
            </span>
            <span className="tag tag-ochre">{baziChart.dieuHau.season}</span>
          </div>

          {(baziTiming.luuNhatThanSat.length > 0 || baziTiming.khongVongHits.length > 0) && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
              {baziTiming.luuNhatThanSat.map((ts, i) => (
                <span key={`ts-${i}`} className="tag tag-thuy">
                  {ts.split(' (')[0]}
                </span>
              ))}
              {baziTiming.khongVongHits.map((kv, i) => (
                <span key={`kv-${i}`} className="tag tag-vermilion">
                  {kv.split(' (')[0]}
                </span>
              ))}
            </div>
          )}

          <div style={{ marginTop: '0.85rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 5 }}>
              TƯƠNG TÁC LƯU NHẬT ({baziTiming.interactions.length}):
            </div>
            {baziTiming.interactions.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                Không có Xung/Hình/Hại/Hợp mạnh ở tầng ngày — nhịp ngày tương đối êm.
              </p>
            ) : (
              <ul className="signal-list" style={{ marginTop: 0 }}>
                {baziTiming.interactions.map((it, i) => (
                  <li key={i}>
                    <strong style={{ color: it.tendency === 'Hợp' ? 'var(--el-moc)' : 'var(--accent-vermilion)' }}>
                      [{it.type}]
                    </strong>{' '}
                    {it.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {baziTiming.luuNienInteractions.length > 0 && (
            <div style={{ marginTop: '0.75rem' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 4 }}>
                BỐI CẢNH TƯƠNG TÁC LƯU NIÊN ({baziTiming.luuNien.canChi.label}):
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {baziTiming.luuNienInteractions.slice(0, 6).map((it, i) => (
                  <span key={i} className={`tag ${it.tendency === 'Hợp' ? 'tag-moc' : 'tag-vermilion'}`}>
                    {it.type}: {it.label.split(' (')[0]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <AiAnalysisBox
        mode="timing"
        title="Luận Giải Ứng Kỳ Sâu"
        placeholder="Nhập sự kiện quá khứ cần đối chiếu hoặc kế hoạch tương lai..."
        chartData={aiPayload}
        aiSettings={aiSettings}
        onOpenSettings={onOpenSettings}
      />
    </section>
  );
};
