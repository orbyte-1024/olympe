import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { API_BASE_URL, authClient } from '@/lib/api';

type AuthMode = 'login' | 'register';
type Feedback = { kind: 'error' | 'info'; text: string };
type Method = 'password' | 'otp';

const NETWORK_ERROR = 'Connexion impossible. Vérifiez votre réseau et réessayez.';

/** Same wording as the web sign-in for the same Better Auth error codes. */
function errorText(error: { code?: string; status?: number }) {
  if (error.status === 429) return 'Trop de tentatives. Attendez un instant avant de réessayer.';
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_OTP':
    case 'OTP_EXPIRED':
      return 'Adresse e-mail, mot de passe ou code incorrect.';
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'Un compte existe déjà avec cette adresse. Connectez-vous.';
    default:
      return 'La demande n’a pas abouti. Vérifiez vos informations et réessayez.';
  }
}

const HERO_BACKGROUND = require('../../assets/images/hero-bg.png');
const PANEL_TRAVEL = 40;
const EXIT_DURATION = 220;
const ENTER_DURATION = 240;
const FADE_DELAY = 60;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const theme = Colors[isDark ? 'dark' : 'light'];
  const reduceMotion = useReducedMotion();
  const switchingMode = useRef(false);
  const panelTranslateY = useSharedValue(0);
  const panelOpacity = useSharedValue(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [method, setMethod] = useState<Method>('password');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [pending, setPending] = useState(false);

  const isRegister = mode === 'register';
  const useOtp = !isRegister && method === 'otp';
  const panelBackground = isDark ? '#111111' : 'rgba(244, 244, 244, 0.97)';
  const inputBackground = isDark ? '#1c1c1c' : '#ffffff';
  const panelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.get(),
    transform: [{ translateY: panelTranslateY.get() }],
  }));
  const entryAnimation = reduceMotion
    ? undefined
    : FadeIn.duration(240).reduceMotion(ReduceMotion.System);

  const navigateToMode = (nextMode: AuthMode) => {
    setFullName('');
    setEmail('');
    setPassword('');
    setFeedback(null);
    setPasswordVisible(false);
    setMethod('password');
    setOtp('');
    setOtpSent(false);
    router.replace(nextMode === 'register' ? '/register' : '/login');
  };

  const finishModeTransition = useCallback(() => {
    switchingMode.current = false;
  }, []);

  useEffect(() => {
    if (!switchingMode.current) return;

    panelTranslateY.set(reduceMotion ? 0 : PANEL_TRAVEL);
    panelOpacity.set(0);
    panelTranslateY.set(
      withTiming(0, { duration: ENTER_DURATION, easing: EASE_OUT }),
    );
    panelOpacity.set(
      withDelay(
        reduceMotion ? 0 : FADE_DELAY,
        withTiming(
          1,
          {
            duration: reduceMotion ? ENTER_DURATION : ENTER_DURATION - FADE_DELAY,
            easing: EASE_OUT,
          },
          (finished) => {
            if (finished) scheduleOnRN(finishModeTransition);
          },
        ),
      ),
    );
  }, [finishModeTransition, mode, panelOpacity, panelTranslateY, reduceMotion]);

  const changeMode = (nextMode: AuthMode) => {
    if (switchingMode.current || nextMode === mode) return;

    Keyboard.dismiss();
    switchingMode.current = true;
    panelTranslateY.set(
      withTiming(reduceMotion ? 0 : PANEL_TRAVEL, {
        duration: EXIT_DURATION,
        easing: EASE_OUT,
      }, (finished) => {
        if (finished) scheduleOnRN(navigateToMode, nextMode);
      }),
    );
    panelOpacity.set(
      withDelay(
        reduceMotion ? 0 : FADE_DELAY,
        withTiming(0, {
          duration: reduceMotion ? EXIT_DURATION : EXIT_DURATION - FADE_DELAY,
          easing: EASE_OUT,
        }),
      ),
    );
  };

  /** Runs one auth call; on success the session is in SecureStore and the app opens. */
  const run = async (call: () => Promise<{ error: { code?: string; status?: number } | null }>, onSuccess = () => router.replace('/home')) => {
    if (pending) return;
    Keyboard.dismiss();
    setPending(true);
    setFeedback(null);
    try {
      const { error } = await call();
      if (__DEV__ && error) console.warn('Olympe auth error:', error, 'baseURL:', API_BASE_URL);
      if (error) setFeedback({ kind: 'error', text: errorText(error) });
      else onSuccess();
    } catch {
      setFeedback({ kind: 'error', text: NETWORK_ERROR });
    } finally {
      setPending(false);
    }
  };

  const submit = () => {
    const trimmedEmail = email.trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (useOtp) {
      if (!validEmail) {
        setFeedback({ kind: 'error', text: 'Vérifiez votre adresse e-mail.' });
        return;
      }
      if (!otpSent) {
        void run(
          () => authClient.emailOtp.sendVerificationOtp({ email: trimmedEmail, type: 'sign-in' }),
          () => {
            setOtpSent(true);
            setFeedback({ kind: 'info', text: 'Un code à 6 chiffres vient d’être envoyé à votre adresse e-mail.' });
          },
        );
        return;
      }
      if (!/^\d{6}$/.test(otp)) {
        setFeedback({ kind: 'error', text: 'Entrez le code à 6 chiffres reçu par e-mail.' });
        return;
      }
      void run(() => authClient.signIn.emailOtp({ email: trimmedEmail, otp }));
      return;
    }

    if ((isRegister && !fullName.trim()) || !validEmail || password.length < 8) {
      setFeedback({
        kind: 'error',
        text: 'Vérifiez votre nom, votre adresse e-mail et votre mot de passe (8 caractères minimum).',
      });
      return;
    }
    void run(() =>
      isRegister
        ? authClient.signUp.email({ name: fullName.trim(), email: trimmedEmail, password })
        : authClient.signIn.email({ email: trimmedEmail, password }),
    );
  };

  const signInWithGoogle = () =>
    void run(
      () => authClient.signIn.social({ provider: 'google', callbackURL: '/home' }),
      // The browser may have been closed without signing in: open the app only with a session.
      () => void authClient.getSession().then(({ data }) => data && router.replace('/home')),
    );

  const switchMethod = () => {
    setMethod((current) => (current === 'otp' ? 'password' : 'otp'));
    setOtp('');
    setOtpSent(false);
    setFeedback(null);
  };

  /** A guest session when the server answers; offline, the app still opens without one. */
  const continueAsGuest = async () => {
    if (pending) return;
    setPending(true);
    try {
      await authClient.signIn.anonymous();
    } catch {
      // Offline: everything in the app works without an account.
    } finally {
      setPending(false);
      router.replace('/home');
    }
  };

  return (
    <View style={styles.root}>
      <Image source={HERO_BACKGROUND} resizeMode="cover" style={styles.backgroundImage} />
      <View pointerEvents="none" style={styles.photoTint} />

      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoiding}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View entering={entryAnimation} style={styles.heroCopy}>
              <Text style={styles.wordmark}>Olympe</Text>
              <Text style={styles.heroTitle}>
                L’inclusion,{'\n'}à travers le digital.
              </Text>
              <Text style={styles.heroSubtitle}>Un espace pensé pour chacun.</Text>
            </Animated.View>

            <Animated.View
              style={[
                styles.panel,
                panelAnimatedStyle,
                {
                  backgroundColor: panelBackground,
                  paddingBottom: Math.max(insets.bottom, Spacing.four),
                },
              ]}
            >
                <Text style={[styles.panelTitle, { color: theme.text }]}>
                  {isRegister ? 'Créer un compte' : 'Connexion'}
                </Text>
                <Text style={[styles.panelDescription, { color: theme.textSecondary }]}>
                  {isRegister
                    ? 'Rejoignez Olympe et accédez à votre espace.'
                    : 'Accédez à votre espace Olympe.'}
                </Text>

                {isRegister && (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.text }]}>Nom complet</Text>
                    <TextInput
                      accessibilityLabel="Nom complet"
                      autoCapitalize="words"
                      autoComplete="name"
                      onChangeText={setFullName}
                      placeholder="Votre nom"
                      placeholderTextColor={theme.textSecondary}
                      returnKeyType="next"
                      style={[
                        styles.input,
                        { backgroundColor: inputBackground, borderColor: theme.backgroundSelected, color: theme.text },
                      ]}
                      value={fullName}
                    />
                  </View>
                )}

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>Adresse e-mail</Text>
                  <TextInput
                    accessibilityLabel="Adresse e-mail"
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect={false}
                    keyboardType="email-address"
                    onChangeText={setEmail}
                    placeholder="nom@exemple.com"
                    placeholderTextColor={theme.textSecondary}
                    returnKeyType="next"
                    style={[
                      styles.input,
                      { backgroundColor: inputBackground, borderColor: theme.backgroundSelected, color: theme.text },
                    ]}
                    textContentType="emailAddress"
                    value={email}
                  />
                </View>

                {useOtp ? (
                  otpSent && (
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: theme.text }]}>Code reçu par e-mail</Text>
                      <TextInput
                        accessibilityLabel="Code reçu par e-mail"
                        autoComplete="one-time-code"
                        keyboardType="number-pad"
                        maxLength={6}
                        onChangeText={(value) => setOtp(value.replace(/\D/g, ''))}
                        onSubmitEditing={submit}
                        placeholder="123456"
                        placeholderTextColor={theme.textSecondary}
                        returnKeyType="done"
                        style={[
                          styles.input,
                          { backgroundColor: inputBackground, borderColor: theme.backgroundSelected, color: theme.text },
                        ]}
                        textContentType="oneTimeCode"
                        value={otp}
                      />
                    </View>
                  )
                ) : (
                  <View style={styles.fieldGroup}>
                    <View style={styles.passwordLabelRow}>
                      <Text style={[styles.fieldLabel, { color: theme.text }]}>Mot de passe</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                        accessibilityState={{ selected: passwordVisible }}
                        hitSlop={8}
                        onPress={() => setPasswordVisible((visible) => !visible)}
                      >
                        <Text style={styles.passwordToggle}>{passwordVisible ? 'Masquer' : 'Afficher'}</Text>
                      </Pressable>
                    </View>
                    <TextInput
                      accessibilityLabel="Mot de passe"
                      autoCapitalize="none"
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      onChangeText={setPassword}
                      onSubmitEditing={submit}
                      placeholder="8 caractères minimum"
                      placeholderTextColor={theme.textSecondary}
                      returnKeyType="done"
                      secureTextEntry={!passwordVisible}
                      style={[
                        styles.input,
                        { backgroundColor: inputBackground, borderColor: theme.backgroundSelected, color: theme.text },
                      ]}
                      textContentType={isRegister ? 'newPassword' : 'password'}
                      value={password}
                    />
                  </View>
                )}

                {feedback && (
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[
                      styles.feedback,
                      { color: feedback.kind === 'error' ? '#b42318' : theme.textSecondary },
                    ]}
                  >
                    {feedback.text}
                  </Text>
                )}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ busy: pending, disabled: pending }}
                  disabled={pending}
                  onPress={submit}
                  style={({ pressed }) => [styles.submitButton, { opacity: pending ? 0.6 : pressed ? 0.86 : 1 }]}
                >
                  <Text style={styles.submitButtonText}>
                    {pending
                      ? 'Patientez…'
                      : isRegister
                        ? 'Créer mon compte'
                        : useOtp
                          ? otpSent
                            ? 'Se connecter avec le code'
                            : 'Recevoir un code'
                          : 'Accéder à Olympe'}
                  </Text>
                </Pressable>

                {!isRegister && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={switchMethod}
                    style={({ pressed }) => [styles.guestLink, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <Text style={styles.modeLink}>
                      {useOtp ? 'Utiliser un mot de passe' : 'Recevoir un code par e-mail'}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  accessibilityRole="button"
                  disabled={pending}
                  onPress={signInWithGoogle}
                  style={({ pressed }) => [
                    styles.googleButton,
                    { borderColor: theme.backgroundSelected, backgroundColor: inputBackground, opacity: pressed ? 0.86 : 1 },
                  ]}
                >
                  <Text style={[styles.googleButtonText, { color: theme.text }]}>Continuer avec Google</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="link"
                  disabled={pending}
                  onPress={() => void continueAsGuest()}
                  style={({ pressed }) => [styles.guestLink, { opacity: pressed ? 0.65 : 1 }]}
                >
                  <Text style={styles.modeLink}>Continuer sans compte</Text>
                </Pressable>

                {/* TODO: remove after presentation; development-only auth bypass. */}
                {__DEV__ && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.replace('/home')}
                    style={({ pressed }) => [styles.guestLink, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <Text style={styles.modeLink}>Mode démo</Text>
                  </Pressable>
                )}

                <View style={styles.modePrompt}>
                  <Text style={[styles.modePromptText, { color: theme.textSecondary }]}>
                    {isRegister ? 'Déjà un compte ?' : 'Pas encore de compte ?'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => changeMode(isRegister ? 'login' : 'register')}
                    style={({ pressed }) => [styles.modeLinkTarget, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <Text style={styles.modeLink}>
                      {isRegister ? 'Se connecter' : 'Créer un compte'}
                    </Text>
                  </Pressable>
                </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f4f4f4',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
    width: undefined,
    height: undefined,
  },
  photoTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 30, 37, 0.22)',
  },
  safeArea: {
    flex: 1,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  heroCopy: {
    minHeight: 238,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  wordmark: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: Spacing.two,
    textShadowColor: 'rgba(0, 0, 0, 0.32)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 1 },
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 34,
    lineHeight: 39,
    fontWeight: '700',
    letterSpacing: -0.8,
    textShadowColor: 'rgba(0, 0, 0, 0.32)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 2 },
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 15,
    lineHeight: 22,
    marginTop: Spacing.two,
    textShadowColor: 'rgba(0, 0, 0, 0.32)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 1 },
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  panelTitle: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  panelDescription: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: Spacing.one,
    marginBottom: Spacing.three,
  },
  fieldGroup: {
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  fieldLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordToggle: {
    color: '#3c87f7',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    minHeight: 44,
    textAlignVertical: 'center',
  },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  feedback: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: Spacing.three,
  },
  submitButton: {
    minHeight: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3c87f7',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  googleButton: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  googleButtonText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  guestLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  modePrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.three,
    minHeight: 44,
  },
  modePromptText: {
    fontSize: 14,
    lineHeight: 20,
  },
  modeLinkTarget: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  modeLink: {
    color: '#3c87f7',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
});
