# Dynamix Network LMS (React Native + Expo Web)

This project delivers a web-ready Dynamix Network LMS experience built with React Native, Expo, and TypeScript. It demonstrates key platform capabilities for students, instructors, and admins, including authentication, dashboards, course management, progress tracking, and profile updates—all using industry-aligned patterns.

## Tech Stack

- **React Native + Expo** with web target
- **TypeScript** for static typing
- **React Navigation** for stack/tab flows
- **React Native Paper** for Material Design UI
- **Zustand** for global state with AsyncStorage persistence
- **Jest-ready architecture** (tests not included) and mocked API layer for future backend integration

## Getting Started

```bash
cd lms-app
npm install
npm run web        # start the Expo web dev server
```

Available scripts (`package.json`):

- `npm run web` – Expo web bundler
- `npm run ios` / `npm run android` – platform builds (when supported)

## Application Structure

```
src/
  components/           # Shared UI components (add as the app grows)
  context/              # React contexts (unused yet; placeholder for expansion)
  data/                 # Seed data and constants
  navigation/           # Stack & tab navigators
  screens/              # Feature-specific UI (auth, dashboard, courses, progress, profile)
  services/             # Mock API & future integration points
  store/                # Global state powered by Zustand
  theme/                # Light/dark theme tokens for React Native Paper
  types/                # Domain models and shared TypeScript types
  utils/                # Generic helpers (e.g., ID generation)
```

### Core UX Flows

- **Authentication** – Email-based login/registration with role selection; mock API simulates network.
- **Dashboard** – Role-aware insights (student learning stats, instructor/admin course overviews).
- **Course Catalog & Detail** – Search/filter by enrollment status, launch quizzes, mark lessons as complete.
- **Course Management** – Instructors/Admins create drafts, manage modules, and toggle publish status.
- **Progress Tracking** – Visualize completion percentages and quiz scores.
- **Profile Management** – Update profile metadata and log out.

State is persisted locally so learners/instructors can resume where they left off even after a reload.

## Mock Backend Layer

The `src/services/mockApi.ts` module demonstrates asynchronous patterns and can be replaced with real network calls. Key contract points:

- `authenticate(email)` – mimic login flow before updating local store.
- `register(payload)` – placeholder for user creation.
- `saveCourseDraft(draft)` – emulate saving to a backend before committing to the state store.

### Replacing the Mock Service with a Real Backend

1. **Choose an API style** – REST (Express/Fastify, NestJS, Django, etc.) or GraphQL (Apollo, Hasura).
2. **Define endpoints** covering:
   - Auth (`POST /auth/login`, `POST /auth/register`)
   - Course catalog (`GET /courses`, `POST /courses`, `PATCH /courses/:id`, `PATCH /courses/:id/publish`)
   - Enrollment & progress (`POST /courses/:id/enroll`, `POST /progress`, `POST /quizzes/:id/submit`)
   - Profile management (`GET/PUT /users/:id`)
3. **Implement persistence** – start with a PostgreSQL or MongoDB instance, using Prisma/Mongoose/TypeORM for data access.
4. **Swap the mock API** – replace the mock functions with `fetch`/`axios` calls, handling async errors and optimistic updates.
5. **Secure the API** – add JWT-based auth, role-based access control, input validation, and request logging.
6. **Add tests & CI** – adopt Jest or Vitest for unit testing and configure automated pipelines (GitHub Actions) to run lint/test/build steps.

> Tip: When integrating a backend, keep the Zustand store as the single source of truth. Dispatch store updates from service responses to maintain predictable state.

## Next Steps

- Add automated tests using `@testing-library/react-native` (mocking Zustand store).
- Expand analytics with charts (Victory Native/Recharts for web).
- Integrate real-time updates via WebSockets or Supabase to monitor learner activity live.
- Harden form validation (e.g., `zod` or `yup`) and add field-level feedback.

---

This scaffold supports rapid experimentation today and a straightforward path to a production-grade LMS tomorrow. Contributions and iterational improvements are welcome!
