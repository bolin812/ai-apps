export interface Phenomenon {
  type: string;
  detail: string;
}

export interface Sentence {
  id: number;
  sentence: string;
  mimicry: string;
  phenomena: Phenomenon[];
  pitfalls: string;
}

export interface CorrectionMistake {
  originalWord: string;
  userWord: string;
  reason: string;
}

export interface ExpertFeedback {
  score: number;
  assessment: string;
  mistakes: CorrectionMistake[];
}

export interface PresetSample {
  title: string;
  tag: string;
  text: string;
}
