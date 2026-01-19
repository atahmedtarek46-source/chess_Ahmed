
export type Difficulty = 'مبتدئ' | 'متوسط' | 'متقدم';
export type BoardTheme = 'Classic' | 'Blue' | 'Green' | 'Wood' | 'Marble' | 'Midnight';
export type PieceStyle = 'Standard' | 'Contrast' | 'Royal' | 'Modern' | 'Golden' | 'Neon' | 'Vintage' | 'Shadow';

export interface UserProgress {
  exercisesCompleted: number;
  totalErrorsLearned: number;
  streakDays: number;
  lastPlayedDate: string | null;
}

export interface Settings {
  difficulty: Difficulty;
  darkMode: boolean;
  boardTheme: BoardTheme;
  pieceStyle: PieceStyle;
}

export type View = 'home' | 'daily' | 'mistakes' | 'thinking' | 'evaluation' | 'progress' | 'settings';

export interface ChessMistake {
  id: string;
  category: 'افتتاح' | 'وسط اللعب' | 'نهاية';
  name: string;
  fen: string;
  example: string;
  advice: string;
}

export interface TrainingScenario {
  fen: string;
  question: string;
  options: {
    text: string;
    type: 'هجوم' | 'دفاع' | 'تبادل' | 'تطوير قطع';
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface ThinkingChallenge {
  fen: string;
  concept: string;
  explanation: string;
}
