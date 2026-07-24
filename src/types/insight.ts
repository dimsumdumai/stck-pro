export type InsightType =
  | "success"
  | "warning"
  | "info"
  | "danger";

export interface InsightItem {
  type: InsightType;
  title: string;
  description: string;
}