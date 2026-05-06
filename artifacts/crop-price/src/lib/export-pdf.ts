import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface PredictedPrice {
  month: string;
  year: number;
  predictedPrice: number;
  lowerBound: number;
  upperBound: number;
}

interface PriceRecord {
  month: string;
  year: number;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  state: string;
}

interface ExportData {
  cropName: string;
  cropUnit: string;
  state: string;
  currentPrice: number;
  trend: string;
  trendPercentage: number;
  confidenceScore: number;
  algorithm: string;
  accuracy: number;
  forecastMonths: number;
  predictedPrices: PredictedPrice[];
  historicalPrices: PriceRecord[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);

const formatPercent = (value: number) =>
  `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;

export function exportPredictionPdf(data: ExportData): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = margin;

  // ── Header bar ──────────────────────────────────────────────────────────────
  doc.setFillColor(30, 80, 50); // deep green
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("AgriPredict", margin, 12);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("AI Crop Price Prediction Report", margin, 20);

  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "long", year: "numeric",
  });
  doc.text(`Generated: ${dateStr}`, pageWidth - margin, 20, { align: "right" });

  y = 36;

  // ── Report title ────────────────────────────────────────────────────────────
  doc.setTextColor(20, 60, 35);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text(`${data.cropName} — Price Forecast`, margin, y);
  y += 6;

  doc.setTextColor(100, 100, 100);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Region: ${data.state}   |   Unit: per ${data.cropUnit}   |   Algorithm: ${data.algorithm}`, margin, y);
  y += 10;

  // ── Summary KPI row ─────────────────────────────────────────────────────────
  const kpiBoxWidth = (pageWidth - margin * 2) / 4 - 2;
  const kpiItems = [
    { label: "Current Price", value: formatCurrency(data.currentPrice) },
    { label: "Market Trend", value: `${data.trend.toUpperCase()} ${formatPercent(data.trendPercentage)}` },
    { label: "Confidence", value: `${data.confidenceScore}%` },
    { label: "Forecast Accuracy", value: `${data.accuracy}%` },
  ];

  kpiItems.forEach((kpi, i) => {
    const x = margin + i * (kpiBoxWidth + 2.5);
    doc.setFillColor(240, 247, 242);
    doc.setDrawColor(200, 225, 210);
    doc.roundedRect(x, y, kpiBoxWidth, 18, 2, 2, "FD");

    doc.setTextColor(100, 100, 100);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(kpi.label, x + 4, y + 6);

    doc.setTextColor(20, 80, 45);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(kpi.value, x + 4, y + 14);
  });

  y += 26;

  // ── Monthly Forecast Table ──────────────────────────────────────────────────
  doc.setTextColor(20, 60, 35);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Monthly Price Projections", margin, y);
  y += 4;

  const forecastRows = data.predictedPrices.map((price, idx, arr) => {
    const prev = idx === 0 ? data.currentPrice : arr[idx - 1].predictedPrice;
    const variance = ((price.predictedPrice - prev) / prev) * 100;
    return [
      `${price.month} ${price.year}`,
      formatCurrency(price.predictedPrice),
      formatCurrency(price.lowerBound),
      formatCurrency(price.upperBound),
      formatPercent(variance),
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [["Period", "Forecast Price", "Lower Bound", "Upper Bound", "MoM Change"]],
    body: forecastRows,
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [30, 80, 50], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 250, 247] },
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { textColor: [20, 100, 50], fontStyle: "bold" },
      4: { halign: "right" },
    },
    didParseCell(hookData) {
      if (hookData.section === "body" && hookData.column.index === 4) {
        const raw = String(hookData.cell.raw);
        if (raw.startsWith("+")) hookData.cell.styles.textColor = [22, 163, 74];
        else if (raw.startsWith("-")) hookData.cell.styles.textColor = [220, 38, 38];
      }
    },
  });

  // ── Historical Prices Table ─────────────────────────────────────────────────
  const afterForecast = (doc as any).lastAutoTable.finalY + 10;

  doc.setTextColor(20, 60, 35);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Historical Market Prices", margin, afterForecast);

  const histRows = [...data.historicalPrices]
    .sort((a, b) => a.year !== b.year ? a.year - b.year : 0)
    .slice(-12)
    .map(p => [
      `${p.month} ${p.year}`,
      p.state,
      formatCurrency(p.modalPrice),
      formatCurrency(p.minPrice),
      formatCurrency(p.maxPrice),
    ]);

  autoTable(doc, {
    startY: afterForecast + 4,
    head: [["Period", "State", "Modal Price", "Min Price", "Max Price"]],
    body: histRows,
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [60, 120, 80], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 250, 247] },
  });

  // ── Footer ──────────────────────────────────────────────────────────────────
  const pageCount = (doc.internal as any).getNumberOfPages();
  for (let pg = 1; pg <= pageCount; pg++) {
    doc.setPage(pg);
    const footerY = doc.internal.pageSize.getHeight() - 8;
    doc.setDrawColor(200, 220, 210);
    doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(
      "AgriPredict — AI Crop Price Prediction System. For informational purposes only.",
      margin,
      footerY,
    );
    doc.text(`Page ${pg} of ${pageCount}`, pageWidth - margin, footerY, { align: "right" });
  }

  const safeCrop = data.cropName.replace(/\s+/g, "_").toLowerCase();
  const safeState = data.state.replace(/\s+/g, "_").toLowerCase();
  doc.save(`agripredict_${safeCrop}_${safeState}_forecast.pdf`);
}
