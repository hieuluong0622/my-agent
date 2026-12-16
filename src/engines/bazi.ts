/**
 * Bát Tự (Tứ Trụ / Four Pillars of Destiny) Engine — Enhanced with Hình-Xung-Hợp-Hại & 5-Layer Ứng Kỳ
 * Computes Solar-Term 4 Pillars, Hidden Stems, Ten Gods, Ngũ Hành balance,
 * Nhật Chủ strength, Dụng/Hỷ/Kỵ Thần, 8 Đại Vận, Natal Stem/Branch Interactions,
 * and 5-Layer Timing (Bản Mệnh → Đại Vận → Lưu Niên → Lưu Nguyệt → Lưu Nhật).
 */

import {
  CAN,
  CAN_ELEMENT,
  CAN_HAN,
  CAN_YINYANG,
  CHI,
  ELEMENTS,
  type ElementKey,
  type CanChi,
  getBaziSolarYearMonth,
  getDayCanChi,
  getElementRelation,
  getHourCanChi,
  getMonthCanChi,
  getSolarTermName,
  getYearCanChi,
  hourToChiIndex,
  jdFromDate,
  makeCanChi,
} from './lunar';
import type { Gender } from './tuvi';

export interface BaziInput {
  name: string;
  day: number;
  month: number;
  year: number;
  hour: number;
  minute: number;
  gender: Gender;
}

export interface HiddenStem {
  canIndex: number;
  can: string;
  canHan: string;
  element: ElementKey;
  tenGod: string;
  weight: number;
}

export interface Pillar {
  title: string;
  canChi: CanChi;
  canTenGod: string;
  hiddenStems: HiddenStem[];
  truongSinh: string;
}

export interface DaiVanPillar {
  index: number;
  startAge: number;
  endAge: number;
  startYear: number;
  canChi: CanChi;
  canTenGod: string;
}

export interface ElementStat {
  key: ElementKey;
  name: string;
  hanzi: string;
  score: number;
  percent: number;
  status: 'Vượng' | 'Cân bằng' | 'Nhược';
  color: string;
}

export interface PillarInteraction {
  type: 'Thiên Can Hợp' | 'Lục Hợp' | 'Tam Hợp' | 'Lục Xung' | 'Tương Hình' | 'Tương Hại';
  tendency: 'Hợp' | 'Xung/Hình/Hại';
  label: string;
  detail: string;
}

export interface BaziChart {
  input: BaziInput;
  solarTerm: string;
  pillars: [Pillar, Pillar, Pillar, Pillar];
  dayMaster: {
    canIndex: number;
    can: string;
    canHan: string;
    element: ElementKey;
    yinYang: 'Dương' | 'Âm';
    archetypeTitle: string;
    archetypeDesc: string;
  };
  elementStats: ElementStat[];
  natalRelations: PillarInteraction[];
  strength: {
    level: 'Thân Vượng' | 'Thân Nhược' | 'Trung Hòa';
    supportRatio: number;
    explanation: string;
  };
  dungThan: {
    dung: ElementKey[];
    ky: ElementKey[];
    colors: string;
    directions: string;
    careers: string;
  };
  daiVan: DaiVanPillar[];
  daiVanDirection: 'Thuận hành' | 'Nghịch hành';
  startAgeExact: string;
}

export interface BaziTimingResult {
  targetDateStr: string;
  solarTerm: string;
  daiVan: DaiVanPillar | null;
  luuNien: { canChi: CanChi; tenGod: string };
  luuNguyet: { canChi: CanChi; tenGod: string };
  luuNhat: { canChi: CanChi; tenGod: string };
  canRole: 'Dụng/Hỷ Thần' | 'Kỵ Thần' | 'Trung tính';
  chiRole: 'Dụng/Hỷ Thần' | 'Kỵ Thần' | 'Trung tính';
  interactions: PillarInteraction[];
  score: number; // -2..+2
  tone: 'Thuận lợi' | 'Cân bằng' | 'Cẩn trọng';
  summary: string;
}

const HIDDEN_STEMS_BY_CHI: [number, number][][] = [
  [[9, 100]],
  [[5, 60], [9, 30], [7, 10]],
  [[0, 60], [2, 30], [4, 10]],
  [[1, 100]],
  [[4, 60], [1, 30], [9, 10]],
  [[2, 60], [6, 30], [4, 10]],
  [[3, 70], [5, 30]],
  [[5, 60], [3, 30], [1, 10]],
  [[6, 60], [8, 30], [4, 10]],
  [[7, 100]],
  [[4, 60], [7, 30], [3, 10]],
  [[8, 70], [0, 30]],
];

const DAY_MASTER_ARCHETYPES: Record<number, { title: string; desc: string }> = {
  0: { title: 'Giáp Mộc — Đại Thụ', desc: 'Chính trực, kiên định, có chí tiến thủ và khả năng che chở. Thích vươn lên làm trụ cột nhưng đôi khi khá cố chấp.' },
  1: { title: 'Ất Mộc — Hoa Thảo', desc: 'Mềm dẻo, tinh tế, khéo léo thích nghi và giàu sức sống bền bỉ. Giỏi ngoại giao, biết nhu thắng cương trong hoàn cảnh khó khăn.' },
  2: { title: 'Bính Hỏa — Thái Dương', desc: 'Nhiệt thành, hào sảng, rực rỡ và truyền cảm hứng mạnh mẽ. Hành động nhanh nhạy, ghét sự mập mờ, đôi lúc hơi nóng vội.' },
  3: { title: 'Đinh Hỏa — Ngọn Đuốc', desc: 'Sâu sắc, ấm áp, tinh tế và giàu nội lực. Giỏi tập trung vào chiều sâu chuyên môn, có trực giác tốt và khả năng dẫn lối.' },
  4: { title: 'Mậu Thổ — Sơn Nhạc', desc: 'Vững chãi, đáng tin cậy, trầm ổn và bao dung. Giữ chữ tín, thích sự ổn định bền lâu, đôi khi chậm thay đổi trước cái mới.' },
  5: { title: 'Kỷ Thổ — Điền Viên', desc: 'Cẩn trọng, chu đáo, thực tế và giỏi nuôi dưỡng nguồn lực. Có năng lực tổ chức chi tiết, kiên nhẫn tích lũy thành quả.' },
  6: { title: 'Canh Kim — Kiếm Phủ', desc: 'Cương nghị, thẳng thắn, trọng nghĩa khí và hành động dứt khoát. Có năng lực cải cách, xử lý khủng hoảng và lãnh đạo quyết đoán.' },
  7: { title: 'Tân Kim — Châu Ngọc', desc: 'Sắc sảo, cầu toàn, thanh lịch và có gu thẩm mỹ cao. Trọng danh dự, tư duy tinh gọn, dễ nổi bật khi được rèn giũa đúng môi trường.' },
  8: { title: 'Nhâm Thủy — Giang Hải', desc: 'Khoáng đạt, thông minh, tư duy chiến lược rộng mở và thích khám phá. Linh hoạt biến hóa, hợp với môi trường năng động, đa chiều.' },
  9: { title: 'Quý Thủy — Cam Lộ', desc: 'Nhạy cảm, thấu đáo, giàu trí tưởng tượng và khả năng thấu hiểu lòng người. Âm thầm nhưng bền bỉ, rất hợp nghiên cứu và tư vấn.' },
};

const ELEMENT_GUIDANCE: Record<ElementKey, { colors: string; direction: string; careers: string }> = {
  moc: { colors: 'Xanh lá, xanh ngọc', direction: 'Đông, Đông Nam', careers: 'Giáo dục, thiết kế, y dược, nông nghiệp, truyền thông, xuất bản' },
  hoa: { colors: 'Đỏ son, cam đất, hồng trầm', direction: 'Nam', careers: 'Công nghệ, năng lượng, nghệ thuật, marketing, ẩm thực, diễn thuyết' },
  tho: { colors: 'Vàng đất, nâu ấm, be', direction: 'Trung tâm, Tây Nam, Đông Bắc', careers: 'Bất động sản, xây dựng, quản trị, tài chính bảo thủ, tư vấn chiến lược' },
  kim: { colors: 'Trắng, xám bạc, vàng kim', direction: 'Tây, Tây Bắc', careers: 'Kỹ thuật, phần mềm, tài chính ngân hàng, pháp lý, kiểm toán, cơ khí' },
  thuy: { colors: 'Xanh lam, xanh đen, đen', direction: 'Bắc', careers: 'Thương mại, logistics, du lịch, nghiên cứu, phân tích dữ liệu, ngoại giao' },
};

const TRANG_SINH_12 = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

const STEM_TRANG_SINH_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];

// Branch relation lookup pairs
const LUC_HOP_PAIRS: [number, number, string][] = [
  [0, 1, 'Tý–Sửu hợp Thổ'],
  [2, 11, 'Dần–Hợi hợp Mộc'],
  [3, 10, 'Mão–Tuất hợp Hỏa'],
  [4, 9, 'Thìn–Dậu hợp Kim'],
  [5, 8, 'Tỵ–Thân hợp Thủy'],
  [6, 7, 'Ngọ–Mùi hợp Hỏa/Thổ'],
];

const TUONG_HAI_PAIRS: [number, number][] = [
  [0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10],
];

const TUONG_HINH_PAIRS: [number, number][] = [
  [0, 3], [2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1],
];

const TAM_HOP_GROUPS: [number, number, number, string][] = [
  [8, 0, 4, 'Thân–Tý–Thìn tam hợp Thủy'],
  [2, 6, 10, 'Dần–Ngọ–Tuất tam hợp Hỏa'],
  [11, 3, 7, 'Hợi–Mão–Mùi tam hợp Mộc'],
  [5, 9, 1, 'Tỵ–Dậu–Sửu tam hợp Kim'],
];

function checkPairInteraction(
  aLabel: string,
  a: CanChi,
  bLabel: string,
  b: CanChi
): PillarInteraction[] {
  const out: PillarInteraction[] = [];
  // Thiên Can Ngũ Hợp: |c1 - c2| === 5
  if (Math.abs(a.canIndex - b.canIndex) === 5) {
    out.push({
      type: 'Thiên Can Hợp',
      tendency: 'Hợp',
      label: `${a.can}–${b.can} hợp (${aLabel} & ${bLabel})`,
      detail: 'Tăng tính gắn kết, hợp tác và hóa giải xung đột ở tầng Thiên Can.',
    });
  }
  // Địa Chi Lục Xung: |z1 - z2| === 6
  if (Math.abs(a.chiIndex - b.chiIndex) === 6) {
    out.push({
      type: 'Lục Xung',
      tendency: 'Xung/Hình/Hại',
      label: `${a.chi}–${b.chi} xung (${aLabel} & ${bLabel})`,
      detail: 'Chủ sự biến động, di chuyển, thay đổi kế hoạch hoặc va chạm quan điểm.',
    });
  }
  // Địa Chi Lục Hợp
  const lh = LUC_HOP_PAIRS.find(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (lh) {
    out.push({
      type: 'Lục Hợp',
      tendency: 'Hợp',
      label: `${lh[2]} (${aLabel} & ${bLabel})`,
      detail: 'Tạo sự nâng đỡ, dễ đạt thỏa thuận và tìm được tiếng nói chung.',
    });
  }
  // Tương Hại
  const hai = TUONG_HAI_PAIRS.some(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (hai) {
    out.push({
      type: 'Tương Hại',
      tendency: 'Xung/Hình/Hại',
      label: `${a.chi}–${b.chi} hại (${aLabel} & ${bLabel})`,
      detail: 'Dễ phát sinh hiểu lầm ngầm, trục trặc nhỏ hoặc cảm xúc nhạy cảm.',
    });
  }
  // Tương Hình
  const hinh = TUONG_HINH_PAIRS.some(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (hinh) {
    out.push({
      type: 'Tương Hình',
      tendency: 'Xung/Hình/Hại',
      label: `${a.chi}–${b.chi} hình (${aLabel} & ${bLabel})`,
      detail: 'Gây áp lực nội tâm, đòi hỏi sự kỷ luật và kiểm tra kỹ giấy tờ/lời nói.',
    });
  }
  return out;
}

export function getTenGod(dayCanIndex: number, targetCanIndex: number): string {
  const dayEl = CAN_ELEMENT[dayCanIndex];
  const targetEl = CAN_ELEMENT[targetCanIndex];
  const samePolarity = dayCanIndex % 2 === targetCanIndex % 2;
  const rel = getElementRelation(dayEl, targetEl);

  if (rel === 'binhHoa') return samePolarity ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (rel === 'sinh') return samePolarity ? 'Thực Thần' : 'Thương Quan';
  if (rel === 'khac') return samePolarity ? 'Thiên Tài' : 'Chính Tài';
  if (rel === 'biKhac') return samePolarity ? 'Thất Sát' : 'Chính Quan';
  return samePolarity ? 'Thiên Ấn' : 'Chính Ấn';
}

function getStemTruongSinh(dayCanIndex: number, chiIndex: number): string {
  const start = STEM_TRANG_SINH_START[dayCanIndex];
  const isYang = dayCanIndex % 2 === 0;
  const diff = isYang ? (chiIndex - start + 12) % 12 : (start - chiIndex + 12) % 12;
  return TRANG_SINH_12[diff];
}

export function calculateBazi(input: BaziInput): BaziChart {
  const solarInfo = getBaziSolarYearMonth(input.day, input.month, input.year, input.hour, input.minute, 7);
  const jdBase = jdFromDate(input.day, input.month, input.year);
  const jdForDay = input.hour >= 23 ? jdBase + 1 : jdBase;

  const yearCC = getYearCanChi(solarInfo.baziYear);
  const monthCC = getMonthCanChi(yearCC.canIndex, solarInfo.monthOrderFromDan);
  const dayCC = getDayCanChi(jdForDay);
  const hourChi = hourToChiIndex(input.hour);
  const hourCC = getHourCanChi(dayCC.canIndex, hourChi);

  const dayCanIndex = dayCC.canIndex;
  const dayEl = CAN_ELEMENT[dayCanIndex];

  const buildPillar = (title: string, cc: CanChi, isDay = false): Pillar => ({
    title,
    canChi: cc,
    canTenGod: isDay ? 'Nhật Chủ' : getTenGod(dayCanIndex, cc.canIndex),
    hiddenStems: HIDDEN_STEMS_BY_CHI[cc.chiIndex].map(([cIdx, weight]) => ({
      canIndex: cIdx,
      can: CAN[cIdx],
      canHan: CAN_HAN[cIdx],
      element: CAN_ELEMENT[cIdx],
      tenGod: getTenGod(dayCanIndex, cIdx),
      weight,
    })),
    truongSinh: getStemTruongSinh(dayCanIndex, cc.chiIndex),
  });

  const pillars: [Pillar, Pillar, Pillar, Pillar] = [
    buildPillar('Trụ Năm', yearCC),
    buildPillar('Trụ Tháng', monthCC),
    buildPillar('Trụ Ngày', dayCC, true),
    buildPillar('Trụ Giờ', hourCC),
  ];

  // Detect natal Hình-Xung-Hợp-Hại among the 4 pillars
  const natalRelations: PillarInteraction[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      natalRelations.push(...checkPairInteraction(pillars[i].title, pillars[i].canChi, pillars[j].title, pillars[j].canChi));
    }
  }
  const branchSet = new Set(pillars.map((p) => p.canChi.chiIndex));
  TAM_HOP_GROUPS.forEach(([a, b, c, desc]) => {
    if (branchSet.has(a) && branchSet.has(b) && branchSet.has(c)) {
      natalRelations.push({
        type: 'Tam Hợp',
        tendency: 'Hợp',
        label: desc,
        detail: 'Hội đủ bộ Tam Hợp trong Tứ Trụ — tạo dòng khí tụ mạnh theo ngũ hành hợp cục.',
      });
    }
  });

  // Weighted Ngũ Hành score
  const rawScores: Record<ElementKey, number> = { moc: 0, hoa: 0, tho: 0, kim: 0, thuy: 0 };
  pillars.forEach((p, idx) => {
    rawScores[p.canChi.canElement] += 100;
    const branchWeight = idx === 1 ? 2.4 : 1.2;
    p.hiddenStems.forEach((hs) => {
      rawScores[hs.element] += hs.weight * branchWeight;
    });
  });

  const totalScore = Object.values(rawScores).reduce((a, b) => a + b, 0) || 1;
  const elementOrder: ElementKey[] = ['moc', 'hoa', 'tho', 'kim', 'thuy'];
  const elementStats: ElementStat[] = elementOrder.map((key) => {
    const score = Math.round(rawScores[key]);
    const percent = Math.round((rawScores[key] / totalScore) * 100);
    const status: ElementStat['status'] = percent >= 28 ? 'Vượng' : percent <= 12 ? 'Nhược' : 'Cân bằng';
    return {
      key,
      name: ELEMENTS[key].name,
      hanzi: ELEMENTS[key].hanzi,
      score,
      percent,
      status,
      color: ELEMENTS[key].color,
    };
  });

  const elIdx = elementOrder.indexOf(dayEl);
  const resourceEl = elementOrder[(elIdx + 4) % 5];
  const outputEl = elementOrder[(elIdx + 1) % 5];
  const wealthEl = elementOrder[(elIdx + 2) % 5];
  const officerEl = elementOrder[(elIdx + 3) % 5];

  const supportScore = rawScores[dayEl] + rawScores[resourceEl];
  const supportRatio = Math.round((supportScore / totalScore) * 100);

  let level: 'Thân Vượng' | 'Thân Nhược' | 'Trung Hòa';
  let explanation: string;
  let dung: ElementKey[];
  let ky: ElementKey[];

  if (supportRatio >= 54) {
    level = 'Thân Vượng';
    explanation = `Hành hỗ trợ Nhật Chủ (${ELEMENTS[dayEl].name} & ${ELEMENTS[resourceEl].name}) chiếm ${supportRatio}% năng lượng bản mệnh. Nội lực mạnh, tự chủ tốt; nên tiết khí hoặc rèn luyện qua hành ${ELEMENTS[outputEl].name}, ${ELEMENTS[wealthEl].name}, ${ELEMENTS[officerEl].name} để phát huy tối đa thành tựu.`;
    dung = [outputEl, wealthEl, officerEl];
    ky = [dayEl, resourceEl];
  } else if (supportRatio <= 42) {
    level = 'Thân Nhược';
    explanation = `Hành hỗ trợ Nhật Chủ (${ELEMENTS[dayEl].name} & ${ELEMENTS[resourceEl].name}) chiếm ${supportRatio}%, còn hành tiêu hao chiếm ưu thế. Nên ưu tiên bồi đắp nền tảng, tìm môi trường đồng hành và bổ sung hành ${ELEMENTS[resourceEl].name} & ${ELEMENTS[dayEl].name}.`;
    dung = [resourceEl, dayEl];
    ky = [officerEl, wealthEl];
  } else {
    level = 'Trung Hòa';
    explanation = `Hành hỗ trợ Nhật Chủ chiếm ${supportRatio}%, tạo thế cân bằng tương đối giữa nội lực và hoàn cảnh. Dụng thần ưu tiên bổ khuyết cho hành đang yếu nhất trong lá số.`;
    const sorted = [...elementStats].sort((a, b) => a.percent - b.percent);
    dung = [sorted[0].key, sorted[1].key];
    ky = [sorted[4].key];
  }

  const isYangYear = yearCC.canIndex % 2 === 0;
  const isForward = (isYangYear && input.gender === 'nam') || (!isYangYear && input.gender === 'nu');
  const daysToTerm = isForward
    ? Math.max(0.5, solarInfo.nextTietJD - solarInfo.jdnExact)
    : Math.max(0.5, solarInfo.jdnExact - solarInfo.prevTietJD);

  const exactYears = daysToTerm / 3;
  const startAge = Math.max(1, Math.round(exactYears));
  const wholeYears = Math.floor(exactYears);
  const remainMonths = Math.round((exactYears - wholeYears) * 12);
  const startAgeExact = `${wholeYears} tuổi ${remainMonths} tháng`;

  const daiVan: DaiVanPillar[] = Array.from({ length: 8 }, (_, idx) => {
    const step = idx + 1;
    const delta = isForward ? step : -step;
    const cc = makeCanChi(monthCC.canIndex + delta, monthCC.chiIndex + delta);
    const sAge = startAge + idx * 10;
    return {
      index: step,
      startAge: sAge,
      endAge: sAge + 9,
      startYear: input.year + sAge,
      canChi: cc,
      canTenGod: getTenGod(dayCanIndex, cc.canIndex),
    };
  });

  const primaryDung = dung[0];
  const secondaryDung = dung[1];

  return {
    input,
    solarTerm: getSolarTermName(jdBase, input.hour, 7),
    pillars,
    dayMaster: {
      canIndex: dayCanIndex,
      can: CAN[dayCanIndex],
      canHan: CAN_HAN[dayCanIndex],
      element: dayEl,
      yinYang: CAN_YINYANG[dayCanIndex],
      archetypeTitle: DAY_MASTER_ARCHETYPES[dayCanIndex].title,
      archetypeDesc: DAY_MASTER_ARCHETYPES[dayCanIndex].desc,
    },
    elementStats,
    natalRelations,
    strength: { level, supportRatio, explanation },
    dungThan: {
      dung,
      ky,
      colors: `${ELEMENT_GUIDANCE[primaryDung].colors}${secondaryDung ? `; ${ELEMENT_GUIDANCE[secondaryDung].colors}` : ''}`,
      directions: `${ELEMENT_GUIDANCE[primaryDung].direction}${secondaryDung ? ` hoặc ${ELEMENT_GUIDANCE[secondaryDung].direction}` : ''}`,
      careers: ELEMENT_GUIDANCE[primaryDung].careers,
    },
    daiVan,
    daiVanDirection: isForward ? 'Thuận hành' : 'Nghịch hành',
    startAgeExact,
  };
}

/**
 * 5-Layer Bát Tự Ứng Kỳ (Bản Mệnh → Đại Vận → Lưu Niên → Lưu Nguyệt → Lưu Nhật)
 */
export function calculateBaziTiming(
  chart: BaziChart,
  targetDay: number,
  targetMonth: number,
  targetYear: number
): BaziTimingResult {
  const solarInfo = getBaziSolarYearMonth(targetDay, targetMonth, targetYear, 12, 0, 7);
  const jdTarget = jdFromDate(targetDay, targetMonth, targetYear);

  const lnYearCC = getYearCanChi(solarInfo.baziYear);
  const lnMonthCC = getMonthCanChi(lnYearCC.canIndex, solarInfo.monthOrderFromDan);
  const lnDayCC = getDayCanChi(jdTarget);

  const age = Math.max(0, targetYear - chart.input.year);
  const activeDaiVan = chart.daiVan.find((d) => age >= d.startAge && age <= d.endAge) ?? null;

  const dayCanIdx = chart.dayMaster.canIndex;
  const luuNien = { canChi: lnYearCC, tenGod: getTenGod(dayCanIdx, lnYearCC.canIndex) };
  const luuNguyet = { canChi: lnMonthCC, tenGod: getTenGod(dayCanIdx, lnMonthCC.canIndex) };
  const luuNhat = { canChi: lnDayCC, tenGod: getTenGod(dayCanIdx, lnDayCC.canIndex) };

  const getRole = (el: ElementKey): 'Dụng/Hỷ Thần' | 'Kỵ Thần' | 'Trung tính' => {
    if (chart.dungThan.dung.includes(el)) return 'Dụng/Hỷ Thần';
    if (chart.dungThan.ky.includes(el)) return 'Kỵ Thần';
    return 'Trung tính';
  };

  const canRole = getRole(lnDayCC.canElement);
  const chiRole = getRole(lnDayCC.chiElement);

  // Interactions between Lưu Nhật and Natal Pillars, Đại Vận, Lưu Niên
  const interactions: PillarInteraction[] = [];
  chart.pillars.forEach((p) => {
    interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, p.title, p.canChi));
  });
  if (activeDaiVan) {
    interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, `Đại Vận (${activeDaiVan.canChi.label})`, activeDaiVan.canChi));
  }
  interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, `Lưu Niên (${lnYearCC.label})`, lnYearCC));

  // Score calculation
  let score = 0;
  if (canRole === 'Dụng/Hỷ Thần') score += 0.8;
  if (canRole === 'Kỵ Thần') score -= 0.8;
  if (chiRole === 'Dụng/Hỷ Thần') score += 1.0;
  if (chiRole === 'Kỵ Thần') score -= 1.0;

  interactions.forEach((it) => {
    if (it.type === 'Lục Xung') score -= 0.7;
    else if (it.type === 'Tương Hình' || it.type === 'Tương Hại') score -= 0.4;
    else if (it.tendency === 'Hợp') score += 0.4;
  });

  const clampedScore = Math.max(-2, Math.min(2, Math.round(score)));
  const tone: BaziTimingResult['tone'] =
    clampedScore >= 1 ? 'Thuận lợi' : clampedScore <= -1 ? 'Cẩn trọng' : 'Cân bằng';

  const summary = `Lưu Nhật ${lnDayCC.label} (${luuNhat.tenGod}) — Can ${ELEMENTS[lnDayCC.canElement].name} (${canRole}), Chi ${CHI[lnDayCC.chiIndex]}·${ELEMENTS[lnDayCC.chiElement].name} (${chiRole}). Phát hiện ${interactions.length} điểm tương tác Xung/Hợp/Hình/Hại. Trạng thái Bát Tự: ${tone}.`;

  return {
    targetDateStr: `${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear}`,
    solarTerm: getSolarTermName(jdTarget, 12, 7),
    daiVan: activeDaiVan,
    luuNien,
    luuNguyet,
    luuNhat,
    canRole,
    chiRole,
    interactions,
    score: clampedScore,
    tone,
    summary,
  };
}
