import { ImageSourcePropType } from 'react-native';

export type Role = 'student' | 'teacher' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  bio?: string;
  avatarUrl?: string;
  avatar?: ImageSourcePropType;
  organization?: string;
  password?: string;
}

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Lesson {
  id: string;
  title: string;
  content: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  durationHours: number;
  instructorId: string;
  modules: Module[];
  published: boolean;
  learners: string[];
}

export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface Progress {
  courseId: string;
  completedLessons: Record<string, boolean>;
  quizScores: Record<string, number>;
  status: ProgressStatus;
  lastAccessed?: string;
}

export interface Announcement {
  id: string;
  courseId: string;
  message: string;
  createdAt: string;
}

export interface CourseDraft {
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  durationHours: number;
  modules: Module[];
  published: boolean;
}
