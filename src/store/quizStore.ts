import { create } from 'zustand';
import type { QuizSet, Question, AnswerRecord, Submission } from '../types';

interface QuizState {
  // 참가자 정보
  nickname: string;
  department: string;
  setNickname: (n: string) => void;
  setDepartment: (d: string) => void;

  // 현재 퀴즈 세트
  currentSet: QuizSet | null;
  questions: Question[];
  setCurrentSet: (set: QuizSet) => void;
  setQuestions: (questions: Question[]) => void;

  // 퀴즈 진행
  currentIndex: number;
  answers: AnswerRecord[];
  startTimeMs: number;
  questionStartTimeMs: number;
  incrementIndex: () => void;
  addAnswer: (answer: AnswerRecord) => void;
  startQuiz: () => void;
  startQuestion: () => void;
  resetQuiz: () => void;

  // 결과
  lastSubmission: (Submission & { id: string }) | null;
  setLastSubmission: (s: Submission & { id: string }) => void;
}

export const useQuizStore = create<QuizState>((set) => ({
  nickname: '',
  department: '',
  setNickname: (n) => set({ nickname: n }),
  setDepartment: (d) => set({ department: d }),

  currentSet: null,
  questions: [],
  setCurrentSet: (currentSet) => set({ currentSet }),
  setQuestions: (questions) => set({ questions }),

  currentIndex: 0,
  answers: [],
  startTimeMs: 0,
  questionStartTimeMs: 0,
  incrementIndex: () => set((s) => ({ currentIndex: s.currentIndex + 1 })),
  addAnswer: (answer) => set((s) => ({ answers: [...s.answers, answer] })),
  startQuiz: () => set({ currentIndex: 0, answers: [], startTimeMs: Date.now() }),
  startQuestion: () => set({ questionStartTimeMs: Date.now() }),

  resetQuiz: () =>
    set({ currentIndex: 0, answers: [], startTimeMs: 0, questionStartTimeMs: 0, lastSubmission: null }),

  lastSubmission: null,
  setLastSubmission: (s) => set({ lastSubmission: s }),
}));
