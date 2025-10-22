import { Course, Module, Progress, QuizQuestion, Role, UserProfile } from '@/types';

const studentAvatar = require('../../assets/images/student-avatar.jpg');

const lorem =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

const quiz = (lessonId: string): QuizQuestion[] => [
  {
    id: `${lessonId}-q1`,
    question: 'What is the primary objective of this lesson?',
    options: ['Understand basics', 'Memorize facts', 'Skip practice', 'None of the above'],
    answerIndex: 0,
  },
  {
    id: `${lessonId}-q2`,
    question: 'Which option best summarizes the key takeaway?',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    answerIndex: 1,
  },
];

const buildModule = (id: string, title: string, description = lorem): Module => ({
  id,
  title,
  description,
  lessons: [
    { id: `${id}-lesson-1`, title: `${title} Fundamentals`, content: lorem },
    { id: `${id}-lesson-2`, title: `${title} Deep Dive`, content: lorem },
  ],
  quiz: quiz(`${id}-lesson-2`),
});

export const seedUsers: UserProfile[] = [
  {
    id: 'u-student-1',
    name: 'Alex Student',
    email: 'alex.student@example.com',
    role: 'student',
    bio: 'Passionate lifelong learner focusing on technology skills.',
    organization: 'Open Learning Institute',
    avatar: studentAvatar,
  },
  {
    id: 'u-teacher-1',
    name: 'Taylor Teacher',
    email: 'taylor.teacher@example.com',
    role: 'teacher',
    bio: 'Full-stack engineer with 8 years of teaching experience.',
    organization: 'Open Learning Institute',
  },
  {
    id: 'u-admin-1',
    name: 'Avery Admin',
    email: 'avery.admin@example.com',
    role: 'admin',
    bio: 'Ensures instructional quality and learner success.',
    organization: 'Open Learning Institute',
  },
];

export const seedCourses: Course[] = [
  {
    id: 'course-react-native',
    title: 'React Native Foundations',
    description: 'Build cross-platform apps with React Native and Expo.',
    category: 'Mobile Development',
    level: 'beginner',
    durationHours: 12,
    instructorId: 'u-teacher-1',
    modules: [
      buildModule('module-rn-1', 'Getting Started'),
      buildModule('module-rn-2', 'State Management'),
    ],
    published: true,
    learners: ['u-student-1'],
  },
  {
    id: 'course-ui-ux',
    title: 'UI/UX Principles',
    description: 'Improve usability and delight users with thoughtful design.',
    category: 'Design',
    level: 'intermediate',
    durationHours: 10,
    instructorId: 'u-teacher-1',
    modules: [
      buildModule('module-ux-1', 'Design Thinking'),
      buildModule('module-ux-2', 'Prototyping'),
    ],
    published: false,
    learners: [],
  },
];

export const seedProgress: Record<string, Progress[]> = {
  'u-student-1': [
    {
      courseId: 'course-react-native',
      completedLessons: {
        'module-rn-1-lesson-1': true,
        'module-rn-1-lesson-2': true,
      },
      quizScores: {
        'module-rn-1-lesson-2-q1': 80,
        'module-rn-1-lesson-2-q2': 100,
      },
      status: 'in_progress',
      lastAccessed: new Date().toISOString(),
    },
  ],
};

export const roles: Role[] = ['student', 'teacher', 'admin'];
