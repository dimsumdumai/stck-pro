export interface DuplicateItem {
  fileName: string;
  noSTCK?: string;
  noPolisi?: string;
  row: number;
  previousFile: string;
}

export interface PageValidation {
  fileName: string;
  totalOCR: number;
  expectedTotal: number;
  missingVehicle: number;
  duplicateCount: number;
  status: "success" | "warning" | "error";
}

export interface ValidationResult {
  pages: PageValidation[];

  duplicateNoSTCK: DuplicateItem[];

  duplicateNoPolisi: DuplicateItem[];

  totalDuplicate: number;

  totalValid: number;
}