export type PuzzleType = 'move' | 'mc';

export interface MCOption { text: string; correct: boolean }

export interface Puzzle {
  id: string;
  pack_id: string;
  position: number;
  type: PuzzleType;
  fen: string;
  prompt: string | null;
  solution_uci: string | null;
  solution_san: string | null;
  question: string | null;
  options: MCOption[] | null;
  explanation: string | null;
}

export interface Pack {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string;
  topic: string | null;
  lesson_number: number | null;
  is_free: boolean;
  preview_count: number;
  youtube_id: string | null;
  cover_image_url: string | null;
  sort_order: number;
  is_published: boolean;
  puzzle_count?: number;
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  currency: string;
  interval: string;
  stripe_price_id: string | null;
  is_active: boolean;
  sort_order: number;
  features: string[];
}
