import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AuthScreen from '@/screens/auth/AuthScreen';
import CourseCatalogScreen from '@/screens/courses/CourseCatalogScreen';
import CourseDetailScreen from '@/screens/courses/CourseDetailScreen';
import CourseManagementScreen from '@/screens/courses/CourseManagementScreen';
import DashboardScreen from '@/screens/dashboard/DashboardScreen';
import PerformanceScreen from '@/screens/dashboard/PerformanceScreen';
import ProgressScreen from '@/screens/progress/ProgressScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import { useCurrentUser } from '@/store/useAppStore';
import { Role } from '@/types';

type AppStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type CoursesStackParamList = {
  Catalog: undefined;
  CourseDetail: { courseId: string };
};

type StudentStackParamList = {
  StudentDashboard: undefined;
  StudentCourses: undefined;
  StudentProgress: undefined;
  StudentProfile: undefined;
};

const Stack = createNativeStackNavigator<AppStackParamList>();
const CoursesStack = createNativeStackNavigator<CoursesStackParamList>();
const StudentStack = createNativeStackNavigator<StudentStackParamList>();
type InstructorStackParamList = {
  InstructorDashboard: undefined;
  InstructorCourses: undefined;
  InstructorPerformance: undefined;
  InstructorManage: undefined;
  InstructorProfile: undefined;
};

const InstructorStack = createNativeStackNavigator<InstructorStackParamList>();

export type { StudentStackParamList };

const CoursesNavigator = () => (
  <CoursesStack.Navigator
    screenOptions={{
      headerShadowVisible: false,
      headerStyle: { backgroundColor: '#f1f5f9' },
      headerTitleStyle: { fontWeight: '600', color: '#0f172a' },
      headerTintColor: '#0f172a',
    }}
  >
    <CoursesStack.Screen
      name="Catalog"
      component={CourseCatalogScreen}
      options={{ headerShown: false }}
    />
    <CoursesStack.Screen
      name="CourseDetail"
      component={CourseDetailScreen}
      options={{ title: 'Course Details' }}
    />
  </CoursesStack.Navigator>
);

const StudentNavigator = () => (
  <StudentStack.Navigator screenOptions={{ headerShown: false }}>
    <StudentStack.Screen name="StudentDashboard" component={DashboardScreen} />
    <StudentStack.Screen name="StudentCourses" component={CoursesNavigator} />
    <StudentStack.Screen name="StudentProgress" component={ProgressScreen} />
    <StudentStack.Screen name="StudentProfile" component={ProfileScreen} />
  </StudentStack.Navigator>
);

const InstructorNavigator = () => (
  <InstructorStack.Navigator screenOptions={{ headerShown: false }}>
    <InstructorStack.Screen name="InstructorDashboard" component={DashboardScreen} />
    <InstructorStack.Screen name="InstructorCourses" component={CoursesNavigator} />
    <InstructorStack.Screen name="InstructorPerformance" component={PerformanceScreen} />
    <InstructorStack.Screen name="InstructorManage" component={CourseManagementScreen} />
    <InstructorStack.Screen name="InstructorProfile" component={ProfileScreen} />
  </InstructorStack.Navigator>
);

const MainNavigator = ({ role }: { role: Role }) => {
  if (role === 'student') {
    return <StudentNavigator />;
  }
  return <InstructorNavigator />;
};

const AuthStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const currentUser = useCurrentUser();

  return <>{currentUser ? <MainNavigator role={currentUser.role} /> : <AuthStack />}</>;
};

export default AppNavigator;
