/**
 * Tử Vi Đẩu Số Engine
 * Calculates 12 Palaces (Thiên Bàn), Cục, Mệnh/Thân, 14 Major Stars with Brightness,
 * Key Auxiliary Stars, Tứ Hóa, Vòng Tràng Sinh, Tuần/Triệt, Đại Vận, and structured commentary.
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

export type StarCategory = 'chinh' | 'cat' | 'sat' | 'hoa' | 'trangSinh';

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
  can: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  daiVan: number;
  tieuHanChi: string;
  stars: StarItem[];
  hasTuan: boolean;
  hasTriet: boolean;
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
  overview: {
    menhCucRelation: string;
    amDuongNote: string;
    menhSummary: string;
    thanSummary: string;
    taiQuanSummary: string;
    phuTheSummary: string;
  };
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

// Standard brightness table for 14 Major Stars indexed by Chi (0=Tý .. 11=Hợi)
type Brightness = 'M' | 'V' | 'Đ' | 'B' | 'H';
const MAJOR_STAR_META: Record<string, { element: ElementKey; brightness: Brightness[] }> = {
  'Tử Vi':      { element: 'tho',  brightness: ['B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'] },
  'Thiên Cơ':   { element: 'moc',  brightness: ['M', 'H', 'Đ', 'V', 'M', 'B', 'M', 'H', 'Đ', 'V', 'M', 'B'] },
  'Thái Dương': { element: 'hoa',  brightness: ['H', 'H', 'V', 'M', 'V', 'V', 'M', 'Đ', 'B', 'H', 'H', 'H'] },
  'Vũ Khúc':    { element: 'kim',  brightness: ['V', 'M', 'Đ', 'B', 'M', 'B', 'V', 'M', 'Đ', 'B', 'M', 'B'] },
  'Thiên Đồng': { element: 'thuy', brightness: ['V', 'H', 'B', 'M', 'B', 'M', 'H', 'H', 'V', 'B', 'B', 'M'] },
  'Liêm Trinh': { element: 'hoa',  brightness: ['B', 'Đ', 'M', 'H', 'V', 'H', 'B', 'Đ', 'M', 'H', 'V', 'H'] },
  'Thiên Phủ':  { element: 'tho',  brightness: ['M', 'M', 'M', 'B', 'M', 'Đ', 'V', 'M', 'Đ', 'B', 'M', 'Đ'] },
  'Thái Âm':    { element: 'thuy', brightness: ['M', 'M', 'H', 'H', 'H', 'H', 'H', 'Đ', 'V', 'M', 'M', 'M'] },
  'Tham Lang':  { element: 'thuy', brightness: ['V', 'M', 'B', 'H', 'M', 'H', 'V', 'M', 'B', 'H', 'M', 'H'] },
  'Cự Môn':     { element: 'thuy', brightness: ['V', 'H', 'M', 'M', 'B', 'B', 'V', 'H', 'M', 'M', 'B', 'V'] },
  'Thiên Tướng':{ element: 'thuy', brightness: ['M', 'Đ', 'M', 'H', 'V', 'Đ', 'M', 'Đ', 'M', 'H', 'V', 'Đ'] },
  'Thiên Lương':{ element: 'moc',  brightness: ['M', 'V', 'M', 'M', 'V', 'H', 'M', 'V', 'H', 'Đ', 'V', 'H'] },
  'Thất Sát':   { element: 'kim',  brightness: ['M', 'Đ', 'M', 'H', 'H', 'B', 'M', 'Đ', 'M', 'H', 'H', 'B'] },
  'Phá Quân':   { element: 'thuy', brightness: ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'] },
};

// Tứ Hóa by Year Can index (0=Giáp .. 9=Quý): [Lộc, Quyền, Khoa, Kỵ]
const TU_HOA_TABLE: [string, string, string, string][] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], // Giáp
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],     // Ất
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // Bính
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],     // Đinh
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],     // Mậu
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'], // Kỷ
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],  // Canh
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],   // Tân
  ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],       // Nhâm
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],      // Quý
];

const TRANG_SINH_12 = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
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

/**
 * Standard Tử Vi placement from Lunar Day (1..30) and Cục number (2..6).
 */
function getTuViPosition(lunarDay: number, cucNum: number): number {
  let rem = lunarDay % cucNum;
  let quot = Math.floor(lunarDay / cucNum);
  if (rem === 0) {
    return mod12(2 + quot - 1);
  }
  const x = cucNum - rem;
  quot = (lunarDay + x) / cucNum;
  if (x % 2 === 1) {
    // Odd added → move counter-clockwise x steps
    return mod12(2 + quot - 1 - x);
  }
  // Even added → move clockwise x steps
  return mod12(2 + quot - 1 + x);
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

  // Cung Mệnh & Cung Thân (Dần = 2)
  const menhChiIndex = mod12(2 + (lunar.month - 1) - input.hourIndex);
  const thanChiIndex = mod12(2 + (lunar.month - 1) + input.hourIndex);

  // Can of each palace using Ngũ Hổ Độn (Dần gets startCan)
  const danCanIndex = ((yearCanChi.canIndex % 5) * 2 + 2) % 10;
  const palaceCanIndices: number[] = Array.from({ length: 12 }, (_, chiIdx) => {
    const stepsFromDan = mod12(chiIdx - 2);
    return (danCanIndex + stepsFromDan) % 10;
  });

  // Cục from Nạp Âm of Cung Mệnh (Can + Chi of Mệnh)
  const menhNapAm = getNapAm(palaceCanIndices[menhChiIndex], menhChiIndex);
  const cuc = CUC_BY_ELEMENT[menhNapAm.element];

  // Tuần (Tuần Trung Không Vong) based on Year Can Chi
  const tuanStart = mod12(yearCanChi.chiIndex - yearCanChi.canIndex + 10);
  const tuanSet = new Set([tuanStart, mod12(tuanStart + 1)]);

  // Triệt (Triệt Lộ Không Vong) based on Year Can
  const trietPairs: [number, number][] = [
    [8, 9], // Giáp/Kỷ: Thân-Dậu
    [6, 7], // Ất/Canh: Ngọ-Mùi
    [4, 5], // Bính/Tân: Thìn-Tỵ
    [2, 3], // Đinh/Nhâm: Dần-Mão
    [0, 1], // Mậu/Quý: Tý-Sửu
  ];
  const trietSet = new Set(trietPairs[yearCanChi.canIndex % 5]);

  // Tứ Hóa lookup
  const [locStar, quyenStar, khoaStar, kyStar] = TU_HOA_TABLE[yearCanChi.canIndex];
  const tuHoaMap: Record<string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'> = {
    [locStar]: 'Lộc',
    [quyenStar]: 'Quyền',
    [khoaStar]: 'Khoa',
    [kyStar]: 'Kỵ',
  };

  // Initialize 12 palaces indexed by chiIndex (0..11)
  const palaces: Palace[] = Array.from({ length: 12 }, (_, chiIdx) => {
    // Palace names run counter-clockwise from Mệnh? No: Mệnh(0), Phụ Mẫu(+1), Phúc Đức(+2)... clockwise!
    const offsetFromMenh = mod12(chiIdx - menhChiIndex);
    const daiVanStep = isClockwise ? offsetFromMenh : mod12(menhChiIndex - chiIdx);
    const daiVan = cuc.number + daiVanStep * 10;

    return {
      chiIndex: chiIdx,
      chi: CHI[chiIdx],
      chiHan: CHI_HAN[chiIdx],
      can: CAN[palaceCanIndices[chiIdx]],
      palaceName: PALACE_NAMES[offsetFromMenh],
      isMenh: chiIdx === menhChiIndex,
      isThan: chiIdx === thanChiIndex,
      daiVan,
      tieuHanChi: '',
      stars: [],
      hasTuan: tuanSet.has(chiIdx),
      hasTriet: trietSet.has(chiIdx),
    };
  });

  // Helper to push star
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

  // 1. Place 14 Major Stars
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

  // 2. Key Auspicious Auxiliary Stars (Lục Cát Tinh + Lộc Tồn + Thiên Mã + Đào Hoa)
  const taPhuPos = mod12(4 + (lunar.month - 1));
  const huuBatPos = mod12(10 - (lunar.month - 1));
  addStar(taPhuPos, 'Tả Phù', 'cat', 'tho');
  addStar(huuBatPos, 'Hữu Bật', 'cat', 'thuy');

  const vanXuongPos = mod12(10 - input.hourIndex);
  const vanKhucPos = mod12(4 + input.hourIndex);
  addStar(vanXuongPos, 'Văn Xương', 'cat', 'kim');
  addStar(vanKhucPos, 'Văn Khúc', 'cat', 'thuy');

  const locTonTable = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonPos = locTonTable[yearCanChi.canIndex];
  addStar(locTonPos, 'Lộc Tồn', 'cat', 'tho');
  addStar(locTonPos + 1, 'Kình Dương', 'sat', 'kim');
  addStar(locTonPos - 1, 'Đà La', 'sat', 'kim');

  const khoiTable = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3];
  const vietTable = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];
  addStar(khoiTable[yearCanChi.canIndex], 'Thiên Khôi', 'cat', 'hoa');
  addStar(vietTable[yearCanChi.canIndex], 'Thiên Việt', 'cat', 'hoa');

  // 3. Key Malefic Stars (Lục Sát: Kình, Đà, Không, Kiếp, Hỏa, Linh)
  const diaKiepPos = mod12(11 + input.hourIndex);
  const diaKhongPos = mod12(11 - input.hourIndex);
  addStar(diaKhongPos, 'Địa Không', 'sat', 'hoa');
  addStar(diaKiepPos, 'Địa Kiếp', 'sat', 'hoa');

  // Hỏa Tinh & Linh Tinh by yearChi group
  const hoaStartMap: Record<number, number> = { 2: 1, 6: 1, 10: 1, 8: 2, 0: 2, 4: 2, 5: 3, 9: 3, 1: 3, 11: 9, 3: 9, 7: 9 };
  const linhStartMap: Record<number, number> = { 2: 3, 6: 3, 10: 3, 8: 10, 0: 10, 4: 10, 5: 10, 9: 10, 1: 10, 11: 10, 3: 10, 7: 10 };
  const dir = isClockwise ? 1 : -1;
  addStar(hoaStartMap[yearCanChi.chiIndex] + dir * input.hourIndex, 'Hỏa Tinh', 'sat', 'hoa');
  addStar(linhStartMap[yearCanChi.chiIndex] - dir * input.hourIndex, 'Linh Tinh', 'sat', 'hoa');

  // Thiên Mã, Đào Hoa, Hồng Loan, Thiên Hỷ
  const thienMaMap = [2, 11, 8, 5]; // Thân-Tý-Thìn→Dần(2), Tỵ-Dậu-Sửu→Hợi(11), Dần-Ngọ-Tuất→Thân(8), Hợi-Mão-Mùi→Tỵ(5)
  const daoHoaMap = [9, 6, 3, 0];
  const groupIdx = yearCanChi.chiIndex % 4;
  addStar(thienMaMap[groupIdx], 'Thiên Mã', 'cat', 'hoa');
  addStar(daoHoaMap[groupIdx], 'Đào Hoa', 'cat', 'moc');
  addStar(3 - yearCanChi.chiIndex, 'Hồng Loan', 'cat', 'thuy');
  addStar(9 - yearCanChi.chiIndex, 'Thiên Hỷ', 'cat', 'thuy');

  // 4. Vòng Tràng Sinh from Cục
  const trangSinhStart: Record<number, number> = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
  const tsStart = trangSinhStart[cuc.number];
  for (let i = 0; i < 12; i++) {
    const pos = isClockwise ? mod12(tsStart + i) : mod12(tsStart - i);
    addStar(pos, TRANG_SINH_12[i], 'trangSinh', 'tho');
  }

  // 5. Generate structured commentary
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
