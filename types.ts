
export interface UXIssue {
  id: string;
  title: string;
  description: string;
  recommendation: string;
  normReference: string; // Ex: NR-35 Item 35.2.1
  category: 'EPI' | 'EPC' | 'Elétrica' | 'Trabalho em Altura' | 'Máquinas' | 'Sinalização';
  severity: 'low' | 'medium' | 'high';
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage 0-100
  height: number; // percentage 0-100
}

export interface AuditResult {
  summary: string;
  overallScore: number;
  healthCheck: {
    safetyCompliance: number;
    riskPrevention: number;
    visualStandards: number;
  };
  issues: UXIssue[];
}
