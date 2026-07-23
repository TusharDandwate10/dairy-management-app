export const COLORS = {
  primary: '#4A90E2',          // Milk Blue
  primaryDark: '#2F6FD6',
  secondary: '#6EC6FF',
  background: '#FFFFFF',
  secondaryBackground: '#F8FBFF',
  surface: '#FFFDF8',
  cards: '#FCFCFC',
  border: '#D9E7F5',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  placeholder: '#9CA3AF',
  success: '#34C759',
  warning: '#FFC857',
  error: '#FF5A5F',

  // Pastel colored backgrounds for Dashboard cards
  pastel: {
    blue: 'rgba(74, 144, 226, 0.08)',    // Milk collection background tint
    green: 'rgba(52, 199, 89, 0.08)',    // Farmers background tint
    cream: 'rgba(255, 200, 87, 0.08)',    // Sales/Fat content background tint
    red: 'rgba(255, 90, 95, 0.08)',      // Expenses background tint
  },

  // Gradients arrays for expo-linear-gradient
  gradients: {
    splash: ['#FFFFFF', '#EAF5FF', '#CFE8FF'],
    primaryButton: ['#6EC6FF', '#4A90E2'],
    headerCard: ['#2F6FD6', '#4A90E2'],
  }
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12, // 12px
  xl: 16, // 16px
  round: 9999,
};

export const TYPOGRAPHY = {
  heading: {
    fontSize: 24,
    fontWeight: 'bold', // Bold
    color: COLORS.textPrimary,
  },
  subHeading: {
    fontSize: 18,
    fontWeight: 'bold', // Bold
    color: COLORS.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: '500',  // Medium
    color: COLORS.textSecondary,
  },
  bodyHighlight: {
    fontSize: 14,
    fontWeight: '500',  // Medium
    color: COLORS.textPrimary,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',  // Regular
    color: COLORS.placeholder,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',  // SemiBold
    color: '#FFFFFF',
  }
};

export const SHADOWS = {
  soft: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  medium: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 5,
  },
};

export const COMMON_STYLES = {
  screenContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  card: {
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.soft,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    paddingHorizontal: SPACING.md,
  },
};
