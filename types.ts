
export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE', // 4 options, 1 correct
  TRUE_FALSE = 'TRUE_FALSE',           // 4 statements, true/false for each
  SHORT_ANSWER = 'SHORT_ANSWER'        // Numeric or short text (max 4 chars)
}

export enum CognitiveLevel {
  KNOW = 'BIET',       // Biết
  UNDERSTAND = 'HIEU', // Hiểu
  APPLY = 'VANDUNG'    // Vận dụng
}

export interface CompetencyIndicator {
  code: string;
  description: string;
  component: string; // HH1, HH2, or HH3
}

export interface TFStatementConfig {
  level: CognitiveLevel;
  indicatorCode: string;
}

export interface ThemeConfig {
  primaryColor: string; // e.g., '#4c1d95'
  accentColor: string;  // e.g., '#fbbf24'
}

export interface GenerationConfig {
  id: string;
  topic: string;
  qType: QuestionType;
  level: CognitiveLevel;
  indicator: string;
  count: number;
  tfConfigs?: TFStatementConfig[];
}

export interface GenerationQuestionConfig {
  topic: string;
  qType: QuestionType;
  level: CognitiveLevel;
  indicator: string;
  tfConfigs?: TFStatementConfig[];
}

export interface GeneratedQuestion {
  stem: string; // The main question text / context
  type: QuestionType;
  imageUrl?: string; // Optional image URL for the question
  // For Multiple Choice
  options?: string[]; // [A, B, C, D]
  correctOption?: number; // Index 0-3
  
  // For True/False
  statements?: string[]; // [a, b, c, d]
  statementCorrectness?: boolean[]; // [true, false, true, false]
  statementCognitiveLevels?: string[]; // [BIET, HIEU, VANDUNG, BIET] - For True/False only
  statementCompetencyCodes?: string[]; // [HH1.1, HH1.2, HH2.1, HH3.1] - For True/False only
  
  // For Short Answer
  shortAnswer?: string; // The generic answer
  
  explanation: string; // Detailed explanation of the solution
  competencyCode: string; // Main/General code
  cognitiveLevel: string; // Main/General level
  designRationale: string; // Explanation of why this level/code was chosen
  
  config?: GenerationQuestionConfig; // Store original config for regeneration
}
