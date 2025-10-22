import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Button, Card, Chip, Searchbar, SegmentedButtons, Text, useTheme } from 'react-native-paper';

import { CoursesStackParamList } from '@/navigation/AppNavigator';
import { useCourseActions, useCourses, useCurrentUser } from '@/store/useAppStore';
import NavShell, { instructorNavItems, studentNavItems } from '@/components/NavShell';

type Filter = 'all' | 'enrolled' | 'teaching' | 'drafts';

const CourseCatalogScreen = () => {
  const theme = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoursesStackParamList, 'Catalog'>>();
  const currentUser = useCurrentUser();
  const courses = useCourses();
  const { enrollInCourse } = useCourseActions();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  if (!currentUser) {
    return null;
  }

  const isStudent = currentUser.role === 'student';
  const navItems = isStudent ? studentNavItems : instructorNavItems;
  const activeKey = isStudent ? 'StudentCourses' : 'InstructorCourses';

  const filtered = useMemo(() => {
    return courses.filter((course) => {
      const matchesQuery =
        query.trim().length === 0 ||
        course.title.toLowerCase().includes(query.toLowerCase()) ||
        course.category.toLowerCase().includes(query.toLowerCase());

      if (!matchesQuery) {
        return false;
      }

      switch (filter) {
        case 'enrolled':
          return course.learners.includes(currentUser.id);
        case 'teaching':
          return course.instructorId === currentUser.id;
        case 'drafts':
          return course.instructorId === currentUser.id && !course.published;
        default:
          return filter === 'all';
      }
    });
  }, [courses, currentUser.id, filter, query]);

  const sorted = useMemo(
    () =>
      filtered.sort((a, b) => {
        if (a.published === b.published) {
          return a.title.localeCompare(b.title);
        }
        return a.published ? -1 : 1;
      }),
    [filtered],
  );

  const segments = (() => {
    if (currentUser.role === 'student') {
      return [
        { value: 'all', label: 'All', icon: 'earth' },
        { value: 'enrolled', label: 'Enrolled', icon: 'bookmark-check' },
      ];
    }
    return [
      { value: 'all', label: 'All', icon: 'earth' },
      { value: 'teaching', label: 'Teaching', icon: 'teach' },
      { value: 'drafts', label: 'Drafts', icon: 'file-document-edit' },
    ];
  })();

  const topActions = (
    <Searchbar
      placeholder="Search courses"
      value={query}
      onChangeText={setQuery}
      style={[styles.searchPill, styles.topSearch]}
      inputStyle={styles.searchInput}
      placeholderTextColor="#475569"
      iconColor={theme.colors.primary}
      onIconPress={() => setQuery('')}
      onSubmitEditing={({ nativeEvent }) => setQuery(nativeEvent.text)}
    />
  );

  return (
    <NavShell
      title="Courses"
      activeKey={activeKey}
      navItems={navItems}
      topActions={topActions}
      scrollable={false}
      contentContainerStyle={styles.catalogContent}
    >
      <SegmentedButtons
        value={filter}
        onValueChange={(value) => setFilter(value as Filter)}
        buttons={segments}
        style={styles.segmentedButtons}
      />
      <View style={styles.listWrapper}>
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
          <Card
            style={[styles.card, { backgroundColor: theme.colors.surface }]}
            onPress={() => navigation.navigate('CourseDetail', { courseId: item.id })}
          >
            <Card.Title title={item.title} subtitle={`${item.category} • ${item.level}`} />
            <Card.Content>
              <Text variant="bodyMedium" numberOfLines={2}>
                {item.description}
              </Text>
              <View style={styles.metaRow}>
                <Chip icon="clock-outline" compact>
                  {item.durationHours} hrs
                </Chip>
                <Chip icon="account" compact>
                  {item.learners.length} learners
                </Chip>
                <Chip icon={item.published ? 'check-circle-outline' : 'progress-clock'} compact>
                  {item.published ? 'Published' : 'Draft'}
                </Chip>
              </View>
            </Card.Content>
            <Card.Actions>
              {currentUser.role === 'student' ? (
                item.learners.includes(currentUser.id) ? (
                  <Button mode="text" onPress={() => navigation.navigate('CourseDetail', { courseId: item.id })}>
                    Continue
                  </Button>
                ) : (
                  <Button mode="contained" onPress={() => enrollInCourse(item.id)}>
                    Enroll
                  </Button>
                )
              ) : (
                <Button
                  mode="outlined"
                  onPress={() => navigation.navigate('CourseDetail', { courseId: item.id })}
                >
                  View details
                </Button>
              )}
            </Card.Actions>
          </Card>
        )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text variant="bodyMedium" style={styles.emptyState}>
              No courses found for this filter.
            </Text>
          }
        />
      </View>
    </NavShell>
  );
};

const styles = StyleSheet.create({
  searchPill: {
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
  },
  searchInput: {
    paddingVertical: 4,
  },
  topSearch: {
    minWidth: 280,
    maxWidth: 360,
  },
  segmentedButtons: {
    marginBottom: 12,
  },
  catalogContent: {
    flex: 1,
    gap: 16,
  },
  listWrapper: {
    flex: 1,
  },
  list: {
    gap: 16,
    paddingBottom: 32,
  },
  card: {
    elevation: 2,
    borderRadius: 16,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 12,
  },
  emptyState: {
    textAlign: 'center',
    marginTop: 40,
  },
});

export default CourseCatalogScreen;
