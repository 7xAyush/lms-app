import React, { useMemo, useState } from 'react';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  Button,
  Card,
  Checkbox,
  Dialog,
  List,
  Portal,
  RadioButton,
  Text,
  useTheme,
} from 'react-native-paper';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CoursesStackParamList } from '@/navigation/AppNavigator';
import { useCourseActions, useCourses, useCurrentUser, useProgressMap } from '@/store/useAppStore';
import { Module, QuizQuestion } from '@/types';
import NavShell, { instructorNavItems, studentNavItems } from '@/components/NavShell';

type Route = RouteProp<CoursesStackParamList, 'CourseDetail'>;

const CourseDetailScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { courseId } = route.params;
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const progressMap = useProgressMap();
  const {
    enrollInCourse,
    recordLessonCompletion,
    recordQuizScore,
    toggleCoursePublish,
  } = useCourseActions();
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<Module | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const course = courses.find((item) => item.id === courseId);

  const userProgress = useMemo(() => {
    if (!currentUser) return undefined;
    const entries = progressMap[currentUser.id] ?? [];
    return entries.find((entry) => entry.courseId === courseId);
  }, [currentUser, courseId, progressMap]);

  if (!course || !currentUser) {
    return (
      <View style={styles.emptyState}>
        <Text>Course not found.</Text>
        <Button onPress={() => navigation.goBack()}>Back</Button>
      </View>
    );
  }

  const isEnrolled = course.learners.includes(currentUser.id);
  const canManage = currentUser.role !== 'student' && course.instructorId === currentUser.id;
  const canPublish = currentUser.role === 'admin' || canManage;

  const totalLessons = course.modules.reduce((count, module) => count + module.lessons.length, 0);
  const completedLessons = userProgress
    ? Object.values(userProgress.completedLessons).filter(Boolean).length
    : 0;
  const completionRate = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const handleCheckboxToggle = (lessonId: string, value: boolean) => {
    recordLessonCompletion(courseId, lessonId, value);
  };

  const handleQuizSubmit = (module: Module) => {
    const questions = module.quiz;
    if (questions.length === 0) {
      setActiveQuiz(null);
      return;
    }

    const correct = questions.filter(
      (question) => quizAnswers[question.id] === question.answerIndex,
    ).length;
    const score = Math.round((correct / questions.length) * 100);
    recordQuizScore(courseId, module.id, score);
    setActiveQuiz(null);
    setQuizAnswers({});
  };

  const renderQuizDialog = () => {
    if (!activeQuiz) {
      return null;
    }
    const { quiz, title } = activeQuiz;
    return (
      <Portal>
        <Dialog visible onDismiss={() => setActiveQuiz(null)} style={styles.dialog}>
          <Dialog.Title>{title} Quiz</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView>
              {quiz.map((question) => (
                <View key={question.id} style={styles.quizBlock}>
                  <Text variant="titleSmall" style={styles.quizQuestion}>
                    {question.question}
                  </Text>
                  <RadioButton.Group
                    onValueChange={(value) =>
                      setQuizAnswers((prev) => ({ ...prev, [question.id]: Number(value) }))
                    }
                    value={
                      quizAnswers[question.id] !== undefined
                        ? String(quizAnswers[question.id])
                        : ''
                    }
                  >
                    {question.options.map((option, index) => (
                      <RadioButton.Item
                        key={option}
                        value={String(index)}
                        label={option}
                        position="leading"
                      />
                    ))}
                  </RadioButton.Group>
                </View>
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setActiveQuiz(null)}>Cancel</Button>
            <Button
              mode="contained"
              onPress={() => handleQuizSubmit(activeQuiz)}
              disabled={activeQuiz.quiz.some(
                (question) => quizAnswers[question.id] === undefined,
              )}
            >
              Submit Quiz
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    );
  };

  const isStudent = currentUser.role === 'student';
  const navItems = isStudent ? studentNavItems : instructorNavItems;
  const activeKey = isStudent ? 'StudentCourses' : 'InstructorCourses';

  return (
    <NavShell
      title={course.title}
      subtitle={`${course.category} • ${course.level}`}
      activeKey={activeKey}
      contentContainerStyle={styles.detailContent}
      navItems={navItems}
    >
      {renderQuizDialog()}
      <Card style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Title
          title="Course Overview"
          subtitle={`${course.durationHours} hrs • ${course.learners.length} learners`}
        />
        <Card.Content>
          <Text variant="bodyMedium">{course.description}</Text>
          <View style={styles.statusRow}>
            <Text variant="bodyMedium">Status: {course.published ? 'Published' : 'Draft'}</Text>
            <Text variant="bodyMedium">Instructor: {course.instructorId}</Text>
            <Text variant="bodyMedium">Learners: {course.learners.length}</Text>
          </View>
          {userProgress && (
            <Text variant="bodyMedium" style={styles.progressText}>
              Progress: {completionRate}% complete
            </Text>
          )}
        </Card.Content>
        <Card.Actions>
          {!isEnrolled && currentUser.role === 'student' && (
            <Button mode="contained" onPress={() => enrollInCourse(course.id)}>
              Enroll now
            </Button>
          )}
          {canPublish && (
            <Button
              mode="outlined"
              onPress={() => toggleCoursePublish(course.id, !course.published)}
            >
              {course.published ? 'Unpublish' : 'Publish'}
            </Button>
          )}
        </Card.Actions>
      </Card>

      <List.Section style={{ backgroundColor: theme.colors.background }}>
        <List.Subheader>Modules</List.Subheader>
        {course.modules.map((module) => (
          <List.Accordion
            key={module.id}
            title={module.title}
            description={`${module.lessons.length} lessons • ${module.quiz.length} quiz questions`}
            expanded={expandedModule === module.id}
            onPress={() => setExpandedModule(expandedModule === module.id ? null : module.id)}
          >
            <Card style={[styles.moduleCard, { backgroundColor: theme.colors.surface }]}>
              <Card.Content>
                {module.lessons.map((lesson) => (
                  <Checkbox.Item
                    key={lesson.id}
                    label={lesson.title}
                    status={
                      userProgress?.completedLessons[lesson.id] ? 'checked' : 'unchecked'
                    }
                    onPress={() =>
                      handleCheckboxToggle(
                        lesson.id,
                        !userProgress?.completedLessons[lesson.id],
                      )
                    }
                    disabled={currentUser.role !== 'student'}
                  />
                ))}
                <Button
                  mode="contained-tonal"
                  style={styles.quizButton}
                  onPress={() => setActiveQuiz(module)}
                >
                  Take Quiz
                </Button>
                {userProgress?.quizScores[module.id] !== undefined && (
                  <Text style={styles.quizScore}>
                    Last quiz score: {userProgress.quizScores[module.id]}%
                  </Text>
                )}
              </Card.Content>
            </Card>
          </List.Accordion>
        ))}
      </List.Section>
    </NavShell>
  );
};

const styles = StyleSheet.create({
  detailContent: {
    gap: 16,
  },
  headerCard: {
    marginBottom: 12,
    borderRadius: 20,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  progressText: {
    marginTop: 12,
    fontWeight: '600',
  },
  moduleCard: {
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 16,
    elevation: 1,
  },
  quizButton: {
    marginTop: 12,
  },
  quizScore: {
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  dialog: {
    maxHeight: '80%',
  },
  quizBlock: {
    marginBottom: 16,
  },
  quizQuestion: {
    marginBottom: 8,
  },
});

export default CourseDetailScreen;
