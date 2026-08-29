import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

export async function exportElementToPdf(el: HTMLElement, fileName: string) {
  // Snapshot at higher scale for print quality
  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: true,
    backgroundColor: getComputedStyle(document.body).backgroundColor || "#ffffff",
    logging: false,
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 24;
  const availableW = pageW - margin * 2;
  const ratio = availableW / canvas.width;
  const imgH = canvas.height * ratio;

  // Multi-page split
  let remaining = imgH;
  let position = margin;
  const pageContentH = pageH - margin * 2;

  if (imgH <= pageContentH) {
    pdf.addImage(imgData, "PNG", margin, position, availableW, imgH);
  } else {
    // Slice the source canvas per PDF page
    const sourcePageHeight = pageContentH / ratio;
    let sourceY = 0;
    while (remaining > 0) {
      const sliceH = Math.min(sourcePageHeight, canvas.height - sourceY);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceH;
      const ctx = slice.getContext("2d");
      if (!ctx) break;
      ctx.drawImage(canvas, 0, sourceY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      const sliceData = slice.toDataURL("image/png");
      pdf.addImage(sliceData, "PNG", margin, margin, availableW, sliceH * ratio);
      sourceY += sliceH;
      remaining -= sliceH * ratio;
      if (remaining > 0) pdf.addPage();
    }
    position = margin;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  pdf.save(`${fileName}-${stamp}.pdf`);
}
