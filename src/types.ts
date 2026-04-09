export interface Article {
  id: string;
  index: string;
  domain: string;
  topic: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  shortDescription: string;
  keyMessages: string;
  theory: string;
}

export interface VerificationResult {
  articleId: string;
  isBibliographicallyCorrect: boolean;
  bibliographicEvidence: string[];
  contentAccuracyScore: number; // 0-100
  contentAnalysis: string;
  confidenceScore: number; // 0-100
  reasoning: string;
  needsHumanReview: boolean;
  suggestedCorrections?: Partial<Article>;
}
