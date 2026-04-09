import { Article } from "../types";

export function parseExcelPaste(text: string): Article[] {
  const lines = text.trim().split(/\r?\n/);
  return lines.map((line, idx) => {
    const columns = line.split("\t");
    // If the line doesn't have enough columns, try to handle it or skip
    // Expected 10 columns based on user description
    return {
      id: crypto.randomUUID(),
      index: columns[0] || (idx + 1).toString(),
      domain: columns[1] || "",
      topic: columns[2] || "",
      title: columns[3] || "",
      authors: columns[4] || "",
      journal: columns[5] || "",
      year: columns[6] || "",
      shortDescription: columns[7] || "",
      keyMessages: columns[8] || "",
      theory: columns[9] || "",
    };
  }).filter(article => article.title.length > 0);
}
