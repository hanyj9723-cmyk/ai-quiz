import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './config';
import type { QuizSet, Question, Submission, LeaderboardEntry } from '../types';

// ─── 퀴즈 세트 ───────────────────────────────────────────────────────────────

export async function createQuizSet(data: Omit<QuizSet, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'quizSets'), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getQuizSets(): Promise<QuizSet[]> {
  const q = query(collection(db, 'quizSets'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: (d.data().createdAt as Timestamp)?.toDate() ?? new Date(),
  })) as QuizSet[];
}

export async function getQuizSetByCode(code: string): Promise<QuizSet | null> {
  const q = query(
    collection(db, 'quizSets'),
    where('accessCode', '==', code.toUpperCase()),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data(), createdAt: (d.data().createdAt as Timestamp)?.toDate() ?? new Date() } as QuizSet;
}

export async function getQuizSet(setId: string): Promise<QuizSet | null> {
  const d = await getDoc(doc(db, 'quizSets', setId));
  if (!d.exists()) return null;
  return { id: d.id, ...d.data(), createdAt: (d.data().createdAt as Timestamp)?.toDate() ?? new Date() } as QuizSet;
}

export async function updateQuizSetStatus(setId: string, status: 'draft' | 'active' | 'closed') {
  await updateDoc(doc(db, 'quizSets', setId), { status });
}

export async function deleteQuizSet(setId: string) {
  await deleteDoc(doc(db, 'quizSets', setId));
}

// ─── 문제 ─────────────────────────────────────────────────────────────────────

export async function saveQuestions(setId: string, questions: Omit<Question, 'id'>[]): Promise<void> {
  for (const q of questions) {
    await addDoc(collection(db, 'quizSets', setId, 'questions'), {
      ...q,
      createdAt: serverTimestamp(),
    });
  }
}

export async function getQuestions(setId: string): Promise<Question[]> {
  const q = query(collection(db, 'quizSets', setId, 'questions'), orderBy('order', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Question[];
}

export async function updateQuestion(setId: string, questionId: string, data: Partial<Question>) {
  await updateDoc(doc(db, 'quizSets', setId, 'questions', questionId), data as Record<string, unknown>);
}

export async function deleteQuestion(setId: string, questionId: string) {
  await deleteDoc(doc(db, 'quizSets', setId, 'questions', questionId));
}

// ─── 제출 ─────────────────────────────────────────────────────────────────────

export async function submitQuiz(setId: string, submission: Omit<Submission, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'quizSets', setId, 'submissions'), {
    ...submission,
    submittedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getSubmissions(setId: string): Promise<Submission[]> {
  const snap = await getDocs(collection(db, 'quizSets', setId, 'submissions'));
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    submittedAt: (d.data().submittedAt as Timestamp)?.toDate() ?? new Date(),
  })) as Submission[];
}

// ─── 리더보드 ─────────────────────────────────────────────────────────────────

export function subscribeLeaderboard(
  setId: string,
  callback: (entries: LeaderboardEntry[]) => void
): () => void {
  return onSnapshot(doc(db, 'leaderboards', setId), (snap) => {
    if (snap.exists()) {
      callback(snap.data().rankings as LeaderboardEntry[]);
    } else {
      callback([]);
    }
  });
}

export async function updateLeaderboard(setId: string, rankings: LeaderboardEntry[]) {
  await setDoc(doc(db, 'leaderboards', setId), {
    updatedAt: serverTimestamp(),
    rankings,
  });
}

// ─── OpenAI (Cloud Functions) ─────────────────────────────────────────────────

export async function generateQuestions(params: {
  inputType: 'topic' | 'text';
  content: string;
  settings: {
    questionCount: number;
    difficulty: string;
    questionType: string;
  };
}): Promise<Question[]> {
  const fn = httpsCallable(functions, 'generateQuestions');
  const result = await fn(params);
  return (result.data as { questions: Question[] }).questions;
}
