import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, ProgressBar, Text, useTheme } from 'react-native-paper';

import { useCourses, useCurrentUser, useProgressMap } from '@/store/useAppStore';
import { Course } from '@/types';
import NavShell, { studentNavItems } from '@/components/NavShell';

interface ProgressSummary {
  id: string;
  course: Course;
  completion: number;
  status: string;
  latestScore?: number;
}

const ProgressScreen = () => {
  const theme = useTheme();
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const progressMap = useProgressMap();

  const progressList = useMemo<ProgressSummary[]>(() => {
    if (!currentUser) {
      return [];
    }
    const entries = progressMap[currentUser.id] ?? [];
    return entries
      .map<ProgressSummary | null>((entry) => {
        const course = courses.find((item) => item.id === entry.courseId);
        if (!course) {
          return null;
        }
        const totalLessons = course.modules.reduce(
          (count, module) => count + module.lessons.length,
          0,
        );
        const completedLessons = Object.values(entry.completedLessons).filter(Boolean).length;
        const completion = totalLessons
          ? Math.min(1, completedLessons / totalLessons)
          : Object.keys(entry.quizScores).length > 0
          ? 1
          : 0;
        const latestScore =
          Object.values(entry.quizScores).sort((a, b) => b - a)[0] ?? undefined;
        return {
          id: entry.courseId,
          course,
          completion,
          status: entry.status,
          latestScore,
        };
      })
      .filter((item): item is ProgressSummary => item !== null);
  }, [courses, currentUser, progressMap]);

  if (!currentUser) {
    return null;
  }

  return (
    <NavShell
      title="Progress"
      activeKey="StudentProgress"
      navItems={studentNavItems}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.heading}>
        Learning Progress
      </Text>
      <Text variant="bodyMedium" style={styles.description}>
        Track course completion, quiz performance, and stay motivated.
      </Text>

      {progressList.length === 0 ? (
        <Text variant="bodyMedium" style={styles.emptyState}>
          No progress yet. Enroll in a course to begin learning.
        </Text>
      ) : (
        progressList.map((item) => (
          <Card key={item.id} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Title
              title={item.course.title}
              subtitle={`${item.course.category} • ${item.course.level}`}
            />
            <Card.Content>
              <View style={styles.row}>
                <Text variant="bodyMedium">Completion</Text>
                <Text variant="bodyMedium">{Math.round(item.completion * 100)}%</Text>
              </View>
              <ProgressBar progress={item.completion} style={styles.progressBar} />
              {item.latestScore !== undefined && (
                <Text variant="bodySmall" style={styles.quizScore}>
                  Latest quiz score: {item.latestScore}%
                </Text>
              )}
            </Card.Content>
          </Card>
        ))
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
    color: '#0f172a',
  },
  description: {
    marginBottom: 8,
  },
  emptyState: {
    textAlign: 'center',
    marginTop: 40,
  },
  card: {
    marginBottom: 12,
    borderRadius: 16,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressBar: {
    marginBottom: 8,
  },
  quizScore: {
    fontStyle: 'italic',
  },
});

export default ProgressScreen;
