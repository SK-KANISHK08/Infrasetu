import { Request, Response, NextFunction } from 'express';
import {
  generateProjectExecutivePdf,
  generateAffectedParcelsCsv,
} from '../services/report.service';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function downloadProjectPdfReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const pdfBuffer = await generateProjectExecutivePdf(projectId, req.user!.fullName);

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'PROJECT_PDF_REPORT_EXPORTED',
      entityType: 'REPORT',
      projectId,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="InfraSetu-Project-Report-${projectId.slice(0, 8)}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function downloadAffectedParcelsCsv(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const csvContent = await generateAffectedParcelsCsv(projectId);

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'AFFECTED_PARCELS_CSV_EXPORTED',
      entityType: 'REPORT',
      projectId,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="InfraSetu-Affected-Parcels-${projectId.slice(0, 8)}.csv"`
    );
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
}
