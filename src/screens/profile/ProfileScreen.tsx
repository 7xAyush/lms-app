import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  HelperText,
  SegmentedButtons,
  Switch,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import Svg, { Circle } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';

import NavShell, { instructorNavItems, studentNavItems } from '@/components/NavShell';
import { useAuthActions, useAppStore, useCurrentUser } from '@/store/useAppStore';

type ProfileTab = 'personal' | 'account' | 'learning' | 'privacy';

const PROFILE_TABS: { value: ProfileTab; label: string }[] = [
  { value: 'personal', label: 'Personal Information' },
  { value: 'account', label: 'Account Settings' },
  { value: 'learning', label: 'Learning Preferences' },
  { value: 'privacy', label: 'Privacy Settings' },
];

const ProfileScreen = () => {
  const theme = useTheme();
  const currentUser = useCurrentUser();
  const { updateProfile, logout } = useAuthActions();
  const updateAvatar = useAppStore((state) => state.updateAvatar);

  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');

  const [accountForm, setAccountForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [learningPrefs, setLearningPrefs] = useState({ weeklySummary: true, pushNotifications: true, preferredFormat: 'videos' });
  const [privacySettings, setPrivacySettings] = useState({ profileVisible: true, showCourseProgress: false, shareActivity: false });

  const [status, setStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setOrganization(currentUser.organization ?? '');
      setBio(currentUser.bio ?? '');
    }
  }, [currentUser]);

  if (!currentUser) {
    return null;
  }

  const isStudent = currentUser.role === 'student';
  const navItems = isStudent ? studentNavItems : instructorNavItems;
  const activeKey = isStudent ? 'StudentProfile' : 'InstructorProfile';

  const checklist = useMemo(
    () => [
      { label: 'Add a bio', done: !!bio.trim() },
      { label: 'Enable weekly summary', done: learningPrefs.weeklySummary },
      { label: 'Profile visible to peers', done: privacySettings.profileVisible },
      { label: 'Add phone number', done: phone.length >= 7 },
    ],
    [bio, learningPrefs.weeklySummary, privacySettings.profileVisible, phone.length],
  );

  const completion = checklist.length
    ? Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100)
    : 0;

  const showStatus = (message: string, type: 'success' | 'error' = 'success') => {
    setStatus({ message, type });
    setTimeout(() => setStatus(null), 2500);
  };

  const handleSavePersonal = () => {
    updateProfile({
      name: name.trim(),
      organization: organization.trim(),
      bio: bio.trim(),
    });
    showStatus('Personal information saved.');
  };

  const handlePickAvatar = async () => {
    const { status: libStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (libStatus !== 'granted') {
      showStatus('Media permissions are required to pick an image.', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length) {
      updateAvatar(result.assets[0].uri);
      showStatus('Profile picture updated.');
    }
  };

  const handleSaveAccount = () => {
    if (!accountForm.currentPassword || !accountForm.newPassword) {
      showStatus('Enter your current and new password.', 'error');
      return;
    }
    if (accountForm.newPassword !== accountForm.confirmPassword) {
      showStatus("New passwords don't match.", 'error');
      return;
    }
    setAccountForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showStatus('Account settings updated (demo only).');
  };

  const handleSaveLearning = () => showStatus('Learning preferences updated.');
  const handleSavePrivacy = () => showStatus('Privacy settings saved.');

  const renderProgressRing = () => {
    const size = 150;
    const stroke = 14;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (completion / 100) * circumference;

    return (
      <View style={styles.ringContainer}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(148,163,184,0.25)" strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={theme.colors.primary}
            strokeWidth={stroke}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
        <View style={styles.ringLabel}>
          <Text style={styles.ringValue}>{completion}%</Text>
          <Text style={styles.ringCaption}>Profile Complete</Text>
        </View>
      </View>
    );
  };

  const renderPersonalForm = () => (
    <View style={styles.sectionBody}>
      <View style={styles.formRow}>
        <TextInput label="Full name" value={name} onChangeText={setName} mode="outlined" style={styles.halfInput} />
        <TextInput label="Email address" value={currentUser.email} mode="outlined" disabled style={styles.halfInput} />
      </View>
      <View style={styles.formRow}>
        <TextInput label="Organization" value={organization} onChangeText={setOrganization} mode="outlined" style={styles.halfInput} />
        <TextInput
          label="Phone number"
          value={phone}
          onChangeText={(text) => setPhone(text.replace(/[^0-9+\-]/g, ''))}
          mode="outlined"
          keyboardType="phone-pad"
          style={styles.halfInput}
        />
      </View>
      <TextInput
        label="Bio"
        value={bio}
        onChangeText={setBio}
        mode="outlined"
        multiline
        numberOfLines={4}
        style={styles.fullInput}
      />
      <View style={styles.actionsRow}>
        <Button mode="contained" onPress={handleSavePersonal}>
          Save changes
        </Button>
        <Button mode="text" onPress={logout}>
          Log out
        </Button>
      </View>
    </View>
  );

  const renderAccountForm = () => (
    <View style={styles.sectionBody}>
      <TextInput
        label="Current password"
        value={accountForm.currentPassword}
        onChangeText={(text) => setAccountForm((prev) => ({ ...prev, currentPassword: text }))}
        mode="outlined"
        secureTextEntry
        style={styles.fullInput}
      />
      <View style={styles.formRow}>
        <TextInput
          label="New password"
          value={accountForm.newPassword}
          onChangeText={(text) => setAccountForm((prev) => ({ ...prev, newPassword: text }))}
          mode="outlined"
          secureTextEntry
          style={styles.halfInput}
        />
        <TextInput
          label="Confirm password"
          value={accountForm.confirmPassword}
          onChangeText={(text) => setAccountForm((prev) => ({ ...prev, confirmPassword: text }))}
          mode="outlined"
          secureTextEntry
          style={styles.halfInput}
        />
      </View>
      <View style={styles.actionsRow}>
        <Button mode="contained" onPress={handleSaveAccount}>
          Update password
        </Button>
      </View>
    </View>
  );

  const renderLearningForm = () => (
    <View style={styles.sectionBody}>
      <View style={styles.toggleRow}>
        <Text>Weekly summary</Text>
        <Switch
          value={learningPrefs.weeklySummary}
          onValueChange={(value) => setLearningPrefs((prev) => ({ ...prev, weeklySummary: value }))}
        />
      </View>
      <View style={styles.toggleRow}>
        <Text>Push notifications</Text>
        <Switch
          value={learningPrefs.pushNotifications}
          onValueChange={(value) => setLearningPrefs((prev) => ({ ...prev, pushNotifications: value }))}
        />
      </View>
      <Text style={styles.sectionLabel}>Preferred content format</Text>
      <SegmentedButtons
        value={learningPrefs.preferredFormat}
        onValueChange={(value) => setLearningPrefs((prev) => ({ ...prev, preferredFormat: value }))}
        style={styles.subSegmented}
        buttons={[
          { value: 'videos', label: 'Videos' },
          { value: 'articles', label: 'Articles' },
          { value: 'live', label: 'Live Sessions' },
        ]}
      />
      <View style={styles.actionsRow}>
        <Button mode="contained" onPress={handleSaveLearning}>
          Save preferences
        </Button>
      </View>
    </View>
  );

  const renderPrivacyForm = () => (
    <View style={styles.sectionBody}>
      <View style={styles.toggleRow}>
        <Text>Profile visible to peers</Text>
        <Switch
          value={privacySettings.profileVisible}
          onValueChange={(value) => setPrivacySettings((prev) => ({ ...prev, profileVisible: value }))}
        />
      </View>
      <View style={styles.toggleRow}>
        <Text>Show course progress on profile</Text>
        <Switch
          value={privacySettings.showCourseProgress}
          onValueChange={(value) =>
            setPrivacySettings((prev) => ({ ...prev, showCourseProgress: value }))
          }
        />
      </View>
      <View style={styles.toggleRow}>
        <Text>Share activity with instructors</Text>
        <Switch
          value={privacySettings.shareActivity}
          onValueChange={(value) =>
            setPrivacySettings((prev) => ({ ...prev, shareActivity: value }))
          }
        />
      </View>
      <View style={styles.actionsRow}>
        <Button mode="contained" onPress={handleSavePrivacy}>
          Save privacy settings
        </Button>
      </View>
    </View>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'personal':
        return renderPersonalForm();
      case 'account':
        return renderAccountForm();
      case 'learning':
        return renderLearningForm();
      case 'privacy':
        return renderPrivacyForm();
      default:
        return null;
    }
  };

  return (
    <NavShell
      title="Profile Settings"
      navItems={navItems}
      activeKey={activeKey}
      contentContainerStyle={styles.container}
    >
      <View style={styles.profileLayout}>
        <Card style={[styles.profileCard, { backgroundColor: theme.colors.surface }] }>
          <View style={styles.headerRow}>
            <View style={styles.headerInfo}>
              {currentUser.avatar ? (
                <Avatar.Image size={92} source={currentUser.avatar} />
              ) : currentUser.avatarUrl ? (
                <Avatar.Image size={92} source={{ uri: currentUser.avatarUrl }} />
              ) : (
                <Avatar.Text
                  label={currentUser.name.slice(0, 2).toUpperCase()}
                  size={92}
                  style={{ backgroundColor: theme.colors.secondary }}
                />
              )}
              <View style={styles.headerTextBlock}>
                <Text variant="titleLarge" style={styles.headerName}>
                  {currentUser.name}
                </Text>
                <Text variant="bodyMedium" style={styles.roleText}>
                  {isStudent ? 'Student' : 'Instructor'}
                </Text>
                <Text variant="bodySmall" style={styles.bioText}>
                  {bio.trim().length ? bio : 'Passionate learner exploring new frontiers in tech.'}
                </Text>
                <TouchableOpacity activeOpacity={0.85} style={styles.uploadButton} onPress={handlePickAvatar}>
                  <MaterialCommunityIcons name="camera-outline" size={18} color={theme.colors.primary} />
                  <Text style={styles.uploadLabel}>Upload / Change Photo</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.progressColumn}>
              {renderProgressRing()} 
              <View style={styles.checklist}>
                {checklist.map((item) => (
                  <View key={item.label} style={styles.checklistRow}>
                    <MaterialCommunityIcons
                      name={item.done ? 'check-circle' : 'checkbox-blank-circle-outline'}
                      size={16}
                      color={item.done ? theme.colors.secondary : '#94a3b8'}
                    />
                    <Text style={styles.checklistText}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <SegmentedButtons
            style={styles.tabButtons}
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as ProfileTab)}
            buttons={PROFILE_TABS}
          />

          {renderActiveTab()}

          {status && (
            <HelperText type={status.type === 'success' ? 'info' : 'error'} visible style={styles.status}>
              {status.message}
            </HelperText>
          )}
        </Card>
      </View>
    </NavShell>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
  profileLayout: {
    gap: 24,
  },
  profileCard: {
    borderRadius: 28,
    padding: 24,
    gap: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 24,
    flexWrap: 'wrap',
    backgroundColor: '#0f172a',
    borderRadius: 24,
    padding: 20,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    flex: 1,
  },
  headerTextBlock: {
    flex: 1,
    gap: 6,
  },
  headerName: {
    color: '#ffffff',
    fontWeight: '700',
  },
  roleText: {
    color: '#bfdbfe',
  },
  bioText: {
    color: '#e2e8f0',
  },
  uploadButton: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(59,130,246,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
  },
  uploadLabel: {
    color: '#bfdbfe',
    fontWeight: '600',
  },
  progressColumn: {
    alignItems: 'center',
    gap: 12,
  },
  ringContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontWeight: '700',
    fontSize: 28,
    color: '#ffffff',
  },
  ringCaption: {
    color: '#bfdbfe',
    fontSize: 12,
  },
  checklist: {
    gap: 8,
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checklistText: {
    color: '#e2e8f0',
  },
  tabButtons: {
    marginTop: 24,
    marginBottom: 12,
  },
  sectionBody: {
    gap: 16,
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontWeight: '600',
    color: '#0f172a',
  },
  formRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  halfInput: {
    flexBasis: '48%',
  },
  fullInput: {
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subSegmented: {
    alignSelf: 'flex-start',
  },
  status: {
    marginTop: 12,
  },
});

export default ProfileScreen;
