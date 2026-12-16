/**
 * Vietnamese Lunar Calendar, Can Chi, 60 Hoa Giáp Nạp Âm, and Solar Terms Engine
 * Based on Hồ Ngọc Đức's astronomical algorithms for UTC+7 (Vietnam Standard Time).
 */

export type ElementKey = 'moc' | 'hoa' | 'tho' | 'kim' | 'thuy';

export interface ElementInfo {
  key: ElementKey;
  name: string;
  hanzi: string;
  color: string;
  bgTint: string;
}

export const ELEMENTS: Record<ElementKey, ElementInfo> = {
  moc: { key: 'moc', name: 'Mộc', hanzi: '木', color: '#2D6A4F', bgTint: 'rgba(45, 106, 79, 0.10)' },
  hoa: { key: 'hoa', name: 'Hỏa', hanzi: '火', color: '#B5382A', bgTint: 'rgba(181, 56, 42, 0.10)' },
  tho: { key: 'tho', name: 'Thổ', hanzi: '土', color: '#9C6B21', bgTint: 'rgba(156, 107, 33, 0.11)' },
  kim: { key: 'kim', name: 'Kim', hanzi: '金', color: '#5A6570', bgTint: 'rgba(90, 101, 112, 0.11)' },
  thuy: { key: 'thuy', name: 'Thủy', hanzi: '水', color: '#235789', bgTint: 'rgba(35, 87, 137, 0.10)' },
};

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
export const CAN_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const CAN_ELEMENT: ElementKey[] = ['moc', 'moc', 'hoa', 'hoa', 'tho', 'tho', 'kim', 'kim', 'thuy', 'thuy'];
export const CAN_YINYANG: ('Dương' | 'Âm')[] = ['Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm'];

export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
export const CHI_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const CHI_ELEMENT: ElementKey[] = [
  'thuy', 'tho', 'moc', 'moc', 'tho', 'hoa', 'hoa', 'tho', 'kim', 'kim', 'tho', 'thuy',
];
export const CHI_YINYANG: ('Dương' | 'Âm')[] = [
  'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm', 'Dương', 'Âm',
];

export const HOUR_LABELS = [
  'Tý (23:00–00:59)',
  'Sửu (01:00–02:59)',
  'Dần (03:00–04:59)',
  'Mão (05:00–06:59)',
  'Thìn (07:00–08:59)',
  'Tỵ (09:00–10:59)',
  'Ngọ (11:00–12:59)',
  'Mùi (13:00–14:59)',
  'Thân (15:00–16:59)',
  'Dậu (17:00–18:59)',
  'Tuất (19:00–20:59)',
  'Hợi (21:00–22:59)',
] as const;

export const NAP_AM_TABLE: { name: string; element: ElementKey }[] = [
  { name: 'Hải Trung Kim', element: 'kim' },
  { name: 'Lư Trung Hỏa', element: 'hoa' },
  { name: 'Đại Lâm Mộc', element: 'moc' },
  { name: 'Lộ Bàng Thổ', element: 'tho' },
  { name: 'Kiếm Phong Kim', element: 'kim' },
  { name: 'Sơn Đầu Hỏa', element: 'hoa' },
  { name: 'Giản Hạ Thủy', element: 'thuy' },
  { name: 'Thành Đầu Thổ', element: 'tho' },
  { name: 'Bạch Lạp Kim', element: 'kim' },
  { name: 'Dương Liễu Mộc', element: 'moc' },
  { name: 'Tuyền Trung Thủy', element: 'thuy' },
  { name: 'Ốc Thượng Thổ', element: 'tho' },
  { name: 'Tích Lịch Hỏa', element: 'hoa' },
  { name: 'Tùng Bách Mộc', element: 'moc' },
  { name: 'Trường Lưu Thủy', element: 'thuy' },
  { name: 'Sa Trung Kim', element: 'kim' },
  { name: 'Sơn Hạ Hỏa', element: 'hoa' },
  { name: 'Bình Địa Mộc', element: 'moc' },
  { name: 'Bích Thượng Thổ', element: 'tho' },
  { name: 'Kim Bạch Kim', element: 'kim' },
  { name: 'Phú Đăng Hỏa', element: 'hoa' },
  { name: 'Thiên Hà Thủy', element: 'thuy' },
  { name: 'Đại Trạch Thổ', element: 'tho' },
  { name: 'Thoa Xuyến Kim', element: 'kim' },
  { name: 'Tang Đố Mộc', element: 'moc' },
  { name: 'Đại Khê Thủy', element: 'thuy' },
  { name: 'Sa Trung Thổ', element: 'tho' },
  { name: 'Thiên Thượng Hỏa', element: 'hoa' },
  { name: 'Thạch Lựu Mộc', element: 'moc' },
  { name: 'Đại Hải Thủy', element: 'thuy' },
];

export const SOLAR_TERMS_24 = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập',
] as const;

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  leap: boolean;
  jd: number;
}

export interface CanChi {
  canIndex: number;
  chiIndex: number;
  can: string;
  chi: string;
  canHan: string;
  chiHan: string;
  label: string;
  canElement: ElementKey;
  chiElement: ElementKey;
  napAm: { name: string; element: ElementKey };
}

const PI = Math.PI;

export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  }
  return jd;
}

export function jdToDate(jd: number): { day: number; month: number; year: number } {
  let a: number, b: number, c: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = Math.floor((4 * a + 3) / 146097);
    c = a - Math.floor((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = b * 100 + d - 4800 + Math.floor(m / 10);
  return { day, month, year };
}

function newMoon(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat: number;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return Jd1 + C1 - deltat;
}

export function getSunLongitudeDegrees(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L = L - 360 * Math.floor(L / 360);
  return L;
}

function getSunLongitudeSector(dayNumber: number, timeZone: number): number {
  const deg = getSunLongitudeDegrees(dayNumber - 0.5 - timeZone / 24);
  return Math.floor(deg / 30);
}

function getNewMoonDay(k: number, timeZone: number): number {
  return Math.floor(newMoon(k) + 0.5 + timeZone / 24);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitudeSector(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export function convertSolar2Lunar(dd: number, mm: number, yy: number, timeZone = 7): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth -= 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
}

export function getNapAm(canIndex: number, chiIndex: number): { name: string; element: ElementKey } {
  // 60-cycle index from (canIndex, chiIndex) where canIndex % 2 === chiIndex % 2
  const idx = ((6 * canIndex - 5 * chiIndex) % 60 + 60) % 60;
  return NAP_AM_TABLE[Math.floor(idx / 2)];
}

export function makeCanChi(canIndex: number, chiIndex: number): CanChi {
  const c = ((canIndex % 10) + 10) % 10;
  const z = ((chiIndex % 12) + 12) % 12;
  return {
    canIndex: c,
    chiIndex: z,
    can: CAN[c],
    chi: CHI[z],
    canHan: CAN_HAN[c],
    chiHan: CHI_HAN[z],
    label: `${CAN[c]} ${CHI[z]}`,
    canElement: CAN_ELEMENT[c],
    chiElement: CHI_ELEMENT[z],
    napAm: getNapAm(c, z),
  };
}

export function getYearCanChi(year: number): CanChi {
  return makeCanChi((year + 6) % 10, (year + 8) % 12);
}

export function getMonthCanChi(yearCanIndex: number, monthOrderFromDan: number): CanChi {
  // monthOrderFromDan: 1 = Dần, 2 = Mão, ..., 12 = Sửu
  const startCan = (yearCanIndex % 5) * 2 + 2;
  const canIndex = (startCan + (monthOrderFromDan - 1)) % 10;
  const chiIndex = (monthOrderFromDan + 1) % 12;
  return makeCanChi(canIndex, chiIndex);
}

export function getDayCanChi(jd: number): CanChi {
  return makeCanChi((jd + 9) % 10, (jd + 1) % 12);
}

export function getHourCanChi(dayCanIndex: number, hourChiIndex: number): CanChi {
  const startCan = (dayCanIndex % 5) * 2;
  return makeCanChi((startCan + hourChiIndex) % 10, hourChiIndex);
}

export function hourToChiIndex(hour24: number): number {
  return Math.floor(((hour24 + 1) % 24) / 2);
}

export function getSolarTermName(jd: number, hour = 12, timeZone = 7): string {
  const jdn = jd - 0.5 + (hour - timeZone) / 24;
  const deg = getSunLongitudeDegrees(jdn);
  const idx = Math.floor(deg / 15) % 24;
  return SOLAR_TERMS_24[idx];
}

/**
 * Finds the exact Julian Day (fractional, UTC) when the Sun reaches a target longitude (degrees)
 * near an initial guess jdnGuess.
 */
export function findSolarTermJD(targetDeg: number, jdnGuess: number): number {
  let jd = jdnGuess;
  for (let i = 0; i < 8; i++) {
    const deg = getSunLongitudeDegrees(jd);
    let diff = targetDeg - deg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    jd += diff / 0.985647;
    if (Math.abs(diff) < 0.0001) break;
  }
  return jd;
}

/**
 * Exact Solar-Term Year and Month (for Bát Tự / Tứ Trụ).
 * Year changes at Lập Xuân (Sun longitude = 315°).
 * Month changes at the 12 Tiết (315°, 345°, 15°, 45°, 75°, 105°, 135°, 165°, 195°, 225°, 255°, 285°).
 */
export function getBaziSolarYearMonth(
  dd: number,
  mm: number,
  yy: number,
  hour = 12,
  minute = 0,
  timeZone = 7
): {
  baziYear: number;
  monthOrderFromDan: number;
  sunLongitude: number;
  jdnExact: number;
  prevTietJD: number;
  nextTietJD: number;
} {
  const jdDay = jdFromDate(dd, mm, yy);
  const jdnExact = jdDay - 0.5 + (hour + minute / 60 - timeZone) / 24;
  const sunLong = getSunLongitudeDegrees(jdnExact);

  // Lập Xuân of solar year yy is around Feb 4 (jdFromDate(4, 2, yy))
  const lapXuanJD = findSolarTermJD(315, jdFromDate(4, 2, yy) - 0.5);
  const baziYear = jdnExact < lapXuanJD ? yy - 1 : yy;

  // Shift longitude so Lập Xuân (315°) = 0°
  const shifted = (sunLong - 315 + 360) % 360;
  const monthIdx0 = Math.floor(shifted / 30); // 0 = Dần .. 11 = Sửu
  const monthOrderFromDan = monthIdx0 + 1;

  const prevTargetDeg = (315 + monthIdx0 * 30) % 360;
  const nextTargetDeg = (315 + ((monthIdx0 + 1) % 12) * 30) % 360;

  const daysSincePrev = (shifted % 30) / 0.985647;
  const daysToNext = (30 - (shifted % 30)) / 0.985647;

  const prevTietJD = findSolarTermJD(prevTargetDeg, jdnExact - daysSincePrev);
  const nextTietJD = findSolarTermJD(nextTargetDeg, jdnExact + daysToNext);

  return {
    baziYear,
    monthOrderFromDan,
    sunLongitude: sunLong,
    jdnExact,
    prevTietJD,
    nextTietJD,
  };
}

export function getElementRelation(from: ElementKey, to: ElementKey): 'sinh' | 'duocSinh' | 'khac' | 'biKhac' | 'binhHoa' {
  const order: ElementKey[] = ['moc', 'hoa', 'tho', 'kim', 'thuy'];
  const i = order.indexOf(from);
  const j = order.indexOf(to);
  if (i === j) return 'binhHoa';
  if ((i + 1) % 5 === j) return 'sinh';
  if ((j + 1) % 5 === i) return 'duocSinh';
  if ((i + 2) % 5 === j) return 'khac';
  return 'biKhac';
}
