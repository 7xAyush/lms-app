import React, { useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import {
  Avatar,
  Button,
  Card,
  Chip,
  IconButton,
  ProgressBar,
  Searchbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';

import NavShell, { instructorNavItems, studentNavItems } from '@/components/NavShell';
import {
  useAppStore,
  useCourseActions,
  useCourses,
  useCurrentUser,
  useProgressMap,
} from '@/store/useAppStore';

const RING_SIZE = 96;
const RING_STROKE = 10;

const ProgressRing = ({
  value,
  color,
  trackColor = 'rgba(148, 163, 184, 0.25)',
}: {
  value: number;
  color: string;
  trackColor?: string;
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={styles.ringContainer}>
      <Svg width={RING_SIZE} height={RING_SIZE}>
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={RING_STROKE}
          fill="none"
        />
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          stroke={color}
          strokeWidth={RING_STROKE}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View style={styles.ringLabel}>
        <Text style={styles.metricValue}>{clamped}%</Text>
      </View>
    </View>
  );
};

const DashboardScreen = () => {
  const theme = useTheme();
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const progressMap = useProgressMap();
  const { enrollInCourse } = useCourseActions();
  const users = useAppStore((state) => state.users);
  const { width } = useWindowDimensions();
  const isWide = width >= 1080;
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [searchQuery, setSearchQuery] = useState('');

  if (!currentUser) {
    return null;
  }

  const myProgress = progressMap[currentUser.id] ?? [];
  const enrolledCourses = courses.filter((course) => course.learners.includes(currentUser.id));
  const availableCourses = courses.filter((course) => !course.learners.includes(currentUser.id));
  const authoredCourses = courses.filter((course) => course.instructorId === currentUser.id);
  const publishedCourses = authoredCourses.filter((course) => course.published);
  const firstName = currentUser.name.split(' ')[0];

  const renderCourseInstructor = (courseId: string) => {
    const course = courses.find((item) => item.id === courseId);
    if (!course) return 'Instructor';
    const instructor = users.find((user) => user.id === course.instructorId);
    return instructor ? instructor.name : 'Instructor';
  };

  const totals = useMemo(() => {
    const overview = {
      totalLessons: 0,
      completedLessons: 0,
    };

    enrolledCourses.forEach((course) => {
      const total = course.modules.reduce((count, module) => count + module.lessons.length, 0);
      const progress = myProgress.find((entry) => entry.courseId === course.id);
      const completed = progress
        ? Object.values(progress.completedLessons).filter(Boolean).length
        : 0;
      overview.totalLessons += total;
      overview.completedLessons += completed;
    });

    return overview;
  }, [enrolledCourses, myProgress]);

  const overallCompletion = totals.totalLessons
    ? Math.round((totals.completedLessons / totals.totalLessons) * 100)
    : 0;

  const recentActivityCount = myProgress.filter((entry) => {
    if (!entry.lastAccessed) return false;
    const last = new Date(entry.lastAccessed);
    const diff = Date.now() - last.getTime();
    return diff <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  const weeklyActivity = myProgress.length
    ? Math.round((recentActivityCount / myProgress.length) * 100)
    : 0;

  const quizScores = myProgress.flatMap((entry) => Object.values(entry.quizScores));
  const assignmentPerformance = quizScores.length
    ? Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length)
    : 0;
  const activeCoursesCount = myProgress.filter((entry) =>
    Object.values(entry.completedLessons).some((completed) => completed),
  ).length;
  const learningStreak = myProgress.length
    ? Math.round((activeCoursesCount / myProgress.length) * 100)
    : 0;

  const upcomingDeadlines = useMemo(() => {
    if (enrolledCourses.length === 0) {
      return [];
    }
    return enrolledCourses.slice(0, 4).map((course, index) => {
      const due = new Date();
      due.setDate(due.getDate() + (index + 1) * 4);
      return {
        id: `${course.id}-${index}`,
        title: `${course.title}`,
        detail: course.modules[0]?.title ?? 'Upcoming milestone',
        due: due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      };
    });
  }, [enrolledCourses]);

  const recommendedCourses = availableCourses.slice(0, 3);
  const filteredEnrolledCourses = useMemo(() => {
    if (!searchQuery.trim()) {
      return enrolledCourses;
    }
    const term = searchQuery.trim().toLowerCase();
    return enrolledCourses.filter((course) => {
      const instructorName = renderCourseInstructor(course.id).toLowerCase();
      return (
        course.title.toLowerCase().includes(term) ||
        course.category.toLowerCase().includes(term) ||
        instructorName.includes(term)
      );
    });
  }, [enrolledCourses, searchQuery]);

  const filteredRecommendedCourses = useMemo(() => {
    if (!searchQuery.trim()) {
      return recommendedCourses;
    }
    const term = searchQuery.trim().toLowerCase();
    return recommendedCourses.filter((course) =>
      course.title.toLowerCase().includes(term) || course.category.toLowerCase().includes(term),
    );
  }, [recommendedCourses, searchQuery]);
  const courseRoute = currentUser.role === 'student' ? 'StudentCourses' : 'InstructorCourses';

  const openCourseDetail = (courseId: string) => {
    (navigation as any).navigate(courseRoute, {
      screen: 'CourseDetail',
      params: { courseId },
    });
  };

  const instructorStats = useMemo(() => {
    let totalLearners = 0;
    let aggregateCompletion = 0;
    let trackedCourses = 0;
    let quizScoreSum = 0;
    let quizScoreTotal = 0;

    authoredCourses.forEach((course) => {
      const learners = course.learners;
      if (!learners.length) return;
      trackedCourses += 1;
      totalLearners += learners.length;

      let courseCompletion = 0;

      learners.forEach((learnerId) => {
        const entries = progressMap[learnerId] ?? [];
        const courseProgress = entries.find((entry) => entry.courseId === course.id);
        if (!courseProgress) return;

        const totalLessons = course.modules.reduce(
          (count, module) => count + module.lessons.length,
          0,
        );
        if (totalLessons > 0) {
          const completedLessons = Object.values(courseProgress.completedLessons).filter(Boolean)
            .length;
          courseCompletion += completedLessons / totalLessons;
        }

        const quizScores = Object.values(courseProgress.quizScores);
        quizScores.forEach((score) => {
          quizScoreSum += score;
          quizScoreTotal += 100;
        });
      });

      if (learners.length > 0) {
        aggregateCompletion += (courseCompletion / learners.length) * 100;
      }
    });

    const averageCompletion = trackedCourses
      ? Math.round(aggregateCompletion / trackedCourses)
      : 0;
    const assignmentCompletion = quizScoreTotal
      ? Math.round((quizScoreSum / quizScoreTotal) * 100)
      : Math.min(95, averageCompletion + 5);

    return {
      totalLearners,
      averageCompletion,
      assignmentCompletion,
    };
  }, [authoredCourses, progressMap]);

  const recentActivities = useMemo(() => {
    const items: Array<{ id: string; actor: string; detail: string }> = [];

    authoredCourses.forEach((course) => {
      course.learners.forEach((learnerId) => {
        const learner = users.find((user) => user.id === learnerId);
        const entries = progressMap[learnerId] ?? [];
        const progress = entries.find((entry) => entry.courseId === course.id);
        if (!progress) {
          return;
        }

        const completedLessons = Object.keys(progress.completedLessons).filter(
          (key) => progress.completedLessons[key],
        );
        if (completedLessons.length > 0) {
          items.push({
            id: `${course.id}-${learnerId}-lessons`,
            actor: learner?.name ?? 'Student',
            detail: `Completed ${completedLessons.length} lesson(s) in ${course.title}`,
          });
        }

        Object.entries(progress.quizScores).forEach(([quizId, score]) => {
          items.push({
            id: `${course.id}-${learnerId}-${quizId}`,
            actor: learner?.name ?? 'Student',
            detail: `Scored ${score}% on a quiz in ${course.title}`,
          });
        });
      });
    });

    if (items.length === 0) {
      items.push({
        id: 'no-activity',
        actor: 'Learners',
        detail: 'No recent activity yet. Invite students to enroll and get started.',
      });
    }

    return items.slice(0, 5);
  }, [authoredCourses, progressMap, users]);

  const studentTopActions = (
    <View style={styles.topBarActions}>
      <Searchbar
        placeholder="Search classes"
        value={searchQuery}
        onChangeText={(text) => setSearchQuery(text)}
        style={[styles.searchInput, styles.searchInputPill]}
        inputStyle={styles.searchInputText}
        iconColor={theme.colors.primary}
        placeholderTextColor="#475569"
      />
      <IconButton icon="bell-outline" mode="contained-tonal" onPress={() => undefined} />
      {currentUser.avatar ? (
        <Avatar.Image size={40} source={currentUser.avatar} />
      ) : currentUser.avatarUrl ? (
        <Avatar.Image size={40} source={{ uri: currentUser.avatarUrl }} />
      ) : (
        <Avatar.Text
          label={currentUser.name.slice(0, 2).toUpperCase()}
          size={40}
          style={{ backgroundColor: theme.colors.secondary }}
        />
      )}
    </View>
  );

  const renderStudentDashboard = () => (
    <NavShell
      title="Dashboard"
      activeKey="StudentDashboard"
      topActions={studentTopActions}
      contentContainerStyle={styles.studentContent}
      navItems={studentNavItems}
    >
      <Surface style={[styles.welcomeCard, { backgroundColor: theme.colors.surface }]} elevation={3}>
        <View style={styles.welcomeHeader}>
          <View>
            <Text variant="titleLarge" style={styles.welcomeTitle}>
              Welcome back, {firstName}
            </Text>
            <Text variant="bodyMedium" style={styles.welcomeSubtitle}>
              Keep your momentum going — your learning journey is looking great!
            </Text>
          </View>
          <MaterialCommunityIcons
            name="rocket-launch-outline"
            size={64}
            color={theme.colors.primary}
          />
        </View>

        <Text variant="titleMedium" style={styles.sectionHeading}>
          My Courses
        </Text>
        <View style={styles.courseSummaryRow}>
          {filteredEnrolledCourses.length === 0 ? (
            <Text variant="bodyMedium">
              {searchQuery ? 'No courses match your search yet.' : 'Enroll in a course to see your progress here.'}
            </Text>
          ) : (
            filteredEnrolledCourses.slice(0, 3).map((course) => {
              const totalLessons = course.modules.reduce(
                (count, module) => count + module.lessons.length,
                0,
              );
              const courseProgress = myProgress.find((entry) => entry.courseId === course.id);
              const completedLessons = courseProgress
                ? Object.values(courseProgress.completedLessons).filter(Boolean).length
                : 0;
              const percent = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
              return (
                <TouchableOpacity
                  key={course.id}
                  activeOpacity={0.85}
                  onPress={() => openCourseDetail(course.id)}
                  style={styles.courseCardTouchable}
                >
                  <Surface style={styles.courseCard} elevation={2}>
                    <View style={styles.courseBadge}>
                      <Text style={styles.courseBadgeText}>{percent}%</Text>
                    </View>
                    <Text variant="titleSmall" style={styles.courseCardTitle}>
                      {course.title}
                    </Text>
                    <Text variant="bodySmall" style={styles.courseInstructor}>
                      {renderCourseInstructor(course.id)}
                    </Text>
                    <ProgressBar progress={percent / 100} style={styles.courseProgress} />
                  </Surface>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </Surface>

      <View style={[styles.metricsRow, isWide && styles.metricsRowWide]}>
        <Surface style={[styles.metricCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <Text variant="titleMedium" style={styles.metricTitle}>
            Progress Overview
          </Text>
          <View style={styles.metricContentRow}>
            <View style={styles.metricItem}>
              <ProgressRing value={overallCompletion} color={theme.colors.primary} />
              <Text style={styles.metricLabel}>Overall Completion</Text>
            </View>
            <View style={styles.metricItem}>
              <ProgressRing value={assignmentPerformance} color={theme.colors.secondary} />
              <Text style={styles.metricLabel}>Assignment Performance</Text>
            </View>
            <View style={styles.metricLinear}>
              <Text style={styles.metricLabel}>Weekly Activity</Text>
              <ProgressBar progress={weeklyActivity / 100} style={styles.metricProgressBar} />
              <View style={styles.metricBars}>
                <View style={[styles.metricBar, { width: `${weeklyActivity}%` }]} />
                <View style={[styles.metricBarSecondary, { width: `${learningStreak}%` }]} />
              </View>
            </View>
          </View>
        </Surface>

        <Surface style={[styles.deadlineCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <Text variant="titleMedium" style={styles.metricTitle}>
            Upcoming Deadlines
          </Text>
          <View style={styles.deadlineList}>
            {upcomingDeadlines.length === 0 ? (
              <Text variant="bodyMedium">No deadlines yet. Enroll in a course to get started.</Text>
            ) : (
              upcomingDeadlines.map((item, index) => (
                <View key={item.id} style={styles.deadlineItem}>
                  <View style={styles.deadlineIndicator}>
                    <View style={styles.deadlineDot} />
                    {index !== upcomingDeadlines.length - 1 && <View style={styles.deadlineLine} />}
                  </View>
                  <View style={styles.deadlineContent}>
                    <Text variant="titleSmall">{item.title}</Text>
                    <Text variant="bodySmall" style={styles.deadlineDetail}>
                      {item.detail} — Due {item.due}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </Surface>
      </View>

      <Surface style={[styles.recommendedCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
        <View style={styles.recommendedHeader}>
          <Text variant="titleMedium">Recommended Courses</Text>
          <Button mode="text">Explore</Button>
        </View>
        <View style={styles.recommendedGrid}>
          {filteredRecommendedCourses.length === 0 ? (
            <Text variant="bodyMedium">
              {searchQuery
                ? 'No recommended courses match your search yet.'
                : 'All caught up! Check back soon for more suggestions.'}
            </Text>
          ) : (
            filteredRecommendedCourses.map((course) => (
              <Surface key={course.id} style={styles.recommendedCardDark} elevation={1}>
                <MaterialCommunityIcons
                  name="lightbulb-on-outline"
                  size={28}
                  color={theme.colors.primary}
                />
                <Text variant="titleSmall" style={styles.recommendedTitle}>
                  {course.title}
                </Text>
                <Text variant="bodySmall" style={styles.recommendedMeta}>
                  {course.category} • {course.level}
                </Text>
                <Button
                  mode="contained-tonal"
                  compact
                  onPress={() => {
                    enrollInCourse(course.id);
                    openCourseDetail(course.id);
                  }}
                >
                  Enroll
                </Button>
              </Surface>
            ))
          )}
        </View>
      </Surface>
    </NavShell>
  );

  if (currentUser.role === 'student') {
    return renderStudentDashboard();
  }

  const instructorTopActions = (
    <View style={styles.topBarActions}>
      <Searchbar
        placeholder="Search classes"
        value={searchQuery}
        onChangeText={(text) => setSearchQuery(text)}
        style={[styles.searchInput, styles.searchInputPill]}
        inputStyle={styles.searchInputText}
        iconColor={theme.colors.primary}
        placeholderTextColor="#475569"
      />
      <Text variant="bodyLarge" style={styles.welcomeGreeting}>
        Welcome, {firstName}!
      </Text>
      <IconButton icon="bell-outline" mode="contained-tonal" onPress={() => undefined} />
      {currentUser.avatar ? (
        <Avatar.Image size={40} source={currentUser.avatar} />
      ) : currentUser.avatarUrl ? (
        <Avatar.Image size={40} source={{ uri: currentUser.avatarUrl }} />
      ) : (
        <Avatar.Text
          label={currentUser.name.slice(0, 2).toUpperCase()}
          size={40}
          style={{ backgroundColor: theme.colors.secondary }}
        />
      )}
    </View>
  );

  const renderInstructorDashboard = () => (
    <NavShell
      title="Dashboard"
      activeKey="InstructorDashboard"
      topActions={instructorTopActions}
      contentContainerStyle={styles.instructorContent}
      navItems={instructorNavItems}
    >
      <Surface style={[styles.quickActionsCard, styles.darkCard]} elevation={2}>
        {[{ label: 'Create New Course', icon: 'plus-box' }, { label: 'Grade Assignments', icon: 'clipboard-check-outline' }, { label: 'Send Announcement', icon: 'bullhorn' }].map((action) => (
          <Button key={action.label} mode="contained" icon={action.icon} style={styles.quickActionButton}>
            {action.label}
          </Button>
        ))}
      </Surface>

      <Surface style={[styles.welcomeCard, styles.darkCard]} elevation={3}>
        <Text variant="titleMedium" style={styles.sectionHeading}>
          My Courses
        </Text>
        <View style={styles.courseSummaryRow}>
          {authoredCourses.length === 0 ? (
            <Text variant="bodyMedium" style={styles.emptyStateDark}>You have not created any courses yet.</Text>
          ) : (
            authoredCourses.slice(0, 4).map((course) => {
              const learners = course.learners.length;
              const activity = instructorStats.averageCompletion;
              return (
                <Surface key={course.id} style={styles.courseCard} elevation={2}>
                  <View style={styles.courseIconWrapper}>
                    <MaterialCommunityIcons name="book-open-page-variant" size={32} color="#ffffff" />
                  </View>
                  <Text variant="titleSmall" style={styles.courseCardTitle}>
                    {course.title}
                  </Text>
                  <Text variant="bodySmall" style={styles.courseInstructor}>
                    Students: {learners || '—'}
                  </Text>
                  <Text variant="bodySmall" style={styles.courseInstructor}>
                    Activity: {Math.min(99, activity)}%
                  </Text>
                </Surface>
              );
            })
          )}
        </View>
      </Surface>

      <View style={[styles.metricsRow, isWide && styles.metricsRowWide]}>
        <Surface style={[styles.metricCard, styles.darkCard]} elevation={2}>
          <Text variant="titleMedium" style={styles.metricTitle}>
            Student Performance
          </Text>
          <View style={styles.performanceChart}>
            <View style={styles.performanceSparkline}>
              <View style={[styles.sparkSegment, styles.sparkSegmentPrimary]} />
              <View style={[styles.sparkSegment, styles.sparkSegmentSecondary]} />
              <View style={[styles.sparkSegment, styles.sparkSegmentPrimary]} />
              <View style={[styles.sparkSegment, styles.sparkSegmentSecondary]} />
              <View style={[styles.sparkSegment, styles.sparkSegmentPrimaryTall]} />
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <ProgressRing value={instructorStats.averageCompletion} color={theme.colors.primary} />
              <Text style={styles.metricLabel}>Class Completion</Text>
            </View>
            <View style={styles.metricItem}>
              <ProgressRing value={instructorStats.assignmentCompletion} color={theme.colors.secondary} />
              <Text style={styles.metricLabel}>Assignment Completion</Text>
            </View>
          </View>
        </Surface>

        <Surface style={[styles.deadlineCard, styles.darkCard]} elevation={2}>
          <Text variant="titleMedium" style={styles.metricTitle}>
            Recent Activities
          </Text>
          <View style={styles.activityList}>
            {recentActivities.map((item) => (
              <View key={item.id} style={styles.activityRow}>
                <View style={styles.activityAvatar}>
                  <MaterialCommunityIcons name="account" size={18} color="#0f172a" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="titleSmall" style={styles.courseCardTitle}>{item.actor}</Text>
                  <Text variant="bodySmall" style={styles.deadlineDetail}>
                    {item.detail}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Surface>
      </View>
    </NavShell>
  );

  return renderInstructorDashboard();
};

const styles = StyleSheet.create({
  studentWrapper: {
    flexDirection: 'column',
    padding: 24,
    gap: 24,
  },
  studentWrapperWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  studentSidebar: {
    borderRadius: 28,
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 24,
    flexShrink: 0,
    width: 260,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sidebarTitle: {
    fontWeight: '700',
  },
  sidebarNav: {
    gap: 16,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
  },
  navLabel: {
    color: '#5b6b7d',
  },
  navItemActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  navLabelActive: {
    color: '#2563eb',
    fontWeight: '600',
  },
  navItemActiveInstructor: {
    backgroundColor: 'rgba(13, 148, 136, 0.15)',
  },
  navLabelActiveInstructor: {
    color: '#0f766e',
    fontWeight: '600',
  },
  studentContentArea: {
    flex: 1,
    gap: 24,
  },
  topBar: {
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarTitle: {
    fontWeight: '700',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    justifyContent: 'flex-end',
  },
  welcomeGreeting: {
    color: '#ffffffff',
  },
  searchInput: {
    width: 320,
  },
  searchInputPill: {
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
  },
  searchInputText: {
    color: '#0f172a',
  },
  studentContent: {
    gap: 24,
  },
  instructorContent: {
    gap: 24,
  },
  dashboardBody: {
    gap: 24,
  },
  welcomeCard: {
    borderRadius: 28,
    padding: 28,
    gap: 16,
  },
  darkCard: {
    backgroundColor: '#1e2941ff',
  },
  welcomeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeTitle: {
    fontWeight: '700',
    color: '#ffffff',
  },
  welcomeSubtitle: {
    marginTop: 6,
    color: '#ffffffff',
    maxWidth: 420,
  },
  sectionHeading: {
    marginTop: 8,
    marginBottom: 4,
    color: '#ffffff',
  },
  courseSummaryRow: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  courseCard: {
    flex: 1,
    borderRadius: 20,
    padding: 20,
    gap: 8,
    minHeight: 160,
    backgroundColor: '#111827',
  },
  courseCardTouchable: {
    flexBasis: '32%',
    minWidth: 240,
  },
  courseBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  courseBadgeText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  courseCardTitle: {
    fontWeight: '600',
    color: '#ffffff',
  },
  courseInstructor: {
    color: '#d1d5db',
  },
  courseProgress: {
    marginTop: 6,
  },
  metricsRow: {
    flexDirection: 'column',
    gap: 24,
  },
  metricsRowWide: {
    flexDirection: 'row',
  },
  metricCard: {
    flex: 2,
    borderRadius: 28,
    padding: 24,
  },
  metricTitle: {
    fontWeight: '600',
    marginBottom: 12,
    color: '#ffffff',
  },
  metricContentRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metricDivider: {
    width: 1,
    height: 72,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  metricItem: {
    alignItems: 'center',
    gap: 8,
  },
  metricValue: {
    fontWeight: '700',
    fontSize: 20,
  },
  metricLabel: {
    color: '#cbd5f5',
    textAlign: 'center',
  },
  metricLinear: {
    flex: 1,
    gap: 8,
  },
  metricProgressBar: {
    borderRadius: 6,
  },
  metricBars: {
    gap: 6,
  },
  metricBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
  },
  metricBarSecondary: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#38bdf8',
  },
  deadlineCard: {
    flex: 1,
    borderRadius: 28,
    padding: 24,
  },
  performanceChart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  performanceSparkline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  sparkSegment: {
    width: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(37,99,235,0.25)',
  },
  sparkSegmentPrimary: {
    height: 28,
    backgroundColor: '#2563eb',
  },
  sparkSegmentSecondary: {
    height: 20,
    backgroundColor: '#38bdf8',
  },
  sparkSegmentPrimaryTall: {
    height: 32,
    backgroundColor: '#2563eb',
  },
  deadlineList: {
    marginTop: 8,
    gap: 16,
  },
  activityList: {
    marginTop: 16,
    gap: 16,
  },
  activityRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  activityAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(14,165,233,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deadlineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  deadlineIndicator: {
    alignItems: 'center',
  },
  deadlineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563eb',
  },
  deadlineLine: {
    width: 2,
    flex: 1,
    marginTop: 2,
    backgroundColor: 'rgba(59,130,246,0.25)',
  },
  deadlineContent: {
    flex: 1,
    gap: 2,
  },
  deadlineDetail: {
    color: '#cbd5f5',
  },
  recommendedCard: {
    borderRadius: 28,
    padding: 24,
    gap: 16,
  },
  recommendedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recommendedGrid: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  recommendedCardItem: {
    flexBasis: '30%',
    minWidth: 200,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  recommendedCardDark: {
    flexBasis: '30%',
    minWidth: 200,
    borderRadius: 20,
    padding: 20,
    gap: 12,
    backgroundColor: '#111827',
  },
  quickActionsCard: {
    borderRadius: 24,
    padding: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  quickActionButton: {
    flexGrow: 1,
    flexBasis: 180,
    borderRadius: 24,
  },
  courseIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(59,130,246,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringLabel: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendedTitle: {
    fontWeight: '600',
    color: '#ffffff',
  },
  recommendedMeta: {
    color: '#d1d5db',
  },
  emptyStateDark: {
    textAlign: 'center',
    marginTop: 12,
    color: '#cbd5f5',
  },
  container: {
    padding: 16,
    gap: 16,
  },
  heading: {
    textAlign: 'left',
  },
  subheading: {
    marginBottom: 8,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  card: {
    flex: 1,
    minWidth: 250,
    borderRadius: 16,
    elevation: 2,
  },
  chip: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  courseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  courseText: {
    flex: 1,
    marginRight: 12,
  },
});

export default DashboardScreen;
