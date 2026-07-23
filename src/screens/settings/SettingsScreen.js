import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { TextInput, Button, Card, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { getSettings, saveSettings } from '../../services/settings/settingsService';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Yup validations rules for pricing inputs and profiles
const settingsSchema = yup.object().shape({
  dairyName: yup.string().required('Dairy Name is required'),
  dairyPhone: yup.string().required('Phone number is required'),
  dairyAddress: yup.string().required('Address is required'),
  cowFatCoeff: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
  cowSnfCoeff: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
  bufFatCoeff: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
  bufSnfCoeff: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
  cowRetailPrice: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
  bufRetailPrice: yup
    .number()
    .typeError('Must be a number')
    .positive('Must be greater than zero')
    .required('Required'),
});

export default function SettingsScreen() {
  const [loading, setLoading] = useState(true);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(settingsSchema),
    defaultValues: {
      dairyName: '',
      dairyPhone: '',
      dairyAddress: '',
      cowFatCoeff: 6.0,
      cowSnfCoeff: 3.8,
      bufFatCoeff: 6.5,
      bufSnfCoeff: 4.2,
      cowRetailPrice: 50.0,
      bufRetailPrice: 70.0,
    },
  });

  // Load configuration on mount
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await getSettings();
        setValue('dairyName', config.dairyName);
        setValue('dairyPhone', config.dairyPhone);
        setValue('dairyAddress', config.dairyAddress);
        setValue('cowFatCoeff', config.cowFatCoeff);
        setValue('cowSnfCoeff', config.cowSnfCoeff);
        setValue('bufFatCoeff', config.bufFatCoeff);
        setValue('bufSnfCoeff', config.bufSnfCoeff);
        setValue('cowRetailPrice', config.cowRetailPrice);
        setValue('bufRetailPrice', config.bufRetailPrice);
      } catch (err) {
        console.error("Load settings failed:", err);
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, []);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await saveSettings(data);
      Alert.alert('Configuration Saved', 'System configurations updated successfully.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update configurations settings.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>Syncing settings profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Settings Top Info Section */}
      <View style={styles.header}>
        <MaterialCommunityIcons name="cog-outline" size={40} color={COLORS.primary} />
        <Text style={styles.title}>System Settings & Pricing</Text>
        <Text style={styles.subtitle}>Modify dairy credentials and milk rates formulas</Text>
      </View>

      {/* Dairy Profile details */}
      <Card style={styles.card}>
        <Card.Title 
          title="Dairy Identification Profile" 
          left={(props) => <MaterialCommunityIcons {...props} name="store-outline" color={COLORS.primaryDark} size={22} />}
          titleStyle={styles.cardTitle}
        />
        <Card.Content>
          <View style={styles.formRow}>
            <Controller
              control={control}
              name="dairyName"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Center / Dairy Name"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.dairyName}
                  textColor={COLORS.textPrimary}
                  activeOutlineColor={COLORS.primary}
                  outlineColor={COLORS.border}
                  style={styles.input}
                />
              )}
            />
            {errors.dairyName && <Text style={styles.formError}>{errors.dairyName.message}</Text>}
          </View>

          <View style={styles.formRow}>
            <Controller
              control={control}
              name="dairyPhone"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Corporate Phone Contact"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.dairyPhone}
                  textColor={COLORS.textPrimary}
                  activeOutlineColor={COLORS.primary}
                  outlineColor={COLORS.border}
                  style={styles.input}
                />
              )}
            />
            {errors.dairyPhone && <Text style={styles.formError}>{errors.dairyPhone.message}</Text>}
          </View>

          <View style={styles.formRow}>
            <Controller
              control={control}
              name="dairyAddress"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Center Address"
                  mode="outlined"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={!!errors.dairyAddress}
                  textColor={COLORS.textPrimary}
                  activeOutlineColor={COLORS.primary}
                  outlineColor={COLORS.border}
                  style={styles.input}
                  multiline
                />
              )}
            />
            {errors.dairyAddress && <Text style={styles.formError}>{errors.dairyAddress.message}</Text>}
          </View>
        </Card.Content>
      </Card>

      {/* Pricing multipliers */}
      <Card style={styles.card}>
        <Card.Title 
          title="Milk Payout Pricing Formulas (Fat / SNF Coeff)"
          subtitle="Formula: Price = Fat% * Coeff + SNF% * Coeff"
          left={(props) => <MaterialCommunityIcons {...props} name="calculator-variant-outline" color={COLORS.success} size={22} />}
          titleStyle={styles.cardTitle}
          subtitleStyle={styles.cardSubtitle}
        />
        <Divider style={{ marginHorizontal: 16 }} />
        <Card.Content style={{ marginTop: 12 }}>
          
          <Text style={styles.sectionLabel}>Cow Milk Pricing Parameters</Text>
          <View style={styles.inlineFields}>
            <View style={[styles.formRow, { flex: 1, marginRight: 10 }]}>
              <Controller
                control={control}
                name="cowFatCoeff"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Cow Fat Coeff"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.cowFatCoeff}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.cowFatCoeff && <Text style={styles.formError}>{errors.cowFatCoeff.message}</Text>}
            </View>

            <View style={[styles.formRow, { flex: 1 }]}>
              <Controller
                control={control}
                name="cowSnfCoeff"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Cow SNF Coeff"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.cowSnfCoeff}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.cowSnfCoeff && <Text style={styles.formError}>{errors.cowSnfCoeff.message}</Text>}
            </View>
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 12 }]}>Buffalo Milk Pricing Parameters</Text>
          <View style={styles.inlineFields}>
            <View style={[styles.formRow, { flex: 1, marginRight: 10 }]}>
              <Controller
                control={control}
                name="bufFatCoeff"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Buf Fat Coeff"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.bufFatCoeff}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.bufFatCoeff && <Text style={styles.formError}>{errors.bufFatCoeff.message}</Text>}
            </View>

            <View style={[styles.formRow, { flex: 1 }]}>
              <Controller
                control={control}
                name="bufSnfCoeff"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Buf SNF Coeff"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.bufSnfCoeff}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.bufSnfCoeff && <Text style={styles.formError}>{errors.bufSnfCoeff.message}</Text>}
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Retail Price parameters */}
      <Card style={styles.card}>
        <Card.Title 
          title="Retail Milk Sales Selling Rates" 
          subtitle="Configure default prices when generating customer bills"
          left={(props) => <MaterialCommunityIcons {...props} name="cash-register" color={COLORS.warning} size={22} />}
          titleStyle={styles.cardTitle}
          subtitleStyle={styles.cardSubtitle}
        />
        <Divider style={{ marginHorizontal: 16 }} />
        <Card.Content style={{ marginTop: 12 }}>
          <View style={styles.inlineFields}>
            <View style={[styles.formRow, { flex: 1, marginRight: 10 }]}>
              <Controller
                control={control}
                name="cowRetailPrice"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Cow Price (₹/L)"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.cowRetailPrice}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.cowRetailPrice && <Text style={styles.formError}>{errors.cowRetailPrice.message}</Text>}
            </View>

            <View style={[styles.formRow, { flex: 1 }]}>
              <Controller
                control={control}
                name="bufRetailPrice"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Buffalo Price (₹/L)"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value?.toString()}
                    error={!!errors.bufRetailPrice}
                    textColor={COLORS.textPrimary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.input}
                  />
                )}
              />
              {errors.bufRetailPrice && <Text style={styles.formError}>{errors.bufRetailPrice.message}</Text>}
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Action submit button */}
      <Button
        mode="contained"
        onPress={handleSubmit(onSubmit)}
        style={styles.submitBtn}
        buttonColor={COLORS.primary}
      >
        Update Center Settings & Pricing
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loaderText: {
    ...TYPOGRAPHY.body,
    marginTop: SPACING.sm,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.subHeading,
    fontSize: 20,
    marginTop: 6,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    fontSize: 12,
    marginTop: 2,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  card: {
    marginVertical: SPACING.sm,
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 1,
    overflow: 'hidden',
  },
  cardTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 15,
    fontWeight: '800',
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    marginTop: 1,
  },
  formRow: {
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.background,
  },
  sectionLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.placeholder,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inlineFields: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formError: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 11,
    marginTop: 2,
    paddingLeft: 4,
  },
  submitBtn: {
    marginTop: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
});
