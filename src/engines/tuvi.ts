import {
  CAN,
  CHI,
  CHI_HAN,
  ELEMENTS,
  type ElementKey,
  type CanChi,
  type LunarDate,
  convertSolar2Lunar,
  getBaziSolarYearMonth,
  getDayCanChi,
  getElementRelation,
  getHourCanChi,
  getMonthCanChi,
  getNapAm,
  getYearCanChi,
  jdFromDate,
} from './lunar';

export type Gender = 'nam' | 'nu';

export interface TuViInput {
  name: string;
  day: number;
  month: number;
  year: number;
  hourIndex: number;
  gender: Gender;
  viewYear: number;
}

export type StarCategory = 'chinh' | 'cat' | 'sat' | 'hoa' | 'trangSinh' | 'thaiTue' | 'bacSi' | 'luu';

export interface StarItem {
  name: string;
  category: StarCategory;
  column?: 'left' | 'right';
  element: ElementKey;
  brightness?: 'M' | 'V' | 'Đ' | 'B' | 'H';
  tuHoa?: 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ';
}

export interface Palace {
  chiIndex: number;
  chi: string;
  chiHan: string;
  canIndex: number;
  can: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  isActiveDaiVan: boolean;
  isLuuNien: boolean;
  isTieuHan: boolean;
  daiVan: number;
  tieuHanLabel: string;
  tieuHanAge: number;
  luuNguyetLabel: string;
  trangSinhShort: string;
  bacSiName: string;
  thaiTueName: string;
  stars: StarItem[];
  luuStars: string[];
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
  selfType: 'none' | 'lyTam' | 'huongTam';
}

export interface CachCucItem {
  name: string;
  tendency: 'Cát' | 'Trung tính' | 'Thử thách';
  description: string;
}

export interface BatTrachDirection {
  direction: string;
  star: string;
  isGood: boolean;
}

export interface BatTrachInfo {
  cungPhi: string;
  goodDirections: BatTrachDirection[];
  badDirections: BatTrachDirection[];
  kimLauOk: boolean;
  hoangOcOk: boolean;
  tamTaiOk: boolean;
}

export interface TuViChart {
  input: TuViInput;
  lunar: LunarDate;
  yearCanChi: CanChi;
  monthCanChi: CanChi;
  dayCanChi: CanChi;
  hourCanChi: CanChi;
  baziPillars: { label: string; canChi: CanChi }[];
  viewYear: number;
  viewYearCanChi: CanChi;
  viewAge: number;
  amDuong: string;
  amDuongShort: string;
  daiVanDirShort: string;
  menhCucShort: string;
  banMenh: { name: string; element: ElementKey };
  cuc: { name: string; number: number; element: ElementKey };
  menhChiIndex: number;
  thanChiIndex: number;
  activeDaiVanChiIndex: number;
  luuNienChiIndex: number;
  tieuHanChiIndex: number;
  tuanPair: [number, number];
  trietPair: [number, number];
  palaces: Palace[];
  tuHoaMap: Record<string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'>;
  cachCuc: CachCucItem[];
  batTrach: BatTrachInfo;
  overview: {
    menhCucRelation: string;
    amDuongNote: string;
    menhSummary: string;
    thanSummary: string;
    taiQuanSummary: string;
    phuTheSummary: string;
  };
}

export interface PalaceStarsBrief {
  cung: string;
  chi: string;
  chinhTinh: string[];
  catTinh: string[];
  satTinh: string[];
  luuTinh: string[];
  tuanTriet: string[];
}

export interface MultiLayerRole {
  chiIndex: number;
  chi: string;
  banMenh: string;
  daiVan: string;
  luuNien: string;
  luuNguyet: string;
}

export interface TuViTimingResult {
  targetDateStr: string;
  targetLunar: LunarDate;
  targetYearCanChi: CanChi;
  targetMonthCanChi: CanChi;
  targetDayCanChi: CanChi;
  age: number;
  daiVanPalace: Palace;
  luuNienPalace: Palace;
  luuNguyetPalace: Palace;
  luuNhatPalace: Palace;
  luuNhatLayeredRole: MultiLayerRole;
  luuNguyetLayeredRole: MultiLayerRole;
  luuNienLayeredRole: MultiLayerRole;
  daiVanPhiHoa: PhiHoaLink[];
  luuNienPhiHoa: PhiHoaLink[];
  luuNguyetPhiHoa: PhiHoaLink[];
  luuNhatPhiHoa: PhiHoaLink[];
  convergences: string[];
  luuNhatTamPhuong: {
    banCung: PalaceStarsBrief;
    xungChieu: PalaceStarsBrief;
    tamHop1: PalaceStarsBrief;
    tamHop2: PalaceStarsBrief;
  };
  luuNienTamPhuong: {
    banCung: PalaceStarsBrief;
    xungChieu: PalaceStarsBrief;
    tamHop1: PalaceStarsBrief;
    tamHop2: PalaceStarsBrief;
  };
  activations: string[];
  score: number;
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

const AUX_BRIGHTNESS: Record<string, Brightness[]> = {
  'Văn Xương':  ['Đ', 'M', 'H', 'Đ', 'Đ', 'M', 'H', 'Đ', 'Đ', 'M', 'H', 'Đ'],
  'Văn Khúc':   ['Đ', 'M', 'H', 'Đ', 'Đ', 'M', 'H', 'Đ', 'Đ', 'M', 'H', 'Đ'],
  'Kình Dương': ['H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H'],
  'Đà La':      ['H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H'],
  'Địa Không':  ['H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ'],
  'Địa Kiếp':   ['H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ'],
  'Hỏa Tinh':   ['H', 'Đ', 'M', 'Đ', 'H', 'Đ', 'M', 'Đ', 'H', 'Đ', 'M', 'Đ'],
  'Linh Tinh':  ['H', 'Đ', 'M', 'Đ', 'H', 'Đ', 'M', 'Đ', 'H', 'Đ', 'M', 'Đ'],
  'Thiên Hình': ['H', 'H', 'Đ', 'Đ', 'H', 'H', 'H', 'H', 'Đ', 'Đ', 'H', 'H'],
  'Thiên Khốc': ['Đ', 'Đ', 'H', 'Đ', 'H', 'H', 'Đ', 'Đ', 'H', 'Đ', 'H', 'H'],
  'Thiên Hư':   ['Đ', 'Đ', 'H', 'Đ', 'H', 'H', 'Đ', 'Đ', 'H', 'Đ', 'H', 'H'],
  'Thiên Mã':   ['H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ'],
  'Hóa Kỵ':     ['Đ', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H', 'H', 'Đ', 'H'],
};

export const TU_HOA_TABLE: [string, string, string, string][] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
];

const TRANG_SINH_12 = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

const TRANG_SINH_SHORT = [
  'Tr.Sinh', 'M.Dục', 'Q.Đới', 'L.Quan', 'Đ.Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

const THAI_TUE_12: { name: string; element: ElementKey; isRight: boolean }[] = [
  { name: 'Thái Tuế', element: 'hoa', isRight: true },
  { name: 'Thiếu Dương', element: 'hoa', isRight: true },
  { name: 'Tang Môn', element: 'moc', isRight: true },
  { name: 'Thiếu Âm', element: 'thuy', isRight: true },
  { name: 'Quan Phù', element: 'hoa', isRight: true },
  { name: 'Tử Phù', element: 'hoa', isRight: true },
  { name: 'Tuế Phá', element: 'hoa', isRight: true },
  { name: 'Long Đức', element: 'thuy', isRight: true },
  { name: 'Bạch Hổ', element: 'kim', isRight: true },
  { name: 'Phúc Đức', element: 'tho', isRight: true },
  { name: 'Điếu Khách', element: 'hoa', isRight: true },
  { name: 'Trực Phù', element: 'hoa', isRight: true },
];

const BAC_SI_12: { name: string; element: ElementKey }[] = [
  { name: 'Bác Sỹ', element: 'thuy' },
  { name: 'Lực Sỹ', element: 'hoa' },
  { name: 'Thanh Long', element: 'thuy' },
  { name: 'Tiểu Hao', element: 'hoa' },
  { name: 'Tướng Quân', element: 'moc' },
  { name: 'Tấu Thư', element: 'kim' },
  { name: 'Phi Liêm', element: 'hoa' },
  { name: 'Hỷ Thần', element: 'hoa' },
  { name: 'Bệnh Phù', element: 'tho' },
  { name: 'Đại Hao', element: 'hoa' },
  { name: 'Phục Binh', element: 'hoa' },
  { name: 'Quan Phủ', element: 'hoa' },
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

const BAT_TRACH_TABLE: Record<
  string,
  { good: [string, string][]; bad: [string, string][] }
> = {
  Càn: {
    good: [['Đông Bắc', 'Thiên y'], ['Tây Nam', 'Diên niên'], ['Tây', 'Sinh khí'], ['Tây Bắc', 'Phục vị']],
    bad: [['Bắc', 'Lục sát'], ['Đông', 'Ngũ quỷ'], ['Đông Nam', 'Họa hại'], ['Nam', 'Tuyệt mệnh']],
  },
  Khôn: {
    good: [['Tây', 'Thiên y'], ['Tây Bắc', 'Diên niên'], ['Đông Bắc', 'Sinh khí'], ['Tây Nam', 'Phục vị']],
    bad: [['Nam', 'Lục sát'], ['Đông Nam', 'Ngũ quỷ'], ['Đông', 'Họa hại'], ['Bắc', 'Tuyệt mệnh']],
  },
  Cấn: {
    good: [['Tây Bắc', 'Thiên y'], ['Tây', 'Diên niên'], ['Tây Nam', 'Sinh khí'], ['Đông Bắc', 'Phục vị']],
    bad: [['Đông', 'Lục sát'], ['Bắc', 'Ngũ quỷ'], ['Nam', 'Họa hại'], ['Đông Nam', 'Tuyệt mệnh']],
  },
  Đoài: {
    good: [['Tây Nam', 'Thiên y'], ['Đông Bắc', 'Diên niên'], ['Tây Bắc', 'Sinh khí'], ['Tây', 'Phục vị']],
    bad: [['Đông Nam', 'Lục sát'], ['Nam', 'Ngũ quỷ'], ['Bắc', 'Họa hại'], ['Đông', 'Tuyệt mệnh']],
  },
  Khảm: {
    good: [['Đông', 'Thiên y'], ['Nam', 'Diên niên'], ['Đông Nam', 'Sinh khí'], ['Bắc', 'Phục vị']],
    bad: [['Tây Bắc', 'Lục sát'], ['Đông Bắc', 'Ngũ quỷ'], ['Tây', 'Họa hại'], ['Tây Nam', 'Tuyệt mệnh']],
  },
  Ly: {
    good: [['Đông Nam', 'Thiên y'], ['Bắc', 'Diên niên'], ['Đông', 'Sinh khí'], ['Nam', 'Phục vị']],
    bad: [['Tây Nam', 'Lục sát'], ['Tây', 'Ngũ quỷ'], ['Đông Bắc', 'Họa hại'], ['Tây Bắc', 'Tuyệt mệnh']],
  },
  Chấn: {
    good: [['Bắc', 'Thiên y'], ['Đông Nam', 'Diên niên'], ['Nam', 'Sinh khí'], ['Đông', 'Phục vị']],
    bad: [['Đông Bắc', 'Lục sát'], ['Tây Bắc', 'Ngũ quỷ'], ['Tây Nam', 'Họa hại'], ['Tây', 'Tuyệt mệnh']],
  },
  Tốn: {
    good: [['Nam', 'Thiên y'], ['Đông', 'Diên niên'], ['Bắc', 'Sinh khí'], ['Đông Nam', 'Phục vị']],
    bad: [['Tây', 'Lục sát'], ['Tây Nam', 'Ngũ quỷ'], ['Tây Bắc', 'Họa hại'], ['Đông Bắc', 'Tuyệt mệnh']],
  },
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

function calculateBatTrach(lunarBirthYear: number, gender: Gender, viewAge: number, birthYearChi: number, viewYearChi: number): BatTrachInfo {
  const digitSum = String(lunarBirthYear)
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
  const rem = digitSum % 9 || 9;

  let num: number;
  if (gender === 'nam') {
    num = (11 - rem) % 9 || 9;
    if (num === 5) num = 2;
  } else {
    num = (rem + 4) % 9 || 9;
    if (num === 5) num = 8;
  }

  const mapNumToCung: Record<number, string> = {
    1: 'Khảm',
    2: 'Khôn',
    3: 'Chấn',
    4: 'Tốn',
    6: 'Càn',
    7: 'Đoài',
    8: 'Cấn',
    9: 'Ly',
  };
  const cungPhi = mapNumToCung[num] || 'Càn';
  const entry = BAT_TRACH_TABLE[cungPhi];

  const klRem = viewAge % 9;
  const kimLauOk = ![1, 3, 6, 8].includes(klRem);

  const tens = Math.floor(viewAge / 10);
  const ones = viewAge % 10;
  const hoIdx = ((tens + ones - 1) % 6 + 6) % 6 + 1;
  const hoangOcOk = [1, 2, 4].includes(hoIdx);

  const tamTaiGroups: [number[], number[]][] = [
    [[8, 0, 4], [2, 3, 4]],
    [[2, 6, 10], [8, 9, 10]],
    [[5, 9, 1], [11, 0, 1]],
    [[11, 3, 7], [5, 6, 7]],
  ];
  const group = tamTaiGroups.find(([births]) => births.includes(birthYearChi));
  const tamTaiOk = !(group && group[1].includes(viewYearChi));

  return {
    cungPhi,
    goodDirections: entry.good.map(([direction, star]) => ({ direction, star, isGood: true })),
    badDirections: entry.bad.map(([direction, star]) => ({ direction, star, isGood: false })),
    kimLauOk,
    hoangOcOk,
    tamTaiOk,
  };
}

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

function getEffectiveLunarMonth(lunar: LunarDate): number {
  if (lunar.leap && lunar.day > 15) {
    return (lunar.month % 12) + 1;
  }
  return lunar.month;
}

export function calculateTuVi(input: TuViInput): TuViChart {
  const lunar = convertSolar2Lunar(input.day, input.month, input.year, 7);
  const effMonth = getEffectiveLunarMonth(lunar);
  const yearCanChi = getYearCanChi(lunar.year);
  const monthCanChi = getMonthCanChi(yearCanChi.canIndex, effMonth);
  const dayCanChi = getDayCanChi(lunar.jd);
  const hourCanChi = getHourCanChi(dayCanChi.canIndex, input.hourIndex);

  const hourApprox = input.hourIndex === 0 ? 0 : input.hourIndex * 2 - 1;
  const solarBazi = getBaziSolarYearMonth(input.day, input.month, input.year, hourApprox, 0, 7);
  const jdSolar = jdFromDate(input.day, input.month, input.year);
  const bzYear = getYearCanChi(solarBazi.baziYear);
  const bzMonth = getMonthCanChi(bzYear.canIndex, solarBazi.monthOrderFromDan);
  const bzDay = getDayCanChi(jdSolar);
  const bzHour = getHourCanChi(bzDay.canIndex, input.hourIndex);
  const baziPillars = [
    { label: 'NĂM', canChi: bzYear },
    { label: 'THÁNG', canChi: bzMonth },
    { label: 'NGÀY', canChi: bzDay },
    { label: 'GIỜ', canChi: bzHour },
  ];

  const viewYear = input.viewYear || new Date().getFullYear();
  const viewYearCanChi = getYearCanChi(viewYear);
  const viewAge = Math.max(1, viewYear - lunar.year + 1);

  const isYangYear = yearCanChi.canIndex % 2 === 0;
  const amDuong = `${isYangYear ? 'Dương' : 'Âm'} ${input.gender === 'nam' ? 'Nam' : 'Nữ'}`;
  const isClockwise = (isYangYear && input.gender === 'nam') || (!isYangYear && input.gender === 'nu');

  const menhChiIndex = mod12(2 + (effMonth - 1) - input.hourIndex);
  const thanChiIndex = mod12(2 + (effMonth - 1) + input.hourIndex);

  const danCanIndex = ((yearCanChi.canIndex % 5) * 2 + 2) % 10;
  const palaceCanIndices: number[] = Array.from({ length: 12 }, (_, chiIdx) => {
    const stepsFromDan = mod12(chiIdx - 2);
    return (danCanIndex + stepsFromDan) % 10;
  });

  const menhNapAm = getNapAm(palaceCanIndices[menhChiIndex], menhChiIndex);
  const cuc = CUC_BY_ELEMENT[menhNapAm.element];

  const tuanStart = mod12(yearCanChi.chiIndex - yearCanChi.canIndex + 10);
  const tuanPair: [number, number] = [tuanStart, mod12(tuanStart + 1)];
  const tuanSet = new Set(tuanPair);

  const trietPairs: [number, number][] = [
    [8, 9],
    [6, 7],
    [4, 5],
    [2, 3],
    [0, 1],
  ];
  const trietPair = trietPairs[yearCanChi.canIndex % 5];
  const trietSet = new Set(trietPair);

  const [locStar, quyenStar, khoaStar, kyStar] = TU_HOA_TABLE[yearCanChi.canIndex];
  const tuHoaMap: Record<string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ'> = {
    [locStar]: 'Lộc',
    [quyenStar]: 'Quyền',
    [khoaStar]: 'Khoa',
    [kyStar]: 'Kỵ',
  };

  const tieuHanStartMap: Record<number, number> = {
    2: 4, 6: 4, 10: 4,
    8: 10, 0: 10, 4: 10,
    5: 7, 9: 7, 1: 7,
    11: 1, 3: 1, 7: 1,
  };
  const tieuHanStart = tieuHanStartMap[yearCanChi.chiIndex];
  const tieuHanDir = input.gender === 'nam' ? 1 : -1;

  const luuNienChiIndex = viewYearCanChi.chiIndex;
  const thang1Chi = mod12(luuNienChiIndex - (effMonth - 1) + input.hourIndex);

  let activeDaiVanChiIndex = menhChiIndex;
  let tieuHanChiIndex = tieuHanStart;

  const palaces: Palace[] = Array.from({ length: 12 }, (_, chiIdx) => {
    const offsetFromMenh = mod12(chiIdx - menhChiIndex);
    const daiVanStep = isClockwise ? offsetFromMenh : mod12(menhChiIndex - chiIdx);
    const daiVan = cuc.number + daiVanStep * 10;
    const isActiveDaiVan = viewAge >= daiVan && viewAge <= daiVan + 9;
    if (isActiveDaiVan) activeDaiVanChiIndex = chiIdx;

    const stepsFromTH = tieuHanDir === 1 ? mod12(chiIdx - tieuHanStart) : mod12(tieuHanStart - chiIdx);
    const thChi = mod12(yearCanChi.chiIndex + stepsFromTH);
    const isTieuHan = thChi === viewYearCanChi.chiIndex;
    if (isTieuHan) tieuHanChiIndex = chiIdx;

    const baseCycle = Math.floor((Math.max(1, viewAge) - 1) / 12) * 12;
    const tieuHanAge = baseCycle + stepsFromTH + 1;

    const monthNum = mod12(chiIdx - thang1Chi) + 1;

    return {
      chiIndex: chiIdx,
      chi: CHI[chiIdx],
      chiHan: CHI_HAN[chiIdx],
      canIndex: palaceCanIndices[chiIdx],
      can: CAN[palaceCanIndices[chiIdx]],
      palaceName: PALACE_NAMES[offsetFromMenh],
      isMenh: chiIdx === menhChiIndex,
      isThan: chiIdx === thanChiIndex,
      isActiveDaiVan,
      isLuuNien: chiIdx === luuNienChiIndex,
      isTieuHan,
      daiVan,
      tieuHanLabel: `Năm ${CHI[thChi]}`,
      tieuHanAge,
      luuNguyetLabel: `Th.${monthNum}`,
      trangSinhShort: '',
      bacSiName: '',
      thaiTueName: '',
      stars: [],
      luuStars: [],
      hasTuan: tuanSet.has(chiIdx),
      hasTriet: trietSet.has(chiIdx),
    };
  });

  const addStar = (
    chiIdx: number,
    name: string,
    category: StarCategory,
    element: ElementKey,
    column?: 'left' | 'right'
  ) => {
    const c = mod12(chiIdx);
    const majorMeta = MAJOR_STAR_META[name];
    const auxBright = AUX_BRIGHTNESS[name]?.[c];
    palaces[c].stars.push({
      name,
      category,
      column: column ?? (category === 'cat' ? 'left' : category === 'sat' ? 'right' : undefined),
      element,
      brightness: majorMeta ? majorMeta.brightness[c] : auxBright,
      tuHoa: tuHoaMap[name],
    });
  };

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

  const taPhuPos = mod12(4 + (effMonth - 1));
  const huuBatPos = mod12(10 - (effMonth - 1));
  const vanXuongPos = mod12(10 - input.hourIndex);
  const vanKhucPos = mod12(4 + input.hourIndex);
  addStar(taPhuPos, 'Tả Phù', 'cat', 'tho', 'left');
  addStar(huuBatPos, 'Hữu Bật', 'cat', 'thuy', 'left');
  addStar(vanXuongPos, 'Văn Xương', 'cat', 'kim', 'left');
  addStar(vanKhucPos, 'Văn Khúc', 'cat', 'thuy', 'left');

  const locTonTable = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonPos = locTonTable[yearCanChi.canIndex];
  addStar(locTonPos, 'Lộc Tồn', 'cat', 'tho', 'left');
  addStar(locTonPos + 1, 'Kình Dương', 'sat', 'kim', 'left');
  addStar(locTonPos - 1, 'Đà La', 'sat', 'kim', 'left');

  const khoiTable = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3];
  const vietTable = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];
  addStar(khoiTable[yearCanChi.canIndex], 'Thiên Khôi', 'cat', 'hoa', 'left');
  addStar(vietTable[yearCanChi.canIndex], 'Thiên Việt', 'cat', 'hoa', 'left');

  addStar(11 - input.hourIndex, 'Địa Không', 'sat', 'hoa', 'left');
  addStar(11 + input.hourIndex, 'Địa Kiếp', 'sat', 'hoa', 'left');

  const hoaStartMap: Record<number, number> = { 2: 1, 6: 1, 10: 1, 8: 2, 0: 2, 4: 2, 5: 3, 9: 3, 1: 3, 11: 9, 3: 9, 7: 9 };
  const linhStartMap: Record<number, number> = { 2: 3, 6: 3, 10: 3, 8: 10, 0: 10, 4: 10, 5: 10, 9: 10, 1: 10, 11: 10, 3: 10, 7: 10 };
  const dir = isClockwise ? 1 : -1;
  addStar(hoaStartMap[yearCanChi.chiIndex] + dir * input.hourIndex, 'Hỏa Tinh', 'sat', 'hoa', 'left');
  addStar(linhStartMap[yearCanChi.chiIndex] - dir * input.hourIndex, 'Linh Tinh', 'sat', 'hoa', 'left');

  const thienMaMap = [2, 11, 8, 5];
  const daoHoaMap = [9, 6, 3, 0];
  const hoaCaiMap = [4, 1, 10, 7];
  const kiepSatMap = [5, 2, 11, 8];
  const groupIdx = yearCanChi.chiIndex % 4;
  addStar(thienMaMap[groupIdx], 'Thiên Mã', 'cat', 'hoa', 'left');
  addStar(daoHoaMap[groupIdx], 'Đào Hoa', 'cat', 'moc', 'right');
  addStar(hoaCaiMap[groupIdx], 'Hoa Cái', 'cat', 'kim', 'right');
  addStar(kiepSatMap[groupIdx], 'Kiếp Sát', 'sat', 'hoa', 'right');

  addStar(3 - yearCanChi.chiIndex, 'Hồng Loan', 'cat', 'thuy', 'right');
  addStar(9 - yearCanChi.chiIndex, 'Thiên Hỷ', 'cat', 'thuy', 'right');
  addStar(6 - yearCanChi.chiIndex, 'Thiên Khốc', 'sat', 'kim', 'right');
  addStar(6 + yearCanChi.chiIndex, 'Thiên Hư', 'sat', 'thuy', 'right');
  addStar(4 + yearCanChi.chiIndex, 'Long Trì', 'cat', 'thuy', 'right');
  addStar(10 - yearCanChi.chiIndex, 'Phượng/Giải', 'cat', 'moc', 'right');

  addStar(taPhuPos + (lunar.day - 1), 'Tam Thai', 'cat', 'thuy', 'right');
  addStar(huuBatPos - (lunar.day - 1), 'Bát Tọa', 'cat', 'moc', 'right');
  addStar(vanXuongPos + (lunar.day - 2), 'Ân Quang', 'cat', 'moc', 'right');
  addStar(vanKhucPos - (lunar.day - 2), 'Thiên Quý', 'cat', 'tho', 'right');

  addStar(6 + input.hourIndex, 'Thai Phụ', 'cat', 'kim', 'right');
  addStar(2 + input.hourIndex, 'Phong Cáo', 'cat', 'tho', 'right');
  addStar(locTonPos + 8, 'Quốc Ấn', 'cat', 'tho', 'right');
  addStar(locTonPos - 5, 'Đường Phù', 'cat', 'moc', 'right');

  addStar(8 + (effMonth - 1), 'Thiên Giải', 'cat', 'hoa', 'right');
  addStar(7 + (effMonth - 1), 'Địa Giải', 'cat', 'tho', 'right');
  addStar(9 + (effMonth - 1), 'Thiên Hình', 'sat', 'hoa', 'left');
  addStar(1 + (effMonth - 1), 'Diêu/Y', 'sat', 'thuy', 'right');

  const thienQuanTable = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];
  const thienPhucTable = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];
  const thienTruTable = [5, 6, 0, 5, 6, 8, 2, 6, 9, 10];
  const luuHaTable = [9, 10, 7, 8, 5, 6, 8, 3, 11, 2];
  const lnVanTinhTable = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  addStar(thienQuanTable[yearCanChi.canIndex], 'Thiên Quan', 'cat', 'hoa', 'right');
  addStar(thienPhucTable[yearCanChi.canIndex], 'Thiên Phúc', 'cat', 'tho', 'right');
  addStar(thienTruTable[yearCanChi.canIndex], 'Thiên Trù', 'cat', 'tho', 'right');
  addStar(luuHaTable[yearCanChi.canIndex], 'Lưu Hà', 'sat', 'thuy', 'right');
  addStar(lnVanTinhTable[yearCanChi.canIndex], 'LN Văn Tinh', 'cat', 'thuy', 'right');

  addStar(9 + yearCanChi.chiIndex, 'Thiên Đức', 'cat', 'hoa', 'right');
  addStar(5 + yearCanChi.chiIndex, 'Nguyệt Đức', 'cat', 'hoa', 'right');
  addStar(yearCanChi.chiIndex + 1, 'Thiên Không', 'sat', 'hoa', 'right');
  addStar(menhChiIndex + yearCanChi.chiIndex, 'Thiên Tài', 'cat', 'tho', 'right');
  addStar(thanChiIndex + yearCanChi.chiIndex, 'Thiên Thọ', 'cat', 'tho', 'right');
  addStar(yearCanChi.chiIndex - (effMonth - 1) + input.hourIndex, 'Đẩu quân', 'cat', 'hoa', 'right');

  const coThanTable = [2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11, 2];
  const quaTuTable = [10, 10, 1, 1, 1, 4, 4, 4, 7, 7, 7, 10];
  const phaToaiTable = [5, 1, 9];
  addStar(coThanTable[yearCanChi.chiIndex], 'Cô Thần', 'sat', 'tho', 'right');
  addStar(quaTuTable[yearCanChi.chiIndex], 'Quả Tú', 'sat', 'tho', 'right');
  addStar(phaToaiTable[yearCanChi.chiIndex % 3], 'Phá Toái', 'sat', 'hoa', 'right');

  addStar(menhChiIndex + 5, 'Thiên Thương', 'sat', 'tho', 'right');
  addStar(menhChiIndex + 7, 'Thiên Sứ', 'sat', 'thuy', 'right');

  const hoaEntries: [string, 'Lộc' | 'Quyền' | 'Khoa' | 'Kỵ', ElementKey][] = [
    [locStar, 'Lộc', 'moc'],
    [quyenStar, 'Quyền', 'moc'],
    [khoaStar, 'Khoa', 'moc'],
    [kyStar, 'Kỵ', 'thuy'],
  ];
  hoaEntries.forEach(([targetStar, hType, el]) => {
    const p = palaces.find((pl) => pl.stars.some((s) => s.name === targetStar));
    if (p) {
      p.stars.unshift({
        name: `•Hoá ${hType}`,
        category: 'hoa',
        column: 'left',
        element: el,
        brightness: hType === 'Kỵ' ? AUX_BRIGHTNESS['Hóa Kỵ']?.[p.chiIndex] : undefined,
      });
    }
  });

  for (let i = 0; i < 12; i++) {
    const item = THAI_TUE_12[i];
    const pos = mod12(yearCanChi.chiIndex + i);
    addStar(pos, item.name, 'thaiTue', item.element);
    palaces[pos].thaiTueName = item.name;
  }

  for (let i = 0; i < 12; i++) {
    const item = BAC_SI_12[i];
    const pos = isClockwise ? mod12(locTonPos + i) : mod12(locTonPos - i);
    addStar(pos, item.name, 'bacSi', item.element);
    palaces[pos].bacSiName = item.name;
  }

  const trangSinhStart: Record<number, number> = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 };
  const tsStart = trangSinhStart[cuc.number];
  for (let i = 0; i < 12; i++) {
    const pos = isClockwise ? mod12(tsStart + i) : mod12(tsStart - i);
    addStar(pos, TRANG_SINH_12[i], 'trangSinh', 'tho');
    palaces[pos].trangSinhShort = TRANG_SINH_SHORT[i];
  }

  const addLuu = (chiIdx: number, label: string) => {
    palaces[mod12(chiIdx)].luuStars.push(label);
  };
  const vLocTon = locTonTable[viewYearCanChi.canIndex];
  const vGroup = viewYearCanChi.chiIndex % 4;
  addLuu(viewYearCanChi.chiIndex, 'L.Thái Tuế');
  addLuu(viewYearCanChi.chiIndex + 2, 'L.Tang Môn');
  addLuu(viewYearCanChi.chiIndex + 8, 'L.Bạch Hổ');
  addLuu(6 - viewYearCanChi.chiIndex, 'L.Thiên Khốc');
  addLuu(6 + viewYearCanChi.chiIndex, 'L.Thiên Hư');
  addLuu(thienMaMap[vGroup], 'L.Thiên Mã');
  addLuu(daoHoaMap[vGroup], 'L.Đào Hoa');
  addLuu(vLocTon, 'L.Lộc Tồn');
  addLuu(vLocTon + 1, 'L.Kình Dương');
  addLuu(vLocTon - 1, 'L.Đà La');

  const [vLoc, vQuyen, vKhoa, vKy] = TU_HOA_TABLE[viewYearCanChi.canIndex];
  const vHoaPairs: [string, string][] = [
    [vLoc, 'L.Hóa Lộc'],
    [vQuyen, 'L.Hóa Quyền'],
    [vKhoa, 'L.Hóa Khoa'],
    [vKy, 'L.Hóa Kỵ'],
  ];
  vHoaPairs.forEach(([starName, lbl]) => {
    const p = palaces.find((pl) => pl.stars.some((s) => s.name === starName));
    if (p) p.luuStars.push(lbl);
  });

  const cachCuc = detectCachCuc(palaces, menhChiIndex);
  const batTrach = calculateBatTrach(lunar.year, input.gender, viewAge, yearCanChi.chiIndex, viewYearCanChi.chiIndex);

  const banMenh = yearCanChi.napAm;
  const rel = getElementRelation(cuc.element, banMenh.element);
  const relShortMap: Record<typeof rel, string> = {
    sinh: 'Cục sinh Mệnh',
    binhHoa: 'Mệnh Cục bình hòa',
    duocSinh: 'Mệnh sinh Cục',
    biKhac: 'Mệnh khắc Cục',
    khac: 'Cục khắc Mệnh',
  };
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

  const thanSummary = `Thân cư ${thanPalace.palaceName} (tại ${thanPalace.chi}). Sau tuổi 30, trọng tâm cuộc sống gắn liền với lĩnh vực ${thanPalace.palaceName.toLowerCase()}.`;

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

  const menhIsYang = menhChiIndex % 2 === 0;
  const amDuongThuanLy = isYangYear === menhIsYang;
  const amDuongShort = amDuongThuanLy ? 'Âm Dương thuận lý' : 'Âm Dương nghịch lý';
  const daiVanDirShort = isClockwise ? 'Đại vận thuận' : 'Đại vận nghịch';

  const amDuongNote = `${amDuong} · ${amDuongShort} · ${daiVanDirShort} (khởi từ ${cuc.number} tuổi).`;

  return {
    input,
    lunar,
    yearCanChi,
    monthCanChi,
    dayCanChi,
    hourCanChi,
    baziPillars,
    viewYear,
    viewYearCanChi,
    viewAge,
    amDuong,
    amDuongShort,
    daiVanDirShort,
    menhCucShort: relShortMap[rel],
    banMenh,
    cuc,
    menhChiIndex,
    thanChiIndex,
    activeDaiVanChiIndex,
    luuNienChiIndex,
    tieuHanChiIndex,
    tuanPair,
    trietPair,
    palaces,
    tuHoaMap,
    cachCuc,
    batTrach,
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

function toPalaceBrief(p: Palace): PalaceStarsBrief {
  return {
    cung: `${p.palaceName} (${p.can} ${p.chi})`,
    chi: p.chi,
    chinhTinh: p.stars
      .filter((s) => s.category === 'chinh')
      .map((s) => `${s.name}(${s.brightness}${s.tuHoa ? `,H.${s.tuHoa}` : ''})`),
    catTinh: p.stars.filter((s) => s.category === 'cat').map((s) => s.name),
    satTinh: p.stars.filter((s) => s.category === 'sat').map((s) => s.name),
    luuTinh: p.luuStars,
    tuanTriet: [p.hasTuan ? 'Tuần' : '', p.hasTriet ? 'Triệt' : ''].filter(Boolean),
  };
}

function getTamPhuongBrief(palaces: Palace[], chiIndex: number) {
  return {
    banCung: toPalaceBrief(palaces[chiIndex]),
    xungChieu: toPalaceBrief(palaces[mod12(chiIndex + 6)]),
    tamHop1: toPalaceBrief(palaces[mod12(chiIndex + 4)]),
    tamHop2: toPalaceBrief(palaces[mod12(chiIndex + 8)]),
  };
}

export function calculateTuViTiming(
  chart: TuViChart,
  targetDay: number,
  targetMonth: number,
  targetYear: number
): TuViTimingResult {
  const targetLunar = convertSolar2Lunar(targetDay, targetMonth, targetYear, 7);
  const effBirthMonth = getEffectiveLunarMonth(chart.lunar);
  const effTargetMonth = getEffectiveLunarMonth(targetLunar);

  const targetYearCanChi = getYearCanChi(targetLunar.year);
  const targetMonthCanChi = getMonthCanChi(targetYearCanChi.canIndex, effTargetMonth);
  const targetDayCanChi = getDayCanChi(targetLunar.jd);

  const age = Math.max(1, targetLunar.year - chart.lunar.year + 1);

  const daiVanPalace =
    chart.palaces.find((p) => age >= p.daiVan && age <= p.daiVan + 9) ?? chart.palaces[chart.menhChiIndex];

  const luuNienPalace = chart.palaces[targetYearCanChi.chiIndex];

  const thang1Chi = mod12(luuNienPalace.chiIndex - (effBirthMonth - 1) + chart.input.hourIndex);
  const luuNguyetChi = mod12(thang1Chi + (effTargetMonth - 1));
  const luuNguyetPalace = chart.palaces[luuNguyetChi];

  const luuNhatChi = mod12(luuNguyetChi + (targetLunar.day - 1));
  const luuNhatPalace = chart.palaces[luuNhatChi];

  const buildLayeredRole = (chiIdx: number): MultiLayerRole => ({
    chiIndex: chiIdx,
    chi: CHI[chiIdx],
    banMenh: chart.palaces[chiIdx].palaceName,
    daiVan: PALACE_NAMES[mod12(chiIdx - daiVanPalace.chiIndex)],
    luuNien: PALACE_NAMES[mod12(chiIdx - luuNienPalace.chiIndex)],
    luuNguyet: PALACE_NAMES[mod12(chiIdx - luuNguyetPalace.chiIndex)],
  });

  const luuNienLayeredRole = buildLayeredRole(luuNienPalace.chiIndex);
  const luuNguyetLayeredRole = buildLayeredRole(luuNguyetPalace.chiIndex);
  const luuNhatLayeredRole = buildLayeredRole(luuNhatPalace.chiIndex);

  const daiVanPhiHoa = getPhiHoaFromCan(daiVanPalace.canIndex, daiVanPalace.chiIndex, chart.palaces);
  const luuNienPhiHoa = getPhiHoaFromCan(targetYearCanChi.canIndex, luuNienPalace.chiIndex, chart.palaces);
  const luuNguyetPhiHoa = getPhiHoaFromCan(targetMonthCanChi.canIndex, luuNguyetPalace.chiIndex, chart.palaces);
  const luuNhatPhiHoa = getPhiHoaFromCan(targetDayCanChi.canIndex, luuNhatPalace.chiIndex, chart.palaces);

  const natalPhiHoa = getPhiHoaFromCan(chart.yearCanChi.canIndex, chart.menhChiIndex, chart.palaces);

  const allHoaLayers: { layer: string; links: PhiHoaLink[] }[] = [
    { layer: 'Bản Mệnh', links: natalPhiHoa },
    { layer: 'Đại Vận', links: daiVanPhiHoa },
    { layer: 'Lưu Niên', links: luuNienPhiHoa },
    { layer: 'Lưu Nguyệt', links: luuNguyetPhiHoa },
    { layer: 'Lưu Nhật', links: luuNhatPhiHoa },
  ];

  const convergences: string[] = [];
  const locHitsByChi = new Map<number, string[]>();
  const kyHitsByChi = new Map<number, string[]>();

  allHoaLayers.forEach(({ layer, links }) => {
    links.forEach((link) => {
      if (link.hoaType === 'Lộc') {
        const arr = locHitsByChi.get(link.toChiIndex) ?? [];
        arr.push(`${layer} (${link.starName})`);
        locHitsByChi.set(link.toChiIndex, arr);
      } else if (link.hoaType === 'Kỵ') {
        const arr = kyHitsByChi.get(link.toChiIndex) ?? [];
        arr.push(`${layer} (${link.starName})`);
        kyHitsByChi.set(link.toChiIndex, arr);
      }
    });
  });

  let score = 0;

  locHitsByChi.forEach((sources, chiIdx) => {
    if (sources.length >= 2) {
      const role = buildLayeredRole(chiIdx);
      const hasShortTerm = sources.some((s) => s.startsWith('Lưu Nhật') || s.startsWith('Lưu Nguyệt'));
      if (hasShortTerm) score += 0.8;
      convergences.push(
        `Chồng Lộc (${sources.length} tầng) tại ${role.banMenh}/${role.daiVan} ĐV/${role.luuNien} LN (${CHI[chiIdx]}): ${sources.join(' + ')}.`
      );
    }
  });

  kyHitsByChi.forEach((sources, chiIdx) => {
    if (sources.length >= 2) {
      const role = buildLayeredRole(chiIdx);
      const hasShortTerm = sources.some((s) => s.startsWith('Lưu Nhật') || s.startsWith('Lưu Nguyệt'));
      if (hasShortTerm) score -= 1.0;
      convergences.push(
        `Chồng Kỵ (${sources.length} tầng) tại ${role.banMenh}/${role.daiVan} ĐV/${role.luuNien} LN (${CHI[chiIdx]}): ${sources.join(' + ')} — điểm nút áp lực cao.`
      );
    }
  });

  const activations: string[] = [];

  const lnMajors = luuNhatPalace.stars.filter((s) => s.category === 'chinh');
  const lnSats = luuNhatPalace.stars.filter((s) => s.category === 'sat');
  const lnCats = luuNhatPalace.stars.filter((s) => s.category === 'cat');

  activations.push(
    `Cung chức chồng tầng Lưu Nhật (${luuNhatPalace.can} ${luuNhatPalace.chi}): ${luuNhatLayeredRole.banMenh} (Bản Mệnh) · ${luuNhatLayeredRole.daiVan} (Đại Vận) · ${luuNhatLayeredRole.luuNien} (Lưu Niên) · ${luuNhatLayeredRole.luuNguyet} (Lưu Nguyệt).`
  );

  if (lnMajors.length === 0) {
    const opp = chart.palaces[mod12(luuNhatPalace.chiIndex + 6)];
    const oppMaj = opp.stars.filter((s) => s.category === 'chinh').map((s) => `${s.name}(${s.brightness})`);
    activations.push(
      `Lưu Nhật Vô Chính Diệu — mượn chính tinh xung chiếu từ ${opp.palaceName} (${opp.chi}): ${oppMaj.join(', ') || 'không có'}.`
    );
  }

  if (lnCats.length >= 2) {
    score += 0.8;
    activations.push(`Cung Lưu Nhật hội cát tinh (${lnCats.slice(0, 4).map((s) => s.name).join(', ')}) hỗ trợ thuận lợi.`);
  }
  if (lnSats.length >= 2) {
    score -= 0.8;
    activations.push(`Cung Lưu Nhật gặp sát tinh (${lnSats.slice(0, 4).map((s) => s.name).join(', ')}) — cần đề phòng nóng vội hoặc phát sinh đột xuất.`);
  }

  const keyChiSet = new Set([
    chart.menhChiIndex,
    daiVanPalace.chiIndex,
    luuNienPalace.chiIndex,
    luuNguyetPalace.chiIndex,
    luuNhatPalace.chiIndex,
  ]);

  luuNhatPhiHoa.forEach((link) => {
    const hitsKey = keyChiSet.has(link.toChiIndex);
    const oppHit = keyChiSet.has(mod12(link.toChiIndex + 6));
    const dstRole = buildLayeredRole(link.toChiIndex);
    if (link.hoaType === 'Lộc' && (hitsKey || oppHit)) {
      score += 0.9;
      activations.push(
        `Lưu Nhật Hóa Lộc (${link.starName}) → ${dstRole.banMenh} BM / ${dstRole.luuNien} LN (${link.toChi}) — kích hoạt cơ hội, tài khí.`
      );
    }
    if (link.hoaType === 'Khoa' && hitsKey) {
      score += 0.5;
      activations.push(
        `Lưu Nhật Hóa Khoa (${link.starName}) → ${dstRole.banMenh} BM / ${dstRole.luuNien} LN (${link.toChi}) — quý nhân và giải pháp sáng suốt.`
      );
    }
    if (link.hoaType === 'Kỵ' && (hitsKey || oppHit)) {
      score -= 1.0;
      activations.push(
        `Lưu Nhật Hóa Kỵ (${link.starName}) → ${dstRole.banMenh} BM / ${dstRole.luuNien} LN (${link.toChi}) — điểm nghẽn dễ gây trở ngại, áp lực.`
      );
    }
  });

  const lmKy = luuNguyetPhiHoa.find((l) => l.hoaType === 'Kỵ');
  const lmLoc = luuNguyetPhiHoa.find((l) => l.hoaType === 'Lộc');
  if (lmKy && (lmKy.toChiIndex === luuNhatPalace.chiIndex || mod12(lmKy.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score -= 0.7;
    activations.push(
      `Dẫn động Lưu Nguyệt: Lưu Nhật chạm trục Lưu Nguyệt Hóa Kỵ (${lmKy.starName} tại ${lmKy.toPalaceName}).`
    );
  }
  if (lmLoc && (lmLoc.toChiIndex === luuNhatPalace.chiIndex || mod12(lmLoc.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score += 0.7;
    activations.push(
      `Dẫn động Lưu Nguyệt: Lưu Nhật chạm trục Lưu Nguyệt Hóa Lộc (${lmLoc.starName} tại ${lmLoc.toPalaceName}).`
    );
  }

  const lnKy = luuNienPhiHoa.find((l) => l.hoaType === 'Kỵ');
  const lnLoc = luuNienPhiHoa.find((l) => l.hoaType === 'Lộc');
  if (lnKy && (lnKy.toChiIndex === luuNhatPalace.chiIndex || mod12(lnKy.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score -= 0.9;
    activations.push(
      `Ứng kỳ Lưu Niên: Lưu Nhật chạm trục Lưu Niên Hóa Kỵ (${lnKy.starName} tại ${lnKy.toPalaceName}) — kích hoạt chủ đề áp lực của cả năm.`
    );
  }
  if (lnLoc && (lnLoc.toChiIndex === luuNhatPalace.chiIndex || mod12(lnLoc.toChiIndex + 6) === luuNhatPalace.chiIndex)) {
    score += 0.9;
    activations.push(
      `Ứng kỳ Lưu Niên: Lưu Nhật chạm trục Lưu Niên Hóa Lộc (${lnLoc.starName} tại ${lnLoc.toPalaceName}) — đón tín hiệu tốt đã ấp ủ trong năm.`
    );
  }

  const clampedScore = Math.max(-2, Math.min(2, Math.round(score)));
  const tone: TuViTimingResult['tone'] =
    clampedScore >= 1 ? 'Thuận lợi' : clampedScore <= -1 ? 'Cẩn trọng' : 'Cân bằng';

  const summary = `Ngày ${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear} (${targetDayCanChi.label}, ${targetLunar.day}/${targetLunar.month} ÂL) — Lưu Nhật tại ${luuNhatLayeredRole.banMenh} (BM) / ${luuNhatLayeredRole.daiVan} (ĐV) / ${luuNhatLayeredRole.luuNien} (LN). Trạng thái Tử Vi 5 tầng: ${tone}.`;

  return {
    targetDateStr: `${String(targetDay).padStart(2, '0')}/${String(targetMonth).padStart(2, '0')}/${targetYear}`,
    targetLunar,
    targetYearCanChi,
    targetMonthCanChi,
    targetDayCanChi,
    age,
    daiVanPalace,
    luuNienPalace,
    luuNguyetPalace,
    luuNhatPalace,
    luuNhatLayeredRole,
    luuNguyetLayeredRole,
    luuNienLayeredRole,
    daiVanPhiHoa,
    luuNienPhiHoa,
    luuNguyetPhiHoa,
    luuNhatPhiHoa,
    convergences,
    luuNhatTamPhuong: getTamPhuongBrief(chart.palaces, luuNhatPalace.chiIndex),
    luuNienTamPhuong: getTamPhuongBrief(chart.palaces, luuNienPalace.chiIndex),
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
    lines.push(`Sát tinh cần lưu ý: ${sats.map((s) => s.name).join(', ')}.`);
  }
  if (palace.luuStars.length > 0) {
    lines.push(`Lưu tinh năm xem: ${palace.luuStars.join(', ')}.`);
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
