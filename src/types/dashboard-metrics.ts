/**
 * Dashboard Metrics Domain & API Types
 * File: src/types/dashboard-metrics.ts
 *
 * Implements strict TypeScript interfaces for ScalePad Dashboard metrics
 * conforming to PROJECT.md § Interface Contracts.
 */

export interface ComplianceScoreTrendDto {
  last_30_days: number | null;
  last_60_days: number | null;
  last_90_days: number | null;
}

export interface ComplianceScoreHistoryPointDto {
  record_date: string;
  overall_score: number;
  score_label: string | null;
}

export interface ComplianceScoreDto {
  id: number;
  overall_score: number | null;
  score_label: string | null;
  api_updated_at: string | null;
  record_date: string | null;
  trend: ComplianceScoreTrendDto | null;
  history?: ComplianceScoreHistoryPointDto[];
}

export interface RiskScoreBreakdownDto {
  low: number;
  medium: number;
  high: number;
  severe: number;
  total: number;
}

export interface RiskScoreDto {
  id: number;
  overall_score: number | null; // 1-25
  risk_level: string | null;    // 'Low' | 'Medium' | 'High' | 'Severe'
  api_updated_at: string | null;
  record_date: string | null;
  breakdown: RiskScoreBreakdownDto | null;
}

export interface FrameworkComplianceBreakdownDto {
  compliant: number;
  in_review: number;
  not_applicable: number;
  not_assessed: number;
  not_compliant: number;
  partially_compliant: number;
  compliance_achieved_percentage: number;
  total: number;
}

export interface FrameworkAssessmentBreakdownDto {
  yes: number;
  no: number;
  partially: number;
  not_answered: number;
  not_applicable: number;
  answering_percentage: number;
  total: number;
}

export interface OrganizationFrameworkDto {
  id: number;
  api_framework_id: string;
  framework_name: string;
  compliance_score: number;
  score_label: string | null;
  api_updated_at: string | null;
  record_date: string | null;
  compliance_breakdown: FrameworkComplianceBreakdownDto | null;
  assessment_breakdown: FrameworkAssessmentBreakdownDto | null;
}

export interface WorkProgressEvidenceDto {
  completed: number;
  review: number;
  in_progress: number;
  not_started: number;
  not_applicable: number;
  total: number;
  completion_percentage: number;
}

export interface ClientControlsDto {
  implemented: number;
  partially_implemented: number;
  not_implemented: number;
  in_progress: number;
  alternative_implementation: number;
  not_applicable: number;
  total: number;
  implementation_percentage: number;
}

export interface ActionItemsDto {
  completed: number;
  review: number;
  in_progress: number;
  not_started: number;
  not_applicable: number;
  total: number;
  completion_percentage: number;
}

export interface ClientAssessmentsDto {
  yes: number;
  no: number;
  partially: number;
  not_answered: number;
  not_applicable: number;
  total: number;
  answering_percentage: number;
}

export interface ClientDocumentsDto {
  approved: number;
  in_review: number;
  ready_for_approval: number;
  in_progress: number;
  draft: number;
  total: number;
  approved_percentage: number;
}

export interface WorkProgressDto {
  evidence: WorkProgressEvidenceDto | null;
  controls: ClientControlsDto | null;
  action_items: ActionItemsDto | null;
  assessments: ClientAssessmentsDto | null;
  documents: ClientDocumentsDto | null;
}

export interface DashboardMetricsDto {
  organization_id: string;
  organization_name?: string;
  compliance_score: ComplianceScoreDto | null;
  risk_score: RiskScoreDto | null;
  frameworks: OrganizationFrameworkDto[];
  work_progress: WorkProgressDto | null;
}

export interface DashboardMetricsApiResponse {
  success: boolean;
  data?: DashboardMetricsDto;
  error?: string;
  message?: string;
  details?: any;
}
