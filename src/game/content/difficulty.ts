import type { Difficulty } from '../types';

export interface DifficultySettings {
  label: string;
  monsters: number;
  bossTurn: number;
  bossHp: number;
  hearth: number;
}

export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  easy: { label: 'Easy', monsters: 34, bossTurn: 12, bossHp: 10, hearth: 6 },
  normal: { label: 'Normal', monsters: 45, bossTurn: 10, bossHp: 14, hearth: 5 },
  hard: { label: 'Hard', monsters: 56, bossTurn: 8, bossHp: 18, hearth: 4 },
};
