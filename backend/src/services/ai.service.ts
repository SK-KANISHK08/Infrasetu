import { eq } from 'drizzle-orm';
import { db } from '../config/db';
import {
  aiAnalysisLogs,
  affectedParcels,
  legalCases,
  legalFlags,
  projectMilestones,
  financialRecords,
  environmentalAssessments,
} from '../db/schema';
import { getProjectFullDetails } from './project.service';
import { env } from '../config/env';

export async function runResponsibleProjectAdvisory(params: {
  projectId: string;
  analysisType: 'ALIGNMENT_RISK' | 'DELAY_AND_COST_RISK' | 'LAND_ACQUISITION_BOTTLENECK';
  requestedByUserId: string;
}) {
  const { projectId, analysisType, requestedByUserId } = params;
  const project = await getProjectFullDetails(projectId);

  const affected = await db
    .select()
    .from(affectedParcels)
    .where(eq(affectedParcels.projectId, projectId));

  const cases = await db
    .select()
    .from(legalCases)
    .where(eq(legalCases.projectId, projectId));

  const flags = await db
    .select()
    .from(legalFlags)
    .where(eq(legalFlags.projectId, projectId));

  const envAlerts = await db
    .select()
    .from(environmentalAssessments)
    .where(eq(environmentalAssessments.projectId, projectId));

  const budgets = await db
    .select()
    .from(financialRecords)
    .where(eq(financialRecords.projectId, projectId));

  const totalAffectedSqm = affected.reduce((s, a) => s + Number(a.affectedAreaSqm), 0);
  const activeStayCount = cases.filter((c) => c.hasStayOrder && c.status === 'STAY_GRANTED').length;
  const unresolvedFlagsCount = flags.filter((f) => !f.isResolved).length;
  const delayedMilestones = project.milestones.filter((m) => m.status === 'DELAYED').length;
  const approvedBudget = budgets.reduce((s, b) => s + Number(b.approvedBudgetInr), 0);
  const expenditure = budgets.reduce((s, b) => s + Number(b.expenditureIncurredInr), 0);

  const inputDataSummary = [
    `Project: ${project.projectCode} (${project.title}) | Dept: ${project.department.name}`,
    `Affected Parcels: ${affected.length} parcels (${totalAffectedSqm.toFixed(2)} sq.m total footprint)`,
    `Active Court Stay Orders: ${activeStayCount} | Unresolved Legal/Encumbrance Flags: ${unresolvedFlagsCount}`,
    `Environmental/Asset Screening Alerts: ${envAlerts.length}`,
    `Milestones: ${project.milestones.length} total, ${delayedMilestones} marked DELAYED`,
    `Financials: Approved INR ${approvedBudget.toLocaleString('en-IN')}, Expenditure INR ${expenditure.toLocaleString('en-IN')}`,
  ].join(' ; ');

  const sourceReferences = [
    `Project Record: ${project.projectCode} (${project.dataRecordType})`,
    `PostGIS Affected Parcels Table (${affected.length} records)`,
    `Legal Cases & Flags Registry (${cases.length} cases, ${flags.length} flags)`,
    `Environmental Preliminary Screening (${envAlerts.length} alerts)`,
  ];

  const assumptions =
    'Assumes uploaded cadastral boundaries and Right-of-Way widths represent current draft engineering proposals; does not replace physical peg-marking, legal title scrutiny, or statutory environmental clearance.';

  let recommendation = '';
  let requiredHumanReviewerRole = 'ENGINEER';

  if (analysisType === 'ALIGNMENT_RISK') {
    requiredHumanReviewerRole = 'ENGINEER / PROJECT_DIRECTOR';
    recommendation =
      affected.length === 0
        ? 'No cadastral parcel intersections recorded yet. Save a proposed alignment geometry in the GIS Planner to evaluate parcel and environmental overlaps.'
        : `Proposed alignment intersects ${affected.length} cadastral parcel(s) totaling ${totalAffectedSqm.toFixed(2)} sq.m, with ${envAlerts.length} preliminary environmental/asset overlap alert(s) and ${unresolvedFlagsCount} legal flag(s). Recommend evaluating an alternative corridor shift if high-restriction or court-stayed parcels lie inside the central carriageway, subject to Divisional Engineer verification.`;
  } else if (analysisType === 'LAND_ACQUISITION_BOTTLENECK') {
    requiredHumanReviewerRole = 'LA_OFFICER / LEGAL_OFFICER';
    recommendation =
      activeStayCount > 0 || unresolvedFlagsCount > 0
        ? `Priority Bottleneck Detected: ${activeStayCount} parcel(s) have active court stay orders and ${unresolvedFlagsCount} parcel(s) carry unresolved encumbrance/litigation flags. Recommend prioritizing title verification and legal counter-affidavit filing on flagged survey numbers while advancing unencumbered parcels through Stages 8–12.`
        : `No active court stay orders logged across ${affected.length} affected parcel(s). Recommend initiating Joint Measurement Survey (Stage 3) and Patta/A-Register verification (Stage 5) with Revenue & Survey Officers.`;
  } else {
    requiredHumanReviewerRole = 'PROJECT_MANAGER / FINANCE_OFFICER';
    recommendation = `Schedule & Budget Screening: ${delayedMilestones} of ${project.milestones.length} milestones are currently flagged delayed, and ${unresolvedFlagsCount} legal/land bottlenecks remain open. Recommend synchronizing land possession handover dates (Stage 16) with contractor mobilization schedules and verifying budget tranche releases before awarding civil work packages.`;
  }

  // Optional Gemini API enrichment if key is configured
  if (env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10) {
    try {
      const prompt = `You are a neutral government infrastructure advisory assistant for ${project.department.name}. Summarize actionable engineering/governance next steps in 3 concise sentences based strictly on these verified project metrics without inventing laws, costs, or ownership facts:\n${inputDataSummary}`;
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (geminiRes.ok) {
        const gData = (await geminiRes.json()) as any;
        const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && typeof text === 'string') {
          recommendation = text.trim();
        }
      }
    } catch {
      // Keep deterministic grounded recommendation if external LLM call is unreachable
    }
  }

  const [savedLog] = await db
    .insert(aiAnalysisLogs)
    .values({
      projectId,
      analysisType,
      inputDataSummary,
      sourceReferences,
      assumptions,
      confidenceNote:
        'Advisory screening grounded in current database records; requires authorized officer sign-off.',
      recommendation,
      requiredHumanReviewerRole,
      humanReviewStatus: 'PENDING_HUMAN_REVIEW',
      requestedBy: requestedByUserId,
    })
    .returning();

  return savedLog;
}
