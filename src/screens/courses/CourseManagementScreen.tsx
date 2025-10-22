import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, HelperText, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';

import NavShell, { instructorNavItems } from '@/components/NavShell';
import { useCourseActions, useCourses, useCurrentUser } from '@/store/useAppStore';
import { CourseDraft, CourseLevel, Module, QuizQuestion } from '@/types';
import { createId } from '@/utils/id';
import { mockApi } from '@/services/mockApi';

type QuestionDraft = {
  question: string;
  options: string[];
  correctIndex: number;
};

const blankModule = (): Module => ({
  id: createId('module'),
  title: '',
  description: '',
  lessons: [],
  quiz: [],
});

const defaultDraft: CourseDraft = {
  title: '',
  description: '',
  category: '',
  level: 'beginner',
  durationHours: 4,
  modules: [blankModule()],
  published: false,
};

const CourseManagementScreen = () => {
  const theme = useTheme();
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const { createCourse, toggleCoursePublish, addQuizQuestion } = useCourseActions();
  const [draft, setDraft] = useState<CourseDraft>(defaultDraft);
  const [status, setStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [moduleQuestionDrafts, setModuleQuestionDrafts] = useState<Record<string, QuestionDraft>>({});
  const [existingQuestionDrafts, setExistingQuestionDrafts] = useState<Record<string, QuestionDraft>>({});

  if (!currentUser || currentUser.role === 'student') {
    return (
      <View style={styles.centered}>
        <Text variant="bodyMedium">Only instructors and admins can manage courses.</Text>
      </View>
    );
  }

  const authoredCourses = useMemo(
    () =>
      courses.filter((course) =>
        currentUser.role === 'admin' ? true : course.instructorId === currentUser.id,
      ),
    [courses, currentUser.id, currentUser.role],
  );

  const handleDraftChange = <K extends keyof CourseDraft>(key: K, value: CourseDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleModuleChange = (moduleId: string, field: keyof Module, value: any) => {
    setDraft((prev) => ({
      ...prev,
      modules: prev.modules.map((module) =>
        module.id === moduleId ? { ...module, [field]: value } : module,
      ),
    }));
  };

  const handleAddLesson = (moduleId: string) => {
    setDraft((prev) => ({
      ...prev,
      modules: prev.modules.map((module) =>
        module.id === moduleId
          ? {
              ...module,
              lessons: [
                ...module.lessons,
                {
                  id: createId('lesson'),
                  title: `Lesson ${module.lessons.length + 1}`,
                  content: 'Add lesson content here.',
                },
              ],
            }
          : module,
      ),
    }));
  };

  const handleAddModule = () => {
    setDraft((prev) => ({
      ...prev,
      modules: [...prev.modules, blankModule()],
    }));
  };

  const getDefaultQuestionDraft = (): QuestionDraft => ({
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
  });

  const handleDraftQuestionChange = (moduleId: string, updater: (draft: QuestionDraft) => QuestionDraft) => {
    setModuleQuestionDrafts((prev) => {
      const current = prev[moduleId] ?? getDefaultQuestionDraft();
      return {
        ...prev,
        [moduleId]: updater(current),
      };
    });
  };

  const handleAddQuizToDraft = (moduleId: string) => {
    const questionDraft = moduleQuestionDrafts[moduleId];
    if (!questionDraft || !questionDraft.question.trim() || questionDraft.options.some((option) => !option.trim())) {
      setStatus({ type: 'error', message: 'Complete the quiz question and all options before adding.' });
      return;
    }

    setDraft((prev) => ({
      ...prev,
      modules: prev.modules.map((module) =>
        module.id === moduleId
          ? {
              ...module,
              quiz: [
                ...module.quiz,
                {
                  id: createId('quiz'),
                  question: questionDraft.question.trim(),
                  options: questionDraft.options.map((option) => option.trim()),
                  answerIndex: questionDraft.correctIndex,
                },
              ],
            }
          : module,
      ),
    }));

    setModuleQuestionDrafts((prev) => ({ ...prev, [moduleId]: getDefaultQuestionDraft() }));
    setStatus({ type: 'success', message: 'Quiz question added to draft module.' });
  };

  const handleExistingQuestionChange = (moduleId: string, updater: (draft: QuestionDraft) => QuestionDraft) => {
    setExistingQuestionDrafts((prev) => {
      const current = prev[moduleId] ?? getDefaultQuestionDraft();
      return {
        ...prev,
        [moduleId]: updater(current),
      };
    });
  };

  const handleAddQuizToExisting = (courseId: string, moduleId: string) => {
    const questionDraft = existingQuestionDrafts[moduleId];
    if (!questionDraft || !questionDraft.question.trim() || questionDraft.options.some((option) => !option.trim())) {
      setStatus({ type: 'error', message: 'Complete the quiz question and all options before saving.' });
      return;
    }

    const question: QuizQuestion = {
      id: createId('quiz'),
      question: questionDraft.question.trim(),
      options: questionDraft.options.map((option) => option.trim()),
      answerIndex: questionDraft.correctIndex,
    };

    addQuizQuestion(courseId, moduleId, question);
    setExistingQuestionDrafts((prev) => ({ ...prev, [moduleId]: getDefaultQuestionDraft() }));
    setStatus({ type: 'success', message: 'Quiz question published to module.' });
  };

  const handleCreateCourse = async () => {
    try {
      if (!draft.title.trim() || !draft.description.trim() || !draft.category.trim()) {
        setStatus({ type: 'error', message: 'Please complete the required fields.' });
        return;
      }
      if (draft.modules.some((module) => !module.title.trim())) {
        setStatus({ type: 'error', message: 'Please name each module before publishing.' });
        return;
      }
      await mockApi.saveCourseDraft(draft);

      createCourse({
        ...draft,
        modules: draft.modules.map((module) => ({
          ...module,
          lessons:
            module.lessons.length > 0
              ? module.lessons
              : [
                  {
                    id: createId('lesson'),
                    title: 'Lesson 1',
                    content: 'Add content here.',
                  },
                ],
          quiz:
            module.quiz.length > 0
              ? module.quiz
              : [
                  {
                    id: createId('quiz'),
                    question: 'Sample question',
                    options: ['A', 'B', 'C', 'D'],
                    answerIndex: 0,
                  },
                ],
        })),
      });
      setStatus({ type: 'success', message: 'Course created successfully.' });
      setDraft({ ...defaultDraft, modules: [blankModule()] });
    } catch (error) {
      setStatus({ type: 'error', message: (error as Error).message });
    }
  };

  return (
    <NavShell
      title="Course Management"
      activeKey="InstructorManage"
      navItems={instructorNavItems}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.title}>
        Course Builder
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        Draft, publish, and monitor courses for your learners.
      </Text>
      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Card.Title title="Create a new course" />
        <Card.Content>
          <TextInput
            label="Course title"
            value={draft.title}
            onChangeText={(text) => handleDraftChange('title', text)}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Description"
            value={draft.description}
            onChangeText={(text) => handleDraftChange('description', text)}
            mode="outlined"
            multiline
            numberOfLines={3}
            style={styles.input}
          />
          <TextInput
            label="Category"
            value={draft.category}
            onChangeText={(text) => handleDraftChange('category', text)}
            mode="outlined"
            style={styles.input}
          />
          <SegmentedButtons
            value={draft.level}
            onValueChange={(value) => handleDraftChange('level', value as CourseLevel)}
            buttons={[
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
            ]}
            style={styles.segmented}
          />
          <TextInput
            label="Estimated hours"
            value={String(draft.durationHours)}
            onChangeText={(text) =>
              handleDraftChange('durationHours', Number(text) || draft.durationHours)
            }
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
          />

          {draft.modules.map((module) => {
            const questionDraft = moduleQuestionDrafts[module.id] ?? getDefaultQuestionDraft();
            return (
              <Card key={module.id} style={[styles.moduleCard, { backgroundColor: theme.colors.surfaceVariant }]}>
                <Card.Title title="Module" subtitle="Organize lessons and quizzes" />
                <Card.Content>
                  <TextInput
                    label="Module title"
                    value={module.title}
                    onChangeText={(text) => handleModuleChange(module.id, 'title', text)}
                    mode="outlined"
                    style={styles.input}
                  />
                  <TextInput
                    label="Module description"
                    value={module.description}
                    onChangeText={(text) => handleModuleChange(module.id, 'description', text)}
                    mode="outlined"
                    multiline
                    style={styles.input}
                  />
                  <Button
                    mode="outlined"
                    onPress={() => handleAddLesson(module.id)}
                    style={styles.lessonButton}
                  >
                    Add lesson placeholder
                  </Button>
                  <Text variant="bodySmall" style={styles.lessonHint}>
                    Lessons: {module.lessons.length} • Quiz questions: {module.quiz.length}
                  </Text>

                  <View style={styles.quizEditor}>
                    <Text variant="titleSmall" style={styles.quizEditorTitle}>
                      Create quiz question
                    </Text>
                    <TextInput
                      label="Question"
                      value={questionDraft.question}
                      onChangeText={(text) =>
                        handleDraftQuestionChange(module.id, (draft) => ({ ...draft, question: text }))
                      }
                      mode="outlined"
                      style={styles.input}
                    />
                    {questionDraft.options.map((option, index) => (
                      <TextInput
                        key={index}
                        label={`Option ${index + 1}`}
                        value={option}
                        onChangeText={(text) =>
                          handleDraftQuestionChange(module.id, (draft) => {
                            const options = [...draft.options];
                            options[index] = text;
                            return { ...draft, options };
                          })
                        }
                        mode="outlined"
                        style={styles.input}
                      />
                    ))}
                    <SegmentedButtons
                      style={styles.correctAnswerSegmented}
                      value={String(questionDraft.correctIndex)}
                      onValueChange={(value) =>
                        handleDraftQuestionChange(module.id, (draft) => ({
                          ...draft,
                          correctIndex: Number(value),
                        }))
                      }
                      buttons={questionDraft.options.map((_, index) => ({
                        value: String(index),
                        label: `Answer ${index + 1}`,
                      }))}
                    />
                    <Button mode="contained" onPress={() => handleAddQuizToDraft(module.id)}>
                      Add quiz question
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            );
          })}
          <Button mode="text" onPress={handleAddModule}>
            Add another module
          </Button>
          <Button mode="contained" onPress={handleCreateCourse} style={styles.createButton}>
            Save course draft
          </Button>
          {status && (
            <HelperText type={status.type === 'success' ? 'info' : 'error'} visible>
              {status.message}
            </HelperText>
          )}
        </Card.Content>
      </Card>

      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Card.Title title="Existing courses" />
        <Card.Content>
          {authoredCourses.length === 0 ? (
            <Text variant="bodyMedium">No courses yet. Create your first course above.</Text>
          ) : (
            authoredCourses.map((course) => (
              <View key={course.id} style={styles.existingCourseBlock}>
                <View style={styles.courseHeaderRow}>
                  <View style={styles.courseInfo}>
                    <Text variant="titleMedium">{course.title}</Text>
                    <Text variant="bodySmall">
                      {course.learners.length} learners • {course.modules.length} modules
                    </Text>
                    <Chip
                      style={styles.statusChip}
                      icon={course.published ? 'check-decagram' : 'file-document-edit'}
                    >
                      {course.published ? 'Published' : 'Draft'}
                    </Chip>
                  </View>
                  <Button
                    mode="contained-tonal"
                    onPress={() => toggleCoursePublish(course.id, !course.published)}
                  >
                    {course.published ? 'Unpublish' : 'Publish'}
                  </Button>
                </View>

                <View style={styles.moduleList}>
                  {course.modules.map((module) => {
                    const questionDraft = existingQuestionDrafts[module.id] ?? getDefaultQuestionDraft();
                    return (
                      <View key={module.id} style={styles.existingModuleCard}>
                        <Text variant="titleSmall" style={styles.moduleTitle}>
                          {module.title}
                        </Text>
                        <Text variant="bodySmall" style={styles.moduleSubheader}>
                          Quiz questions: {module.quiz.length}
                        </Text>
                        <TextInput
                          label="Question"
                          value={questionDraft.question}
                          onChangeText={(text) =>
                            handleExistingQuestionChange(module.id, (draft) => ({
                              ...draft,
                              question: text,
                            }))
                          }
                          mode="outlined"
                          style={styles.input}
                        />
                        {questionDraft.options.map((option, index) => (
                          <TextInput
                            key={index}
                            label={`Option ${index + 1}`}
                            value={option}
                            onChangeText={(text) =>
                              handleExistingQuestionChange(module.id, (draft) => {
                                const options = [...draft.options];
                                options[index] = text;
                                return { ...draft, options };
                              })
                            }
                            mode="outlined"
                            style={styles.input}
                          />
                        ))}
                        <SegmentedButtons
                          style={styles.correctAnswerSegmented}
                          value={String(questionDraft.correctIndex)}
                          onValueChange={(value) =>
                            handleExistingQuestionChange(module.id, (draft) => ({
                              ...draft,
                              correctIndex: Number(value),
                            }))
                          }
                          buttons={questionDraft.options.map((_, index) => ({
                            value: String(index),
                            label: `Answer ${index + 1}`,
                          }))}
                        />
                        <Button
                          mode="contained"
                          onPress={() => handleAddQuizToExisting(course.id, module.id)}
                        >
                          Publish quiz question
                        </Button>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </Card.Content>
      </Card>
    </NavShell>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
  title: {
    textAlign: 'left',
  },
  subtitle: {
    marginBottom: 8,
  },
  card: {
    marginBottom: 16,
    borderRadius: 20,
    elevation: 2,
  },
  input: {
    marginBottom: 12,
  },
  segmented: {
    marginBottom: 12,
  },
  moduleCard: {
    marginBottom: 12,
    borderRadius: 16,
    elevation: 0,
  },
  quizEditor: {
    marginTop: 16,
    gap: 12,
  },
  quizEditorTitle: {
    fontWeight: '600',
  },
  correctAnswerSegmented: {
    alignSelf: 'flex-start',
  },
  lessonButton: {
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  lessonHint: {
    opacity: 0.6,
  },
  createButton: {
    marginTop: 12,
  },
  statusChip: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  courseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
  },
  existingCourseBlock: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
    paddingVertical: 16,
    gap: 16,
  },
  courseHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  moduleList: {
    gap: 16,
  },
  existingModuleCard: {
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    padding: 16,
    gap: 12,
  },
  moduleTitle: {
    fontWeight: '600',
  },
  moduleSubheader: {
    color: '#475569',
  },
  courseInfo: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});

export default CourseManagementScreen;
