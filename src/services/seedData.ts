import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  Announcement,
  FeeCampaign,
  Feedback,
  Household,
  Member,
  Transaction,
} from '@/src/types/models';

function makeVietnameseReceiptDataUrl(
  refCode: string,
  senderName: string,
  amountText: string,
  content: string,
  timeText: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="580" viewBox="0 0 440 580">
  <rect width="440" height="580" fill="#f8fafc"/>
  <rect x="24" y="24" width="392" height="532" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
  <rect x="24" y="24" width="392" height="118" rx="16" fill="#eef2ff"/>
  <rect x="24" y="120" width="392" height="22" fill="#eef2ff"/>
  <circle cx="220" cy="68" r="22" fill="#16a34a"/>
  <path d="M210 68l7 7 13-14" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="220" y="114" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="#1e293b">CHUYỂN KHOẢN THÀNH CÔNG</text>
  <text x="220" y="176" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#4f46e5">${amountText}</text>
  <text x="220" y="202" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#64748b">${timeText}</text>
  <line x1="48" y1="226" x2="392" y2="226" stroke="#e2e8f0" stroke-dasharray="4 4"/>
  <text x="48" y="262" font-family="sans-serif" font-size="12" fill="#64748b">Người chuyển</text>
  <text x="392" y="262" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="600" fill="#0f172a">${senderName}</text>
  <text x="48" y="302" font-family="sans-serif" font-size="12" fill="#64748b">Đơn vị thụ hưởng</text>
  <text x="392" y="302" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="600" fill="#0f172a">BAN QUẢN LÝ TỔ DÂN PHỐ 5</text>
  <text x="48" y="342" font-family="sans-serif" font-size="12" fill="#64748b">Ngân hàng nhận</text>
  <text x="392" y="342" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="600" fill="#0f172a">MB Bank · 09123456789</text>
  <text x="48" y="382" font-family="sans-serif" font-size="12" fill="#64748b">Mã giao dịch</text>
  <text x="392" y="382" text-anchor="end" font-family="monospace" font-size="13" font-weight="600" fill="#0f172a">${refCode}</text>
  <line x1="48" y1="412" x2="392" y2="412" stroke="#e2e8f0" stroke-dasharray="4 4"/>
  <text x="48" y="446" font-family="sans-serif" font-size="12" fill="#64748b">Nội dung chuyển khoản</text>
  <rect x="48" y="460" width="344" height="58" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="64" y="494" font-family="sans-serif" font-size="13" font-weight="600" fill="#1e293b">${content}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeTextDocumentDataUrl(title: string, body: string): string {
  const text = `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n\nBAN QUẢN LÝ TỔ DÂN PHỐ 5 - PHƯỜNG DỊCH VỌNG HẬU\n--------------------------------------------------\n\n${title}\n\n${body}\n`;
  return `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
}

export const SEED_HOUSEHOLDS: Household[] = [
  {
    id: 'hh_01',
    code: 'TDP5-001',
    headName: 'Nguyễn Văn An',
    houseNumber: 'Số 14, Ngõ 68',
    address: 'Số 14, Ngõ 68, Phố Trần Thái Tông, Tổ 5, P. Dịch Vọng Hậu',
    residencyType: 'Thường trú',
    phone: '0912 345 678',
    createdAt: '2024-03-10T08:00:00.000Z',
  },
  {
    id: 'hh_02',
    code: 'TDP5-002',
    headName: 'Lê Thị Hồng',
    houseNumber: 'Số 22, Ngõ 68',
    address: 'Số 22, Ngõ 68, Phố Trần Thái Tông, Tổ 5, P. Dịch Vọng Hậu',
    residencyType: 'Thường trú',
    phone: '0983 221 904',
    createdAt: '2024-03-12T09:15:00.000Z',
  },
  {
    id: 'hh_03',
    code: 'TDP5-003',
    headName: 'Phạm Quốc Bảo',
    houseNumber: 'Số 05, Ngõ 82',
    address: 'Số 05, Ngõ 82, Phố Dịch Vọng Hậu, Tổ 5, P. Dịch Vọng Hậu',
    residencyType: 'Thường trú',
    phone: '0904 778 123',
    createdAt: '2024-04-02T10:30:00.000Z',
  },
  {
    id: 'hh_04',
    code: 'TDP5-004',
    headName: 'Vũ Đình Khoa',
    houseNumber: 'P.304, Chung cư mini 18',
    address: 'Phòng 304, Số 18 Ngõ 82, Phố Dịch Vọng Hậu, Tổ 5',
    residencyType: 'Tạm trú',
    phone: '0976 543 210',
    createdAt: '2025-01-18T14:00:00.000Z',
  },
  {
    id: 'hh_05',
    code: 'TDP5-005',
    headName: 'Đỗ Thanh Hải',
    houseNumber: 'Số 31, Ngõ 68',
    address: 'Số 31, Ngõ 68, Phố Trần Thái Tông, Tổ 5, P. Dịch Vọng Hậu',
    residencyType: 'Thường trú',
    phone: '0918 654 309',
    createdAt: '2024-05-20T08:45:00.000Z',
  },
  {
    id: 'hh_06',
    code: 'TDP5-006',
    headName: 'Hoàng Ngọc Lan',
    houseNumber: 'P.201, Nhà số 09',
    address: 'Phòng 201, Số 09 Ngõ 82, Phố Dịch Vọng Hậu, Tổ 5',
    residencyType: 'Tạm trú',
    phone: '0936 112 889',
    createdAt: '2025-06-05T16:20:00.000Z',
  },
];

export const SEED_MEMBERS: Member[] = [
  {
    id: 'mem_01',
    householdId: 'hh_01',
    fullName: 'Nguyễn Văn An',
    relationship: 'Chủ hộ',
    dob: '1972-08-15',
    gender: 'Nam',
    cccd: '001072004512',
    occupation: 'Kỹ sư xây dựng',
    phone: '0912 345 678',
    email: 'nguyenvanan@gmail.com',
  },
  {
    id: 'mem_02',
    householdId: 'hh_01',
    fullName: 'Trần Thị Mai',
    relationship: 'Vợ',
    dob: '1976-04-22',
    gender: 'Nữ',
    cccd: '001176008934',
    occupation: 'Giáo viên THCS',
    phone: '0912 889 102',
    email: 'tranthimai.gv@gmail.com',
  },
  {
    id: 'mem_03',
    householdId: 'hh_01',
    fullName: 'Nguyễn Minh Đức',
    relationship: 'Con trai',
    dob: '2001-11-09',
    gender: 'Nam',
    cccd: '001201015678',
    occupation: 'Lập trình viên',
    phone: '0988 120 456',
    email: 'duc.nguyenminh@gmail.com',
  },
  {
    id: 'mem_04',
    householdId: 'hh_01',
    fullName: 'Nguyễn Phương Linh',
    relationship: 'Con gái',
    dob: '2009-02-14',
    gender: 'Nữ',
    cccd: '001309003211',
    occupation: 'Học sinh THPT',
  },
  {
    id: 'mem_05',
    householdId: 'hh_02',
    fullName: 'Lê Thị Hồng',
    relationship: 'Chủ hộ',
    dob: '1965-05-19',
    gender: 'Nữ',
    cccd: '001165001290',
    occupation: 'Cán bộ hưu trí',
    phone: '0983 221 904',
    email: 'lethihong@gmail.com',
  },
  {
    id: 'mem_06',
    householdId: 'hh_02',
    fullName: 'Lê Quang Dũng',
    relationship: 'Con trai',
    dob: '1993-09-27',
    gender: 'Nam',
    cccd: '001093007745',
    occupation: 'Chuyên viên tài chính',
    phone: '0983 774 510',
  },
  {
    id: 'mem_07',
    householdId: 'hh_02',
    fullName: 'Bùi Thị Trang',
    relationship: 'Con dâu',
    dob: '1995-12-03',
    gender: 'Nữ',
    cccd: '036195004412',
    occupation: 'Kế toán doanh nghiệp',
  },
  {
    id: 'mem_08',
    householdId: 'hh_03',
    fullName: 'Phạm Quốc Bảo',
    relationship: 'Chủ hộ',
    dob: '1980-01-11',
    gender: 'Nam',
    cccd: '001080005531',
    occupation: 'Bác sĩ đa khoa',
    phone: '0904 778 123',
  },
  {
    id: 'mem_09',
    householdId: 'hh_03',
    fullName: 'Đặng Thu Hà',
    relationship: 'Vợ',
    dob: '1983-07-30',
    gender: 'Nữ',
    cccd: '001183006620',
    occupation: 'Dược sĩ',
  },
  {
    id: 'mem_10',
    householdId: 'hh_03',
    fullName: 'Phạm Gia Huy',
    relationship: 'Con trai',
    dob: '2012-06-18',
    gender: 'Nam',
    cccd: '001212008819',
    occupation: 'Học sinh THCS',
  },
  {
    id: 'mem_11',
    householdId: 'hh_04',
    fullName: 'Vũ Đình Khoa',
    relationship: 'Chủ hộ',
    dob: '1992-03-25',
    gender: 'Nam',
    cccd: '034092007123',
    occupation: 'Nhân viên kinh doanh',
    phone: '0976 543 210',
  },
  {
    id: 'mem_12',
    householdId: 'hh_04',
    fullName: 'Phạm Thu Thảo',
    relationship: 'Vợ',
    dob: '1995-10-14',
    gender: 'Nữ',
    cccd: '034195008812',
    occupation: 'Thiết kế đồ họa',
    phone: '0976 119 882',
    email: 'thao.phamthu@gmail.com',
  },
  {
    id: 'mem_13',
    householdId: 'hh_05',
    fullName: 'Đỗ Thanh Hải',
    relationship: 'Chủ hộ',
    dob: '1970-11-05',
    gender: 'Nam',
    cccd: '001070003388',
    occupation: 'Kinh doanh tự do',
    phone: '0918 654 309',
  },
  {
    id: 'mem_14',
    householdId: 'hh_05',
    fullName: 'Nguyễn Ngọc Ánh',
    relationship: 'Vợ',
    dob: '1974-06-21',
    gender: 'Nữ',
    cccd: '001174002291',
    occupation: 'Kinh doanh tự do',
  },
  {
    id: 'mem_15',
    householdId: 'hh_06',
    fullName: 'Hoàng Ngọc Lan',
    relationship: 'Chủ hộ',
    dob: '1998-04-08',
    gender: 'Nữ',
    cccd: '024198005411',
    occupation: 'Chuyên viên nhân sự',
    phone: '0936 112 889',
  },
];

export const SEED_FEE_CAMPAIGNS: FeeCampaign[] = [
  {
    id: 'fee_01',
    title: 'Quỹ An ninh - Quốc phòng năm 2026',
    description:
      'Khoản đóng góp thường niên phục vụ công tác tuần tra giữ gìn an ninh trật tự, bảo dưỡng hệ thống camera an ninh ngõ phố tại Tổ dân phố 5.',
    dueDate: '2026-12-25',
    calculationType: 'per_household',
    unitAmount: 100000,
    bankId: 'MB',
    accountNo: '09123456789',
    accountName: 'BAN QUAN LY TO DAN PHO 5',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'fee_02',
    title: 'Phí Vệ sinh môi trường Quý IV/2026',
    description:
      'Thu phí thu gom rác thải sinh hoạt Quý IV (tháng 10, 11, 12/2026) tính theo định mức 18.000đ/nhân khẩu/tháng (54.000đ/nhân khẩu/quý).',
    dueDate: '2026-12-20',
    calculationType: 'per_person',
    unitAmount: 54000,
    bankId: 'MB',
    accountNo: '09123456789',
    accountName: 'BAN QUAN LY TO DAN PHO 5',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'fee_03',
    title: 'Quỹ Khuyến học & Đền ơn đáp nghĩa 2026',
    description:
      'Ủng hộ quỹ khen thưởng học sinh giỏi các cấp trong Tổ dân phố và thăm hỏi gia đình chính sách dịp cuối năm.',
    dueDate: '2026-12-30',
    calculationType: 'per_household',
    unitAmount: 150000,
    bankId: 'MB',
    accountNo: '09123456789',
    accountName: 'BAN QUAN LY TO DAN PHO 5',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

export const SEED_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx_01',
    campaignId: 'fee_01',
    householdId: 'hh_01',
    householdCode: 'TDP5-001',
    headName: 'Nguyễn Văn An',
    amount: 100000,
    status: 'paid',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'MB26111200891',
      'NGUYEN VAN AN',
      '100.000 đ',
      'TDP5-001 - Quy An ninh Quoc phong 2026',
      '12/11/2026 19:24'
    ),
    note: 'Đã chuyển khoản qua ứng dụng MB Bank',
    submittedAt: '2026-11-12T12:24:00.000Z',
    verifiedAt: '2026-11-13T08:30:00.000Z',
  },
  {
    id: 'tx_02',
    campaignId: 'fee_02',
    householdId: 'hh_01',
    householdCode: 'TDP5-001',
    headName: 'Nguyễn Văn An',
    amount: 216000,
    status: 'pending',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'VCB26120904412',
      'NGUYEN VAN AN',
      '216.000 đ',
      'TDP5-001 - Phi Ve sinh moi truong Quy IV/2026',
      '09/12/2026 20:15'
    ),
    note: 'Nộp đủ cho 4 nhân khẩu hộ TDP5-001',
    submittedAt: '2026-12-09T13:15:00.000Z',
  },
  {
    id: 'tx_03',
    campaignId: 'fee_01',
    householdId: 'hh_02',
    householdCode: 'TDP5-002',
    headName: 'Lê Thị Hồng',
    amount: 100000,
    status: 'paid',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'TCB26111400215',
      'LE THI HONG',
      '100.000 đ',
      'TDP5-002 - Quy An ninh Quoc phong 2026',
      '14/11/2026 09:10'
    ),
    submittedAt: '2026-11-14T02:10:00.000Z',
    verifiedAt: '2026-11-14T10:00:00.000Z',
  },
  {
    id: 'tx_04',
    campaignId: 'fee_02',
    householdId: 'hh_02',
    householdCode: 'TDP5-002',
    headName: 'Lê Thị Hồng',
    amount: 162000,
    status: 'paid',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'TCB26112500811',
      'LE QUANG DUNG',
      '162.000 đ',
      'TDP5-002 - Phi Ve sinh moi truong Quy IV',
      '25/11/2026 16:40'
    ),
    submittedAt: '2026-11-25T09:40:00.000Z',
    verifiedAt: '2026-11-26T08:15:00.000Z',
  },
  {
    id: 'tx_05',
    campaignId: 'fee_01',
    householdId: 'hh_03',
    householdCode: 'TDP5-003',
    headName: 'Phạm Quốc Bảo',
    amount: 100000,
    status: 'pending',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'BIDV2612087712',
      'PHAM QUOC BAO',
      '100.000 đ',
      'TDP5-003 - Quy An ninh Quoc phong 2026',
      '08/12/2026 21:05'
    ),
    submittedAt: '2026-12-08T14:05:00.000Z',
  },
  {
    id: 'tx_06',
    campaignId: 'fee_02',
    householdId: 'hh_04',
    householdCode: 'TDP5-004',
    headName: 'Vũ Đình Khoa',
    amount: 108000,
    status: 'pending',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'ACB26121011203',
      'VU DINH KHOA',
      '108.000 đ',
      'TDP5-004 - Phi Ve sinh moi truong Quy IV',
      '10/12/2026 08:12'
    ),
    submittedAt: '2026-12-10T01:12:00.000Z',
  },
  {
    id: 'tx_07',
    campaignId: 'fee_01',
    householdId: 'hh_05',
    householdCode: 'TDP5-005',
    headName: 'Đỗ Thanh Hải',
    amount: 100000,
    status: 'paid',
    proofImageUrl: makeVietnameseReceiptDataUrl(
      'VPB26111800451',
      'DO THANH HAI',
      '100.000 đ',
      'TDP5-005 - Quy An ninh Quoc phong',
      '18/11/2026 11:30'
    ),
    submittedAt: '2026-11-18T04:30:00.000Z',
    verifiedAt: '2026-11-18T15:00:00.000Z',
  },
];

export const SEED_FEEDBACKS: Feedback[] = [
  {
    id: 'fb_01',
    householdId: 'hh_01',
    householdCode: 'TDP5-001',
    residentName: 'Nguyễn Văn An',
    category: 'Hạ tầng điện/nước',
    title: 'Cột đèn chiếu sáng đầu ngõ 68 bị nghiêng và chập chờn buổi tối',
    content:
      'Kính gửi Ban quản lý Tổ dân phố 5, cột đèn số 03 tại đầu ngõ 68 hiện có dấu hiệu hơi nghiêng về phía lòng ngõ và bóng đèn hay nhấp nháy vào khung giờ 19h–22h, gây khó khăn cho người cao tuổi và trẻ nhỏ đi lại. Kính mong Tổ dân phố kiến nghị đơn vị chiếu sáng đô thị kiểm tra khắc phục.',
    attachmentUrl: '/src/assets/images/feedback_streetlight_photo_1796923715127.jpg',
    attachmentName: 'anh_cot_den_ngo_68.jpg',
    status: 'processing',
    adminReply:
      'Ban quản lý Tổ 5 đã ghi nhận hình ảnh và lập văn bản gửi Đội Quản lý chiếu sáng Quận Cầu Giấy ngày 08/12. Dự kiến đội kỹ thuật sẽ xuống kiểm tra và thay bóng LED mới trong tuần này.',
    createdAt: '2026-12-06T09:15:00.000Z',
    updatedAt: '2026-12-08T10:30:00.000Z',
  },
  {
    id: 'fb_02',
    householdId: 'hh_01',
    householdCode: 'TDP5-001',
    residentName: 'Nguyễn Văn An',
    category: 'Vệ sinh môi trường',
    title: 'Đề xuất bổ sung thêm 01 thùng rác công cộng có nắp đậy tại ngã ba ngõ 68',
    content:
      'Hiện tại khu vực ngã ba ngõ 68 lượng rác sinh hoạt vào buổi chiều khá lớn, 01 thùng rác hiện có thường xuyên bị quá tải. Kính đề nghị Tổ trưởng xem xét bổ sung thêm 01 thùng rác để giữ cảnh quan sạch đẹp.',
    status: 'resolved',
    adminReply:
      'Tổ dân phố đã phối hợp với Công ty Môi trường đô thị bổ sung thêm 01 thùng rác dung tích 240L có nắp đậy kín tại điểm tập kết ngã ba ngõ 68 vào sáng ngày 02/12/2026.',
    createdAt: '2026-11-28T15:20:00.000Z',
    updatedAt: '2026-12-02T11:00:00.000Z',
  },
  {
    id: 'fb_03',
    householdId: 'hh_03',
    householdCode: 'TDP5-003',
    residentName: 'Phạm Quốc Bảo',
    category: 'An ninh trật tự',
    title: 'Phản ánh tình trạng đỗ xe ô tô chắn lối ra vào ngõ 82 vào giờ tan tầm',
    content:
      'Khoảng 17h30 đến 18h30 hàng ngày có một số xe ô tô khách lạ đỗ ngay đầu ngõ 82 gây ùn tắc cục bộ cho xe máy của bà con đi làm về. Mong lực lượng bảo vệ dân phố nhắc nhở và đặt biển cấm đỗ tạm thời.',
    status: 'pending',
    createdAt: '2026-12-09T18:45:00.000Z',
    updatedAt: '2026-12-09T18:45:00.000Z',
  },
  {
    id: 'fb_04',
    householdId: 'hh_02',
    householdCode: 'TDP5-002',
    residentName: 'Lê Thị Hồng',
    category: 'Khác',
    title: 'Đăng ký sử dụng Nhà văn hóa Tổ 5 cho câu lạc bộ dưỡng sinh người cao tuổi',
    content:
      'Chi hội Người cao tuổi Tổ 5 xin đăng ký sử dụng sân Nhà văn hóa vào khung giờ 05h30–06h30 các buổi sáng thứ 2, 4, 6 hàng tuần để tập dưỡng sinh.',
    status: 'resolved',
    adminReply:
      'Ban quản lý đồng ý và đã sắp xếp lịch mở cửa Nhà văn hóa vào sáng thứ 2, 4, 6 hàng tuần phục vụ các bác tập luyện.',
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-21T09:10:00.000Z',
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_01',
    title:
      'Thông báo lịch tạm ngừng cung cấp điện phục vụ bảo trì trạm biến áp khu vực Ngõ 68 & Ngõ 82',
    category: 'Khẩn cấp',
    content:
      'Theo thông báo từ Công ty Điện lực Cầu Giấy, nhằm đảm bảo an toàn lưới điện trước dịp Tết Dương lịch 2027, đơn vị điện lực sẽ tiến hành bảo dưỡng định kỳ trạm biến áp Dịch Vọng Hậu 3.\n\n• Thời gian tạm ngừng cấp điện: Từ 08h00 đến 11h30, Chủ nhật ngày 13/12/2026.\n• Phạm vi ảnh hưởng: Toàn bộ các hộ dân thuộc Ngõ 68 Trần Thái Tông và Ngõ 82 Dịch Vọng Hậu (Tổ dân phố 5).\n\nĐề nghị các hộ gia đình chủ động chuẩn bị tích nước sinh hoạt, ngắt các thiết bị điện công suất lớn trước thời điểm cắt điện để đảm bảo an toàn.',
    attachmentName: 'Thong_bao_lich_cat_dien_T12_2026.txt',
    attachmentUrl: makeTextDocumentDataUrl(
      'THÔNG BÁO LỊCH TẠM NGỪNG CUNG CẤP ĐIỆN',
      'Thời gian: 08h00 - 11h30 Chủ nhật ngày 13/12/2026.\nPhạm vi: Ngõ 68 Trần Thái Tông và Ngõ 82 Dịch Vọng Hậu, Tổ dân phố 5.\nLiên hệ trực kỹ thuật Điện lực Cầu Giấy: 1900 1288.'
    ),
    authorName: 'Trần Quang Minh · Tổ trưởng TDP 5',
    createdAt: '2026-12-10T07:30:00.000Z',
  },
  {
    id: 'ann_02',
    title:
      'Giấy mời họp Tổ dân phố định kỳ Quý IV/2026 và bình xét danh hiệu Gia đình văn hóa',
    category: 'Lịch họp',
    content:
      'Ban quản lý Tổ dân phố 5 trân trọng kính mời đại diện các hộ gia đình tham dự buổi họp tổng kết công tác năm 2026 và triển khai nhiệm vụ đầu năm 2027.\n\n• Thời gian: 19h30 tối Thứ Bảy, ngày 19/12/2026.\n• Địa điểm: Hội trường tầng 1, Nhà văn hóa Tổ dân phố 5.\n• Nội dung chính:\n  1. Báo cáo công khai thu chi các quỹ công ích năm 2026.\n  2. Bình xét danh hiệu Gia đình văn hóa năm 2026.\n  3. Lấy ý kiến bà con về phương án lắp đặt bổ sung 02 mắt camera an ninh đầu ngõ 82.\n\nRất mong các hộ gia đình sắp xếp thời gian tham dự đầy đủ và đúng giờ.',
    attachmentName: 'Giay_moi_hop_TDP5_Quy_IV_2026.txt',
    attachmentUrl: makeTextDocumentDataUrl(
      'GIẤY MỜI HỌP TỔ DÂN PHỐ 5',
      'Thời gian: 19h30 Thứ Bảy, ngày 19/12/2026.\nĐịa điểm: Nhà văn hóa Tổ dân phố 5.\nThành phần: Đại diện các hộ gia đình trong Tổ.'
    ),
    authorName: 'Trần Quang Minh · Tổ trưởng TDP 5',
    createdAt: '2026-12-08T15:00:00.000Z',
  },
  {
    id: 'ann_03',
    title:
      'Triển khai thu Phí vệ sinh môi trường Quý IV/2026 và các quỹ công ích qua VietQR',
    category: 'Thu phí',
    content:
      'Nhằm tạo thuận lợi tối đa cho cư dân và minh bạch hóa tài chính cộng đồng, từ Quý IV/2026, Tổ dân phố 5 triển khai hình thức thanh toán trực tuyến qua mã VietQR ngay trên Cổng thông tin Tổ dân phố.\n\n• Các khoản thu hiện hành:\n  1. Phí Vệ sinh môi trường Quý IV/2026: 54.000đ/nhân khẩu.\n  2. Quỹ An ninh - Quốc phòng năm 2026: 100.000đ/hộ.\n  3. Quỹ Khuyến học & Đền ơn đáp nghĩa: 150.000đ/hộ.\n\nQuý cư dân vui lòng kiểm tra mục "Thu phí & Thanh toán VietQR", quét mã và tải ảnh biên lai để Ban quản lý đối soát xác nhận trong vòng 24 giờ.',
    authorName: 'Ban Tài chính Tổ dân phố 5',
    createdAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'ann_04',
    title:
      'Lịch khám sức khỏe định kỳ miễn phí cho người cao tuổi tại Trạm Y tế Phường',
    category: 'Thông tin chung',
    content:
      'Trạm Y tế Phường Dịch Vọng Hậu phối hợp với Bệnh viện Đa khoa Quận tổ chức chương trình khám sàng lọc huyết áp, tiểu đường và tư vấn dinh dưỡng miễn phí cho công dân từ 60 tuổi trở lên.\n\n• Thời gian dành riêng cho Tổ dân phố 5: Sáng Thứ Tư, ngày 16/12/2026 (07h30 – 11h00).\n• Lưu ý: Các bác vui lòng mang theo CCCD gắn chip và thẻ BHYT; nhịn ăn sáng nếu có nhu cầu xét nghiệm đường huyết.',
    authorName: 'Chi hội Người cao tuổi Tổ 5',
    createdAt: '2026-12-01T10:20:00.000Z',
  },
];

/**
 * Seeds initial civic dataset into Firestore once (guarded by metadata/seed_v1 and empty households check).
 */
export async function seedFirestoreIfEmpty(forceCheck = false): Promise<boolean> {
  try {
    const sentinelRef = doc(db, 'metadata', 'seed_v1');
    const sentinelSnap = await getDoc(sentinelRef);
    if (sentinelSnap.exists() && !forceCheck) {
      return false;
    }

    const existingHouseholds = await getDocs(query(collection(db, 'households'), limit(1)));
    if (!existingHouseholds.empty) {
      if (!sentinelSnap.exists()) {
        const batch = writeBatch(db);
        batch.set(sentinelRef, { seededAt: new Date().toISOString() });
        await batch.commit();
      }
      return false;
    }

    const batch = writeBatch(db);

    for (const hh of SEED_HOUSEHOLDS) {
      batch.set(doc(db, 'households', hh.id), {
        ...hh,
        members: SEED_MEMBERS.filter((m) => m.householdId === hh.id),
      });
    }
    for (const mem of SEED_MEMBERS) {
      batch.set(doc(db, 'members', mem.id), mem);
    }
    for (const fee of SEED_FEE_CAMPAIGNS) {
      batch.set(doc(db, 'fee_campaigns', fee.id), fee);
    }
    for (const tx of SEED_TRANSACTIONS) {
      batch.set(doc(db, 'transactions', tx.id), tx);
    }
    for (const fb of SEED_FEEDBACKS) {
      batch.set(doc(db, 'feedbacks', fb.id), fb);
    }
    for (const ann of SEED_ANNOUNCEMENTS) {
      batch.set(doc(db, 'announcements', ann.id), ann);
    }
    batch.set(sentinelRef, { seededAt: new Date().toISOString() });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'metadata/seed_v1');
  }
}
