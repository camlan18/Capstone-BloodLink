/** Cấu trúc phản hồi API chuẩn kèm thông tin phân trang (nếu có). */
export interface ApiResponse<T> {
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/** Thông tin tài khoản người dùng trên giao diện frontend. */
export interface User {
  user_id: number;
  username: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  blood_type_id?: number;
  role: {
    role_code: string;
    role_name: string;
  };
  facility_id?: number;
  facility?: {
    facility_name: string;
  };
}

/** Hồ sơ chi tiết của người hiến máu và trạng thái đủ điều kiện hiến tiếp. */
export interface DonorProfile {
  donor_id: number;
  user_id: number;
  blood_type_id: number;
  identity_card: string;
  date_of_birth: string;
  gender: 'M' | 'F' | 'O';
  phone_number: string;
  address: string;
  total_donations: number;
  total_volume?: number;
  last_donation_date?: string;
  next_eligible_date?: string;
  is_eligible: boolean;
  days_until_next_donation?: number;
  weight_kg?: number;
  height_cm?: number;
  health_notes?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  blood_type?: {
    blood_type_id: number;
    blood_group: string;
    rh_factor: string;
  };
}

/** Tài liệu giáo dục và truyền thông về hiến máu. */
export interface EducationDocument {
  document_id: number;
  category_id: number;
  title: string;
  slug: string;
  summary: string;
  content_html: string;
  thumbnail_url?: string;
  view_count: number;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  category?: {
    category_id: number;
    category_name: string;
  };
}

/** Yêu cầu cần máu từ cơ sở y tế. */
export interface BloodRequest {
  request_id: number;
  facility_id: number;
  blood_type_id: number;
  quantity_ml: number;
  urgency_level: 'NORMAL' | 'URGENT' | 'CRITICAL';
  status: 'PENDING' | 'APPROVED' | 'FULFILLED' | 'CANCELLED';
  required_date: string;
  notes?: string;
  facility?: {
    facility_id: number;
    facility_name: string;
  };
  blood_type?: {
    blood_type_id: number;
    blood_group: string;
    rh_factor: string;
  };
}

/** Khung giờ / slot tiếp nhận hiến máu tại cơ sở y tế. */
export interface DonationSlot {
  slot_id: number;
  facility_id: number;
  date: string;
  start_time: string;
  end_time: string;
  max_donors: number;
  current_donors: number;
  status: string;
  facility?: {
    facility_id: number;
    facility_name: string;
    address: string;
  };
}

/** Bản ghi lịch sử một lần hiến máu đã thực hiện. */
export interface DonationHistory {
  donation_id: number;
  donor_id: number;
  facility_id: number;
  donation_date: string;
  volume_ml: number;
  status: string;
  facility?: {
    facility_name: string;
  };
}

/** Danh mục phân loại bài viết blog. */
export interface BlogCategory {
  blog_category_id: number;
  category_name: string;
  slug: string;
}

/** Thông tin bài viết blog cộng đồng. */
export interface BlogPost {
  post_id: number;
  blog_category_id: number;
  author_user_id: number;
  title: string;
  slug: string;
  summary: string;
  content_html: string;
  thumbnail_url?: string;
  view_count: number;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  category?: BlogCategory;
  author?: {
    full_name: string;
    avatar_url?: string;
  };
}

/** Bình luận trên bài viết blog, hỗ trợ lồng trả lời nhiều cấp. */
export interface BlogComment {
  comment_id: number;
  post_id: number;
  user_id?: number;
  guest_name?: string;
  content: string;
  parent_comment_id?: number;
  is_approved: boolean;
  created_at: string;
  user?: {
    full_name: string;
    avatar_url?: string;
  };
  replies?: BlogComment[];
}
