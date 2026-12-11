import PDFDocument from 'pdfkit';
import { eq } from 'drizzle-orm';
import { getProjectFullDetails } from './project.service';
import { db } from '../config/db';
import { affectedParcels, parcels } from '../db/schema';

export async function generateProjectExecutivePdf(
  projectId: string,
  generatedByOfficer: string
): Promise<Buffer> {
  const project = await getProjectFullDetails(projectId);

  const affectedRows = await db
    .select({
      affected: affectedParcels,
      parcelCode: parcels.parcelCode,
      surveyNumber: parcels.surveyNumber,
      subdivisionNumber: parcels.subdivisionNumber,
      revenueVillage: parcels.revenueVillage,
      landClassification: parcels.landClassification,
    })
    .from(affectedParcels)
    .innerJoin(parcels, eq(affectedParcels.parcelId, parcels.id))
    .where(eq(affectedParcels.projectId, projectId));

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(16)
      .fillColor('#0F2942')
      .text('INFRASETU — GOVERNMENT INFRASTRUCTURE & LAND GOVERNANCE PORTAL', { align: 'left' });
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(`Official Project & Spatial Land Impact Report | Classification: ${project.dataRecordType}`);
    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#CBD5E1');
    doc.moveDown(1);

    // Section 1: Project Identity
    doc.fontSize(12).fillColor('#0F2942').text('1. PROJECT IDENTIFICATION & ADMINISTRATIVE METADATA');
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#1E293B');
    doc.text(`Project Code: ${project.projectCode}`);
    doc.text(`Project Title: ${project.title}`);
    doc.text(`Lead Department: ${project.department.name}`);
    doc.text(`Category: ${project.category.name}`);
    doc.text(`Location: ${project.villageOrLocalBody || ''}, ${project.taluk} Taluk, ${project.district} District, ${project.state}`);
    doc.text(`Executing Authority: ${project.executingAuthority}`);
    doc.text(`Funding Source: ${project.fundingSource}`);
    doc.text(`Estimated Cost: INR ${Number(project.estimatedCostInr).toLocaleString('en-IN')}`);
    doc.text(`Current Status: ${project.status} | Priority: ${project.priority}`);
    doc.moveDown(1);

    // Section 2: Department-Specific Technical Parameters (Layer B)
    doc.fontSize(12).fillColor('#0F2942').text('2. DEPARTMENT-SPECIFIC TECHNICAL PARAMETERS');
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#1E293B');
    const tech = (project.technicalDetails || {}) as Record<string, unknown>;
    for (const [key, val] of Object.entries(tech)) {
      doc.text(`• ${key}: ${String(val)}`);
    }
    doc.moveDown(1);

    // Section 3: 10-Point Project Objectives
    if (project.objectives) {
      doc.fontSize(12).fillColor('#0F2942').text('3. PROJECT OBJECTIVE & REQUIREMENT SUMMARY');
      doc.moveDown(0.3);
      doc.fontSize(10).fillColor('#1E293B');
      doc.text(`1. Problem Solved: ${project.objectives.problemSolved}`);
      doc.text(`2. Why Required: ${project.objectives.whyRequired}`);
      doc.text(`3. Beneficiaries: ${project.objectives.beneficiaries}`);
      doc.text(`4. Infrastructure Developed: ${project.objectives.infrastructureDeveloped}`);
      doc.text(`5. Geographical Area: ${project.objectives.geographicalAreaCovered}`);
      doc.text(`6. Expected Outcome: ${project.objectives.expectedOutcome}`);
      doc.text(`7. Proposed Capacity: ${project.objectives.proposedCapacity}`);
      doc.moveDown(1);
    }

    // Section 4: Affected Cadastral Parcels (PostGIS Geodesic Calculation)
    doc.fontSize(12).fillColor('#0F2942').text('4. AFFECTED CADASTRAL PARCELS (POSTGIS GEODESIC INTERSECTION)');
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#1E293B');
    if (affectedRows.length === 0) {
      doc.text('No cadastral parcel intersections recorded for this project yet.');
    } else {
      for (const row of affectedRows) {
        doc.text(
          `• Survey No. ${row.surveyNumber}${row.subdivisionNumber ? '/' + row.subdivisionNumber : ''} (${row.revenueVillage}) — Original: ${row.affected.originalAreaSqm} sq.m | Affected: ${row.affected.affectedAreaSqm} sq.m (${row.affected.affectedPercentage}%) | Status: ${row.affected.acquisitionStatus}`
        );
      }
    }
    doc.moveDown(1);

    // Section 5: Workflow & Milestones
    doc.fontSize(12).fillColor('#0F2942').text('5. DEPARTMENT APPROVAL WORKFLOW STAGES');
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#1E293B');
    for (const st of project.workflowStages) {
      doc.text(`Stage ${st.stageOrder}: ${st.stageName} — [${st.status}] (Role: ${st.requiredRoleCode})`);
    }
    doc.moveDown(1.5);

    // Footer Metadata
    doc.fontSize(8).fillColor('#64748B').text(
      `Generated via InfraSetu Portal by ${generatedByOfficer} on ${new Date().toISOString()} | Note: Spatial areas computed via WGS84/PostGIS spheroid geography; subject to official revenue verification.`
    );

    doc.end();
  });
}

export async function generateAffectedParcelsCsv(projectId: string): Promise<string> {
  const rows = await db
    .select({
      affected: affectedParcels,
      parcelCode: parcels.parcelCode,
      district: parcels.district,
      taluk: parcels.taluk,
      revenueVillage: parcels.revenueVillage,
      surveyNumber: parcels.surveyNumber,
      subdivisionNumber: parcels.subdivisionNumber,
      pattaNumber: parcels.pattaNumber,
      landClassification: parcels.landClassification,
      dataRecordType: parcels.dataRecordType,
    })
    .from(affectedParcels)
    .innerJoin(parcels, eq(affectedParcels.parcelId, parcels.id))
    .where(eq(affectedParcels.projectId, projectId));

  const header = [
    'Parcel Code',
    'District',
    'Taluk',
    'Revenue Village',
    'Survey Number',
    'Subdivision',
    'Patta Number',
    'Classification',
    'Original Area (sq.m)',
    'Affected Area (sq.m)',
    'Remaining Area (sq.m)',
    'Affected %',
    'Acquisition Status',
    'Calculation Method',
    'Data Record Type',
  ].join(',');

  const lines = rows.map((r) =>
    [
      `"${r.parcelCode}"`,
      `"${r.district}"`,
      `"${r.taluk}"`,
      `"${r.revenueVillage}"`,
      `"${r.surveyNumber}"`,
      `"${r.subdivisionNumber || ''}"`,
      `"${r.pattaNumber || ''}"`,
      `"${r.landClassification}"`,
      r.affected.originalAreaSqm,
      r.affected.affectedAreaSqm,
      r.affected.remainingAreaSqm,
      r.affected.affectedPercentage,
      `"${r.affected.acquisitionStatus}"`,
      `"${r.affected.calculationMethod}"`,
      `"${r.dataRecordType}"`,
    ].join(',')
  );

  return [header, ...lines].join('\n');
}
