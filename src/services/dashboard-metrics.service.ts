import { dashboardMetricsRepository } from '../repositories/dashboard-metrics.repository';
import type {
  DashboardMetricsDto,
  ComplianceScoreDto,
  RiskScoreDto,
  OrganizationFrameworkDto,
  WorkProgressDto,
} from '../types/dashboard-metrics';

function formatDate(val: any): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    const year = val.getFullYear();
    const month = String(val.getMonth() + 1).padStart(2, '0');
    const day = String(val.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof val === 'string') {
    return val.split('T')[0];
  }
  return String(val);
}

function formatTimestamp(val: any): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    return val.toISOString();
  }
  return String(val);
}

function toNumber(val: any, fallback = 0): number {
  if (val === null || val === undefined) return fallback;
  const num = Number(val);
  return isNaN(num) ? fallback : num;
}

function toNullableNumber(val: any): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return isNaN(num) ? null : num;
}

export class DashboardMetricsService {
  /**
   * Orchestrates database queries and aggregates dashboard metrics for an organization.
   * Throws Error('NOT_FOUND') if the organization does not exist.
   * Returns clean null / empty defaults if no sync data exists.
   */
  async getMetrics(organizationId: string): Promise<DashboardMetricsDto> {
    const org = await dashboardMetricsRepository.findOrganizationById(organizationId);
    if (!org) {
      throw new Error('NOT_FOUND');
    }

    const orgMap = await dashboardMetricsRepository.getAllOrganizations();

    const [latestCompliance, complianceHistory, latestRisk, frameworksRows, workProgressRows] =
      await Promise.all([
        dashboardMetricsRepository.getLatestComplianceScore(organizationId, orgMap),
        dashboardMetricsRepository.getComplianceScoreHistory(organizationId, orgMap),
        dashboardMetricsRepository.getLatestRiskScore(organizationId, orgMap),
        dashboardMetricsRepository.getLatestFrameworks(organizationId, orgMap),
        dashboardMetricsRepository.getWorkProgress(organizationId, orgMap),
      ]);

    // 1. Compliance Score
    let compliance_score: ComplianceScoreDto | null = null;
    if (latestCompliance) {
      const hasTrend =
        latestCompliance.last_30_days !== null ||
        latestCompliance.last_60_days !== null ||
        latestCompliance.last_90_days !== null;

      compliance_score = {
        id: Number(latestCompliance.id),
        overall_score: toNullableNumber(latestCompliance.overall_score),
        score_label: latestCompliance.score_label ?? null,
        api_updated_at: formatTimestamp(latestCompliance.api_updated_at),
        record_date: formatDate(latestCompliance.record_date),
        trend: hasTrend
          ? {
              last_30_days: toNullableNumber(latestCompliance.last_30_days),
              last_60_days: toNullableNumber(latestCompliance.last_60_days),
              last_90_days: toNullableNumber(latestCompliance.last_90_days),
            }
          : null,
        history: complianceHistory.map((h: any) => ({
          record_date: formatDate(h.record_date) || '',
          overall_score: toNumber(h.overall_score),
          score_label: h.score_label ?? null,
        })),
      };
    }

    // 2. Risk Score
    let risk_score: RiskScoreDto | null = null;
    if (latestRisk) {
      const low = toNumber(latestRisk.low);
      const medium = toNumber(latestRisk.medium);
      const high = toNumber(latestRisk.high);
      const severe = toNumber(latestRisk.severe);
      const total = low + medium + high + severe;

      const hasBreakdown =
        latestRisk.low !== null ||
        latestRisk.medium !== null ||
        latestRisk.high !== null ||
        latestRisk.severe !== null;

      risk_score = {
        id: Number(latestRisk.id),
        overall_score: toNullableNumber(latestRisk.overall_score),
        risk_level: latestRisk.risk_level ?? null,
        api_updated_at: formatTimestamp(latestRisk.api_updated_at),
        record_date: formatDate(latestRisk.record_date),
        breakdown: hasBreakdown
          ? {
              low,
              medium,
              high,
              severe,
              total,
            }
          : null,
      };
    }

    // 3. Organization Frameworks
    const frameworks: OrganizationFrameworkDto[] = frameworksRows.map((row: any) => {
      const hasCompBreakdown = row.comp_id !== null && row.comp_id !== undefined;
      const hasAssessBreakdown = row.assess_id !== null && row.assess_id !== undefined;

      return {
        id: Number(row.id),
        api_framework_id: String(row.api_framework_id),
        framework_name: String(row.framework_name),
        compliance_score: toNumber(row.compliance_score),
        score_label: row.score_label ?? null,
        api_updated_at: formatTimestamp(row.api_updated_at),
        record_date: formatDate(row.record_date),
        compliance_breakdown: hasCompBreakdown
          ? {
              compliant: toNumber(row.compliant),
              in_review: toNumber(row.in_review),
              not_applicable: toNumber(row.comp_na),
              not_assessed: toNumber(row.not_assessed),
              not_compliant: toNumber(row.not_compliant),
              partially_compliant: toNumber(row.partially_compliant),
              compliance_achieved_percentage: toNumber(row.compliance_achieved_percentage),
              total: toNumber(row.comp_total),
            }
          : null,
        assessment_breakdown: hasAssessBreakdown
          ? {
              yes: toNumber(row.yes),
              no: toNumber(row.no),
              partially: toNumber(row.partially),
              not_answered: toNumber(row.not_answered),
              not_applicable: toNumber(row.assess_na),
              answering_percentage: toNumber(row.answering_percentage),
              total: toNumber(row.assess_total),
            }
          : null,
      };
    });

    // 4. Work Progress
    const ev = workProgressRows.evidence;
    const evidence = ev
      ? {
          completed: toNumber(ev.completed),
          review: toNumber(ev.review),
          in_progress: toNumber(ev.in_progress),
          not_started: toNumber(ev.not_started),
          not_applicable: toNumber(ev.not_applicable),
          total: toNumber(ev.total),
          completion_percentage: toNumber(ev.completion_percentage),
        }
      : null;

    const ctrl = workProgressRows.controls;
    const controls = ctrl
      ? {
          implemented: toNumber(ctrl.implemented),
          partially_implemented: toNumber(ctrl.partially_implemented),
          not_implemented: toNumber(ctrl.not_implemented),
          in_progress: toNumber(ctrl.in_progress),
          alternative_implementation: toNumber(ctrl.alternative_implementation),
          not_applicable: toNumber(ctrl.not_applicable),
          total: toNumber(ctrl.total),
          implementation_percentage: toNumber(ctrl.implementation_percentage),
        }
      : null;

    const act = workProgressRows.actions;
    const action_items = act
      ? {
          completed: toNumber(act.completed),
          review: toNumber(act.review),
          in_progress: toNumber(act.in_progress),
          not_started: toNumber(act.not_started),
          not_applicable: toNumber(act.not_applicable),
          total: toNumber(act.total),
          completion_percentage: toNumber(act.completion_percentage),
        }
      : null;

    const ass = workProgressRows.assessments;
    const assessments = ass
      ? {
          yes: toNumber(ass.yes),
          no: toNumber(ass.no),
          partially: toNumber(ass.partially),
          not_answered: toNumber(ass.not_answered),
          not_applicable: toNumber(ass.not_applicable),
          total: toNumber(ass.total),
          answering_percentage: toNumber(ass.answering_percentage),
        }
      : null;

    const doc = workProgressRows.documents;
    const documents = doc
      ? {
          approved: toNumber(doc.approved),
          in_review: toNumber(doc.in_review),
          ready_for_approval: toNumber(doc.ready_for_approval),
          in_progress: toNumber(doc.in_progress),
          draft: toNumber(doc.draft),
          total: toNumber(doc.total),
          approved_percentage: toNumber(doc.approved_percentage),
        }
      : null;

    const work_progress: WorkProgressDto | null =
      evidence || controls || action_items || assessments || documents
        ? {
            evidence,
            controls,
            action_items,
            assessments,
            documents,
          }
        : null;

    return {
      organization_id: String(org.id),
      organization_name: org.name,
      compliance_score,
      risk_score,
      frameworks,
      work_progress,
    };
  }
}

export const dashboardMetricsService = new DashboardMetricsService();
