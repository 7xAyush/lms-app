import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, DataTable, Text, useTheme } from 'react-native-paper';

import NavShell, { instructorNavItems } from '@/components/NavShell';
import { useCourses, useCurrentUser, useProgressMap } from '@/store/useAppStore';

const PerformanceScreen = () => {
  const theme = useTheme();
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const progressMap = useProgressMap();

  const dataset = useMemo(() => {
    if (!currentUser) {
      return [];
    }
    const visibleCourses =
      currentUser.role === 'admin'
        ? courses
        : courses.filter((course) => course.instructorId === currentUser.id);

    return visibleCourses.map((course) => {
      const learners = course.learners;
      if (learners.length === 0) {
        return {
          id: course.id,
          title: course.title,
          published: course.published,
          learners: 0,
          averageCompletion: 0,
          averageScore: 0,
        };
      }
      const learnerProgress = learners.map((learnerId) => {
        const entries = progressMap[learnerId] ?? [];
        return entries.find((entry) => entry.courseId === course.id);
      });
      const completionPercentages = learnerProgress.map((entry) => {
        if (!entry) return 0;
        const totalLessons = course.modules.reduce(
          (count, module) => count + module.lessons.length,
          0,
        );
        if (totalLessons === 0) return 0;
        const completed = Object.values(entry.completedLessons).filter(Boolean).length;
        return Math.round((completed / totalLessons) * 100);
      });
      const quizScores = learnerProgress.flatMap((entry) =>
        entry ? Object.values(entry.quizScores) : [],
      );
      const averageCompletion =
        completionPercentages.reduce((sum, value) => sum + value, 0) / completionPercentages.length;
      const averageScore =
        quizScores.length > 0
          ? quizScores.reduce((sum, value) => sum + value, 0) / quizScores.length
          : 0;

      return {
        id: course.id,
        title: course.title,
        published: course.published,
        learners: learners.length,
        averageCompletion: Math.round(averageCompletion),
        averageScore: Math.round(averageScore),
      };
    });
  }, [courses, currentUser, progressMap]);

  if (!currentUser) {
    return null;
  }

  if (currentUser.role === 'student') {
    return null;
  }

  return (
    <NavShell
      title={currentUser.role === 'admin' ? 'Platform Insights' : 'Learner Performance'}
      activeKey="InstructorPerformance"
      navItems={instructorNavItems}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.heading}>
        {currentUser.role === 'admin' ? 'Platform Insights' : 'Learner Performance'}
      </Text>
      <Text variant="bodyMedium" style={styles.description}>
        Track enrollment, completion, and quiz performance across your courses.
      </Text>

      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}> 
        <DataTable style={styles.table}>
          <DataTable.Header>
            <DataTable.Title style={styles.titleColumn}>Course</DataTable.Title>
            <DataTable.Title numeric>Enrollment</DataTable.Title>
            <DataTable.Title numeric>Completion %</DataTable.Title>
            <DataTable.Title numeric>Avg Quiz</DataTable.Title>
          </DataTable.Header>

          {dataset.map((row) => (
            <DataTable.Row key={row.id}>
              <DataTable.Cell style={styles.titleColumn}>
                <View>
                  <Text variant="bodyLarge">{row.title}</Text>
                  <Text variant="bodySmall" style={styles.statusText}>
                    {row.published ? 'Published' : 'Draft'}
                  </Text>
                </View>
              </DataTable.Cell>
              <DataTable.Cell numeric>{row.learners}</DataTable.Cell>
              <DataTable.Cell numeric>{row.averageCompletion}%</DataTable.Cell>
              <DataTable.Cell numeric>{row.averageScore}%</DataTable.Cell>
            </DataTable.Row>
          ))}
        </DataTable>
      </Card>
      {dataset.length === 0 && (
        <Text variant="bodyMedium" style={styles.emptyState}>
          No courses to display yet. Create a course to start tracking performance.
        </Text>
      )}
    </NavShell>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
  heading: {
    textAlign: 'left',
    color: '#ffffff',
  },
  description: {
    marginBottom: 12,
    color: '#e2e8f0',
  },
  table: {
    backgroundColor: 'transparent',
  },
  card: {
    borderRadius: 16,
    elevation: 2,
    backgroundColor: '#111827',
  },
  titleColumn: {
    flex: 2,
  },
  statusText: {
    opacity: 0.6,
    color: '#cbd5f5',
  },
  emptyState: {
    textAlign: 'center',
    marginTop: 24,
    color: '#cbd5f5',
  },
});

export default PerformanceScreen;
