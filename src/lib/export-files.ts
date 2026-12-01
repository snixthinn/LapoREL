import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  INTENSITY_LABEL,
  PERIOD_LABEL,
  STATUS_LABEL,
  type Intensity,
  type Period,
  type ReportStatus,
} from "@/lib/constants";
import { formatDateTime, titleCase } from "@/lib/format";

export type ExportReportRow = {
  code: string;
  status: string;
  intensity: string;
  areaContext: string;
  locationDetail: string;
  notes: string;
  createdAt: Date;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  moderatorNotes: string | null;
  province: { name: string };
  regency: { name: string };
  district: { name: string };
  reviewedBy: { email: string } | null;
};

export type ExportMeta = {
  period: Period;
  status?: ReportStatus;
  provinceName?: string;
};

function safeSpreadsheetText(value: string | null | undefined) {
  const raw = value ?? "";
  return /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
}

function statusLabel(value: string) {
  return STATUS_LABEL[value as ReportStatus] ?? value;
}

function intensityLabel(value: string) {
  return INTENSITY_LABEL[value as Intensity] ?? value;
}

/** Builds a styled multi-sheet Excel (.xlsx) workbook for admin report exports. */
export async function buildExcelBuffer(rows: ExportReportRow[], meta: ExportMeta): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LapoRel · Civic Intelligence";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Kode Laporan", key: "code", width: 22 },
    { header: "Status", key: "status", width: 15 },
    { header: "Intensitas", key: "intensity", width: 13 },
    { header: "Konteks Area", key: "areaContext", width: 20 },
    { header: "Provinsi", key: "province", width: 22 },
    { header: "Kabupaten/Kota", key: "regency", width: 24 },
    { header: "Kecamatan", key: "district", width: 22 },
    { header: "Detail Lokasi", key: "locationDetail", width: 32 },
    { header: "Catatan Pengamatan", key: "notes", width: 42 },
    { header: "Tanggal Masuk", key: "createdAt", width: 20 },
    { header: "Tanggal Ditinjau", key: "reviewedAt", width: 20 },
    { header: "Moderator", key: "moderator", width: 24 },
    { header: "Alasan / Catatan Moderator", key: "moderationNote", width: 36 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B1930" } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = { bottom: { style: "thin", color: { argb: "FF147D78" } } };
  });
  sheet.autoFilter = "A1:M1";

  rows.forEach((r, idx) => {
    const moderationNote = [r.rejectionReason ? `Alasan: ${r.rejectionReason}` : "", r.moderatorNotes ?? ""]
      .filter(Boolean)
      .join(" | ");

    const row = sheet.addRow({
      code: r.code,
      status: statusLabel(r.status),
      intensity: intensityLabel(r.intensity),
      areaContext: r.areaContext,
      province: titleCase(r.province.name),
      regency: titleCase(r.regency.name),
      district: titleCase(r.district.name),
      locationDetail: safeSpreadsheetText(r.locationDetail),
      notes: safeSpreadsheetText(r.notes),
      createdAt: formatDateTime(r.createdAt),
      reviewedAt: r.reviewedAt ? formatDateTime(r.reviewedAt) : "—",
      moderator: r.reviewedBy?.email ?? "—",
      moderationNote: safeSpreadsheetText(moderationNote || "—"),
    });

    row.eachCell((cell) => {
      cell.alignment = { vertical: "top", wrapText: true };
      cell.font = { size: 10, color: { argb: "FF101B2D" } };
      cell.border = { bottom: { style: "hair", color: { argb: "FFCBD5E1" } } };
      if (idx % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F7FB" } };
      }
    });
  });

  const summary = workbook.addWorksheet("Ringkasan");
  summary.columns = [
    { header: "Keterangan", key: "label", width: 28 },
    { header: "Nilai", key: "value", width: 42 },
  ];
  summary.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B1930" } };
  });

  const counts = rows.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  summary.addRows([
    { label: "Platform", value: "LapoRel · Civic Intelligence" },
    { label: "Diekspor Pada", value: formatDateTime(new Date()) },
    { label: "Periode Filter", value: PERIOD_LABEL[meta.period] },
    { label: "Status Filter", value: meta.status ? statusLabel(meta.status) : "Semua Status" },
    { label: "Wilayah Filter", value: meta.provinceName ? titleCase(meta.provinceName) : "Semua Provinsi (34)" },
    { label: "Total Laporan Diekspor", value: rows.length },
    { label: "Terverifikasi", value: counts.VERIFIED ?? 0 },
    { label: "Menunggu", value: counts.PENDING ?? 0 },
    { label: "Ditolak", value: counts.REJECTED ?? 0 },
  ]);

  const raw = await workbook.xlsx.writeBuffer();
  return Buffer.from(raw);
}

/** Builds a landscape A4 PDF report with institutional branding and paginated table. */
export function buildPdfBuffer(rows: ExportReportRow[], meta: ExportMeta): Buffer {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Institutional Navy header banner
  doc.setFillColor(11, 25, 48);
  doc.rect(0, 0, pageWidth, 24, "F");
  doc.setFillColor(20, 125, 120);
  doc.rect(0, 24, pageWidth, 1.4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("LapoRel | Civic Intelligence", 12, 11);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text("Rekapitulasi Data Laporan Masyarakat (Dokumen Internal Administrator)", 12, 18);

  const exportedAt = formatDateTime(new Date());
  doc.setFontSize(8.5);
  doc.text(`Dicetak: ${exportedAt}`, pageWidth - 12, 11, { align: "right" });
  doc.text(`Total: ${rows.length} laporan`, pageWidth - 12, 18, { align: "right" });

  // Filter summary line
  const statusText = meta.status ? statusLabel(meta.status) : "Semua Status";
  const provText = meta.provinceName ? titleCase(meta.provinceName) : "Semua Provinsi";
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(9);
  doc.text(
    `Filter: Periode ${PERIOD_LABEL[meta.period]}  |  Status: ${statusText}  |  Wilayah: ${provText}`,
    12,
    32,
  );

  const body = rows.map((r) => [
    `${r.code}\n${formatDateTime(r.createdAt)}`,
    `${titleCase(r.province.name)}\n${titleCase(r.regency.name)}, ${titleCase(r.district.name)}`,
    `${r.areaContext}\n(${intensityLabel(r.intensity)})`,
    r.locationDetail,
    statusLabel(r.status),
    r.reviewedBy?.email ?? "—",
    r.rejectionReason ? `Alasan: ${r.rejectionReason}` : r.moderatorNotes || "—",
  ]);

  autoTable(doc, {
    startY: 36,
    margin: { left: 12, right: 12, bottom: 14 },
    head: [["ID / Waktu", "Wilayah", "Konteks & Skala", "Detail Lokasi", "Status", "Moderator", "Catatan Moderasi"]],
    body: body.length > 0 ? body : [["—", "Tidak ada data sesuai filter", "—", "—", "—", "—", "—"]],
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 2.8,
      textColor: [16, 27, 45],
      lineColor: [205, 216, 230],
      lineWidth: 0.2,
      valign: "top",
    },
    headStyles: {
      fillColor: [11, 25, 48],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [244, 247, 251],
    },
    columnStyles: {
      0: { cellWidth: 38 },
      1: { cellWidth: 48 },
      2: { cellWidth: 34 },
      3: { cellWidth: 52 },
      4: { cellWidth: 24 },
      5: { cellWidth: 36 },
      6: { cellWidth: 41 },
    },
    didDrawPage: (hookData) => {
      const totalPages = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("LapoRel · Arsip Internal Administrator (Lampiran bukti & token warga tidak disertakan)", 12, pageHeight - 6);
      doc.text(`Halaman ${hookData.pageNumber} dari ${totalPages}`, pageWidth - 12, pageHeight - 6, { align: "right" });
    },
  });

  return Buffer.from(doc.output("arraybuffer"));
}
