import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { seedCourses, seedProgress, seedUsers } from '@/data/mockData';
import { Course, CourseDraft, Progress, QuizQuestion, Role, UserProfile } from '@/types';
import { createId } from '@/utils/id';

interface AuthResult {
  success: boolean;
  message?: string;
}

type ProgressMap = Record<string, Progress[]>;

interface AppState {
  currentUser?: UserProfile;
  users: UserProfile[];
  courses: Course[];
  progressMap: ProgressMap;
  login: (email: string, password: string) => AuthResult;
  register: (payload: Omit<UserProfile, 'id' | 'password'> & { password: string }) => AuthResult;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  updateAvatar: (uri: string) => void;
  enrollInCourse: (courseId: string) => void;
  createCourse: (draft: CourseDraft) => Course;
  updateCourse: (courseId: string, updates: Partial<Course>) => void;
  toggleCoursePublish: (courseId: string, published: boolean) => void;
  recordLessonCompletion: (courseId: string, lessonId: string, completed: boolean) => void;
  recordQuizScore: (courseId: string, quizId: string, score: number) => void;
  getUserProgress: (userId: string, courseId: string) => Progress;
  addQuizQuestion: (courseId: string, moduleId: string, question: QuizQuestion) => void;
}

const ensureProgress = (progressMap: ProgressMap, userId: string, courseId: string): Progress => {
  const userProgress = progressMap[userId] ?? [];
  let courseProgress = userProgress.find((p) => p.courseId === courseId);

  if (!courseProgress) {
    courseProgress = {
      courseId,
      completedLessons: {},
      quizScores: {},
      status: 'not_started',
    };
    userProgress.push(courseProgress);
    progressMap[userId] = userProgress;
  }

  return courseProgress;
};

const PERSIST_KEY = 'lms-app-store';

type PersistedState = Pick<AppState, 'currentUser' | 'users' | 'courses' | 'progressMap'>;

const selectPersisted = (state: AppState): PersistedState => ({
  currentUser: state.currentUser,
  users: state.users,
  courses: state.courses,
  progressMap: state.progressMap,
});

export const useAppStore = create<AppState>()((set, get) => ({
  currentUser: seedUsers[0],
  users: seedUsers,
  courses: seedCourses,
  progressMap: seedProgress,

  login: (email: string, password: string) => {
    const user = get().users.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return {
        success: false,
        message: 'No account linked to that email. Please register.',
      };
    }
    if (user.password && user.password !== password) {
      return {
        success: false,
        message: 'Incorrect password.',
      };
    }
    set({ currentUser: user });
    return { success: true };
  },

  register: (payload) => {
    const { email } = payload;
    const users = get().users;
    const existing = users.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return { success: false, message: 'Email already has an account.' };
    }

    const { password, ...userDetails } = payload;
    const newUser: UserProfile = {
      ...userDetails,
      id: createId('user'),
      password,
    };

    set({
      users: [...users, newUser],
      currentUser: newUser,
    });
    return { success: true };
  },

  logout: () => set({ currentUser: undefined }),

  updateProfile: (updates) => {
    const { currentUser, users } = get();
    if (!currentUser) {
      return;
    }
    const updatedUser = { ...currentUser, ...updates };
    set({
      currentUser: updatedUser,
      users: users.map((user) => (user.id === currentUser.id ? updatedUser : user)),
    });
  },

  updateAvatar: (uri) => {
    const { currentUser, users } = get();
    if (!currentUser) {
      return;
    }
    const updatedUser: UserProfile = {
      ...currentUser,
      avatarUrl: uri,
      avatar: { uri },
    };
    set({
      currentUser: updatedUser,
      users: users.map((user) => (user.id === currentUser.id ? updatedUser : user)),
    });
  },

  enrollInCourse: (courseId) => {
    const { currentUser, courses, progressMap } = get();
    if (!currentUser) {
      return;
    }

    const updatedCourses = courses.map((course) => {
      if (course.id !== courseId) {
        return course;
      }
      if (course.learners.includes(currentUser.id)) {
        return course;
      }
      return {
        ...course,
        learners: [...course.learners, currentUser.id],
      };
    });

    ensureProgress(progressMap, currentUser.id, courseId);

    set({ courses: updatedCourses, progressMap: { ...progressMap } });
  },

  createCourse: (draft) => {
    const { currentUser, courses } = get();
    if (!currentUser) {
      throw new Error('Must be logged in to create a course.');
    }
    if (currentUser.role === 'student') {
      throw new Error('Only instructors or admins can create courses.');
    }

    const newCourse: Course = {
      ...draft,
      id: createId('course'),
      instructorId: currentUser.id,
      learners: [],
    };

    set({ courses: [...courses, newCourse] });
    return newCourse;
  },

  updateCourse: (courseId, updates) => {
    const { currentUser, courses } = get();
    if (!currentUser) {
      return;
    }

    const updatedCourses = courses.map((course) => {
      if (course.id !== courseId) {
        return course;
      }
      const canEdit = currentUser.role === 'admin' || course.instructorId === currentUser.id;
      if (!canEdit) {
        return course;
      }
      return {
        ...course,
        ...updates,
      };
    });

    set({ courses: updatedCourses });
  },

  toggleCoursePublish: (courseId, published) => {
    get().updateCourse(courseId, { published });
  },

  recordLessonCompletion: (courseId, lessonId, completed) => {
    const { currentUser, progressMap } = get();
    if (!currentUser) {
      return;
    }
    const userId = currentUser.id;
    const progress = ensureProgress(progressMap, userId, courseId);
    progress.completedLessons[lessonId] = completed;

    const completionCount = Object.values(progress.completedLessons).filter(Boolean).length;
    progress.status = completionCount > 0 ? 'in_progress' : 'not_started';
    progress.lastAccessed = new Date().toISOString();

    set({ progressMap: { ...progressMap } });
  },

  recordQuizScore: (courseId, quizId, score) => {
    const { currentUser, progressMap } = get();
    if (!currentUser) {
      return;
    }
    const userId = currentUser.id;
    const progress = ensureProgress(progressMap, userId, courseId);
    progress.quizScores[quizId] = score;
    progress.status = 'in_progress';
    progress.lastAccessed = new Date().toISOString();
    set({ progressMap: { ...progressMap } });
  },

  getUserProgress: (userId, courseId) => {
    const progress = get().progressMap[userId];
    return (
      progress?.find((item) => item.courseId === courseId) ?? {
        courseId,
        completedLessons: {},
        quizScores: {},
        status: 'not_started',
      }
    );
  },

  addQuizQuestion: (courseId: string, moduleId: string, question: QuizQuestion) => {
    const { currentUser, courses } = get();
    if (!currentUser) {
      return;
    }

    const updatedCourses = courses.map((course) => {
      if (course.id !== courseId) {
        return course;
      }
      const canEdit = currentUser.role === 'admin' || course.instructorId === currentUser.id;
      if (!canEdit) {
        return course;
      }
      return {
        ...course,
        modules: course.modules.map((module) =>
          module.id === moduleId ? { ...module, quiz: [...module.quiz, question] } : module,
        ),
      };
    });

    set({ courses: updatedCourses });
  },
}));

let hasHydrated = false;

const persistState = async (state: PersistedState) => {
  if (!hasHydrated) {
    return;
  }
  try {
    await AsyncStorage.setItem(PERSIST_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Unable to persist state', error);
  }
};

const hydrateStore = async () => {
  try {
    const raw = await AsyncStorage.getItem(PERSIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      useAppStore.setState((state) => ({
        ...state,
        ...parsed,
      }));
    }
  } catch (error) {
    console.warn('Unable to hydrate state', error);
  } finally {
    hasHydrated = true;
    const currentState = selectPersisted(useAppStore.getState());
    void AsyncStorage.setItem(PERSIST_KEY, JSON.stringify(currentState)).catch((error) =>
      console.warn('Unable to prime persisted state', error),
    );
  }
};

void hydrateStore();

useAppStore.subscribe((state) => {
  void persistState(selectPersisted(state));
});

export const useCurrentUser = () => useAppStore((state) => state.currentUser);
export const useCourses = () => useAppStore((state) => state.courses);
export const useProgressMap = () => useAppStore((state) => state.progressMap);
export const useAuthActions = () => ({
  login: useAppStore((state) => state.login),
  register: useAppStore((state) => state.register),
  logout: useAppStore((state) => state.logout),
  updateProfile: useAppStore((state) => state.updateProfile),
});
export const useCourseActions = () => ({
  enrollInCourse: useAppStore((state) => state.enrollInCourse),
  createCourse: useAppStore((state) => state.createCourse),
  updateCourse: useAppStore((state) => state.updateCourse),
  toggleCoursePublish: useAppStore((state) => state.toggleCoursePublish),
  recordLessonCompletion: useAppStore((state) => state.recordLessonCompletion),
  recordQuizScore: useAppStore((state) => state.recordQuizScore),
  getUserProgress: useAppStore((state) => state.getUserProgress),
  addQuizQuestion: useAppStore((state) => state.addQuizQuestion),
});
