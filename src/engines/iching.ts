import {
  CHI,
  CHI_ELEMENT,
  ELEMENTS,
  convertSolar2Lunar,
  getBaziSolarYearMonth,
  getDayCanChi,
  getElementRelation,
  getMonthCanChi,
  getYearCanChi,
  hourToChiIndex,
  jdFromDate,
  type CanChi,
  type ElementKey,
} from './lunar';

export interface Trigram {
  id: number;
  bits: string;
  name: string;
  hanzi: string;
  symbol: string;
  nature: string;
  element: ElementKey;
}

export interface Hexagram {
  number: number;
  bits: string;
  name: string;
  shortName: string;
  hanzi: string;
  upperTrigram: Trigram;
  lowerTrigram: Trigram;
  tendency: 'Đại Cát' | 'Cát' | 'Bình Hòa' | 'Cẩn Trọng';
  summary: string;
  workAdvice: string;
  loveAdvice: string;
  financeAdvice: string;
}

export type LineValue = 6 | 7 | 8 | 9;

export type LucThan = 'Phụ Mẫu' | 'Huynh Đệ' | 'Tử Tôn' | 'Thê Tài' | 'Quan Quỷ';

export interface PhucThanInfo {
  lucThan: LucThan;
  chi: string;
  element: ElementKey;
}

export interface LucHaoLine {
  position: number;
  raw: LineValue;
  isYang: boolean;
  isMoving: boolean;
  lucThu: string;
  lucThan: LucThan;
  chiIndex: number;
  chi: string;
  element: ElementKey;
  isThe: boolean;
  isUng: boolean;
  isKhongVong: boolean;
  isNguyetPha: boolean;
  isNhatXung: boolean;
  phucThan: PhucThanInfo | null;
  changedChi: string | null;
  changedElement: ElementKey | null;
  changedLucThan: LucThan | null;
  movingTransform: string | null;
}

export interface LucHaoChart {
  palaceName: string;
  palaceElement: ElementKey;
  rankName: string;
  thePos: number;
  ungPos: number;
  nguyetKien: CanChi;
  nhatThan: CanChi;
  tuanKhong: [string, string];
  lines: LucHaoLine[];
}

export interface DivinationResult {
  question: string;
  method: 'coins' | 'manual' | 'time';
  timestamp: string;
  lines: LineValue[];
  movingLines: number[];
  primary: Hexagram;
  nuclear: Hexagram;
  changed: Hexagram | null;
  lucHao: LucHaoChart;
  readingSummary: string;
}

export const TRIGRAMS: Trigram[] = [
  { id: 0, bits: '111', name: 'Càn',   hanzi: '乾', symbol: '☰', nature: 'Thiên', element: 'kim' },
  { id: 1, bits: '110', name: 'Đoài',  hanzi: '兌', symbol: '☱', nature: 'Trạch', element: 'kim' },
  { id: 2, bits: '101', name: 'Ly',    hanzi: '離', symbol: '☲', nature: 'Hỏa',   element: 'hoa' },
  { id: 3, bits: '100', name: 'Chấn',  hanzi: '震', symbol: '☳', nature: 'Lôi',   element: 'moc' },
  { id: 4, bits: '011', name: 'Tốn',   hanzi: '巽', symbol: '☴', nature: 'Phong', element: 'moc' },
  { id: 5, bits: '010', name: 'Khảm',  hanzi: '坎', symbol: '☵', nature: 'Thủy',  element: 'thuy' },
  { id: 6, bits: '001', name: 'Cấn',   hanzi: '艮', symbol: '☶', nature: 'Sơn',   element: 'tho' },
  { id: 7, bits: '000', name: 'Khôn',  hanzi: '坤', symbol: '☷', nature: 'Địa',   element: 'tho' },
];

const TRIGRAM_BY_BITS: Record<string, Trigram> = Object.fromEntries(TRIGRAMS.map((t) => [t.bits, t]));

type RawHex = [
  number, string, string, string, string, string,
  Hexagram['tendency'], string, string, string, string
];

const RAW_HEXAGRAMS: RawHex[] = [
  [1,  '111', '111', 'Thuần Càn', 'Càn', '乾', 'Đại Cát',
    'Khí dương sung mãn, tượng trời vận hành không ngừng. Thời điểm khởi xướng việc lớn bằng bản lĩnh và chính đạo.',
    'Chủ động dẫn dắt, mạnh dạn triển khai kế hoạch trọng điểm; tránh kiêu ngạo quá đà.',
    'Rõ ràng, chủ động bày tỏ thành ý; cần tiết chế cái tôi để giữ hòa khí.',
    'Thuận lợi cho đầu tư dài hạn và mở rộng quy mô dựa trên năng lực cốt lõi.'],
  [2,  '000', '000', 'Thuần Khôn', 'Khôn', '坤', 'Đại Cát',
    'Tượng đất dày chở muôn vật, thuận theo tự nhiên và bền bỉ nâng đỡ. Lấy nhu thắng cương sẽ gặt hái bền vững.',
    'Hợp vai trò phối hợp, hoàn thiện nền tảng và hỗ trợ đội ngũ hơn là tranh tiên phong.',
    'Ấm áp, bao dung, vun đắp tình cảm từ những điều giản dị bền lâu.',
    'Nên tích lũy ổn định, ưu tiên an toàn và dòng tiền đều đặn.'],
  [3,  '100', '010', 'Thủy Lôi Truân', 'Truân', '屯', 'Cẩn Trọng',
    'Khởi đầu gian nan như mầm non phá đất. Chớ nóng vội, cần kiên trì xây nền và tìm cộng sự tin cậy.',
    'Giai đoạn sơ khai nhiều vướng mắc kỹ thuật; nên chia nhỏ mục tiêu và nhờ người có kinh nghiệm.',
    'Còn nhiều ngại ngùng hoặc hiểu lầm ban đầu, cần thời gian kiên nhẫn lắng nghe.',
    'Chưa nên rót vốn lớn ngay; tập trung giữ thanh khoản và kiểm chứng mô hình.'],
  [4,  '010', '001', 'Sơn Thủy Mông', 'Mông', '蒙', 'Bình Hòa',
    'Tượng khai mở tri thức khi còn mơ hồ. Cần học hỏi khiêm tốn, lắng nghe bậc thầy để sáng tỏ hướng đi.',
    'Đầu tư vào đào tạo, nghiên cứu kỹ dữ liệu trước khi chốt quyết định quan trọng.',
    'Cần thẳng thắn làm rõ kỳ vọng của nhau thay vì suy đoán.',
    'Tránh đầu tư theo tin đồn; chỉ tham gia lĩnh vực mình thực sự hiểu rõ.'],
  [5,  '111', '010', 'Thủy Thiên Nhu', 'Nhu', '需', 'Cát',
    'Chờ đợi đúng thời cơ như mây tụ chờ mưa. Giữ vững niềm tin và chuẩn bị nội lực, cơ hội tốt sẽ tự đến.',
    'Kiên nhẫn hoàn thiện sản phẩm và năng lực; thời điểm bứt phá đang đến gần.',
    'Không nên thúc ép tiến độ; để tình cảm chín muồi tự nhiên sẽ bền chặt.',
    'Chờ mức giá hoặc thời điểm hợp lý, tránh mua đuổi theo cảm xúc.'],
  [6,  '010', '111', 'Thiên Thủy Tụng', 'Tụng', '訟', 'Cẩn Trọng',
    'Tượng tranh chấp, bất đồng quan điểm. Nên dừng lại đúng lúc, tìm trung gian hòa giải thay vì đối đầu đến cùng.',
    'Cẩn trọng điều khoản hợp đồng và giao tiếp rõ ràng để tránh hiểu lầm nơi công sở.',
    'Tránh tranh cãi hơn thua; lùi một bước để đối thoại bình tĩnh.',
    'Kiểm tra kỹ giấy tờ pháp lý, hạn chế vay mượn hoặc hợp tác thiếu minh bạch.'],
  [7,  '010', '000', 'Địa Thủy Sư', 'Sư', '師', 'Bình Hòa',
    'Tượng chỉnh đốn đội ngũ, kỷ luật nghiêm minh. Thành công đến từ sự đồng lòng và người chỉ huy công tâm.',
    'Phân công rõ trách nhiệm, giữ kỷ luật tiến độ để hoàn thành dự án lớn.',
    'Cần sự nhất quán giữa lời nói và hành động để củng cố niềm tin.',
    'Quản trị ngân sách chặt chẽ, có kế hoạch dự phòng cho mọi khoản chi.'],
  [8,  '000', '010', 'Thủy Địa Tỷ', 'Tỷ', '比', 'Đại Cát',
    'Tượng thân thiện, đoàn kết và gắn bó hài hòa. Rất thuận lợi cho hợp tác, kết giao và xây dựng cộng đồng.',
    'Tận dụng sức mạnh tập thể, mở rộng mạng lưới đối tác đáng tin cậy.',
    'Hòa hợp, gắn kết sâu sắc; thuận lợi cho chuyện tình cảm và hôn nhân.',
    'Hợp tác kinh doanh cùng người chung chí hướng mang lại lợi ích song phương.'],
  [9,  '111', '011', 'Phong Thiên Tiểu Súc', 'Tiểu Súc', '小畜', 'Bình Hòa',
    'Tích lũy từng bước nhỏ, mây dày nhưng chưa đổ mưa lớn. Kiên trì vun vén chi tiết sẽ tạo đà cho tương lai.',
    'Tập trung tối ưu quy trình hiện tại thay vì mở rộng ồ ạt.',
    'Quan tâm qua những cử chỉ nhỏ nhưng đều đặn sẽ giữ lửa tình cảm.',
    'Tiết kiệm và tích tiểu thành đại, chưa phải lúc đánh cược lớn.'],
  [10, '110', '111', 'Thiên Trạch Lý', 'Lý', '履', 'Cát',
    'Đi theo lễ nghĩa và khuôn phép, tuy gần thử thách nhưng giữ thái độ khiêm nhường thì bình an vượt qua.',
    'Tuân thủ quy trình, ứng xử chừng mực với cấp trên và đối tác sẽ được trọng dụng.',
    'Tôn trọng ranh giới và sự khác biệt của nhau giúp mối quan hệ bền vững.',
    'Chi tiêu có nguyên tắc, tránh chạy theo hình thức bên ngoài.'],
  [11, '111', '000', 'Địa Thiên Thái', 'Thái', '泰', 'Đại Cát',
    'Trời đất giao hòa, thông suốt và thịnh vượng. Mọi việc hanh thông, là thời điểm vàng để triển khai dự định lớn.',
    'Thuận lợi thăng tiến, ký kết hợp tác và hiện thực hóa các mục tiêu quan trọng.',
    'Tâm đầu ý hợp, giao tiếp cởi mở và nhiều niềm vui chung.',
    'Tài lộc hanh thông, nên trích một phần tích lũy dự phòng cho chu kỳ sau.'],
  [12, '000', '111', 'Thiên Địa Bĩ', 'Bĩ', '否', 'Cẩn Trọng',
    'Khí trời đất chưa giao thông, bên ngoài còn trở ngại. Nên thu mình giữ sức, củng cố nội tại chờ vận chuyển.',
    'Tránh đối đầu trực diện hoặc nhảy việc vội vàng; tập trung nâng cấp kỹ năng.',
    'Cần chủ động phá băng im lặng, tránh để khoảng cách kéo dài.',
    'Ưu tiên phòng thủ tài chính, cắt giảm chi phí không cần thiết.'],
  [13, '101', '111', 'Thiên Hỏa Đồng Nhân', 'Đồng Nhân', '同人', 'Đại Cát',
    'Đồng lòng hiệp sức trên tinh thần công tâm, minh bạch. Mở rộng kết nối sẽ gặp người cùng chí hướng.',
    'Làm việc nhóm và dự án cộng đồng đạt hiệu quả cao vượt mong đợi.',
    'Dễ tìm thấy sự đồng điệu về lý tưởng và giá trị sống.',
    'Hợp tác minh bạch, chia sẻ lợi ích công bằng sẽ sinh tài bền vững.'],
  [14, '111', '101', 'Hỏa Thiên Đại Hữu', 'Đại Hữu', '大有', 'Đại Cát',
    'Ánh sáng rực rỡ trên trời cao, tượng sung túc và thành tựu lớn. Giữ lòng khiêm cung sẽ bền giữ phúc lộc.',
    'Sự nghiệp tỏa sáng, dễ được ghi nhận và giao trọng trách lớn.',
    'Tình cảm nồng ấm, chân thành; biết chia sẻ niềm vui với người thân.',
    'Tài vận dồi dào, thích hợp mở rộng đầu tư có chọn lọc và làm việc thiện.'],
  [15, '001', '000', 'Địa Sơn Khiêm', 'Khiêm', '謙', 'Đại Cát',
    'Núi cao ẩn dưới đất, tượng đức khiêm nhường. Càng khiêm tốn càng được kính trọng và hanh thông lâu dài.',
    'Nhường công nhận cho tập thể sẽ giúp uy tín cá nhân tăng trưởng bền vững.',
    'Nhẹ nhàng, biết lắng nghe khiến đối phương cảm thấy an toàn và trân trọng.',
    'Quản lý tài sản kín đáo, bền chắc, không phô trương.'],
  [16, '000', '100', 'Lôi Địa Dự', 'Dự', '豫', 'Cát',
    'Sấm vang trên đất, khơi dậy niềm vui và sự hứng khởi. Chuẩn bị trước kế hoạch sẽ nắm trọn thời cơ.',
    'Tinh thần hứng khởi giúp truyền năng lượng tích cực cho cả nhóm; cần bám sát thực tế.',
    'Không khí vui vẻ, thích hợp cho những buổi hẹn hò hoặc chuyến đi chung.',
    'Có cơ hội gia tăng thu nhập, nhưng tránh chi tiêu quá tay vì cao hứng.'],
  [17, '100', '110', 'Trạch Lôi Tùy', 'Tùy', '隨', 'Cát',
    'Thuận theo thời thế hợp lý, biết thích nghi linh hoạt mà vẫn giữ nguyên tắc đạo đức.',
    'Linh hoạt điều chỉnh kế hoạch theo phản hồi thị trường sẽ thu kết quả tốt.',
    'Biết đặt mình vào vị trí đối phương giúp mối quan hệ nhẹ nhàng, tự nhiên.',
    'Nương theo xu hướng lớn đã xác lập thay vì đi ngược dòng.'],
  [18, '011', '001', 'Sơn Phong Cổ', 'Cổ', '蠱', 'Cẩn Trọng',
    'Tượng sửa chữa tồn đọng cũ để mở ra sinh khí mới. Nhìn thẳng vào vấn đề và cải tổ dứt khoát sẽ chuyển hung thành cát.',
    'Rà soát lại quy trình cũ, xử lý triệt để các điểm nghẽn tồn đọng.',
    'Giải quyết dứt điểm hiểu lầm cũ thay vì lảng tránh.',
    'Cơ cấu lại danh mục tài chính, loại bỏ các khoản chi rò rỉ kéo dài.'],
  [19, '110', '000', 'Địa Trạch Lâm', 'Lâm', '臨', 'Đại Cát',
    'Dương khí đang lớn mạnh, cơ hội tốt đang tiến đến gần. Chủ động đón nhận và giữ tầm nhìn xa.',
    'Thời điểm thuận lợi để mở rộng tầm ảnh hưởng, dẫn dắt dự án mới.',
    'Tình cảm tiến triển tích cực, ấm áp và cởi mở.',
    'Nguồn thu tăng trưởng tốt; nên lập kế hoạch cho cả giai đoạn kế tiếp.'],
  [20, '000', '011', 'Phong Địa Quán', 'Quán', '觀', 'Bình Hòa',
    'Quan sát toàn cục với tâm thế điềm tĩnh và khách quan. Hiểu rõ bản chất trước khi hành động.',
    'Phù hợp để đánh giá chiến lược, nghiên cứu thị trường và xây dựng hình ảnh chuyên nghiệp.',
    'Nhìn nhận mối quan hệ một cách chín chắn, không vội vàng phán xét.',
    'Theo dõi sát biến động trước khi giải ngân; ưu tiên sự minh bạch.'],
  [21, '100', '101', 'Hỏa Lôi Phệ Hạp', 'Phệ Hạp', '噬嗑', 'Bình Hòa',
    'Cắn vỡ vật cản để thông suốt. Cần sự quyết đoán và công minh để tháo gỡ nút thắt.',
    'Xử lý dứt khoát vấn đề tồn đọng hoặc kỷ luật rõ ràng giúp tập thể đi lên.',
    'Nói thẳng nhưng chân thành để hóa giải vướng mắc giữa hai người.',
    'Thu hồi công nợ, rà soát hợp đồng rõ ràng minh bạch.'],
  [22, '101', '001', 'Sơn Hỏa Bí', 'Bí', '賁', 'Cát',
    'Tượng trang điểm, văn minh và thẩm mỹ tinh tế. Chú trọng hình thức hài hòa nhưng vẫn giữ lõi chân thực.',
    'Rất tốt cho thiết kế, truyền thông, thuyết trình và xây dựng thương hiệu.',
    'Lãng mạn, tinh tế; những cử chỉ chăm chút giúp tình cảm thêm đẹp.',
    'Đầu tư vừa phải cho chất lượng hình ảnh, tránh hình thức rỗng.'],
  [23, '000', '001', 'Sơn Địa Bác', 'Bác', '剝', 'Cẩn Trọng',
    'Tượng hao mòn dần ở bề mặt. Nên bảo toàn nền tảng cốt lõi, tránh mở rộng hay tranh chấp lúc này.',
    'Giữ vững vị trí hiện tại, hạn chế thay đổi đột ngột; chờ thời cơ phục hồi.',
    'Tránh lời nói làm tổn thương nhau; cần sự kiên nhẫn bảo vệ niềm tin.',
    'Thắt chặt chi tiêu, tránh đầu tư rủi ro cao hoặc cho vay thiếu đảm bảo.'],
  [24, '100', '000', 'Địa Lôi Phục', 'Phục', '復', 'Đại Cát',
    'Một hào dương quay trở lại — bước ngoặt phục hồi và khởi sinh mới. Nuôi dưỡng mầm mới một cách từ tốn.',
    'Công việc bắt đầu khởi sắc trở lại sau giai đoạn trầm lắng; đi từng bước chắc chắn.',
    'Cơ hội hàn gắn, làm mới tình cảm hoặc bắt đầu một chương mới tươi sáng.',
    'Tài chính dần hồi phục; nên tái đầu tư từ tốn vào kênh bền vững.'],
  [25, '100', '111', 'Thiên Lôi Vô Vọng', 'Vô Vọng', '無妄', 'Cát',
    'Chân thành, không mưu cầu sai trái, thuận theo lẽ tự nhiên. Giữ tâm ngay thẳng thì tai qua nạn khỏi.',
    'Làm việc tận tâm, minh bạch sẽ tránh được rắc rối bất ngờ.',
    'Tình cảm chân thật không toan tính mang lại sự an yên.',
    'Tránh tâm lý ăn xổi; thu nhập chính đáng mới bền lâu.'],
  [26, '111', '001', 'Sơn Thiên Đại Súc', 'Đại Súc', '大畜', 'Đại Cát',
    'Tích tụ nội lực, tri thức và nguồn lực dồi dào. Đủ nền tảng vững chắc để vượt qua thử thách lớn.',
    'Thời cơ chín muồi để đảm nhận dự án lớn sau thời gian dài tích lũy kinh nghiệm.',
    'Mối quan hệ sâu sắc, có nền tảng vững vàng và định hướng lâu dài.',
    'Tích lũy tài sản hiệu quả, thuận lợi cho đầu tư giá trị bền vững.'],
  [27, '100', '001', 'Sơn Lôi Di', 'Di', '頤', 'Bình Hòa',
    'Tượng nuôi dưỡng thân tâm và cẩn trọng lời nói. Chọn lọc điều mình nạp vào — từ tri thức đến thói quen sống.',
    'Nuôi dưỡng năng lực cốt lõi, tránh nói nhiều làm ít.',
    'Lời nói dịu dàng, chân thành là dưỡng chất tốt nhất cho tình cảm.',
    'Đầu tư cho sức khỏe, giáo dục và những giá trị nuôi dưỡng dài hạn.'],
  [28, '011', '110', 'Trạch Phong Đại Quá', 'Đại Quá', '大過', 'Cẩn Trọng',
    'Đòn gánh chịu tải quá mức, áp lực đang lớn. Cần linh hoạt giảm tải hoặc tìm giải pháp đột phá kịp thời.',
    'Tránh ôm đồm quá sức; nên phân quyền hoặc tái cấu trúc kế hoạch ngay.',
    'Đừng để áp lực công việc đè nặng lên mối quan hệ; cần chia sẻ gánh nặng.',
    'Không dùng đòn bẩy tài chính quá mức; giữ biên độ an toàn cao.'],
  [29, '010', '010', 'Thuần Khảm', 'Khảm', '坎', 'Cẩn Trọng',
    'Nước chảy qua ghềnh thác nối tiếp. Giữ lòng thành tín, bình tĩnh ứng biến từng bước sẽ vượt hiểm an toàn.',
    'Gặp thử thách liên tiếp nhưng là dịp rèn bản lĩnh; làm chắc từng khâu.',
    'Cần sự tin tưởng và đồng hành chân thành để vượt qua giai đoạn nhạy cảm.',
    'Giữ quỹ dự phòng, tránh mạo hiểm khi dòng tiền chưa ổn định.'],
  [30, '101', '101', 'Thuần Ly', 'Ly', '離', 'Cát',
    'Ánh lửa sáng rõ, nương tựa vào chính đạo để tỏa sáng bền lâu. Trí tuệ minh mẫn, nhìn rõ trọng tâm.',
    'Thuận lợi cho các công việc cần sáng tạo, trình bày, học thuật và dẫn dắt tầm nhìn.',
    'Tình cảm ấm nồng nhưng cần giữ sự điềm tĩnh để ngọn lửa cháy bền.',
    'Tài chính sáng rõ nếu bám sát mục tiêu và không bị cuốn theo hào nhoáng.'],
  [31, '001', '110', 'Trạch Sơn Hàm', 'Hàm', '咸', 'Đại Cát',
    'Tượng cảm ứng tự nhiên giữa hai tâm hồn. Rất tốt cho nhân duyên, hợp tác và sự thấu hiểu chân thành.',
    'Dễ đạt được sự đồng thuận với đối tác nhờ thái độ cởi mở, chân tình.',
    'Quẻ cát về tình duyên — sự rung động chân thành dễ đi đến gắn kết.',
    'Thuận lợi cho kinh doanh dịch vụ, tư vấn và các ngành gắn kết khách hàng.'],
  [32, '011', '100', 'Lôi Phong Hằng', 'Hằng', '恆', 'Đại Cát',
    'Bền bỉ, kiên định và nhất quán theo thời gian. Không cần ồn ào, chỉ cần đều đặn sẽ đạt thành quả lớn.',
    'Kiên trì theo đuổi chuyên môn sâu sẽ tạo ra lợi thế bền vững.',
    'Tình cảm ổn định, thủy chung, rất thuận lợi cho đời sống gia đình.',
    'Tích sản đều đặn theo kỷ luật mang lại kết quả vượt trội về dài hạn.'],
  [33, '001', '111', 'Thiên Sơn Độn', 'Độn', '遯', 'Cẩn Trọng',
    'Biết lui đúng lúc để bảo toàn lực lượng. Rút khỏi cuộc đua vô ích là biểu hiện của trí tuệ, không phải yếu đuối.',
    'Tạm lùi khỏi tranh chấp nội bộ hoặc dự án kém hiệu quả để tập trung mục tiêu tốt hơn.',
    'Cho nhau khoảng lặng cần thiết thay vì cố ép giải quyết lúc đang căng thẳng.',
    'Chốt lời hoặc dừng lỗ đúng kỷ luật, ưu tiên bảo toàn vốn.'],
  [34, '111', '100', 'Lôi Thiên Đại Tráng', 'Đại Tráng', '大壯', 'Cát',
    'Khí thế mạnh mẽ, nguồn lực dồi dào. Dùng sức mạnh đi cùng chính nghĩa và sự chừng mực sẽ đại thành.',
    'Tự tin đẩy nhanh tiến độ dự án, nhưng tránh nóng nảy hay áp đặt người khác.',
    'Nhiệt huyết cao; cần thêm sự tinh tế và lắng nghe để cân bằng.',
    'Có động lực tăng trưởng mạnh, vẫn nên kiểm soát rủi ro chặt chẽ.'],
  [35, '000', '101', 'Hỏa Địa Tấn', 'Tấn', '晉', 'Đại Cát',
    'Mặt trời mọc trên mặt đất, tượng thăng tiến sáng rõ. Năng lực được ghi nhận, con đường mở rộng.',
    'Rất thuận lợi cho thăng chức, mở rộng thị trường và gặp quý nhân tiến cử.',
    'Mối quan hệ tiến thêm một bước rõ ràng, tích cực và tin cậy.',
    'Thu nhập và cơ hội tài chính tăng trưởng rõ rệt theo năng lực.'],
  [36, '101', '000', 'Địa Hỏa Minh Di', 'Minh Di', '明夷', 'Cẩn Trọng',
    'Ánh sáng tạm ẩn dưới đất. Trong môi trường chưa thuận, nên giữ trí sáng bên trong và cư xử mềm mỏng bên ngoài.',
    'Không nên phô trương tài năng lúc này; âm thầm làm tốt phần việc của mình.',
    'Tránh nhạy cảm quá mức; bảo vệ bình an nội tâm trước những lời bàn tán.',
    'Giữ kín kế hoạch tài chính, tránh hùn hạp khi chưa rõ đối tác.'],
  [37, '101', '011', 'Phong Hỏa Gia Nhân', 'Gia Nhân', '家人', 'Đại Cát',
    'Trong ấm ngoài êm, gia đạo hài hòa. Mọi thành công lớn đều bắt đầu từ nền tảng nội bộ vững chắc.',
    'Xây dựng văn hóa đội ngũ gắn kết, phân vai rõ ràng sẽ giúp công việc trôi chảy.',
    'Rất cát cho gia đình, hôn nhân và sự quan tâm ấm áp giữa người thân.',
    'Quản trị tài chính gia đình minh bạch, ưu tiên tích lũy cho tổ ấm.'],
  [38, '110', '101', 'Hỏa Trạch Khuê', 'Khuê', '睽', 'Bình Hòa',
    'Tượng khác biệt góc nhìn nhưng có thể bổ sung cho nhau. Việc nhỏ thuận lợi, việc lớn cần tìm điểm chung.',
    'Tôn trọng sự đa dạng ý kiến trong nhóm để tìm ra giải pháp sáng tạo hơn.',
    'Khác biệt tính cách là tự nhiên; đừng vội quy kết thành mâu thuẫn.',
    'Tránh chung vốn khi quan điểm rủi ro giữa các bên quá khác nhau.'],
  [39, '001', '010', 'Thủy Sơn Kiển', 'Kiển', '蹇', 'Cẩn Trọng',
    'Đường phía trước có núi cao nước hiểm. Dừng lại tự soi xét, củng cố nội lực và tìm người đồng hành.',
    'Không nên cố đấm ăn xôi; đổi góc tiếp cận hoặc nhờ cố vấn hỗ trợ.',
    'Kiên nhẫn vượt qua giai đoạn thử thách; sự chân thành sẽ hóa giải khoảng cách.',
    'Tạm hoãn các quyết định tài chính lớn, ưu tiên giữ an toàn dòng tiền.'],
  [40, '010', '100', 'Lôi Thủy Giải', 'Giải', '解', 'Đại Cát',
    'Sấm mưa tan mây, mọi nút thắt dần được tháo gỡ. Hành động nhanh gọn và bao dung để bước sang trang mới.',
    'Khó khăn trước đó được giải tỏa; nên xử lý dứt điểm việc tồn đọng để tiến nhanh.',
    'Hiểu lầm được hóa giải, không khí nhẹ nhõm và cởi mở trở lại.',
    'Dòng tiền lưu thông tốt hơn, các khoản vướng mắc dần được tháo gỡ.'],
  [41, '110', '001', 'Sơn Trạch Tổn', 'Tổn', '損', 'Bình Hòa',
    'Bớt cái thừa để bồi cái gốc. Hy sinh lợi ích ngắn hạn một cách sáng suốt sẽ tạo ra thành quả dài hạn.',
    'Tinh gọn đầu việc, bỏ bớt việc lan man để tập trung vào giá trị cốt lõi.',
    'Bớt cái tôi và sự đòi hỏi sẽ làm tình cảm sâu sắc hơn nhiều.',
    'Cắt giảm chi tiêu phù phiếm để đầu tư vào tài sản hoặc kỹ năng thiết yếu.'],
  [42, '100', '011', 'Phong Lôi Ích', 'Ích', '益', 'Đại Cát',
    'Gió sấm tương trợ, tượng gia tăng phúc lợi và tiến bộ nhanh. Thời điểm tốt để học hỏi, mở rộng và cho đi.',
    'Thuận lợi triển khai ý tưởng mới, hợp tác đôi bên cùng có lợi.',
    'Hai người cùng nâng đỡ nhau phát triển, tình cảm ngày càng thăng hoa.',
    'Tài vận tăng trưởng tích cực; mạnh dạn đầu tư vào cơ hội có giá trị thực.'],
  [43, '111', '110', 'Trạch Thiên Quải', 'Quải', '夬', 'Cát',
    'Tượng quyết đoán loại bỏ điều tiêu cực một cách minh bạch. Dứt khoát nhưng vẫn giữ sự điềm tĩnh, không cực đoan.',
    'Đưa ra quyết định rõ ràng về hướng đi hoặc chấm dứt hạng mục kém hiệu quả.',
    'Thẳng thắn bày tỏ lập trường để cả hai cùng nhìn rõ tương lai.',
    'Xử lý dứt khoát các khoản đầu tư kém chất lượng để tái phân bổ vốn.'],
  [44, '011', '111', 'Thiên Phong Cấu', 'Cấu', '姤', 'Bình Hòa',
    'Cuộc gặp gỡ bất ngờ mang theo cơ hội lẫn biến số. Giữ tỉnh táo và nguyên tắc để chọn lọc điều phù hợp.',
    'Có đề nghị hợp tác hoặc thông tin mới bất ngờ; cần kiểm chứng kỹ trước khi nhận lời.',
    'Dễ có nhân duyên bất ngờ; nên tìm hiểu kỹ sự phù hợp lâu dài.',
    'Cảnh giác với cơ hội lợi nhuận quá cao trong thời gian ngắn.'],
  [45, '000', '110', 'Trạch Địa Tụy', 'Tụy', '萃', 'Đại Cát',
    'Tụ hội nhân tài, nguồn lực và tinh thần đồng lòng. Rất thuận lợi cho sự kiện, cộng đồng và hợp tác lớn.',
    'Tập hợp đúng người đúng việc sẽ tạo bước nhảy vọt cho dự án.',
    'Không khí sum vầy, thuận lợi ra mắt gia đình hoặc gắn kết bạn bè.',
    'Nguồn lực tài chính quy tụ tốt; cần chuẩn bị phương án quản trị rõ ràng.'],
  [46, '011', '000', 'Địa Phong Thăng', 'Thăng', '升', 'Đại Cát',
    'Cây non vươn lên từ lòng đất — sự thăng tiến vững vàng từng bước. Kiên trì tích lũy sẽ lên tầm cao mới.',
    'Sự nghiệp đi lên ổn định, thuận lợi gặp người nâng đỡ và mở rộng vị thế.',
    'Tình cảm phát triển lành mạnh, ngày càng tin tưởng và sâu sắc.',
    'Tài sản tăng trưởng đều đặn theo lộ trình dài hạn.'],
  [47, '010', '110', 'Trạch Thủy Khốn', 'Khốn', '困', 'Cẩn Trọng',
    'Hồ cạn nước, hoàn cảnh đang thử thách ý chí. Giữ vững khí tiết và niềm tin, đừng nói nhiều mà hãy hành động chắc chắn.',
    'Tạm thời thiếu nguồn lực hỗ trợ; tập trung xoay xở gọn nhẹ và giữ uy tín.',
    'Tránh suy nghĩ bi quan; chia sẻ thật lòng giúp đối phương hiểu bạn hơn.',
    'Kiểm soát chặt dòng tiền, tránh vay nóng hay quyết định vội vã.'],
  [48, '011', '010', 'Thủy Phong Tỉnh', 'Tỉnh', '井', 'Cát',
    'Giếng nước ngọt nuôi dưỡng muôn người không cạn. Giá trị cốt lõi bền vững luôn có chỗ đứng nếu biết chăm chút.',
    'Củng cố năng lực chuyên môn sâu — đó là "giếng nước" nuôi sống sự nghiệp dài lâu.',
    'Tình cảm bền bỉ, sâu lắng; cần thường xuyên làm mới để không bị đơn điệu.',
    'Nguồn thu ổn định từ nghề nghiệp chính hoặc tài sản tạo dòng tiền bền.'],
  [49, '101', '110', 'Trạch Hỏa Cách', 'Cách', '革', 'Cát',
    'Tượng cải cách, lột xác để đổi mới toàn diện. Khi thời cơ chín muồi, mạnh dạn thay đổi sẽ mở ra vận mới.',
    'Đổi mới công nghệ, quy trình hoặc chuyển hướng nghề nghiệp đúng thời điểm.',
    'Thay đổi thói quen cũ không còn phù hợp để mối quan hệ bước sang giai đoạn mới.',
    'Tái cấu trúc cách kiếm tiền hoặc đầu tư theo xu hướng mới có cơ sở.'],
  [50, '011', '101', 'Hỏa Phong Đỉnh', 'Đỉnh', '鼎', 'Đại Cát',
    'Chiếc đỉnh ba chân vững chãi, tượng văn minh, thịnh vượng và nuôi dưỡng hiền tài. Mọi sự đi vào quỹ đạo tốt đẹp.',
    'Xây dựng nền tảng vững chắc, thuận lợi hợp tác với người tài và tạo dấu ấn lâu dài.',
    'Mối quan hệ chín muồi, ổn định và giàu giá trị tinh thần.',
    'Tài lộc vượng, thích hợp phát triển sự nghiệp bền vững và tích lũy lâu dài.'],
  [51, '100', '100', 'Thuần Chấn', 'Chấn', '震', 'Bình Hòa',
    'Tiếng sấm vang động bất ngờ giúp tỉnh thức. Ban đầu có chút giật mình nhưng giữ tâm vững sẽ biến biến động thành cơ hội.',
    'Đón nhận thay đổi đột ngột bằng sự bình tĩnh và phản ứng linh hoạt.',
    'Cảm xúc dễ dâng trào; giữ lời nói chừng mực để tránh hiểu lầm.',
    'Thị trường biến động mạnh — giữ kỷ luật quản trị rủi ro là chìa khóa.'],
  [52, '001', '001', 'Thuần Cấn', 'Cấn', '艮', 'Bình Hòa',
    'Tượng núi vững chãi, biết dừng đúng lúc. Tĩnh tâm suy ngẫm giúp bạn nhìn rõ điều thực sự quan trọng.',
    'Dừng lại để rà soát chất lượng và ưu tiên, không chạy theo số lượng.',
    'Giữ sự điềm đạm, tôn trọng không gian riêng giúp tình cảm cân bằng.',
    'Án binh bất động, bảo toàn thành quả đang có là lựa chọn khôn ngoan.'],
  [53, '001', '011', 'Phong Sơn Tiệm', 'Tiệm', '漸', 'Đại Cát',
    'Chim hồng bay theo hàng lối — tiến bộ tuần tự, chắc chắn và bền vững. Không vội vàng sẽ đi rất xa.',
    'Phát triển sự nghiệp từng nấc thang vững vàng, uy tín tăng dần theo thời gian.',
    'Rất cát cho tình cảm đi đến hôn nhân — từ tốn, chín chắn và lâu bền.',
    'Đầu tư tích lũy đều đặn, tránh đốt cháy giai đoạn.'],
  [54, '110', '100', 'Lôi Trạch Quy Muội', 'Quy Muội', '歸妹', 'Cẩn Trọng',
    'Tượng việc đến nhanh theo cảm xúc nhưng vị thế chưa thật sự vững. Cần suy xét dài lâu trước khi cam kết.',
    'Đừng vội nhận lời hợp tác hay đổi việc khi chưa rõ vai trò và quyền lợi.',
    'Kiểm soát cảm xúc nhất thời, xây dựng sự tôn trọng bình đẳng giữa hai người.',
    'Tránh quyết định tài chính theo cảm hứng; cần xem xét kỹ hậu quả dài hạn.'],
  [55, '101', '100', 'Lôi Hỏa Phong', 'Phong', '豐', 'Đại Cát',
    'Sấm chớp rực rỡ, tượng thời kỳ sung mãn và thành tựu đỉnh cao. Tận dụng thời cơ tỏa sáng nhưng vẫn chuẩn bị cho ngày mai.',
    'Đẩy mạnh hành động lúc năng lượng và nguồn lực đang dồi dào nhất.',
    'Tình cảm nồng nhiệt, nhiều trải nghiệm đáng nhớ.',
    'Doanh thu và cơ hội dồi dào; nhớ trích lập dự phòng khi đang thuận lợi.'],
  [56, '001', '101', 'Hỏa Sơn Lữ', 'Lữ', '旅', 'Bình Hòa',
    'Người lữ khách trên đường xa — tượng di chuyển, thay đổi môi trường. Cư xử khiêm nhường và linh hoạt sẽ bình an.',
    'Phù hợp công tác xa, làm việc tự do hoặc thử nghiệm môi trường mới.',
    'Cần thêm sự cam kết và ổn định nếu muốn gắn bó lâu dài.',
    'Ưu tiên tài sản linh hoạt, tránh dàn trải vốn ở nơi chưa quen thuộc.'],
  [57, '011', '011', 'Thuần Tốn', 'Tốn', '巽', 'Cát',
    'Ngọn gió nhẹ thấm sâu mọi nơi — tượng sự mềm mỏng, kiên trì và thấm nhuần từng bước.',
    'Thuyết phục bằng lý lẽ tinh tế và sự bền bỉ mang lại hiệu quả cao.',
    'Dịu dàng, tinh tế giúp hóa giải căng thẳng và tăng sự gắn kết.',
    'Thu lợi đều đặn từ thương mại, dịch vụ và các kênh ổn định.'],
  [58, '110', '110', 'Thuần Đoài', 'Đoài', '兌', 'Đại Cát',
    'Hồ nước trong xanh, tượng niềm vui, giao tiếp cởi mở và sự hài hòa. Chia sẻ chân thành sẽ nhân đôi may mắn.',
    'Thuận lợi đàm phán, bán hàng, giảng dạy và hợp tác nhóm vui vẻ.',
    'Tình cảm ngọt ngào, dễ trò chuyện và mang lại năng lượng tích cực cho nhau.',
    'Tài lộc đến qua các mối quan hệ tốt đẹp và sự tín nhiệm.'],
  [59, '010', '011', 'Phong Thủy Hoán', 'Hoán', '渙', 'Cát',
    'Gió thổi tan băng giá — tượng hóa giải bế tắc, mở rộng tầm nhìn và lan tỏa ra xa.',
    'Phá vỡ rào cản cũ, mở rộng hợp tác liên ngành hoặc vươn ra thị trường mới.',
    'Gỡ bỏ định kiến và khoảng cách giúp tình cảm thông thoáng trở lại.',
    'Lưu thông dòng vốn hợp lý, tránh để nguồn lực bị đóng băng một chỗ.'],
  [60, '110', '010', 'Thủy Trạch Tiết', 'Tiết', '節', 'Cát',
    'Tiết độ và chừng mực như đốt tre. Đặt ra giới hạn hợp lý giúp bạn giữ năng lượng bền bỉ mà không gò bó.',
    'Quản lý thời gian khoa học, biết nói "không" với việc ngoài mục tiêu.',
    'Giữ sự cân bằng giữa gắn kết và không gian cá nhân.',
    'Lập ngân sách rõ ràng, chi tiêu điều độ giúp tài chính vững vàng.'],
  [61, '110', '011', 'Phong Trạch Trung Phu', 'Trung Phu', '中孚', 'Đại Cát',
    'Chữ tín từ đáy lòng — sự chân thành cảm hóa cả người khó tính nhất. Rất cát cho hợp tác và xây dựng niềm tin.',
    'Uy tín cá nhân là tài sản lớn nhất; giữ lời hứa sẽ mở ra nhiều cơ hội quý.',
    'Thấu hiểu sâu sắc, chân thành và tin cậy lẫn nhau.',
    'Kinh doanh dựa trên chất lượng thật và chữ tín mang lại lợi nhuận bền vững.'],
  [62, '001', '100', 'Lôi Sơn Tiểu Quá', 'Tiểu Quá', '小過', 'Bình Hòa',
    'Chim nhỏ bay thấp thì an toàn — thích hợp làm tốt việc nhỏ, khiêm nhường và tỉ mỉ hơn là mưu cầu việc quá lớn.',
    'Chú trọng chi tiết, hoàn thành xuất sắc từng phần việc nhỏ trước mắt.',
    'Quan tâm chu đáo đến những điều nhỏ nhặt trong đời sống thường ngày.',
    'Quản trị thận trọng, ưu tiên bảo toàn và lợi nhuận nhỏ chắc chắn.'],
  [63, '101', '010', 'Thủy Hỏa Ký Tế', 'Ký Tế', '既濟', 'Cát',
    'Mọi việc đã vào thế hoàn chỉnh, âm dương cân bằng. Thành công đã đạt nhưng cần cẩn trọng giữ gìn để không lơ là.',
    'Dự án về đích tốt đẹp; hãy thiết lập quy trình duy trì chất lượng lâu dài.',
    'Mối quan hệ hài hòa; đừng chủ quan mà quên chăm sóc cảm xúc hàng ngày.',
    'Tài chính ổn định; chú ý bảo vệ thành quả và phòng ngừa rủi ro phát sinh.'],
  [64, '010', '101', 'Hỏa Thủy Vị Tế', 'Vị Tế', '未濟', 'Bình Hòa',
    'Sắp sang sông nhưng vẫn còn bước cuối cùng. Đầy tiềm năng mới mở ra — giữ sự tỉnh táo đến phút chót sẽ thành công.',
    'Dự án đang ở giai đoạn chuyển giao quan trọng; cần rà soát kỹ khâu cuối trước khi công bố.',
    'Mối quan hệ còn nhiều dư địa phát triển; kiên nhẫn đồng hành từng bước.',
    'Cơ hội mới đang hình thành; phân bổ vốn thận trọng và kiểm tra kỹ chi tiết.'],
];

export const HEXAGRAMS: Hexagram[] = RAW_HEXAGRAMS.map(
  ([number, lowerBits, upperBits, name, shortName, hanzi, tendency, summary, workAdvice, loveAdvice, financeAdvice]) => ({
    number,
    bits: lowerBits + upperBits,
    name,
    shortName,
    hanzi,
    lowerTrigram: TRIGRAM_BY_BITS[lowerBits],
    upperTrigram: TRIGRAM_BY_BITS[upperBits],
    tendency,
    summary,
    workAdvice,
    loveAdvice,
    financeAdvice,
  })
);

const HEX_BY_BITS: Record<string, Hexagram> = Object.fromEntries(HEXAGRAMS.map((h) => [h.bits, h]));

export function getHexagramByBits(bits: string): Hexagram {
  return HEX_BY_BITS[bits] ?? HEXAGRAMS[0];
}

export function tossThreeCoins(): { coins: [number, number, number]; value: LineValue } {
  const c1 = Math.random() < 0.5 ? 2 : 3;
  const c2 = Math.random() < 0.5 ? 2 : 3;
  const c3 = Math.random() < 0.5 ? 2 : 3;
  return { coins: [c1, c2, c3], value: (c1 + c2 + c3) as LineValue };
}

export function castByTime(date: Date = new Date()): LineValue[] {
  const lunar = convertSolar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear(), 7);
  const yearChiNum = getYearCanChi(lunar.year).chiIndex + 1;
  const monthNum = lunar.month;
  const dayNum = lunar.day;
  const hourChiNum = hourToChiIndex(date.getHours()) + 1;

  const upperRem = (yearChiNum + monthNum + dayNum) % 8;
  const lowerRem = (yearChiNum + monthNum + dayNum + hourChiNum) % 8;
  const movingLine = ((yearChiNum + monthNum + dayNum + hourChiNum) % 6) || 6;

  const upperIdx = upperRem === 0 ? 7 : upperRem - 1;
  const lowerIdx = lowerRem === 0 ? 7 : lowerRem - 1;

  const upper = TRIGRAMS[upperIdx];
  const lower = TRIGRAMS[lowerIdx];
  const bits = lower.bits + upper.bits;

  return bits.split('').map((b, idx) => {
    const isMoving = idx + 1 === movingLine;
    if (b === '1') return isMoving ? 9 : 7;
    return isMoving ? 6 : 8;
  }) as LineValue[];
}

const NAP_GIAP_BRANCHES: Record<string, { inner: [number, number, number]; outer: [number, number, number] }> = {
  '111': { inner: [0, 2, 4], outer: [6, 8, 10] },
  '100': { inner: [0, 2, 4], outer: [6, 8, 10] },
  '010': { inner: [2, 4, 6], outer: [8, 10, 0] },
  '001': { inner: [4, 6, 8], outer: [10, 0, 2] },
  '000': { inner: [7, 5, 3], outer: [1, 11, 9] },
  '011': { inner: [1, 11, 9], outer: [7, 5, 3] },
  '101': { inner: [3, 1, 11], outer: [9, 7, 5] },
  '110': { inner: [5, 3, 1], outer: [11, 9, 7] },
};

const PALACE_MASKS: { mask: string; rankName: string; thePos: number; ungPos: number }[] = [
  { mask: '000000', rankName: 'Bản Cung (Bát Thuần)', thePos: 6, ungPos: 3 },
  { mask: '100000', rankName: 'Nhất Thế', thePos: 1, ungPos: 4 },
  { mask: '110000', rankName: 'Nhị Thế', thePos: 2, ungPos: 5 },
  { mask: '111000', rankName: 'Tam Thế', thePos: 3, ungPos: 6 },
  { mask: '111100', rankName: 'Tứ Thế', thePos: 4, ungPos: 1 },
  { mask: '111110', rankName: 'Ngũ Thế', thePos: 5, ungPos: 2 },
  { mask: '111010', rankName: 'Du Hồn', thePos: 4, ungPos: 1 },
  { mask: '000010', rankName: 'Quy Hồn', thePos: 3, ungPos: 6 },
];

interface PalaceLookupEntry {
  palaceTrigram: Trigram;
  rankName: string;
  thePos: number;
  ungPos: number;
}

const PALACE_BY_BITS: Record<string, PalaceLookupEntry> = (() => {
  const map: Record<string, PalaceLookupEntry> = {};
  for (const trig of TRIGRAMS) {
    const pureBits = trig.bits + trig.bits;
    for (const pm of PALACE_MASKS) {
      const hexBits = pureBits
        .split('')
        .map((b, i) => (pm.mask[i] === '1' ? (b === '1' ? '0' : '1') : b))
        .join('');
      map[hexBits] = {
        palaceTrigram: trig,
        rankName: pm.rankName,
        thePos: pm.thePos,
        ungPos: pm.ungPos,
      };
    }
  }
  return map;
})();

const LUC_THU_CYCLE = ['Thanh Long', 'Chu Tước', 'Câu Trần', 'Đằng Xà', 'Bạch Hổ', 'Huyền Vũ'] as const;
const LUC_THU_START_BY_CAN = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5];

const TIEN_THAN_PAIRS: [number, number][] = [
  [11, 0], [2, 3], [5, 6], [8, 9], [1, 4], [4, 7], [7, 10], [10, 1],
];

const THOAI_THAN_PAIRS: [number, number][] = [
  [0, 11], [3, 2], [6, 5], [9, 8], [4, 1], [7, 4], [10, 7], [1, 10],
];

function getLucThan(palaceEl: ElementKey, lineEl: ElementKey): LucThan {
  const rel = getElementRelation(palaceEl, lineEl);
  if (rel === 'binhHoa') return 'Huynh Đệ';
  if (rel === 'sinh') return 'Tử Tôn';
  if (rel === 'duocSinh') return 'Phụ Mẫu';
  if (rel === 'khac') return 'Thê Tài';
  return 'Quan Quỷ';
}

function getHexBranches(bits: string): number[] {
  const lowerBits = bits.slice(0, 3);
  const upperBits = bits.slice(3, 6);
  return [...NAP_GIAP_BRANCHES[lowerBits].inner, ...NAP_GIAP_BRANCHES[upperBits].outer];
}

const LUC_HOP_BRANCH_PAIRS: [number, number][] = [
  [0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7],
];

function getMovingTransform(fromChi: number, toChi: number): string {
  if (fromChi === toChi) return 'Hóa Phục Ngâm';
  if (TIEN_THAN_PAIRS.some(([a, b]) => a === fromChi && b === toChi)) return 'Hóa Tiến Thần';
  if (THOAI_THAN_PAIRS.some(([a, b]) => a === fromChi && b === toChi)) return 'Hóa Thoái Thần';
  const fromEl = CHI_ELEMENT[fromChi];
  const toEl = CHI_ELEMENT[toChi];
  const rel = getElementRelation(toEl, fromEl);
  const isClash = Math.abs(fromChi - toChi) === 6;
  const isHop = LUC_HOP_BRANCH_PAIRS.some(([a, b]) => (a === fromChi && b === toChi) || (a === toChi && b === fromChi));
  if (isClash && rel === 'khac') return 'Hồi Đầu Khắc · Phản Ngâm';
  if (isClash) return 'Hóa Phản Ngâm (Xung)';
  if (rel === 'sinh') return isHop ? 'Hồi Đầu Sinh · Hóa Hợp' : 'Hồi Đầu Sinh';
  if (rel === 'khac') return isHop ? 'Hồi Đầu Khắc · Hóa Hợp' : 'Hồi Đầu Khắc';
  if (isHop) return 'Hóa Hợp';
  if (rel === 'binhHoa') return 'Hóa Tỷ Hòa';
  if (rel === 'duocSinh') return 'Hóa Tiết Khí';
  return 'Động Khắc Biến';
}

function buildLucHaoChart(
  lines: LineValue[],
  primaryBits: string,
  changedBits: string,
  hasMoving: boolean,
  castDate: Date
): LucHaoChart {
  const palaceEntry = PALACE_BY_BITS[primaryBits] ?? {
    palaceTrigram: TRIGRAMS[0],
    rankName: 'Bản Cung',
    thePos: 6,
    ungPos: 3,
  };
  const palaceEl = palaceEntry.palaceTrigram.element;
  const primaryBranches = getHexBranches(primaryBits);
  const changedBranches = hasMoving ? getHexBranches(changedBits) : [];

  const solarInfo = getBaziSolarYearMonth(
    castDate.getDate(),
    castDate.getMonth() + 1,
    castDate.getFullYear(),
    castDate.getHours(),
    castDate.getMinutes(),
    7
  );
  const jdDay = jdFromDate(castDate.getDate(), castDate.getMonth() + 1, castDate.getFullYear());
  const yCC = getYearCanChi(solarInfo.baziYear);
  const nguyetKien = getMonthCanChi(yCC.canIndex, solarInfo.monthOrderFromDan);
  const nhatThan = getDayCanChi(castDate.getHours() >= 23 ? jdDay + 1 : jdDay);

  const kv1 = ((nhatThan.chiIndex - nhatThan.canIndex + 10) % 12 + 12) % 12;
  const kv2 = (kv1 + 1) % 12;
  const kvSet = new Set([kv1, kv2]);

  const lucThuStart = LUC_THU_START_BY_CAN[nhatThan.canIndex];

  const primaryLucThans: LucThan[] = primaryBranches.map((chiIdx) =>
    getLucThan(palaceEl, CHI_ELEMENT[chiIdx])
  );
  const presentSet = new Set<LucThan>(primaryLucThans);
  const purePalaceBranches = getHexBranches(palaceEntry.palaceTrigram.bits + palaceEntry.palaceTrigram.bits);

  const lucHaoLines: LucHaoLine[] = lines.map((raw, idx) => {
    const pos = idx + 1;
    const isYang = raw === 7 || raw === 9;
    const isMoving = raw === 6 || raw === 9;
    const chiIndex = primaryBranches[idx];
    const element = CHI_ELEMENT[chiIndex];
    const lucThan = primaryLucThans[idx];
    const lucThu = LUC_THU_CYCLE[(lucThuStart + idx) % 6];

    const pureChi = purePalaceBranches[idx];
    const pureEl = CHI_ELEMENT[pureChi];
    const pureLt = getLucThan(palaceEl, pureEl);
    const phucThan: PhucThanInfo | null = !presentSet.has(pureLt)
      ? { lucThan: pureLt, chi: CHI[pureChi], element: pureEl }
      : null;

    const chChiIdx = isMoving ? changedBranches[idx] : null;
    const changedChi = chChiIdx !== null ? CHI[chChiIdx] : null;
    const changedElement = chChiIdx !== null ? CHI_ELEMENT[chChiIdx] : null;
    const changedLucThan = changedElement !== null ? getLucThan(palaceEl, changedElement) : null;
    const movingTransform = chChiIdx !== null ? getMovingTransform(chiIndex, chChiIdx) : null;

    return {
      position: pos,
      raw,
      isYang,
      isMoving,
      lucThu,
      lucThan,
      chiIndex,
      chi: CHI[chiIndex],
      element,
      isThe: pos === palaceEntry.thePos,
      isUng: pos === palaceEntry.ungPos,
      isKhongVong: kvSet.has(chiIndex),
      isNguyetPha: Math.abs(chiIndex - nguyetKien.chiIndex) === 6,
      isNhatXung: Math.abs(chiIndex - nhatThan.chiIndex) === 6,
      phucThan,
      changedChi,
      changedElement,
      changedLucThan,
      movingTransform,
    };
  });

  return {
    palaceName: `${palaceEntry.palaceTrigram.name} Cung (${ELEMENTS[palaceEl].name})`,
    palaceElement: palaceEl,
    rankName: palaceEntry.rankName,
    thePos: palaceEntry.thePos,
    ungPos: palaceEntry.ungPos,
    nguyetKien,
    nhatThan,
    tuanKhong: [CHI[kv1], CHI[kv2]],
    lines: lucHaoLines,
  };
}

export function analyzeDivination(
  lines: LineValue[],
  question: string,
  method: DivinationResult['method'],
  castDate: Date = new Date()
): DivinationResult {
  const primaryBits = lines.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
  const primary = getHexagramByBits(primaryBits);

  const nuclearBits = primaryBits.slice(1, 4) + primaryBits.slice(2, 5);
  const nuclear = getHexagramByBits(nuclearBits);

  const movingLines: number[] = [];
  const changedBits = lines
    .map((v, idx) => {
      if (v === 9) {
        movingLines.push(idx + 1);
        return '0';
      }
      if (v === 6) {
        movingLines.push(idx + 1);
        return '1';
      }
      return v === 7 ? '1' : '0';
    })
    .join('');

  const changed = movingLines.length > 0 ? getHexagramByBits(changedBits) : null;
  const lucHao = buildLucHaoChart(lines, primaryBits, changedBits, movingLines.length > 0, castDate);

  let readingSummary: string;
  if (movingLines.length === 0) {
    readingSummary = `Quẻ tĩnh thuộc ${lucHao.palaceName} (${lucHao.rankName}, Thế Hào ${lucHao.thePos} · Ứng Hào ${lucHao.ungPos}). Lấy Quẻ Chủ "${primary.name}" và Thế–Ứng làm trọng tâm, tham khảo Quẻ Hổ "${nuclear.name}" để thấy diễn biến ngầm.`;
  } else if (movingLines.length === 1) {
    const ml = lucHao.lines[movingLines[0] - 1];
    readingSummary = `Động tại Hào ${movingLines[0]} (${ml.lucThan} ${ml.chi} · ${ml.movingTransform}) — cục diện chuyển từ "${primary.name}" sang "${changed!.name}" qua trung gian Quẻ Hổ "${nuclear.name}".`;
  } else {
    readingSummary = `Có ${movingLines.length} hào động (Hào ${movingLines.join(', ')}) thuộc ${lucHao.palaceName} — tình thế biến chuyển mạnh từ "${primary.name}" sang "${changed!.name}".`;
  }

  return {
    question: question.trim() || 'Hỏi vận trình tổng quan hiện tại',
    method,
    timestamp: castDate.toLocaleString('vi-VN'),
    lines,
    movingLines,
    primary,
    nuclear,
    changed,
    lucHao,
    readingSummary,
  };
}

