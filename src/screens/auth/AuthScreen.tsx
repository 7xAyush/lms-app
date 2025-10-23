import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  HelperText,
  RadioButton,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { G, Path, Circle } from 'react-native-svg';

import type { User } from '@supabase/supabase-js';

import { roles, seedUsers } from '@/data/mockData';
import { signInWithEmail, signUpWithEmail } from '@/services/authService';
import { useAuthActions } from '@/store/useAppStore';
import { Role, UserProfile } from '@/types';

const isRole = (value: unknown): value is Role =>
  value === 'student' || value === 'teacher' || value === 'admin';

const mapSupabaseUserToProfile = (
  user: User,
  overrides: Partial<UserProfile> = {},
): UserProfile => {
  const metadata = user.user_metadata ?? {};
  const metadataName =
    typeof metadata.name === 'string' && metadata.name.trim().length
      ? metadata.name.trim()
      : undefined;
  const metadataRole = isRole(metadata.role) ? metadata.role : undefined;

  const profile: UserProfile = {
    id: user.id,
    email: overrides.email ?? user.email ?? '',
    name:
      overrides.name ??
      metadataName ??
      (user.email ? user.email.split('@')[0] : 'New User'),
    role: overrides.role ?? metadataRole ?? 'student',
  };

  const organization =
    overrides.organization ??
    (typeof metadata.organization === 'string' ? metadata.organization : undefined);
  if (organization) {
    profile.organization = organization;
  }

  const bio =
    overrides.bio ?? (typeof metadata.bio === 'string' ? metadata.bio : undefined);
  if (bio) {
    profile.bio = bio;
  }

  const avatarUrl =
    overrides.avatarUrl ??
    (typeof metadata.avatarUrl === 'string' ? metadata.avatarUrl : undefined);
  if (avatarUrl) {
    profile.avatarUrl = avatarUrl;
  }

  return profile;
};

const AuthScreen = () => {
  const theme = useTheme();
  const { setCurrentUser } = useAuthActions();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; visible: boolean }>({
    message: '',
    visible: false,
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const randomPlaceholder = useMemo(() => seedUsers[0].email, []);
  const isWide = width >= 960;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError('');
    setFeedback({ message: '', visible: false });
    try {
      if (mode === 'login') {
        const { user, session } = await signInWithEmail(email.trim(), password.trim());
        const supabaseUser = user ?? session?.user ?? null;
        if (!supabaseUser) {
          setError('Unable to sign in. Please try again.');
          return;
        }
        setCurrentUser(
          mapSupabaseUserToProfile(supabaseUser, {
            email: email.trim(),
          }),
        );
      } else {
        const { user, session } = await signUpWithEmail(email.trim(), password.trim(), {
          name: name.trim(),
          role,
          organization: organization.trim(),
        });
        const supabaseUser = user ?? session?.user ?? null;
        if (supabaseUser) {
          setCurrentUser(
            mapSupabaseUserToProfile(supabaseUser, {
              email: email.trim(),
              name: name.trim(),
              role,
              organization: organization.trim() || undefined,
            }),
          );
          setFeedback({ message: 'Welcome! Your account was created.', visible: true });
        } else {
          setFeedback({
            message: 'Check your inbox to confirm your registration.',
            visible: true,
          });
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const allowSubmit =
    email.trim().length > 3 && password.trim().length >= 6 && (mode === 'login' || (name.trim().length > 1 && !!role));

  const socialProviders = [
    {
      key: 'google',
      label: 'Continue with Google',
      accent: '#EA4335',
      renderIcon: () => (
        <Svg width={24} height={24} viewBox="0 0 48 48">
          <Path fill="#EA4335" d="M24 9.5c3.54 0 6.72 1.22 9.23 3.6l6.82-6.82C35.88 2.61 30.42 0 24 0 14.62 0 6.51 5.38 2.56 13.2l7.94 6.17C12.29 13.12 17.64 9.5 24 9.5z" />
          <Path fill="#4285F4" d="M46.1 24.64c0-1.6-.14-3.13-.39-4.64H24v9.11h12.55c-.54 2.9-2.23 5.35-4.76 6.99l7.4 5.75C43.79 38.14 46.1 31.89 46.1 24.64z" />
          <Path fill="#FBBC05" d="M10.5 28.55a14.41 14.41 0 0 1-.81-4.55c0-1.59.29-3.12.81-4.55l-7.94-6.17A23.94 23.94 0 0 0 0 24c0 3.78.9 7.36 2.56 10.72l7.94-6.17z" />
          <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.14 15.91-5.84l-7.4-5.75c-2.06 1.39-4.7 2.21-8.51 2.21-6.36 0-11.74-3.62-13.94-8.87l-7.94 6.17C6.51 42.62 14.62 48 24 48z" />
        </Svg>
      ),
    },
    {
      key: 'facebook',
      label: 'Continue with Facebook',
      accent: '#1877F2',
      renderIcon: () => (
        <Svg width={24} height={24} viewBox="0 0 32 32">
          <Path
            fill="#1877F2"
            d="M29 0H3C1.35 0 0 1.35 0 3v26c0 1.65 1.35 3 3 3h14V20h-4v-5h4v-3.7C17 7.44 19.24 5 23.1 5c1.77 0 3.3.13 3.75.19V9h-2.57c-2.02 0-2.41.96-2.41 2.37V15h5l-1 5h-4v12h5c1.65 0 3-1.35 3-3V3c0-1.65-1.35-3-3-3z"
          />
        </Svg>
      ),
    },
    {
      key: 'apple',
      label: 'Continue with Apple',
      accent: '#111827',
      renderIcon: () => (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            fill="#111827"
            d="M16.71 11.07c.01 2.44 2.13 3.25 2.14 3.25-.02.06-.34 1.19-1.12 2.36-.67 1.04-1.36 2.08-2.46 2.1-1.08.02-1.43-.68-2.66-.68-1.23 0-1.62.65-2.64.7-1.06.05-1.86-1.13-2.54-2.17-1.38-2.11-2.44-5.96-.98-8.57.68-1.18 1.9-1.93 3.22-1.95 1.01-.02 1.96.7 2.66.7.69 0 1.83-.86 3.17-.74.54.02 2.07.22 3.04 1.66-.08.05-1.83 1.04-1.83 3.31zM14.2 4c.56-.68.94-1.63.84-2.58-.81.03-1.78.54-2.35 1.22-.52.6-.97 1.55-.85 2.47.9.07 1.81-.46 2.36-1.11z"
          />
        </Svg>
      ),
    },
  ];

  const handleSocialPress = (provider: string) => {
    console.log(`Pressed ${provider} login (demo placeholder)`);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={[styles.layout, isWide ? styles.layoutWide : styles.layoutStack]}>
          <LinearGradient
            colors={[theme.colors.secondary, theme.colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroPanel, isWide ? styles.heroPanelWide : styles.heroPanelStack]}
          >
            <View style={styles.heroOverlay} />
            <View style={styles.heroContent}>
              <Text variant={isWide ? 'displaySmall' : 'headlineMedium'} style={styles.heroTitle}>
                Welcome to
              </Text>
              <Text variant={isWide ? 'displaySmall' : 'headlineMedium'} style={styles.heroTitleStrong}>
                Dynamix Network LMS
              </Text>
              <Text variant="bodyLarge" style={styles.heroSubtitle}>
                Your journey to knowledge begins here. Discover courses, guide learners, and track
                progress in a beautifully crafted experience.
              </Text>
            </View>
            <View style={styles.illustrationCluster}>
              <View style={[styles.pill, styles.pillPrimary]} />
              <View style={[styles.pill, styles.pillSecondary]} />
              <MaterialCommunityIcons name="school-outline" size={72} color="white" />
            </View>
          </LinearGradient>

          <ScrollView
            contentContainerStyle={[styles.formContent, isWide ? styles.formContentWide : null]}
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
          >
            <View style={[styles.formCard, { backgroundColor: theme.colors.surface }]}> 
              <Text variant="headlineMedium" style={styles.formTitle}>
                Dynamix Network LMS
              </Text>
              <Text variant="bodyMedium" style={styles.formSubtitle}>
                {mode === 'login'
                  ? 'Log in to access your dashboard, manage courses, and continue learning.'
                  : 'Create an account to start delivering and experiencing modern education.'}
              </Text>

              <TextInput
                label="Email"
                mode="outlined"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder={randomPlaceholder}
                style={styles.input}
              />

              <TextInput
                label="Password"
                mode="outlined"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.input}
              />

              {mode === 'register' && (
                <>
                  <TextInput
                    label="Full Name"
                    mode="outlined"
                    value={name}
                    onChangeText={setName}
                    style={styles.input}
                  />
                  <TextInput
                    label="Organization (optional)"
                    mode="outlined"
                    value={organization}
                    onChangeText={setOrganization}
                    style={styles.input}
                  />
                  <Text variant="bodyLarge" style={styles.roleLabel}>
                    Choose your primary role
                  </Text>
                  <RadioButton.Group onValueChange={(value) => setRole(value as Role)} value={role}>
                    {roles.map((roleOption) => (
                      <RadioButton.Item
                        key={roleOption}
                        label={roleOption.charAt(0).toUpperCase() + roleOption.slice(1)}
                        value={roleOption}
                        position="leading"
                      />
                    ))}
                  </RadioButton.Group>
                </>
              )}

              <Button
                mode="contained"
                onPress={handleSubmit}
                disabled={!allowSubmit || isSubmitting}
                style={styles.submitButton}
              >
                {mode === 'login' ? 'Log In' : 'Create Account'}
              </Button>

              <Button mode="text" onPress={() => {}} style={styles.forgotButton}>
                Forgot password?
              </Button>

              <View style={styles.socialRow}>
                {socialProviders.map((provider) => (
                  <TouchableOpacity
                    key={provider.key}
                    style={styles.socialBubble}
                    onPress={() => handleSocialPress(provider.key)}
                    activeOpacity={0.8}
                  >
                    {provider.renderIcon()}
                  </TouchableOpacity>
                ))}
              </View>

              <Button
                mode="text"
                compact
                onPress={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                  setFeedback({ visible: false, message: '' });
                }}
              >
                {mode === 'login'
                  ? "Don't have an account? Sign up"
                  : 'Already have an account? Sign in'}
              </Button>
              {!!error && (
                <HelperText type="error" visible>
                  {error}
                </HelperText>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      <Snackbar
        visible={feedback.visible}
        onDismiss={() => setFeedback({ visible: false, message: '' })}
        duration={3000}
        style={{ backgroundColor: theme.colors.secondary }}
      >
        {feedback.message}
      </Snackbar>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  layout: {
    flex: 1,
  },
  layoutWide: {
    flexDirection: 'row',
  },
  layoutStack: {
    flexDirection: 'column',
  },
  heroPanel: {
    flex: 1,
    paddingHorizontal: 36,
    paddingVertical: 48,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  heroPanelWide: {
    borderBottomRightRadius: 40,
    borderTopRightRadius: 40,
  },
  heroPanelStack: {
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  heroOverlay: {
    position: 'absolute',
    top: -120,
    right: -160,
    width: 300,
    height: 300,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 150,
  },
  heroContent: {
    gap: 12,
  },
  heroTitle: {
    color: '#e0f2fe',
    fontWeight: '600',
  },
  heroTitleStrong: {
    color: '#fff',
    fontWeight: '700',
  },
  heroSubtitle: {
    color: '#e2f3ff',
    maxWidth: 360,
  },
  illustrationCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  pill: {
    width: 56,
    height: 56,
    borderRadius: 24,
    opacity: 0.8,
  },
  pillPrimary: {
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  pillSecondary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  formContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: 'center',
  },
  formContentWide: {
    justifyContent: 'center',
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    paddingVertical: 32,
    paddingHorizontal: 28,
    elevation: 4,
    shadowColor: '#0f172a',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    alignItems: 'stretch',
    gap: 12,
  },
  formTitle: {
    textAlign: 'center',
    fontWeight: '700',
  },
  formSubtitle: {
    textAlign: 'center',
    marginBottom: 12,
  },
  input: {
    marginBottom: 16,
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 24,
    paddingVertical: 4,
  },
  forgotButton: {
    alignSelf: 'center',
    marginBottom: 8,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 8,
  },
  socialBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  helper: {
    marginTop: 12,
    textAlign: 'center',
  },
  roleLabel: {
    marginBottom: 8,
    marginTop: 12,
  },
});

export default AuthScreen;
