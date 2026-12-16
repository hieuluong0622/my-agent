/**
 * Tử Vi Đẩu Số Engine — Nam Phái (Tam Hợp & Cách Cục) + Bắc Phái (Phi Tinh Tứ Hóa) + 5-Layer Ứng Kỳ
 * Computes 12 Palaces (Thiên Bàn), Cục, Mệnh/Thân, 14 Major Stars with Brightness,
 * Extended Auxiliary Stars (Vòng Thái Tuế, Vòng Bác Sĩ, Lục Cát, Lục Sát, Đào Hồng, Khốc Hư, Long Phượng...),
 * Cách Cục detection, Bắc Phái Phi Tinh Tứ Hóa (Ly Tâm / Hướng Tâm), and 5-Layer Timing (Bản Mệnh → Đại Vận → Lưu Niên → Lưu Nguyệt → Lưu Nhật).
 */

import {
  CAN,
  CHI,
  CHI_HAN,
  ELEMENTS,
  type ElementKey,
  type CanChi,
  type LunarDate,
  convertSolar2Lunar,
  getDayCanChi,
  getElementRelation,
  getHourCanChi,
  getMonthCanChi,
  getNapAm,
  getYearCanChi,
} from './lunar';

export type Gender = 'nam' | 'nu';

export interface TuViInput {
  name: string;
  day: number;
  month: number;
  year: number;
  hourIndex: number; // 0 = Tý .. 11 = Hợi
  gender: Gender;
  viewYear: number;
}

export type StarCategory = 'chinh' | 'cat' | 'sat' | 'hoa' | 'trangSinh' | 'thaiTue' | 'bacSi';

export interface StarItem {
  name: string;
  category: StarCategory;
  element: ElementKey;
  brightness?: 'M' | 'V' | 'Đ' | 'B' | 'H';
  tuHoa?: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
}

export interface Palace {
  chiIndex: number; // 0 = Tý .. 11 = Hợi
  chi: string;
  chiHan: string;
  canIndex: number;
  can: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  daiVan: number;
  stars: StarItem[];
  hasTuan: boolean;
  hasTriet: boolean;
}

export interface PhiHoaLink {
  hoaType: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
  starName: string;
  fromChiIndex: number;
  toChiIndex: number;
  toPalaceName: string;
  toChi: string;
  selfType: 'none' | 'lyTam' | 'huongTam'; // Tự Hóa Ly Tâm (chính cung) / Hướng Tâm (xung chiếu)
}

export interface CachCucItem {
  name: string;
  tendency: 'Cát' | 'Trung tính' | 'Thử thách';
  description: string;
}

export interface TuViChart {
  input: TuViInput;
  lunar: LunarDate;
  yearCanChi: CanChi;
  monthCanChi: CanChi;
  dayCanChi: CanChi;
  hourCanChi: CanChi;
  amDuong: string;
  banMenh: { name: string; element: ElementKey };
  cuc: { name: string; number: number; element: ElementKey };
  menhChiIndex: number;
  thanChiIndex: number;
  palaces: Palace[]; // Indexed 0..11 by chiIndex
  tuHoaMap: Record<string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'>;
  cachCuc: CachCucItem[];
  overview: {
    menhCucRelation: string;
    amDuongNote: string;
    menhSummary: string;
    thanSummary: string;
    taiQuanSummary: string;
    phuTheSummary: string;
  };
}

export interface TuViTimingResult {
  targetDateStr: string;
  targetLunar: LunarDate;
  targetYearCanChi: CanChi;
  targetDayCanChi: CanChi;
  age: number; // Tuổi âm (tuổi mụ)
  daiVanPalace: Palace;
  luuNienPalace: Palace;
  luuNguyetPalace: Palace;
  luuNhatPalace: Palace;
  daiVanPhiHoa: PhiHoaLink[];
  luuNienPhiHoa: PhiHoaLink[];
  luuNhatPhiHoa: PhiHoaLink[];
  activations: string[];
  score: number; // -2..+2
  tone: 'Thuận lợi' | 'Cân bằng' | 'Cẩn trọng';
  summary: string;
}

const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

const CUC_BY_ELEMENT: Record<ElementKey, { name: string; number: number; element: ElementKey }> = {
  thuy: { name: 'Thủy Nhị Cục', number: 2, element: 'thuy' },
  moc: { name: 'Mộc Tam Cục', number: 3, element: 'moc' },
  kim: { name: 'Kim Tứ Cục', number: 4, element: 'kim' },
  tho: { name: 'Thổ Ngũ Cục', number: 5, element: 'tho' },
  hoa: { name: 'Hỏa Lục Cục', number: 6, element: 'hoa' },
};

type Brightness = 'M' | 'V' | 'Đ' | 'B' | 'H';
const MAJOR_STAR_META: Record<string, { element: ElementKey; brightness: Brightness[] }> = {
  'Tử Vi':       { element: 'tho',  brightness: ['B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'] },
  'Thiên Cơ':    { element: 'moc',  brightness: ['M', 'H', 'Đ', 'V', 'M', 'B', 'M', 'H', 'Đ', 'V', 'M', 'B'] },
  'Thái Dương':  { element: 'hoa',  brightness: ['H', 'H', 'V', 'M', 'V', 'V', 'M', 'Đ', 'B', 'H', 'H', 'H'] },
  'Vũ Khúc':     { element: 'kim',  brightness: ['V', 'M', 'Đ', 'B', 'M', 'B', 'V', 'M', 'Đ', 'B', 'M', 'B'] },
  'Thiên Đồng':  { element: 'thuy', brightness: ['V', 'H', 'B', 'M', 'B', 'M', 'H', 'H', 'V', 'B', 'B', 'M'] },
  'Liêm Trinh':  { element: 'hoa',  brightness: ['B', 'Đ', 'M', 'H', 'V', 'H', 'B', 'Đ', 'M', 'H', 'V', 'H'] },
  'Thiên Phủ':   { element: 'tho',  brightness: ['M', 'M', 'M', 'B', 'M', 'Đ', 'V', 'M', 'Đ', 'B', 'M', 'Đ'] },
  'Thái Âm':     { element: 'thuy', brightness: ['M', 'M', 'H', 'H', 'H', 'H', 'H', 'Đ', 'V', 'M', 'M', 'M'] },
  'Tham Lang':   { element: 'thuy', brightness: ['V', 'M', 'B', 'H', 'M', 'H', 'V', 'M', 'B', 'H', 'M', 'H'] },
  'Cự Môn':      { element: 'thuy', brightness: ['V', 'H', 'M', 'M', 'B', 'B', 'V', 'H', 'M', 'M', 'B', 'V'] },
  'Thiên Tướng': { element: 'thuy', brightness: ['M', 'Đ', 'M', 'H', 'V', 'Đ', 'M', 'Đ', 'M', 'H', 'V', 'Đ'] },
  'Thiên Lương': { element: 'moc',  brightness: ['M', 'V', 'M', 'M', 'V', 'H', 'M', 'V', 'H', 'Đ', 'V', 'H'] },
  'Thất Sát':    { element: 'kim',  brightness: ['M', 'Đ', 'M', 'H', 'H', 'B', 'M', 'Đ', 'M', 'H', 'H', 'B'] },
  'Phá Quân':    { element: 'thuy', brightness: ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'] },
};

// Tứ Hóa by Can index (0=Giáp .. 9=Quý): [Lộc, Quyền, Khoa, Kỵ]
export const TU_HOA_TABLE: [string, string, string, string][] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],   // Giáp
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],       // Ất
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // Bính
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],       // Đinh
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],       // Mậu
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],   // Kỷ
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],    // Canh
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],     // Tân
  ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],         // Nhâm
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],        // Quý
];

const TRANG_SINH_12 = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

const THAI_TUE_12: { name: string; isMalefic: boolean }[] = [
  { name: 'Thái Tuế', isMalefic: false },
  { name: 'Thiếu Dương', isMalefic: false },
  { name: 'Tang Môn', isMalefic: true },
  { name: 'Thiếu Âm', isMalefic: false },
  { name: 'Quan Phù', isMalefic: true },
  { name: 'Tử Phù', isMalefic: true },
  { name: 'Tuế Phá', isMalefic: true },
  { name: 'Long Đức', isMalefic: false },
  { name: 'Bạch Hổ', isMalefic: true },
  { name: 'Phúc Đức', isMalefic: false },
  { name: 'Điếu Khách', isMalefic: true },
  { name: 'Trực Phù', isMalefic: true },
];

const BAC_SI_12: { name: string; isMalefic: boolean }[] = [
  { name: 'Bác Sĩ', isMalefic: false },
  { name: 'Lực Sĩ', isMalefic: false },
  { name: 'Thanh Long', isMalefic: false },
  { name: 'Tiểu Hao', isMalefic: true },
  { name: 'Tướng Quân', isMalefic: false },
  { name: 'Tấu Thư', isMalefic: false },
  { name: 'Phi Liêm', isMalefic: true },
  { name: 'Hỷ Thần', isMalefic: false },
  { name: 'Bệnh Phù', isMalefic: true },
  { name: 'Đại Hao', isMalefic: true },
  { name: 'Phục Binh', isMalefic: true },
  { name: 'Quan Phủ', isMalefic: true },
];

const MAJOR_STAR_DESC: Record<string, string> = {
  'Tử Vi': 'Đế tinh chủ quyền uy, bản lĩnh lãnh đạo, tự tôn cao và có khí chất che chở người khác. Cần hội Tả Hữu, Khôi Việt để phát huy trọn vẹn.',
  'Thiên Cơ': 'Sao trí tuệ, mưu lược, nhanh nhạy và linh hoạt. Giỏi phân tích, lập kế hoạch nhưng dễ suy nghĩ nhiều và thay đổi hướng đi.',
  'Thái Dương': 'Quang minh chính đại, nhiệt huyết, trọng danh dự và thích cống hiến. Sáng ở cung Dần–Ngọ, phù hợp vai trò dẫn dắt, truyền cảm hứng.',
  'Vũ Khúc': 'Tài tinh cương nghị, quyết đoán, thực tế và có năng lực quản lý tài chính, kinh doanh. Đôi khi hơi cứng rắn trong giao tiếp.',
  'Thiên Đồng': 'Phúc tinh hiền hòa, lạc quan, giàu cảm xúc nghệ thuật và thích cuộc sống an nhàn, dễ thích nghi với hoàn cảnh mới.',
  'Liêm Trinh': 'Chủ khí chất mạnh mẽ, cầu toàn, cá tính rõ nét và có tài tổ chức, ngoại giao. Khi đắc địa dễ thành công lớn trong sự nghiệp.',
  'Thiên Phủ': 'Nam Đẩu tài khố tinh, điềm đạm, bao dung, giỏi tích lũy và giữ gìn thành quả. Tạo nền tảng vững chắc về vật chất lẫn uy tín.',
  'Thái Âm': 'Chủ sự tinh tế, ôn nhu, giàu trực giác và năng lực tích sản, bất động sản. Sáng ở cung Thân–Tý, thuận lợi về tài chính bền vững.',
  'Tham Lang': 'Đa tài, giao tiếp khéo léo, giàu khát vọng và có duyên với nghệ thuật, kinh doanh, mở rộng quan hệ xã hội.',
  'Cự Môn': 'Chủ ngôn ngữ, tư duy phản biện sắc bén và khả năng nghiên cứu chuyên sâu. Hợp với nghề tư vấn, pháp lý, giảng dạy, truyền thông.',
  'Thiên Tướng': 'Ấn tinh trung hậu, công bằng, trọng chữ tín và có tài phò tá, điều phối. Được nhiều người tin cậy giao trọng trách.',
  'Thiên Lương': 'Ấm tinh nhân hậu, chững chạc, thích che chở và giúp đỡ người khác. Có duyên với y dược, giáo dục, nghiên cứu và quản trị rủi ro.',
  'Thất Sát': 'Tướng tinh quyết liệt, dũng cảm, độc lập và sẵn sàng tiên phong khai phá. Cuộc đời thường có những bước ngoặt lớn tạo nên bản lĩnh.',
  'Phá Quân': 'Chủ sự đột phá, cải cách, dám nghĩ dám làm và không ngại thay đổi. Hợp với vai trò tiên phong, khởi nghiệp hoặc tái cấu trúc.',
};

const PALACE_ROLE_DESC: Record<string, string> = {
  'Mệnh': 'Cung gốc phản ánh cốt cách, tư duy, khí chất và xu hướng vận mệnh tổng thể.',
  'Phụ Mẫu': 'Phản ánh mối duyên với cha mẹ, bậc trưởng bối và nền tảng giáo dục gia đình.',
  'Phúc Đức': 'Thể hiện đời sống tinh thần, phúc phần dòng họ và cảm giác bình an nội tâm.',
  'Điền Trạch': 'Liên quan đến nhà cửa, đất đai, không gian sống và khả năng tích lũy tài sản cố định.',
  'Quan Lộc': 'Phản ánh con đường công danh, nghề nghiệp, phong cách làm việc và vị thế xã hội.',
  'Nô Bộc': 'Thể hiện mối quan hệ bạn bè, đồng nghiệp, cộng sự và sự hỗ trợ từ bên ngoài.',
  'Thiên Di': 'Cho thấy khả năng xuất ngoại, giao tiếp xã hội và vận hội khi đi xa lập nghiệp.',
  'Tật Ách': 'Lưu ý về thể chất, sức khỏe, tâm lý và cách phòng ngừa căng thẳng.',
  'Tài Bạch': 'Thể hiện cách kiếm tiền, quản lý dòng tiền và cơ hội gia tăng tài chính.',
  'Tử Tức': 'Phản ánh duyên con cái, thế hệ kế thừa hoặc học trò, dự án tâm huyết.',
  'Phu Thê': 'Thể hiện duyên tình cảm, tiêu chí chọn bạn đời và sự hòa hợp trong hôn nhân.',
  'Huynh Đệ': 'Phản ánh mối quan hệ anh chị em, cộng sự thân thiết và năng lực hợp tác.',
};

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function getTuViPosition(lunarDay: number, cucNum: number): number {
  const rem = lunarDay % cucNum;
  let quot = Math.floor(lunarDay / cucNum);
  if (rem === 0) {
    return mod12(2 + quot - 1);
  }
  const x = cucNum - rem;
  quot = (lunarDay + x) / cucNum;
  if (x % 2 === 1) {
    return mod12(2 + quot - 1 - x);
  }
  return mod12(2 + quot - 1 + x);
}

/**
 * Bắc Phái Phi Tinh Tứ Hóa: launches 4 transformations (Lộc, Quyền, Khoa, Kỵ)
 * from a given Can index and resolves which palace each star resides in.
 */
export function getPhiHoaFromCan(
  canIndex: number,
  fromChiIndex: number,
  palaces: Palace[]
): PhiHoaLink[] {
  const stars4 = TU_HOA_TABLE[((canIndex % 10) + 10) % 10];
  const hoaTypes: ('Lộc' | 'Quyền' | 'Khoa' | 'Kỵ')[] = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'];
  const oppChi = mod12(fromChiIndex + 6);

  return stars4.map((starName, idx) => {
    const target = palaces.find((p) => p.stars.some((s) => s.name === starName)) ?? palaces[fromChiIndex];
    let selfType: PhiHoaLink['selfType'] = 'none';
    if (target.chiIndex === fromChiIndex) selfType = 'lyTam';
    else if (target.chiIndex === oppChi) selfType = 'huongTam';

    return {
      hoaType: hoaTypes[idx],
      starName,
      fromChiIndex,
      toChiIndex: target.chiIndex,
      toPalaceName: target.palaceName,
      toChi: target.chi,
      selfType,
    };
  });
}

function detectCachCuc(palaces: Palace[], menhChiIndex: number): CachCucItem[] {
  const result: CachCucItem[] = [];
  const tamHopSet = new Set([menhChiIndex, mod12(menhChiIndex + 4), mod12(menhChiIndex + 8)]);
  const tamPhuongSet = new Set([...tamHopSet, mod12(menhChiIndex + 6)]);

  const hasIn = (set: Set<number>, name: string) =>
    Array.from(set).some((ci) => palaces[ci].stars.some((s) => s.name === name));

  const menhStars = palaces[menhChiIndex].stars.map((s) => s.name);

  if (
    hasIn(tamHopSet, 'Tử Vi') &&
    hasIn(tamHopSet, 'Thiên Phủ') &&
    hasIn(tamHopSet, 'Vũ Khúc') &&
    hasIn(tamHopSet, 'Thiên Tướng')
  ) {
    result.push({
      name: 'Tử Phủ Vũ Tướng',
      tendency: 'Cát',
      description: 'Cách cục lãnh đạo, quản trị và tài chính vững chắc; có năng lực xây dựng nền tảng bền lâu.',
    });
  }

  if (hasIn(tamHopSet, 'Thất Sát') && hasIn(tamHopSet, 'Phá Quân') && hasIn(tamHopSet, 'Tham Lang')) {
    result.push({
      name: 'Sát Phá Tham',
      tendency: 'Trung tính',
      description: 'Cách cục khai phá, hành động mạnh, ưa đột phá và biến động; hợp tiên phong, kinh doanh hoặc tái cấu trúc.',
    });
  }

  if (
    hasIn(tamHopSet, 'Thiên Cơ') &&
    hasIn(tamHopSet, 'Thái Âm') &&
    hasIn(tamHopSet, 'Thiên Đồng') &&
    hasIn(tamHopSet, 'Thiên Lương')
  ) {
    result.push({
      name: 'Cơ Nguyệt Đồng Lương',
      tendency: 'Cát',
      description: 'Cách cục mưu lược, chuyên môn sâu và ổn định; hợp nghiên cứu, quản trị, công chức hoặc cố vấn.',
    });
  }

  if (menhStars.includes('Cự Môn') && menhStars.includes('Thái Dương')) {
    result.push({
      name: 'Cự Nhật Đồng Cung',
      tendency: 'Cát',
      description: 'Tư duy sắc bén kết hợp uy tín và sức lan tỏa; thuận lợi trong truyền thông, pháp lý, giảng dạy.',
    });
  }

  const hoaInTamPhuong = new Set(
    Array.from(tamPhuongSet)
      .flatMap((ci) => palaces[ci].stars)
      .map((s) => s.tuHoa)
      .filter(Boolean)
  );
  if (hoaInTamPhuong.has('Lộc') && hoaInTamPhuong.has('Quyền') && hoaInTamPhuong.has('Khoa')) {
    result.push({
      name: 'Tam Kỳ Gia Hội (Khoa – Quyền – Lộc)',
      tendency: 'Cát',
      description: 'Tam phương tứ chính hội đủ Hóa Lộc, Hóa Quyền, Hóa Khoa — đại cách về danh vọng, tài lộc và quý nhân.',
    });
  }

  const satCount = Array.from(tamPhuongSet)
    .flatMap((ci) => palaces[ci].stars)
    .filter((s) => ['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh'].includes(s.name)).length;
  if (satCount >= 4) {
    result.push({
      name: 'Sát Tinh Hội Chiếu Mạnh',
      tendency: 'Thử thách',
      description: `Tam phương hội ${satCount} Lục Sát tinh — tăng áp lực cạnh tranh và biến cố bất ngờ, nhưng cũng rèn ý chí sắt đá.`,
    });
  }

  if (result.length === 0) {
    result.push({
      name: 'Cách Cục Bình Hòa',
      tendency: 'Trung tính',
      description: 'Lá số cân bằng giữa nội lực và hoàn cảnh, vận trình biến chuyển rõ rệt theo từng Đại Vận và Lưu Niên.',
    });
  }
  return result;
}

export function calculateTuVi(input: TuViInput): TuViChart {
  const lunar = convertSolar2Lunar(input.day, input.month, input.year, 7);
  const yearCanChi = getYearCanChi(lunar.year);
  const monthCanChi = getMonthCanChi(yearCanChi.canIndex, lunar.month);
  const dayCanChi = getDayCanChi(lunar.jd);
  const hourCanChi = getHourCanChi(dayCanChi.canIndex, input.hourIndex);

  const isYangYear = yearCanChi.canIndex % 2 === 0;
  const amDuong = `${isYangYear ? 'Dương' : 'Âm'} ${input.gender === 'nam' ? 'Nam' : 'Nữ'}`;
  const isClockwise = (isYangYear && input.gender === 'nam') || (!isYangYear && input.gender === 'nu');

  const menhChiIndex = mod12(2 + (lunar.month - 1) - input.hourIndex);
  const thanChiIndex = mod12(2 + (lunar.month - 1) + input.hourIndex);

  const danCanIndex = ((yearCanChi.canIndex % 5) * 2 + 2) % 10;
  const palaceCanIndices: number[] = Array.from({ length: 12 }, (_, chiIdx) => {
    const stepsFromDan = mod12(chiIdx - 2);
    return (danCanIndex + stepsFromDan) % 10;
  });

  const menhNapAm = getNapAm(palaceCanIndices[menhChiIndex], menhChiIndex);
  const cuc = CUC_BY_ELEMENT[menhNapAm.element];

  const tuanStart = mod12(yearCanChi.chiIndex - yearCanChi.canIndex + 10);
  const tuanSet = new Set([tuanStart, mod12(tuanStart + 1)]);

  const trietPairs: [number, number][] = [
    [8, 9],
    [6, 7],
    [4, 5],
    [2, 3],
    [0, 1],
  ];
  const trietSet = new Set(trietPairs[yearCanChi.canIndex % 5]);

  const [locStar, quyenStar, khoaStar, kyStar] = TU_HOA_TABLE[yearCanChi.canIndex];
  const tuHoaMap: Record<string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'> = {
    [locStar]: 'Lộc',
    [quyenStar]: 'Quyền',
    [khoaStar]: 'Khoa',
    [kyStar]: 'Kỵ',
  };

  const palaces: Palace[] = Array.from({ length: 12 }, (_, chiIdx) => {
    const offsetFromMenh = mod12(chiIdx - menhChiIndex);
    const daiVanStep = isClockwise ? offsetFromMenh : mod12(menhChiIndex - chiIdx);
    const daiVan = cuc.number + daiVanStep * 10;

    return {
      chiIndex: chiIdx,
      chi: CHI[chiIdx],
      chiHan: CHI_HAN[chiIdx],
      canIndex: palaceCanIndices[chiIdx],
      can: CAN[palaceCanIndices[chiIdx]],
      palaceName: PALACE_NAMES[offsetFromMenh],
      isMenh: chiIdx === menhChiIndex,
      isThan: chiIdx === thanChiIndex,
      daiVan,
      stars: [],
      hasTuan: tuanSet.has(chiIdx),
      hasTriet: trietSet.has(chiIdx),
    };
  });

  const addStar = (chiIdx: number, name: string, category: StarCategory, element: ElementKey) => {
    const c = mod12(chiIdx);
    const meta = MAJOR_STAR_META[name];
    palaces[c].stars.push({
      name,
      category,
      element,
      brightness: meta ? meta.brightness[c] : undefined,
      tuHoa: tuHoaMap[name],
    });
  };

  // 1. 14 Major Stars
  const tuViPos = getTuViPosition(lunar.day, cuc.number);
  addStar(tuViPos, 'Tử Vi', 'chinh', 'tho');
  addStar(tuViPos - 1, 'Thiên Cơ', 'chinh', 'moc');
  addStar(tuViPos - 3, 'Thái Dương', 'chinh', 'hoa');
  addStar(tuViPos - 4, 'Vũ Khúc', 'chinh', 'kim');
  addStar(tuViPos - 5, 'Thiên Đồng', 'chinh', 'thuy');
  addStar(tuViPos - 8, 'Liêm Trinh', 'chinh', 'hoa');

  const thienPhuPos = mod12(4 - tuViPos);
  addStar(thienPhuPos, 'Thiên Phủ', 'chinh', 'tho');
  addStar(thienPhuPos + 1, 'Thái Âm', 'chinh', 'thuy');
  addStar(thienPhuPos + 2, 'Tham Lang', 'chinh', 'thuy');
  addStar(thienPhuPos + 3, 'Cự Môn', 'chinh', 'thuy');
  addStar(thienPhuPos + 4, 'Thiên Tướng', 'chinh', 'thuy');
  addStar(thienPhuPos + 5, 'Thiên Lương', 'chinh', 'moc');
  addStar(thienPhuPos + 6, 'Thất Sát', 'chinh', 'kim');
  addStar(thienPhuPos + 10, 'Phá Quân', 'chinh', 'thuy');

  // 2. Lục Cát, Lộc Tồn, Kình Đà, Khôi Việt
  addStar(4 + (lunar.month - 1), 'Tả Phù', 'cat', 'tho');
  addStar(10 - (lunar.month - 1), 'Hữu Bật', 'cat', 'thuy');
  addStar(10 - input.hourIndex, 'Văn Xương', 'cat', 'kim');
  addStar(4 + input.hourIndex, 'Văn Khúc', 'cat', 'thuy');

  const locTonTable = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonPos = locTonTable[yearCanChi.canIndex];
  addStar(locTonPos, 'Lộc Tồn', 'cat', 'tho');
  addStar(locTonPos + 1, 'Kình Dương', 'sat', 'kim');
  addStar(locTonPos - 1, 'Đà La', 'sat', 'kim');

  const khoiTable = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3];
  const vietTable = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];
  addStar(khoiTable[yearCanChi.canIndex], 'Thiên Khôi', 'cat', 'hoa');
  addStar(vietTable[yearCanChi.canIndex], 'Thiên Việt', 'cat', 'hoa');

  // 3. Lục Sát (Không Kiếp, Hỏa Linh)
  addStar(11 - input.hourIndex, 'Địa Không', 'sat', 'hoa');
  addStar(11 + input.hourIndex, 'Địa Kiếp', 'sat', 'hoa');

  const hoaStartMap: Record<number, number> = { 2: 1, 6: 1, 10: 1, 8: 2, 0: 2, 4: 2, 5: 3, 9: 3, 1: 3, 11: 9, 3: 9, 7: 9 };
  const linhStartMap: Record<number, number> = { 2: 3, 6: 3, 10: 3, 8: 10, 0: 10, 4: 10, 5: 10, 9: 10, 1: 10, 11: 10, 3: 10, 7: 10 };
  const dir = isClockwise ? 1 : -1;
  addStar(hoaStartMap[yearCanChi.chiIndex] + dir * input.hourIndex, 'Hỏa Tinh', 'sat', 'hoa');
  addStar(linhStartMap[yearCanChi.chiIndex] - dir * input.hourIndex, 'Linh Tinh', 'sat', 'hoa');

  // 4. Extended Nam Phái Auxiliary Stars (Mã, Đào, Hồng, Hỷ, Khốc Hư, Long Phượng, Thai Cáo, Quan Phúc, Hình Riêu)
  const thienMaMap = [2, 11, 8, 5];
  const daoHoaMap = [9, 6, 3, 0];
  const groupIdx = yearCanChi.chiIndex % 4;
  addStar(thienMaMap[groupIdx], 'Thiên Mã', 'cat', 'hoa');
  addStar(daoHoaMap[groupIdx], 'Đào Hoa', 'cat', 'moc');
  addStar(3 - yearCanChi.chiIndex, 'Hồng Loan', 'cat', 'thuy');
  addStar(9 - yearCanChi.chiIndex, 'Thiên Hỷ', 'cat', 'thuy');

  addStar(6 - yearCanChi.chiIndex, 'Thiên Khốc', 'sat', 'kim');
  addStar(6 + yearCanChi.chiIndex, 'Thiên Hư', 'sat', 'thuy');
  addStar(4 + yearCanChi.chiIndex, 'Long Trì', 'cat', 'thuy');
  addStar(10 - yearCanChi.chiIndex, 'Phượng Các', 'cat', 'tho');
  addStar(6 + input.hourIndex, 'Thai Phụ', 'cat', 'kim');
  addStar(2 + input.hourIndex, 'Phong Cáo', 'cat', 'tho');
  addStar(9 + (lunar.month - 1), 'Thiên Hình', 'sat', 'hoa');
  addStar(1 + (lunar.month - 1), 'Thiên Riêu', 'sat', 'thuy');

  const thienQuanTable = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];
  const thienPhucTable = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];
  addStar(thienQuanTable[yearCanChi.canIndex], 'Thiên Quan', 'cat', 'hoa');
  addStar(thienPhucTable[yearCanChi.canIndex], 'Thiên Phúc', 'cat', 'tho');

  // 5. Vòng Thái Tuế (12 stars clockwise from yearChi)
  for (let i = 0; i < 12; i++) {
    const item = THAI_TUE_12[i];
    addStar(yearCanChi.chiIndex + i, item.name, 'thaiTue', item.isMalefic ? 'hoa' : 'tho');
  }

  // 6. Vòng Bác Sĩ (12 stars from Lộc Tồn, clockwise if Dương Nam/Âm Nữ)
  for (let i = 0; i < 12; i++) {
    const item = BAC_SI_12[i];
    const pos = isClockwise ? mod12(locTonPos + i) : mod12(locTonPos - i);
    addStar(pos, item.name, 'bacSi', item.isMalefic ? 'hoa' : 'thuy');
  }

  // 7. Vòng Tràng Sinh from Cục
  const trangSinhStart: Record<number, number> = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
  const tsStart = trangSinhStart[cuc.number];
  for (let i = 0; i < 12; i++) {
    const pos = isClockwise ? mod12(tsStart + i) : mod12(tsStart - i);
    addStar(pos, TRANG_SINH_12[i], 'trangSinh', 'tho');
  }

  const cachCuc = detectCachCuc(palaces, menhChiIndex);

  // Commentary
  const banMenh = yearCanChi.napAm;
  const rel = getElementRelation(cuc.element, banMenh.element);
  const relTextMap: Record<typeof rel, string> = {
    sinh: `Cục sinh Mệnh (${ELEMENTS[cuc.element].name} sinh ${ELEMENTS[banMenh.element].name}) — hoàn cảnh bên ngoài thuận lợi, dễ gặp quý nhân nâng đỡ và có nhiều cơ hội phát triển.`,
    binhHoa: `Cục và Mệnh bình hòa (cùng hành ${ELEMENTS[banMenh.element].name}) — nhịp sống ổn định, dễ hòa nhập với môi trường xung quanh.`,
    duocSinh: `Mệnh sinh Cục (${ELEMENTS[banMenh.element].name} sinh ${ELEMENTS[cuc.element].name}) — bạn thường chủ động cống hiến, bỏ nhiều tâm sức cho công việc và tập thể.`,
    biKhac: `Mệnh khắc Cục (${ELEMENTS[banMenh.element].name} khắc ${ELEMENTS[cuc.element].name}) — có ý chí tự chủ, biết xoay chuyển tình thế bằng năng lực cá nhân.`,
    khac: `Cục khắc Mệnh (${ELEMENTS[cuc.element].name} khắc ${ELEMENTS[banMenh.element].name}) — giai đoạn đầu thường gặp thử thách từ môi trường, nhưng vượt qua sẽ tôi luyện bản lĩnh vững vàng.`,
  };

  const menhPalace = palaces[menhChiIndex];
  const thanPalace = palaces[thanChiIndex];
  const menhMajors = menhPalace.stars.filter((s) => s.category === 'chinh');
  const menhSummary =
    menhMajors.length > 0
      ? menhMajors.map((s) => `${s.name} (${s.brightness}): ${MAJOR_STAR_DESC[s.name]}`).join(' ')
      : `Cung Mệnh Vô Chính Diệu tại ${menhPalace.chi} — người linh hoạt, dễ thích nghi; cần mượn chính tinh từ cung đối diện Thiên Di (${palaces[mod12(menhChiIndex + 6)].stars.filter((s) => s.category === 'chinh').map((s) => s.name).join(', ') || 'không có'}) để luận đoán sâu hơn.`;

  const thanSummary = `Cung Thân cư ${thanPalace.palaceName} (tại ${thanPalace.chi}). Sau tuổi 30, trọng tâm cuộc sống và sự trưởng thành của bạn gắn liền với lĩnh vực ${thanPalace.palaceName.toLowerCase()}.`;

  const taiPalace = palaces.find((p) => p.palaceName === 'Tài Bạch')!;
  const quanPalace = palaces.find((p) => p.palaceName === 'Quan Lộc')!;
  const phuThePalace = palaces.find((p) => p.palaceName === 'Phu Thê')!;

  const formatPalaceStars = (p: Palace) => {
    const majors = p.stars.filter((s) => s.category === 'chinh').map((s) => `${s.name} (${s.brightness})`);
    return majors.length > 0 ? majors.join(', ') : 'Vô Chính Diệu';
  };

  const taiQuanSummary = `Tài Bạch có ${formatPalaceStars(taiPalace)}; Quan Lộc có ${formatPalaceStars(quanPalace)}. Tam hợp Mệnh–Tài–Quan kết nối tại ${CHI[menhChiIndex]}–${CHI[taiPalace.chiIndex]}–${CHI[quanPalace.chiIndex]}.`;
  const phuTheSummary = `Cung Phu Thê tại ${phuThePalace.chi} có ${formatPalaceStars(phuThePalace)}. ${
    phuThePalace.stars.some((s) => s.name === 'Đào Hoa' || s.name === 'Hồng Loan' || s.name === 'Thiên Hỷ')
      ? 'Có cát tinh tình duyên hội chiếu, gia tăng sức hút và sự lãng mạn.'
      : 'Nên chú trọng sự thấu hiểu, chia sẻ thẳng thắn để giữ gìn bền vững.'
  }`;

  const amDuongNote = isClockwise
    ? `${amDuong} thuận lý — Đại Vận đi thuận chiều kim đồng hồ, bắt đầu từ ${cuc.number} tuổi.`
    : `${amDuong} nghịch lý — Đại Vận đi nghịch chiều kim đồng hồ, bắt đầu từ ${cuc.number} tuổi.`;

  return {
    input,
    lunar,
    yearCanChi,
    monthCanChi,
    dayCanChi,
    hourCanChi,
    amDuong,
    banMenh,
    cuc,
    menhChiIndex,
    thanChiIndex,
    palaces,
    tuHoaMap,
    cachCuc,
    overview: {
      menhCucRelation: relTextMap[rel],
      amDuongNote,
      menhSummary,
      thanSummary,
      taiQuanSummary,
      phuTheSummary,
    },
  };
}

/**
 * 5-Layer Ứng Kỳ Calculation (Bản Mệnh → Đại Vận → Lưu Niên → Lưu Nguyệt (Đẩu Quân) → Lưu Nhật)
 */
export function calculateTuViTiming(
  chart: TuViChart,
  targetDay: number,
  targetMonth: number,
  targetYear: number
): TuViTimingResult {
  const targetLunar = convertSolar2Lunar(targetDay, targetMonth, targetYear, 7);
  const targetYearCanChi = getYearCanChi(targetLunar.year);
  const targetDayCanChi = getDayCanChi(targetLunar.jd);

  // Tuổi âm (tuổi mụ)
  const age = Math.max(1, targetLunar.year - chart.lunar.year + 1);

  // 1. Đại Vận palace covering current age
  const daiVanPalace =
    chart.palaces.find((p) => age >= p.daiVan && age <= p.daiVan + 9) ?? chart.palaces[chart.menhChiIndex];

  // 2. Lưu Niên palace = Địa Chi of target lunar year
  const luuNienPalace = chart.palaces[targetYearCanChi.chiIndex];

  // 3. Lưu Nguyệt palace (Đẩu Quân): from Lưu Niên counter-clockwise (birthMonth - 1), clockwise birthHour = Tháng 1
  const thang1Chi = mod12(luuNienPalace.chiIndex - (chart.lunar.month - 1) + chart.input.hourIndex);
  const luuNguyetChi = mod12(thang1Chi + (targetLunar.month - 1));
  const luuNguyetPalace = chart.palaces[luuNguyetChi];

  // 4. Lưu Nhật palace: from Lưu Nguyệt as day 1, clockwise (targetLunar.day - 1)
  const luuNhatChi = mod12(luuNguyetChi + (targetLunar.day - 1));
  const luuNhatPalace = chart.palaces[luuNhatChi];

  // Bắc Phái Phi Tinh Tứ Hóa for Đại Vận, Lưu Niên, Lưu Nhật
  const daiVanPhiHoa = getPhiHoaFromCan(daiVanPalace.canIndex, daiVanPalace.chiIndex, chart.palaces);
  const luuNienPhiHoa = getPhiHoaFromCan(targetYearCanChi.canIndex, luuNienPalace.chiIndex, chart.palaces);
  const luuNhatPhiHoa = getPhiHoaFromCan(targetDayCanChi.canIndex, luuNhatPalace.chiIndex, chart.palaces);

  const activations: string[] = [];
  let score = 0;

  // Check Lưu Nhật palace stars & natal role
  const lnMajors = luuNhatPalace.stars.filter((s) => s.category === 'chinh');
  const lnSats = luuNhatPalace.stars.filter((s) => s.category === 'sat');
  const lnCats = luuNhatPalace.stars.filter((s) => s.category === 'cat');

  activations.push(
    `Lưu Nhật tại cung ${luuNhatPalace.palaceName} (${luuNhatPalace.can} ${luuNhatPalace.chi}) — chủ đề chính trong ngày xoay quanh ${luuNhatPalace.palaceName.toLowerCase()}.`
  );

  if (lnCats.length >= 2) {
    score += 1;
    activations.push(`Cung Lưu Nhật hội nhiều cát tinh (${lnCats.slice(0, 4).map((s) => s.name).join(', ')}) hỗ trợ thuận lợi.`);
  }
  if (lnSats.length >= 2) {
    score -= 1;
    activations.push(`Cung Lưu Nhật gặp sát tinh (${lnSats.slice(0, 4).map((s) => s.name).join(', ')}) — cần đề phòng nóng vội hoặc phát sinh đột xuất.`);
  }

  // Check Lưu Nhật Tứ Hóa hitting key active palaces (Mệnh, Đại Vận, Lưu Niên, Lưu Nhật)
  const keyChiSet = new Set([
    chart.menhChiIndex,
    daiVanPalace.chiIndex,
    luuNienPalace.chiIndex,
    luuNhatPalace.chiIndex,
  ]);

  luuNhatPhiHoa.forEach((link) => {
    const hitsKey = keyChiSet.has(link.toChiIndex);
    const oppHit = keyChiSet.has(mod12(link.toChiIndex + 6));
    if (link.hoaType === 'Lộc' && (hitsKey || oppHit)) {
      score += 1;
      activations.push(
        `Lưu Nhật Hóa Lộc (${link.starName}) nhập cung ${link.toPalaceName} (${link.toChi}) — kích hoạt cơ hội, tài khí và nhân duyên.`
      );
    }
    if (link.hoaType === 'Khoa' && hitsKey) {
      score += 0.5;
      activations.push(
        `Lưu Nhật Hóa Khoa (${link.starName}) nhập cung ${link.toPalaceName} (${link.toChi}) — có quý nhân hoặc giải pháp sáng suốt hóa giải vướng mắc.`
      );
    }
    if (link.hoaType === 'Kỵ' && (hitsKey || oppHit)) {
      score -= 1;
      activations.push(
        `Lưu Nhật Hóa Kỵ (${link.starName}) tác động cung ${link.toPalaceName} (${link.toChi}) — điểm nghẽn dễ gây trở ngại, hiểu lầm hoặc áp lực.`
      );
    }
  });

  // Check overlapping Lưu Niên Hóa Kỵ / Hóa Lộc with Lưu Nhật
  const lnKy = luuNienPhiHoa.find((l) => l.hoaType === 'Kỵ');
  const lnLoc = luuNienPhiHoa.find((l) => l.hoaType === 'Lộc');
  if (lnKy && (lnKy.toChiIndex === luuNhatPalace.chiIndex || mod12(lnKy.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score -= 1;
    activations.push(
      `Ứng kỳ chồng tầng: Lưu Nhật chạm đúng cung mang Lưu Niên Hóa Kỵ (${lnKy.starName} tại ${lnKy.toPalaceName}) — dễ kích hoạt chủ đề áp lực của cả năm.`
    );
  }
  if (lnLoc && (lnLoc.toChiIndex === luuNhatPalace.chiIndex || mod12(lnLoc.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score += 1;
    activations.push(
      `Ứng kỳ chồng tầng: Lưu Nhật chạm cung mang Lưu Niên Hóa Lộc (${lnLoc.starName} tại ${lnLoc.toPalaceName}) — dễ đón tin vui hoặc cơ hội đã ấp ủ trong năm.`
    );
  }

  const clampedScore = Math.max(-2, Math.min(2, Math.round(score)));
  const tone: TuViTimingResult['tone'] =
    clampedScore >= 1 ? 'Thuận lợi' : clampedScore <= -1 ? 'Cẩn trọng' : 'Cân bằng';

  const summary = `Ngày ${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear} (${targetDayCanChi.label}, ${targetLunar.day}/${targetLunar.month} ÂL) có Lưu Nhật tại ${luuNhatPalace.palaceName} (${lnMajors.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}). Trạng thái Tử Vi 5 tầng: ${tone}.`;

  return {
    targetDateStr: `${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear}`,
    targetLunar,
    targetYearCanChi,
    targetDayCanChi,
    age,
    daiVanPalace,
    luuNienPalace,
    luuNguyetPalace,
    luuNhatPalace,
    daiVanPhiHoa,
    luuNienPhiHoa,
    luuNhatPhiHoa,
    activations,
    score: clampedScore,
    tone,
    summary,
  };
}

export function getPalaceCommentary(palace: Palace, allPalaces: Palace[]): string {
  const role = PALACE_ROLE_DESC[palace.palaceName] ?? '';
  const majors = palace.stars.filter((s) => s.category === 'chinh');
  const cats = palace.stars.filter((s) => s.category === 'cat');
  const sats = palace.stars.filter((s) => s.category === 'sat');

  const lines: string[] = [role];
  if (majors.length > 0) {
    lines.push(
      `Chính tinh tọa thủ: ${majors.map((s) => `${s.name} (${s.brightness}${s.tuHoa ? `, Hóa ${s.tuHoa}` : ''})`).join(', ')}. ${majors.map((s) => MAJOR_STAR_DESC[s.name]).join(' ')}`
    );
  } else {
    const opp = allPalaces[mod12(palace.chiIndex + 6)];
    const oppMajors = opp.stars.filter((s) => s.category === 'chinh').map((s) => s.name);
    lines.push(
      `Cung Vô Chính Diệu — chịu ảnh hưởng mạnh từ cung xung chiếu ${opp.palaceName} (${opp.chi}) với ${oppMajors.join(', ') || 'các phụ tinh'}.`
    );
  }

  if (cats.length > 0) {
    lines.push(`Cát tinh trợ lực: ${cats.map((s) => s.name).join(', ')}.`);
  }
  if (sats.length > 0) {
    lines.push(`Sát tinh cần lưu ý: ${sats.map((s) => s.name).join(', ')} (tăng tính đột biến hoặc áp lực, cần tiết chế và chuẩn bị phương án dự phòng).`);
  }
  if (palace.hasTuan || palace.hasTriet) {
    const markers = [palace.hasTuan ? 'Tuần' : '', palace.hasTriet ? 'Triệt' : ''].filter(Boolean).join(' & ');
    lines.push(`Gặp ${markers} án ngữ — làm giảm độ gắt của sát tinh nhưng cũng khiến thành quả đến chậm và chắc hơn.`);
  }
  return lines.join('\n\n');
}

export function getRelatedPalaceIndices(chiIndex: number): { tamHop: number[]; xungChieu: number } {
  return {
    tamHop: [mod12(chiIndex + 4), mod12(chiIndex + 8)],
    xungChieu: mod12(chiIndex + 6),
  };
}
