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
