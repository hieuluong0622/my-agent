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
  isKhongVong: boolean;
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

export type InteractionType =
  | 'Thiên Khắc Địa Xung'
  | 'Thiên Can Hợp'
  | 'Thiên Can Xung'
  | 'Tam Hội'
  | 'Tam Hợp'
  | 'Bán Tam Hợp'
  | 'Lục Hợp'
  | 'Lục Xung'
  | 'Tam Hình'
  | 'Tương Hình'
  | 'Tự Hình'
  | 'Tương Hại'
  | 'Lục Phá';

export interface PillarInteraction {
  type: InteractionType;
  tendency: 'Hợp' | 'Xung/Hình/Hại';
  severity: 'Cao' | 'Trung bình' | 'Nhẹ';
  label: string;
  detail: string;
}

export interface DieuHauInfo {
  season: string;
  climate: string;
  priorityElement: ElementKey | null;
  note: string;
}

export interface StructureInfo {
  type: 'Chính Cách' | 'Tòng Cách (Tiềm năng)' | 'Chuyên Vượng (Tiềm năng)';
  name: string;
  hasRoot: boolean;
  note: string;
}

export interface ThanSatItem {
  name: string;
  chi: string;
  pillars: string[];
  meaning: string;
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
  khongVong: [string, string];
  khongVongChiIndices: [number, number];
  thanSat: ThanSatItem[];
  dieuHau: DieuHauInfo;
  structure: StructureInfo;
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
  luuNienInteractions: PillarInteraction[];
  luuNguyetInteractions: PillarInteraction[];
  interactions: PillarInteraction[];
  luuNhatThanSat: string[];
  khongVongHits: string[];
  score: number;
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

const LUC_PHA_PAIRS: [number, number][] = [
  [0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10],
];

const TUONG_HINH_PAIRS: [number, number, string][] = [
  [0, 3, 'Tý–Mão vô lễ hình'],
  [2, 5, 'Dần–Tỵ vô ân hình'],
  [5, 8, 'Tỵ–Thân vô ân hình'],
  [8, 2, 'Thân–Dần vô ân hình'],
  [1, 10, 'Sửu–Tuất trì thế hình'],
  [10, 7, 'Tuất–Mùi trì thế hình'],
  [7, 1, 'Mùi–Sửu trì thế hình'],
];

const TU_HINH_BRANCHES = new Set([4, 6, 9, 11]);

const TAM_HOP_GROUPS: [number, number, number, string][] = [
  [8, 0, 4, 'Thân–Tý–Thìn tam hợp Thủy'],
  [2, 6, 10, 'Dần–Ngọ–Tuất tam hợp Hỏa'],
  [11, 3, 7, 'Hợi–Mão–Mùi tam hợp Mộc'],
  [5, 9, 1, 'Tỵ–Dậu–Sửu tam hợp Kim'],
];

const BAN_TAM_HOP_PAIRS: [number, number, string][] = [
  [8, 0, 'Thân–Tý bán tam hợp Thủy'],
  [0, 4, 'Tý–Thìn bán tam hợp Thủy'],
  [2, 6, 'Dần–Ngọ bán tam hợp Hỏa'],
  [6, 10, 'Ngọ–Tuất bán tam hợp Hỏa'],
  [11, 3, 'Hợi–Mão bán tam hợp Mộc'],
  [3, 7, 'Mão–Mùi bán tam hợp Mộc'],
  [5, 9, 'Tỵ–Dậu bán tam hợp Kim'],
  [9, 1, 'Dậu–Sửu bán tam hợp Kim'],
];

const TAM_HOI_GROUPS: [number, number, number, string][] = [
  [2, 3, 4, 'Dần–Mão–Thìn tam hội Mộc (Đông)'],
  [5, 6, 7, 'Tỵ–Ngọ–Mùi tam hội Hỏa (Nam)'],
  [8, 9, 10, 'Thân–Dậu–Tuất tam hội Kim (Tây)'],
  [11, 0, 1, 'Hợi–Tý–Sửu tam hội Thủy (Bắc)'],
];

const STEM_CLASH_PAIRS: [number, number][] = [
  [0, 6], [1, 7], [2, 8], [3, 9],
];

const THIEN_AT_TABLE: Record<number, number[]> = {
  0: [1, 7], 4: [1, 7], 6: [1, 7],
  1: [0, 8], 5: [0, 8],
  2: [11, 9], 3: [11, 9],
  8: [3, 5], 9: [3, 5],
  7: [2, 6],
};

const LOC_THAN_TABLE = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
const DUONG_NHAN_TABLE: Partial<Record<number, number>> = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function getKhongVong(canIndex: number, chiIndex: number): [number, number] {
  const start = mod12(chiIndex - canIndex + 10);
  return [start, mod12(start + 1)];
}

function getDichMa(chiIndex: number): number {
  const map = [2, 11, 8, 5];
  return map[chiIndex % 4];
}

function getDaoHoa(chiIndex: number): number {
  const map = [9, 6, 3, 0];
  return map[chiIndex % 4];
}

function getHoaCai(chiIndex: number): number {
  const map = [4, 1, 10, 7];
  return map[chiIndex % 4];
}

function checkPairInteraction(
  aLabel: string,
  a: CanChi,
  bLabel: string,
  b: CanChi
): PillarInteraction[] {
  const out: PillarInteraction[] = [];
  const isStemClash = STEM_CLASH_PAIRS.some(
    ([x, y]) => (a.canIndex === x && b.canIndex === y) || (a.canIndex === y && b.canIndex === x)
  );
  const isStemControl =
    getElementRelation(a.canElement, b.canElement) === 'khac' ||
    getElementRelation(b.canElement, a.canElement) === 'khac';
  const isBranchClash = Math.abs(a.chiIndex - b.chiIndex) === 6;

  if ((isStemClash || isStemControl) && isBranchClash) {
    out.push({
      type: 'Thiên Khắc Địa Xung',
      tendency: 'Xung/Hình/Hại',
      severity: 'Cao',
      label: `${a.label} xung khắc ${b.label} (${aLabel} ↔ ${bLabel})`,
      detail: 'Tổ hợp biến động mạnh nhất trong Tử Bình — dễ thay đổi đột ngột về môi trường, kế hoạch, quan hệ hoặc tài chính.',
    });
  } else {
    if (isStemClash) {
      out.push({
        type: 'Thiên Can Xung',
        tendency: 'Xung/Hình/Hại',
        severity: 'Trung bình',
        label: `${a.can}–${b.can} xung (${aLabel} & ${bLabel})`,
        detail: 'Bất đồng bề nổi về quan điểm, mục tiêu hoặc cách triển khai công việc.',
      });
    }
    if (isBranchClash) {
      out.push({
        type: 'Lục Xung',
        tendency: 'Xung/Hình/Hại',
        severity: 'Cao',
        label: `${a.chi}–${b.chi} xung (${aLabel} & ${bLabel})`,
        detail: 'Chủ sự biến động, di chuyển, thay đổi kế hoạch hoặc va chạm trực diện.',
      });
    }
  }

  if (Math.abs(a.canIndex - b.canIndex) === 5) {
    out.push({
      type: 'Thiên Can Hợp',
      tendency: 'Hợp',
      severity: 'Trung bình',
      label: `${a.can}–${b.can} hợp (${aLabel} & ${bLabel})`,
      detail: 'Tăng tính gắn kết, hợp tác và hòa dịu mâu thuẫn ở tầng Thiên Can.',
    });
  }

  const lh = LUC_HOP_PAIRS.find(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (lh) {
    out.push({
      type: 'Lục Hợp',
      tendency: 'Hợp',
      severity: 'Trung bình',
      label: `${lh[2]} (${aLabel} & ${bLabel})`,
      detail: 'Tạo sự nâng đỡ, dễ đạt thỏa thuận và tìm được tiếng nói chung.',
    });
  }

  const bth = BAN_TAM_HOP_PAIRS.find(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (bth) {
    out.push({
      type: 'Bán Tam Hợp',
      tendency: 'Hợp',
      severity: 'Trung bình',
      label: `${bth[2]} (${aLabel} & ${bLabel})`,
      detail: 'Kết tụ mạnh dòng khí theo ngũ hành hợp cục, thúc đẩy xu thế rõ nét.',
    });
  }

  if (a.chiIndex === b.chiIndex && TU_HINH_BRANCHES.has(a.chiIndex)) {
    out.push({
      type: 'Tự Hình',
      tendency: 'Xung/Hình/Hại',
      severity: 'Trung bình',
      label: `${a.chi}–${b.chi} tự hình (${aLabel} & ${bLabel})`,
      detail: 'Dễ tự gây áp lực cho bản thân, do dự, cầu toàn quá mức hoặc tự làm rối việc.',
    });
  } else {
    const hinh = TUONG_HINH_PAIRS.find(
      ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
    );
    if (hinh) {
      out.push({
        type: 'Tương Hình',
        tendency: 'Xung/Hình/Hại',
        severity: 'Trung bình',
        label: `${hinh[2]} (${aLabel} & ${bLabel})`,
        detail: 'Gây áp lực nội tâm, dễ vướng thủ tục, điều khoản hoặc hiểu lầm về trách nhiệm.',
      });
    }
  }

  const hai = TUONG_HAI_PAIRS.some(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (hai) {
    out.push({
      type: 'Tương Hại',
      tendency: 'Xung/Hình/Hại',
      severity: 'Nhẹ',
      label: `${a.chi}–${b.chi} hại (${aLabel} & ${bLabel})`,
      detail: 'Dễ phát sinh hiểu lầm ngầm, trục trặc nhỏ hoặc cảm xúc nhạy cảm.',
    });
  }

  const pha = LUC_PHA_PAIRS.some(
    ([x, y]) => (a.chiIndex === x && b.chiIndex === y) || (a.chiIndex === y && b.chiIndex === x)
  );
  if (pha && !lh) {
    out.push({
      type: 'Lục Phá',
      tendency: 'Xung/Hình/Hại',
      severity: 'Nhẹ',
      label: `${a.chi}–${b.chi} phá (${aLabel} & ${bLabel})`,
      detail: 'Dễ hao hụt nhỏ, gián đoạn tiến độ hoặc phải làm lại khâu chi tiết.',
    });
  }

  return out;
}

function detectTriadInteractions(
  branchSet: Set<number>,
  requiredBranch?: number
): PillarInteraction[] {
  const out: PillarInteraction[] = [];
  TAM_HOI_GROUPS.forEach(([a, b, c, desc]) => {
    if (
      branchSet.has(a) &&
      branchSet.has(b) &&
      branchSet.has(c) &&
      (requiredBranch === undefined || requiredBranch === a || requiredBranch === b || requiredBranch === c)
    ) {
      out.push({
        type: 'Tam Hội',
        tendency: 'Hợp',
        severity: 'Cao',
        label: desc,
        detail: 'Tam Hội phương cục — lực tụ ngũ hành mạnh nhất, làm nghiêng hẳn cán cân khí cục.',
      });
    }
  });
  TAM_HOP_GROUPS.forEach(([a, b, c, desc]) => {
    if (
      branchSet.has(a) &&
      branchSet.has(b) &&
      branchSet.has(c) &&
      (requiredBranch === undefined || requiredBranch === a || requiredBranch === b || requiredBranch === c)
    ) {
      out.push({
        type: 'Tam Hợp',
        tendency: 'Hợp',
        severity: 'Cao',
        label: desc,
        detail: 'Hội đủ bộ Tam Hợp — tạo lực liên kết và cộng hưởng mạnh theo ngũ hành hợp cục.',
      });
    }
  });
  const tamHinhGroups: [number, number, number, string][] = [
    [2, 5, 8, 'Dần–Tỵ–Thân tam hình (Vô ân)'],
    [1, 10, 7, 'Sửu–Tuất–Mùi tam hình (Trì thế)'],
  ];
  tamHinhGroups.forEach(([a, b, c, desc]) => {
    if (
      branchSet.has(a) &&
      branchSet.has(b) &&
      branchSet.has(c) &&
      (requiredBranch === undefined || requiredBranch === a || requiredBranch === b || requiredBranch === c)
    ) {
      out.push({
        type: 'Tam Hình',
        tendency: 'Xung/Hình/Hại',
        severity: 'Cao',
        label: desc,
        detail: 'Hội đủ Tam Hình — áp lực lớn về pháp lý, sức khỏe, cảm xúc hoặc quan hệ, cần cẩn trọng tối đa.',
      });
    }
  });
  return out;
}

function getDieuHauInfo(monthChiIndex: number): DieuHauInfo {
  if ([11, 0, 1].includes(monthChiIndex)) {
    return {
      season: 'Mùa Đông (Thủy vượng)',
      climate: 'Hàn lạnh',
      priorityElement: 'hoa',
      note: 'Sinh tháng Đông khí lạnh — Điều Hầu ưu tiên hành Hỏa (Bính/Đinh Hỏa) làm ấm cục để sinh khí lưu thông.',
    };
  }
  if ([5, 6, 7].includes(monthChiIndex)) {
    return {
      season: 'Mùa Hạ (Hỏa vượng)',
      climate: 'Nhiệt táo',
      priorityElement: 'thuy',
      note: 'Sinh tháng Hạ khí nóng khô — Điều Hầu ưu tiên hành Thủy (Nhâm/Quý Thủy) nhuận cục, giải nhiệt.',
    };
  }
  if ([2, 3, 4].includes(monthChiIndex)) {
    return {
      season: 'Mùa Xuân (Mộc vượng)',
      climate: 'Ôn hòa (đầu xuân còn se lạnh)',
      priorityElement: monthChiIndex === 2 ? 'hoa' : null,
      note:
        monthChiIndex === 2
          ? 'Tháng Dần đầu xuân dư hàn chưa tan — có thêm Hỏa ấm cục rất thuận lợi.'
          : 'Khí mùa Xuân ôn hòa — chủ yếu lấy cân bằng Phù Ức làm trọng tâm.',
    };
  }
  return {
    season: 'Mùa Thu (Kim vượng)',
    climate: 'Mát khô (Kim khí sắc)',
    priorityElement: monthChiIndex === 10 ? 'thuy' : null,
    note:
      monthChiIndex === 10
        ? 'Tháng Tuất cuối thu thổ táo — nên có Thủy nhuận hoặc Mộc sơ thông.'
        : 'Khí mùa Thu lương táo — xét cân bằng Phù Ức kết hợp Hỏa/Thủy điều tiết.',
  };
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
  const khongVongChiIndices = getKhongVong(dayCC.canIndex, dayCC.chiIndex);
  const kvSet = new Set(khongVongChiIndices);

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
    isKhongVong: !isDay && kvSet.has(cc.chiIndex),
  });

  const pillars: [Pillar, Pillar, Pillar, Pillar] = [
    buildPillar('Trụ Năm', yearCC),
    buildPillar('Trụ Tháng', monthCC),
    buildPillar('Trụ Ngày', dayCC, true),
    buildPillar('Trụ Giờ', hourCC),
  ];

  const natalRelations: PillarInteraction[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      natalRelations.push(...checkPairInteraction(pillars[i].title, pillars[i].canChi, pillars[j].title, pillars[j].canChi));
    }
  }
  const branchSet = new Set(pillars.map((p) => p.canChi.chiIndex));
  natalRelations.push(...detectTriadInteractions(branchSet));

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

  const hasRoot = pillars.some((p) =>
    p.hiddenStems.some((hs) => hs.element === dayEl || hs.element === resourceEl)
  );

  const dieuHau = getDieuHauInfo(monthCC.chiIndex);

  let structure: StructureInfo;
  if (!hasRoot && supportRatio <= 18) {
    const dominant = [...elementStats].sort((a, b) => b.percent - a.percent)[0];
    structure = {
      type: 'Tòng Cách (Tiềm năng)',
      name: `Khả năng Tòng ${dominant.name}`,
      hasRoot: false,
      note: `Nhật Chủ không có gốc ở 4 Địa Chi và tỷ lệ trợ thân rất thấp (${supportRatio}%). Cần xét kỹ khả năng Tòng Cách (thuận theo hành ${dominant.name} cực vượng thay vì Phù Ức thông thường).`,
    };
  } else if (supportRatio >= 82) {
    structure = {
      type: 'Chuyên Vượng (Tiềm năng)',
      name: `Khả năng Chuyên Vượng hành ${ELEMENTS[dayEl].name}`,
      hasRoot: true,
      note: `Hành trợ thân áp đảo (${supportRatio}%). Nếu không bị Quan Sát xung phá mạnh, nên ưu tiên thuận thế tiết khí (${ELEMENTS[outputEl].name}) thay vì cưỡng khắc.`,
    };
  } else {
    structure = {
      type: 'Chính Cách',
      name: 'Chính Cách (Phù Ức + Điều Hầu)',
      hasRoot,
      note: hasRoot
        ? 'Nhật Chủ có gốc thông căn ở Địa Chi, luận theo Chính Cách kết hợp cân bằng Phù Ức và Điều Hầu.'
        : 'Nhật Chủ ít gốc ở Địa Chi, cần ưu tiên xem kỹ sự nâng đỡ của Thiên Can và Đại Vận.',
    };
  }

  let level: 'Thân Vượng' | 'Thân Nhược' | 'Trung Hòa';
  let explanation: string;
  let dung: ElementKey[];
  let ky: ElementKey[];

  if (structure.type === 'Tòng Cách (Tiềm năng)') {
    level = 'Thân Nhược';
    const sortedDesc = [...elementStats].filter((e) => e.key !== dayEl && e.key !== resourceEl).sort((a, b) => b.percent - a.percent);
    dung = [sortedDesc[0].key, sortedDesc[1].key];
    ky = [dayEl, resourceEl];
    explanation = `Thế cực nhược không gốc (${supportRatio}%) nghiêng về ${structure.name} — thuận theo dòng năng lượng chủ đạo (${ELEMENTS[dung[0]].name}, ${ELEMENTS[dung[1]].name}) sẽ hanh thông hơn cố gắng chống lại.`;
  } else if (supportRatio >= 54) {
    level = 'Thân Vượng';
    dung = [outputEl, wealthEl, officerEl];
    ky = [dayEl, resourceEl];
    explanation = `Hành trợ thân (${ELEMENTS[dayEl].name} & ${ELEMENTS[resourceEl].name}) chiếm ${supportRatio}%. Nội lực mạnh, tự chủ tốt; nên tiết khí hoặc rèn luyện qua hành ${ELEMENTS[outputEl].name}, ${ELEMENTS[wealthEl].name}, ${ELEMENTS[officerEl].name}.`;
  } else if (supportRatio <= 42) {
    level = 'Thân Nhược';
    dung = [resourceEl, dayEl];
    ky = [officerEl, wealthEl];
    explanation = `Hành trợ thân (${ELEMENTS[dayEl].name} & ${ELEMENTS[resourceEl].name}) chiếm ${supportRatio}%. Nên bồi đắp nền tảng và bổ sung hành ${ELEMENTS[resourceEl].name} & ${ELEMENTS[dayEl].name}.`;
  } else {
    level = 'Trung Hòa';
    const sorted = [...elementStats].sort((a, b) => a.percent - b.percent);
    dung = [sorted[0].key, sorted[1].key];
    ky = [sorted[4].key];
    explanation = `Hành trợ thân chiếm ${supportRatio}%, tạo thế cân bằng tương đối. Ưu tiên bổ khuyết hành đang thiếu kết hợp Điều Hầu theo mùa sinh.`;
  }

  if (dieuHau.priorityElement && !dung.includes(dieuHau.priorityElement) && structure.type === 'Chính Cách') {
    dung = [dieuHau.priorityElement, ...dung.slice(0, 2)];
  }

  const thanSat: ThanSatItem[] = [];
  const findPillarsWithChi = (chis: number[]) =>
    pillars.filter((p) => chis.includes(p.canChi.chiIndex)).map((p) => `${p.title} (${p.canChi.chi})`);

  const thienAtChis = THIEN_AT_TABLE[dayCanIndex] ?? [];
  const taHits = findPillarsWithChi(thienAtChis);
  if (taHits.length > 0) {
    thanSat.push({
      name: 'Thiên Ất Quý Nhân',
      chi: thienAtChis.map((c) => CHI[c]).join(', '),
      pillars: taHits,
      meaning: 'Quý nhân phù trợ, gặp hung hóa cát, dễ có người nâng đỡ lúc cần thiết.',
    });
  }

  const locChi = LOC_THAN_TABLE[dayCanIndex];
  const locHits = findPillarsWithChi([locChi]);
  if (locHits.length > 0) {
    thanSat.push({
      name: 'Lộc Thần',
      chi: CHI[locChi],
      pillars: locHits,
      meaning: 'Chủ nền tảng tài lộc tự thân, năng lực tự chủ kinh tế tốt.',
    });
  }

  const dnChi = DUONG_NHAN_TABLE[dayCanIndex];
  if (dnChi !== undefined) {
    const dnHits = findPillarsWithChi([dnChi]);
    if (dnHits.length > 0) {
      thanSat.push({
        name: 'Dương Nhận',
        chi: CHI[dnChi],
        pillars: dnHits,
        meaning: 'Ý chí quyết liệt, bản lĩnh mạnh; cần tiết chế nóng nảy và tránh xung đột trực diện.',
      });
    }
  }

  const dmChis = Array.from(new Set([getDichMa(yearCC.chiIndex), getDichMa(dayCC.chiIndex)]));
  const dmHits = findPillarsWithChi(dmChis);
  if (dmHits.length > 0) {
    thanSat.push({
      name: 'Dịch Mã',
      chi: dmChis.map((c) => CHI[c]).join(', '),
      pillars: dmHits,
      meaning: 'Chủ dịch chuyển, công tác xa, mở rộng địa bàn hoặc thay đổi môi trường.',
    });
  }

  const dhChis = Array.from(new Set([getDaoHoa(yearCC.chiIndex), getDaoHoa(dayCC.chiIndex)]));
  const dhHits = findPillarsWithChi(dhChis);
  if (dhHits.length > 0) {
    thanSat.push({
      name: 'Đào Hoa',
      chi: dhChis.map((c) => CHI[c]).join(', '),
      pillars: dhHits,
      meaning: 'Tăng duyên giao tiếp, sức hút cá nhân và sự khéo léo trong quan hệ.',
    });
  }

  const hcChis = Array.from(new Set([getHoaCai(yearCC.chiIndex), getHoaCai(dayCC.chiIndex)]));
  const hcHits = findPillarsWithChi(hcChis);
  if (hcHits.length > 0) {
    thanSat.push({
      name: 'Hoa Cái',
      chi: hcChis.map((c) => CHI[c]).join(', '),
      pillars: hcHits,
      meaning: 'Tư duy độc lập, có duyên với nghiên cứu chuyên sâu, nghệ thuật hoặc huyền học.',
    });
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
    khongVong: [CHI[khongVongChiIndices[0]], CHI[khongVongChiIndices[1]]],
    khongVongChiIndices,
    thanSat,
    dieuHau,
    structure,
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

  const natalBranchList = chart.pillars.map((p) => p.canChi.chiIndex);

  const luuNienInteractions: PillarInteraction[] = [];
  chart.pillars.forEach((p) => {
    luuNienInteractions.push(...checkPairInteraction(`Lưu Niên (${lnYearCC.label})`, lnYearCC, p.title, p.canChi));
  });
  if (activeDaiVan) {
    luuNienInteractions.push(
      ...checkPairInteraction(`Lưu Niên (${lnYearCC.label})`, lnYearCC, `Đại Vận (${activeDaiVan.canChi.label})`, activeDaiVan.canChi)
    );
  }
  const lnBranchSet = new Set([...natalBranchList, ...(activeDaiVan ? [activeDaiVan.canChi.chiIndex] : []), lnYearCC.chiIndex]);
  luuNienInteractions.push(...detectTriadInteractions(lnBranchSet, lnYearCC.chiIndex));

  const luuNguyetInteractions: PillarInteraction[] = [];
  chart.pillars.forEach((p) => {
    luuNguyetInteractions.push(...checkPairInteraction(`Lưu Nguyệt (${lnMonthCC.label})`, lnMonthCC, p.title, p.canChi));
  });
  luuNguyetInteractions.push(
    ...checkPairInteraction(`Lưu Nguyệt (${lnMonthCC.label})`, lnMonthCC, `Lưu Niên (${lnYearCC.label})`, lnYearCC)
  );

  const interactions: PillarInteraction[] = [];
  chart.pillars.forEach((p) => {
    interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, p.title, p.canChi));
  });
  if (activeDaiVan) {
    interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, `Đại Vận (${activeDaiVan.canChi.label})`, activeDaiVan.canChi));
  }
  interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, `Lưu Niên (${lnYearCC.label})`, lnYearCC));
  interactions.push(...checkPairInteraction('Lưu Nhật', lnDayCC, `Lưu Nguyệt (${lnMonthCC.label})`, lnMonthCC));

  const allBranches = new Set([
    ...natalBranchList,
    ...(activeDaiVan ? [activeDaiVan.canChi.chiIndex] : []),
    lnYearCC.chiIndex,
    lnMonthCC.chiIndex,
    lnDayCC.chiIndex,
  ]);
  interactions.push(...detectTriadInteractions(allBranches, lnDayCC.chiIndex));

  const luuNhatThanSat: string[] = [];
  if ((THIEN_AT_TABLE[dayCanIdx] ?? []).includes(lnDayCC.chiIndex)) {
    luuNhatThanSat.push('Thiên Ất Quý Nhân (dễ có quý nhân giúp đỡ)');
  }
  if (LOC_THAN_TABLE[dayCanIdx] === lnDayCC.chiIndex) {
    luuNhatThanSat.push('Lộc Thần (thuận lợi thu nhập, chủ động)');
  }
  if (DUONG_NHAN_TABLE[dayCanIdx] === lnDayCC.chiIndex) {
    luuNhatThanSat.push('Dương Nhận (quyết liệt nhưng dễ nóng vội, hao tài)');
  }
  if (lnDayCC.chiIndex === getDichMa(chart.pillars[0].canChi.chiIndex) || lnDayCC.chiIndex === getDichMa(chart.pillars[2].canChi.chiIndex)) {
    luuNhatThanSat.push('Dịch Mã (di chuyển, đi lại, xử lý việc gấp)');
  }
  if (lnDayCC.chiIndex === getDaoHoa(chart.pillars[0].canChi.chiIndex) || lnDayCC.chiIndex === getDaoHoa(chart.pillars[2].canChi.chiIndex)) {
    luuNhatThanSat.push('Đào Hoa (giao tiếp cởi mở, nhân duyên)');
  }

  const kvSet = new Set(chart.khongVongChiIndices);
  const khongVongHits: string[] = [];
  if (activeDaiVan && kvSet.has(activeDaiVan.canChi.chiIndex)) {
    khongVongHits.push(`Đại Vận ${activeDaiVan.canChi.label} gặp Không Vong`);
  }
  if (kvSet.has(lnYearCC.chiIndex)) {
    khongVongHits.push(`Lưu Niên ${lnYearCC.label} gặp Không Vong`);
  }
  if (kvSet.has(lnMonthCC.chiIndex)) {
    khongVongHits.push(`Lưu Nguyệt ${lnMonthCC.label} gặp Không Vong`);
  }
  if (kvSet.has(lnDayCC.chiIndex)) {
    khongVongHits.push(`Lưu Nhật ${lnDayCC.label} gặp Không Vong (dễ hụt hẫng hoặc kết quả chưa trọn vẹn)`);
  }

  let score = 0;
  if (canRole === 'Dụng/Hỷ Thần') score += 0.7;
  if (canRole === 'Kỵ Thần') score -= 0.7;
  if (chiRole === 'Dụng/Hỷ Thần') score += 0.9;
  if (chiRole === 'Kỵ Thần') score -= 0.9;

  interactions.forEach((it) => {
    if (it.type === 'Thiên Khắc Địa Xung') score -= 1.2;
    else if (it.type === 'Lục Xung' || it.type === 'Tam Hình') score -= 0.7;
    else if (it.type === 'Tương Hình' || it.type === 'Tự Hình' || it.type === 'Tương Hại' || it.type === 'Lục Phá') score -= 0.35;
    else if (it.tendency === 'Hợp') score += 0.35;
  });

  if (luuNhatThanSat.some((s) => s.startsWith('Thiên Ất'))) score += 0.5;
  if (kvSet.has(lnDayCC.chiIndex)) score -= 0.25;

  const clampedScore = Math.max(-2, Math.min(2, Math.round(score)));
  const finalTone: BaziTimingResult['tone'] =
    clampedScore >= 1 ? 'Thuận lợi' : clampedScore <= -1 ? 'Cẩn trọng' : 'Cân bằng';

  const summary = `Lưu Nhật ${lnDayCC.label} (${luuNhat.tenGod}) — Can ${ELEMENTS[lnDayCC.canElement].name} (${canRole}), Chi ${CHI[lnDayCC.chiIndex]}·${ELEMENTS[lnDayCC.chiElement].name} (${chiRole}). Phát hiện ${interactions.length} tương tác Lưu Nhật, ${luuNienInteractions.length} tương tác Lưu Niên. Trạng thái Bát Tự: ${finalTone}.`;

  return {
    targetDateStr: `${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear}`,
    solarTerm: getSolarTermName(jdTarget, 12, 7),
    daiVan: activeDaiVan,
    luuNien,
    luuNguyet,
    luuNhat,
    canRole,
    chiRole,
    luuNienInteractions,
    luuNguyetInteractions,
    interactions,
    luuNhatThanSat,
    khongVongHits,
    score: clampedScore,
    tone: finalTone,
    summary,
  };
}
