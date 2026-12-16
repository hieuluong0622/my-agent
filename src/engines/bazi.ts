/**
 * Bát Tự (Tứ Trụ / Four Pillars of Destiny) Engine
 * Computes exact Solar-Term Year & Month Pillars, Day & Hour Pillars,
 * Tàng Can (Hidden Stems), Thập Thần (Ten Gods), Ngũ Hành balance,
 * Nhật Chủ strength, Dụng Thần / Hỷ Thần / Kỵ Thần, and 8 Đại Vận periods.
 */

import {
  CAN,
  CAN_ELEMENT,
  CAN_HAN,
  CAN_YINYANG,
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
  hour: number;   // 0..23
  minute: number; // 0..59
  gender: Gender;
}

export interface HiddenStem {
  canIndex: number;
  can: string;
  canHan: string;
  element: ElementKey;
  tenGod: string;
  weight: number; // Chính khí 60, Trung khí 30, Dư khí 10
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

export interface BaziChart {
  input: BaziInput;
  solarTerm: string;
  pillars: [Pillar, Pillar, Pillar, Pillar]; // Năm, Tháng, Ngày, Giờ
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
  strength: {
    level: 'Thân Vượng' | 'Thân Nhược' | 'Trung Hòa';
    supportRatio: number; // % of elements supporting Day Master (Ấn + Tỷ)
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

// Hidden stems per Earthly Branch (0=Tý .. 11=Hợi): [canIndex, weight][]
const HIDDEN_STEMS_BY_CHI: [number, number][][] = [
  [[9, 100]],                      // Tý: Quý
  [[5, 60], [9, 30], [7, 10]],     // Sửu: Kỷ, Quý, Tân
  [[0, 60], [2, 30], [4, 10]],     // Dần: Giáp, Bính, Mậu
  [[1, 100]],                      // Mão: Ất
  [[4, 60], [1, 30], [9, 10]],     // Thìn: Mậu, Ất, Quý
  [[2, 60], [6, 30], [4, 10]],     // Tỵ: Bính, Canh, Mậu
  [[3, 70], [5, 30]],              // Ngọ: Đinh, Kỷ
  [[5, 60], [3, 30], [1, 10]],     // Mùi: Kỷ, Đinh, Ất
  [[6, 60], [8, 30], [4, 10]],     // Thân: Canh, Nhâm, Mậu
  [[7, 100]],                      // Dậu: Tân
  [[4, 60], [7, 30], [3, 10]],     // Tuất: Mậu, Tân, Đinh
  [[8, 70], [0, 30]],              // Hợi: Nhâm, Giáp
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

// Tràng Sinh starting Chi for each of the 10 Heavenly Stems (0=Giáp..9=Quý)
const STEM_TRANG_SINH_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];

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
  // If hour >= 23, Bát Tự day pillar advances to the next day (Early Tý convention)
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

  // Weighted Ngũ Hành score (Month Branch = 2.5x weight, other branches = 1.2x, stems = 1.0x)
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

  // Determine Nhật Chủ strength (Ấn + Tỷ vs Tài + Quan + Thực Thương)
  const elIdx = elementOrder.indexOf(dayEl);
  const resourceEl = elementOrder[(elIdx + 4) % 5]; // Sinh Nhật Chủ (Ấn)
  const outputEl = elementOrder[(elIdx + 1) % 5];   // Nhật Chủ sinh (Thực Thương)
  const wealthEl = elementOrder[(elIdx + 2) % 5];   // Nhật Chủ khắc (Tài)
  const officerEl = elementOrder[(elIdx + 3) % 5];  // Khắc Nhật Chủ (Quan Sát)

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

  // Đại Vận (8 ten-year pillars)
  const isYangYear = yearCC.canIndex % 2 === 0;
  const isForward = (isYangYear && input.gender === 'nam') || (!isYangYear && input.gender === 'nu');
  const daysToTerm = isForward
    ? Math.max(0.5, solarInfo.nextTietJD - solarInfo.jdnExact)
    : Math.max(0.5, solarInfo.jdnExact - solarInfo.prevTietJD);

  // 3 days = 1 year, 1 day = 4 months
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
