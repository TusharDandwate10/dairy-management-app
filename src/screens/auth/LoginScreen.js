import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useAuth } from '../../context/AuthContext';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Schema validation rules using Yup
const loginSchema = yup.object().shape({
  email: yup
    .string()
    .email('Please enter a valid email address (e.g. admin@dairy.com)')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

export default function LoginScreen() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Setup form control hooks
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
    } catch (error) {
      Alert.alert(
        'Authentication Failure',
        error.message || 'Check your credentials and connection.',
        [{ text: 'Dismiss' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Reset Password',
      'Please contact system support (support@dairy.com) to request a credentials update.',
      [{ text: 'OK' }]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Branding Section */}
          <View style={styles.headerSection}>
            <View style={styles.logoCircle}>
              <MaterialCommunityIcons name="cow" size={44} color={COLORS.primary} />
            </View>
            <Text style={styles.welcomeText}>Dairy Management</Text>
            <Text style={styles.subWelcomeText}>Secure Admin Login</Text>
          </View>

          {/* Form Credentials Deck */}
          <View style={styles.formContainer}>
            {/* Email Input Field Wrapper */}
            <View style={styles.inputWrapper}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Email Address"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.email}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    placeholder="Enter email (e.g. admin@dairy.com)"
                    style={styles.input}
                    left={<TextInput.Icon icon="email-outline" color={COLORS.placeholder} />}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                  />
                )}
              />
              {errors.email && (
                <HelperText type="error" visible={true} style={styles.helperError}>
                  {errors.email.message}
                </HelperText>
              )}
            </View>

            {/* Password Input Field Wrapper */}
            <View style={styles.inputWrapper}>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Password"
                    mode="outlined"
                    secureTextEntry={!showPassword}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.password}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    placeholder="Enter password (e.g. admin123)"
                    style={styles.input}
                    left={<TextInput.Icon icon="lock-outline" color={COLORS.placeholder} />}
                    right={
                      <TextInput.Icon
                        icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        onPress={() => setShowPassword(!showPassword)}
                        color={COLORS.textSecondary}
                      />
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                )}
              />
              {errors.password && (
                <HelperText type="error" visible={true} style={styles.helperError}>
                  {errors.password.message}
                </HelperText>
              )}
            </View>

            {/* Forgot Credentials Anchor */}
            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotPasswordWrapper}
              activeOpacity={0.6}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Solid Gradient Submission Block */}
            <TouchableOpacity
              style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={COLORS.gradients.primaryButton}
                style={styles.loginGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isLoading ? (
                  <ActivityIndicator color={COLORS.background} size="small" />
                ) : (
                  <Text style={styles.loginButtonText}>Login</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Copyright footer */}
          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>© 2026 Dairy Management System</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background, // Clean white background throughout
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.lg,
  },
  headerSection: {
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.soft,
  },
  welcomeText: {
    ...TYPOGRAPHY.heading,
    fontSize: 26,
    letterSpacing: 0.5,
  },
  subWelcomeText: {
    ...TYPOGRAPHY.body,
    marginTop: SPACING.xs,
    fontWeight: '600',
  },
  formContainer: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    marginBottom: SPACING.xl,
  },
  inputWrapper: {
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.background,
  },
  helperError: {
    color: COLORS.error,
    fontWeight: '600',
    marginTop: 2,
  },
  forgotPasswordWrapper: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.lg,
  },
  forgotPasswordText: {
    ...TYPOGRAPHY.body,
    color: COLORS.primary,
    fontWeight: '700',
  },
  loginButton: {
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    overflow: 'hidden',
    marginTop: SPACING.sm,
    ...SHADOWS.soft,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    ...TYPOGRAPHY.buttonText,
  },
  footerContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  footerText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
});
