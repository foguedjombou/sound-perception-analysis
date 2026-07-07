export interface Expert {
  id: number;
  name: string;
  lauzes: [number, number, number];
}

// 6 experts, each assigned 3 distinct lauze numbers.
// Each lauze (1-9) appears exactly twice across all experts.
export const EXPERTS: Expert[] = [
  { id: 1, name: 'Expert 1', lauzes: [1, 2, 3] },
  { id: 2, name: 'Expert 2', lauzes: [4, 5, 6] },
  { id: 3, name: 'Expert 3', lauzes: [7, 8, 9] },
  { id: 4, name: 'Expert 4', lauzes: [1, 5, 9] },
  { id: 5, name: 'Expert 5', lauzes: [2, 6, 7] },
  { id: 6, name: 'Expert 6', lauzes: [3, 4, 8] },
];

export function getExpert(id: number): Expert | undefined {
  return EXPERTS.find(e => e.id === id);
}
