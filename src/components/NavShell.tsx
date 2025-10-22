import React from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, Text, useTheme } from 'react-native-paper';
import { NavigationProp, ParamListBase, useNavigation, useRoute } from '@react-navigation/native';

export interface NavItem {
  key: string;
  label: string;
  icon: string;
  route: string;
  params?: Record<string, unknown>;
}

export const studentNavItems: NavItem[] = [
  { key: 'StudentDashboard', label: 'Dashboard', icon: 'view-dashboard-outline', route: 'StudentDashboard' },
  { key: 'StudentCourses', label: 'Courses', icon: 'book-open-variant', route: 'StudentCourses' },
  { key: 'StudentProgress', label: 'Progress', icon: 'chart-line', route: 'StudentProgress' },
  { key: 'StudentProfile', label: 'Profile', icon: 'account-circle-outline', route: 'StudentProfile' },
];

export const instructorNavItems: NavItem[] = [
  { key: 'InstructorDashboard', label: 'Dashboard', icon: 'view-dashboard-variant', route: 'InstructorDashboard' },
  { key: 'InstructorCourses', label: 'Courses', icon: 'book-multiple', route: 'InstructorCourses' },
  { key: 'InstructorPerformance', label: 'Performance', icon: 'account-group', route: 'InstructorPerformance' },
  { key: 'InstructorManage', label: 'Manage', icon: 'clipboard-text-outline', route: 'InstructorManage' },
  { key: 'InstructorProfile', label: 'Profile', icon: 'account-settings', route: 'InstructorProfile' },
];

interface NavShellProps {
  title?: string;
  subtitle?: string;
  activeKey?: string;
  topActions?: React.ReactNode;
  children: React.ReactNode;
  contentContainerStyle?: ViewStyle;
  scrollable?: boolean;
  navItems?: NavItem[];
}

const NavShell: React.FC<NavShellProps> = ({
  title,
  subtitle,
  activeKey,
  topActions,
  children,
  contentContainerStyle,
  scrollable = true,
  navItems,
}) => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute();
  const { width } = useWindowDimensions();
  const items = navItems ?? studentNavItems;
  const resolvedActive = activeKey ?? String(route.name);
  const isWide = width >= 1080;

  const renderNavItem = (item: NavItem) => {
    const isActive = resolvedActive === item.key || resolvedActive === item.route;
    return (
      <TouchableOpacity
        key={item.key}
        activeOpacity={0.85}
        style={[
          styles.navItem,
          {
            backgroundColor: isActive ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.08)',
          },
        ]}
        onPress={() => (navigation as any).navigate(item.route, item.params)}
      >
        <MaterialCommunityIcons
          name={item.icon as any}
          size={20}
          color={isActive ? theme.colors.primary : '#94a3b8'}
          style={styles.navIcon}
        />
        <Text style={[styles.navLabel, { color: isActive ? '#ffffff' : '#cbd5f5' }]}>
          {item.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.wrapper, isWide ? styles.wrapperWide : styles.wrapperStack]}>
        <Surface
          style={[
            styles.sidebar,
            { backgroundColor: '#0f172a', borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: 'rgba(255,255,255,0.24)' },
          ]}
          elevation={4}
        >
          <View style={styles.sidebarHeader}>
            <Text variant="titleMedium" style={styles.sidebarTitle}>
              Dynamix Network LMS
            </Text>
          </View>
          <View style={styles.sidebarNav}>{items.map(renderNavItem)}</View>
        </Surface>

        <View style={styles.contentArea}>
          {(title || subtitle || topActions) && (
            <Surface style={[styles.topBar, { backgroundColor: '#1d4ed8' }]} elevation={2}>
              <View style={styles.topBarLeft}>
                {(title || subtitle) && (
                  <View>
                    {title && (
                      <Text variant="titleLarge" style={styles.topBarTitle}>
                        {title}
                      </Text>
                    )}
                    {subtitle && (
                      <Text variant="bodySmall" style={styles.topBarSubtitle}>
                        {subtitle}
                      </Text>
                    )}
                  </View>
                )}
              </View>
              {topActions}
            </Surface>
          )}

          {scrollable ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={StyleSheet.flatten([styles.scrollContent, contentContainerStyle])}
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={StyleSheet.flatten([styles.nonScrollContent, contentContainerStyle])}>
              {children}
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  wrapper: {
    flex: 1,
    gap: 24,
    padding: 24,
  },
  wrapperWide: {
    flexDirection: 'row',
  },
  wrapperStack: {
    flexDirection: 'column',
  },
  sidebar: {
    borderRadius: 28,
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 24,
    flexShrink: 0,
    width: 260,
  },
  sidebarHeader: {
    alignItems: 'flex-start',
    paddingHorizontal: 4,
  },
  sidebarTitle: {
    fontWeight: '700',
    color: '#ffffff',
  },
  sidebarNav: {
    gap: 12,
  },
  navItem: {
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navIcon: {
    marginTop: 1,
  },
  navLabel: {
    fontWeight: '600',
  },
  contentArea: {
    flex: 1,
    gap: 24,
  },
  topBar: {
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarTitle: {
    fontWeight: '700',
    color: '#ffffff',
  },
  topBarSubtitle: {
    color: '#e2f3ff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 48,
    gap: 24,
  },
  nonScrollContent: {
    flex: 1,
    paddingBottom: 48,
    gap: 24,
  },
});

export default NavShell;
