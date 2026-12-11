export type UserRole = 'admin' | 'resident';

export type UserStatus = 'active' | 'pending' | 'rejected';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  cccd: string;
  householdCode: string;
  houseNumber: string;
  role: UserRole;
  status: UserStatus;
  rejectionReason?: string;
  avatarUrl?: string;
  dob?: string;
  gender?: Gender;
  occupation?: string;
  vneidStatus?: VNeIDStatus;
  residencyStatus?: MemberResidencyStatus;
  createdAt: string;
}

export type ResidencyType = 'Thường trú' | 'Tạm trú';

export interface Household {
  id: string;
  code: string;
  headName: string;
  houseNumber: string;
  address: string;
  residencyType: ResidencyType;
  phone: string;
  members?: Member[];
  createdAt: string;
}

export type Gender = 'Nam' | 'Nữ';

export type VNeIDStatus =
  | 'Đã định danh mức 2'
  | 'Đã định danh mức 1'
  | 'Chưa định danh';

export type MemberResidencyStatus = 'Thường trú' | 'Tạm trú' | 'Tạm vắng';

export interface Member {
  id: string;
  uid?: string;
  householdId: string;
  fullName: string;
  relationship: string;
  dob: string;
  gender?: Gender;
  cccd: string;
  occupation: string;
  phone?: string;
  email?: string;
  vneidStatus?: VNeIDStatus;
  residencyStatus?: MemberResidencyStatus;
}

export interface VietQRSettings {
  bankId: string;
  accountNo: string;
  accountName: string;
  updatedAt?: string;
}

export type FeeCalculationType = 'per_household' | 'per_person';

export interface FeeCampaign {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  calculationType: FeeCalculationType;
  unitAmount: number;
  bankId: string;
  accountNo: string;
  accountName: string;
  createdAt: string;
}

export type TransactionStatus = 'unpaid' | 'pending' | 'paid' | 'rejected';

export interface Transaction {
  id: string;
  campaignId: string;
  householdId: string;
  householdCode: string;
  headName: string;
  amount: number;
  status: TransactionStatus;
  proofImageUrl?: string;
  note?: string;
  rejectionReason?: string;
  submittedAt?: string;
  verifiedAt?: string;
}

export type FeedbackCategory =
  | 'Vệ sinh môi trường'
  | 'An ninh trật tự'
  | 'Hạ tầng điện/nước'
  | 'Khác';

export type FeedbackStatus = 'pending' | 'processing' | 'resolved';

export interface Feedback {
  id: string;
  householdId: string;
  householdCode: string;
  residentName: string;
  category: FeedbackCategory;
  title: string;
  content: string;
  attachmentUrl?: string;
  attachmentName?: string;
  status: FeedbackStatus;
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export type AnnouncementCategory =
  | 'Khẩn cấp'
  | 'Lịch họp'
  | 'Thu phí'
  | 'Thông tin chung';

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  content: string;
  attachmentName?: string;
  attachmentUrl?: string;
  authorName: string;
  createdAt: string;
}

export interface AccountMatchResult {
  matched: boolean;
  householdFound: boolean;
  cccdMatched: boolean;
  householdHeadName?: string;
  memberName?: string;
  summary: string;
}

/* ===== 4 NEW SYMMETRIC ENTERPRISE CIVIC-TECH MODULES ===== */

export type AdminServiceType =
  | 'Xác nhận thông tin cư trú'
  | 'Khai báo tạm trú/tạm vắng'
  | 'Giấy giới thiệu sinh hoạt'
  | 'Xác nhận hoàn cảnh/khác';

export type AdminServiceStatus = 'pending' | 'processing' | 'resolved' | 'rejected';

export interface AdminServiceRequest {
  id: string;
  userId: string;
  householdId: string;
  householdCode: string;
  residentName: string;
  phone: string;
  serviceType: AdminServiceType;
  reason: string;
  attachmentUrl?: string;
  attachmentName?: string;
  status: AdminServiceStatus;
  adminNote?: string;
  resultAttachmentUrl?: string;
  resultAttachmentName?: string;
  createdAt: string;
  updatedAt: string;
}

export type HandbookCategory =
  | 'Thủ tục hành chính'
  | 'Quy ước tổ dân phố'
  | 'Lịch vệ sinh môi trường'
  | 'An toàn PCCC';

export interface HandbookArticle {
  id: string;
  title: string;
  category: HandbookCategory;
  summary: string;
  content: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type EmergencyCategory =
  | 'Cháy nổ / PCCC'
  | 'An ninh trật tự'
  | 'Sự cố điện / nước nghiêm trọng'
  | 'Y tế khẩn cấp';

export type EmergencyStatus = 'active' | 'coordinating' | 'resolved';

export interface EmergencyAlert {
  id: string;
  userId: string;
  householdId: string;
  householdCode: string;
  residentName: string;
  phone: string;
  address: string;
  category: EmergencyCategory;
  description: string;
  attachmentUrl?: string;
  attachmentName?: string;
  status: EmergencyStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type HotlineCategory =
  | 'Ban quản lý'
  | 'Công an'
  | 'Y tế'
  | 'PCCC'
  | 'Điện / Nước';

export interface HotlineContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  category: HotlineCategory;
  note?: string;
  priority: number;
  createdAt: string;
}
