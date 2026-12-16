export interface User {
  user_id: string;
  login_id: string;
  display_name: string;
  role: 'admin' | 'operator';
  account_status: 'active' | 'disabled';
  must_change_password: boolean;
  created_at: string;
  last_login_at?: string;
}

export interface StudentDetails {
  student_name: string;
  percentile: number;
  category: string;
  gender: string;
  region: string;
  preferred_branches: string[];
  cap_round: string;
  admission_year: number;
  max_annual_fees?: number;
  focus_preference?: 'Placement-focused' | 'Balanced' | 'Cutoff-focused';
}

export interface CollegeRecord {
  id?: string;
  college_code: string;
  college_name: string;
  university: string;
  branch: string;
  region: string;
  location: string;
  historical_cutoff?: number;
  seat_type_matched?: string;
  nirf_rank?: number | string;
  ranking_year?: number;
  nirf_score: number;
  average_package?: number;
  placement_percentage?: number;
  placement_year?: number;
  placement_score: number;
  annual_fees?: number;
  cutoff_score: number;
  overall_score: number;
  compatibility: 'Above historical cutoff' | 'Near historical cutoff' | 'Below historical cutoff';
  official_website?: string;
  order_index?: number;
}

export interface GenerateListResponse {
  student_details: StudentDetails;
  colleges: CollegeRecord[];
  total_matched: number;
  weights_used: {
    cutoff_weight: number;
    nirf_weight: number;
    placement_weight: number;
    near_cutoff_range: number;
  };
  generated_at: string;
}

export interface PublicationHistoryItem {
  action: string;
  by_user_id: string;
  by_user_name: string;
  timestamp: string;
  notes?: string;
}

export interface CollegeList {
  list_id: string;
  student_details: StudentDetails;
  colleges: CollegeRecord[];
  recommendation_weights: Record<string, number>;
  version_number: number;
  publication_status: 'Draft' | 'Published' | 'Unpublished' | 'Archived';
  created_by: string;
  created_by_name?: string;
  created_date: string;
  updated_date: string;
  publication_history?: PublicationHistoryItem[];
}

export interface DashboardStats {
  total_generated_lists: number;
  total_saved_lists: number;
  published_lists: number;
  unpublished_lists: number;
  total_colleges: number;
  total_operators: number;
}

export interface ActivityItem {
  list_id: string;
  student_name: string;
  percentile: number;
  category: string;
  gender: string;
  region: string;
  college_count: number;
  created_date: string;
  updated_date: string;
  created_by: string;
  publication_status: string;
  version_number: number;
}

export interface Settings {
  cutoff_weight: number;
  nirf_weight: number;
  placement_weight: number;
  near_cutoff_range: number;
  default_admission_year: number;
  allow_operator_list_delete: boolean;
}

export interface CollegeDatabaseItem {
  college_id?: string;
  college_code: string;
  college_name: string;
  university: string;
  location: string;
  cap_region: string;
  branches: string[];
  official_website?: string;
  autonomous?: boolean;
  status?: string;
  nirf_rank?: number | string;
  ranking_year?: number;
  average_package?: number;
  placement_percentage?: number;
  annual_fees?: number;
}
