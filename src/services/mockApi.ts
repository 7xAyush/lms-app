import { CourseDraft } from '@/types';

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockApi = {
  authenticate: async (email: string, _password: string) => {
    await delay();
    return { email };
  },
  register: async (payload: { email: string; password: string }) => {
    await delay();
    return payload;
  },
  saveCourseDraft: async (draft: CourseDraft) => {
    await delay();
    return draft;
  },
};
