import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { TextInput, Button, Card, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Yup validation rules for expenses logging
const expenseSchema = yup.object().shape({
  amount: yup
    .number()
    .typeError('Amount must be a valid number')
    .positive('Amount must be greater than zero')
    .required('Amount is required'),
  category: yup.string().required('Category selection is required'),
  description: yup
    .string()
    .min(3, 'Detail must be at least 3 characters')
    .required('Expense details/notes are required'),
});

const CATEGORIES = [
  { label: 'Salaries', value: 'Salaries', icon: 'account-cash' },
  { label: 'Fuel', value: 'Fuel', icon: 'gas-station' },
  { label: 'Animal Feed', value: 'Animal Feed', icon: 'sprout' },
  { label: 'Utilities', value: 'Utilities', icon: 'flash' },
  { label: 'Maintenance', value: 'Maintenance', icon: 'wrench' },
  { label: 'Other', value: 'Other', icon: 'dots-horizontal' },
];

const INITIAL_MOCK_EXPENSES = [
  { id: 'EXP-1', category: 'Animal Feed', amount: 450.0, description: 'Purchased 10 bags dry cattle feed', timestamp: new Date(Date.now() - 3600000 * 5) },
  { id: 'EXP-2', category: 'Fuel', amount: 85.5, description: 'Diesel fuel for pickup transport truck', timestamp: new Date(Date.now() - 3600000 * 24) },
  { id: 'EXP-3', category: 'Utilities', amount: 120.0, description: 'Power grid electricity charge for chillers', timestamp: new Date(Date.now() - 3600000 * 48) },
];

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Other');
  
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(expenseSchema),
    defaultValues: {
      amount: '',
      category: 'Other',
      description: '',
    },
  });

  // Calculate dynamic expense sum total
  const totalExpenses = expenses.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  // Sync with Firestore collection
  useEffect(() => {
    let unsubExpenses = () => {};

    if (!isFirebaseConfigured || !db) {
      setExpenses(INITIAL_MOCK_EXPENSES);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(collection(db, 'expenses'), orderBy('timestamp', 'desc'));
    unsubExpenses = onSnapshot(q, (snapshot) => {
      const dbExpenses = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        let timestampVal = new Date();
        if (data.timestamp) {
          timestampVal = data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
        }
        dbExpenses.push({
          uid: docSnap.id,
          ...data,
          timestamp: timestampVal
        });
      });
      setExpenses(dbExpenses);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsubExpenses;
  }, []);

  const openAddModal = () => {
    setSelectedCategory('Other');
    reset({
      amount: '',
      category: 'Other',
      description: '',
    });
    setAddModalVisible(true);
  };

  const selectCategory = (categoryVal) => {
    setSelectedCategory(categoryVal);
    setValue('category', categoryVal);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setAddModalVisible(false);

    try {
      const record = {
        amount: parseFloat(data.amount),
        category: data.category,
        description: data.description,
        timestamp: isFirebaseConfigured ? serverTimestamp() : new Date()
      };

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'expenses'), record);
      } else {
        setExpenses(prev => [
          { uid: `EXP-${Math.random()}`, ...record, timestamp: new Date() },
          ...prev
        ]);
      }
      Alert.alert('Success', `Expense of $${record.amount.toFixed(2)} logged successfully.`);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to store expense.');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category) => {
    const cat = CATEGORIES.find(c => c.value === category);
    return cat ? cat.icon : 'dots-horizontal';
  };

  const renderExpenseItem = ({ item }) => (
    <View style={styles.expenseCard}>
      <View style={styles.cardHeader}>
        <View style={styles.categoryBadge}>
          <MaterialCommunityIcons name={getCategoryIcon(item.category)} size={18} color={COLORS.primaryDark} style={{ marginRight: 6 }} />
          <Text style={styles.categoryLabel}>{item.category}</Text>
        </View>
        <Text style={styles.amountText}>-${parseFloat(item.amount).toFixed(2)}</Text>
      </View>
      <Text style={styles.descriptionText}>{item.description}</Text>
      <View style={styles.cardFooter}>
        <MaterialCommunityIcons name="calendar" size={13} color={COLORS.placeholder} />
        <Text style={styles.timestampText}>{item.timestamp?.toLocaleString()}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Total expense metric card header */}
      <Card style={styles.metricsCard}>
        <LinearGradient
          colors={COLORS.gradients.headerCard}
          style={styles.gradientHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.metricsLabel}>Aggregate Operational Debits</Text>
          <Text style={styles.metricsVal}>${totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          <Text style={styles.metricsSubText}>Real-time synchronization with ledger books</Text>
        </LinearGradient>
      </Card>

      {/* Add expense button trigger */}
      <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.8}>
        <LinearGradient
          colors={COLORS.gradients.primaryButton}
          style={styles.gradientBtn}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <MaterialCommunityIcons name="calculator" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={styles.addBtnText}>Log New Operational Cost</Text>
        </LinearGradient>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Expenditure Logs Registry</Text>

      {/* Expenses lists */}
      {loading && expenses.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Syncing expense registers...</Text>
        </View>
      ) : expenses.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="cash-register" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>Registry Ledger Unfilled</Text>
          <Text style={styles.emptySubtitle}>Log center operations billing logs to calculate expenditures.</Text>
        </View>
      ) : (
        <FlatList
          data={expenses}
          renderItem={renderExpenseItem}
          keyExtractor={(item) => item.uid || item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal - Log Expense form */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>File Account Expenditure</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              
              {/* Category picker tiles */}
              <Text style={styles.inputTitle}>Choose Cost Category</Text>
              <View style={styles.categoriesGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.value}
                    style={[
                      styles.categoryTile,
                      selectedCategory === cat.value && styles.categoryTileSelected,
                    ]}
                    onPress={() => selectCategory(cat.value)}
                  >
                    <MaterialCommunityIcons
                      name={cat.icon}
                      size={24}
                      color={selectedCategory === cat.value ? '#FFFFFF' : COLORS.textPrimary}
                    />
                    <Text
                      style={[
                        styles.categoryTileText,
                        selectedCategory === cat.value && styles.categoryTileTextSelected,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Amount input */}
              <View style={styles.inputRow}>
                <Controller
                  control={control}
                  name="amount"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Spent Amount ($ USD)"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.amount}
                      textColor={COLORS.textPrimary}
                      activeOutlineColor={COLORS.primary}
                      outlineColor={COLORS.border}
                      style={styles.formInput}
                    />
                  )}
                />
                {errors.amount && <Text style={styles.formError}>{errors.amount.message}</Text>}
              </View>

              {/* Description input */}
              <View style={styles.inputRow}>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Expense Description & Details"
                      mode="outlined"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.description}
                      textColor={COLORS.textPrimary}
                      activeOutlineColor={COLORS.primary}
                      outlineColor={COLORS.border}
                      style={styles.formInput}
                      placeholder="e.g. Paid salaries to delivery crew, diesel for truck"
                    />
                  )}
                />
                {errors.description && <Text style={styles.formError}>{errors.description.message}</Text>}
              </View>

              {/* Confirm submit button */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
              >
                Log Approved Expenditure
              </Button>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
  },
  metricsCard: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    elevation: 3,
  },
  gradientHeader: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
    textTransform: 'uppercase',
  },
  metricsVal: {
    ...TYPOGRAPHY.heading,
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '900',
    marginVertical: 4,
  },
  metricsSubText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.65)',
  },
  addBtn: {
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
    ...SHADOWS.soft,
  },
  gradientBtn: {
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    ...TYPOGRAPHY.buttonText,
    fontSize: 14,
  },
  sectionTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: SPACING.md,
    color: COLORS.textPrimary,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    ...TYPOGRAPHY.body,
    marginTop: SPACING.sm,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyHeading: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 18,
    fontWeight: '800',
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  listContent: {
    paddingBottom: 20,
  },
  expenseCard: {
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    ...SHADOWS.soft,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 144, 226, 0.08)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  categoryLabel: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 12,
    fontWeight: '800',
  },
  amountText: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '850',
    color: COLORS.error,
    fontSize: 15,
  },
  descriptionText: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  timestampText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    height: '80%',
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    paddingBottom: SPACING.md,
    marginBottom: SPACING.md,
  },
  modalTitle: {
    ...TYPOGRAPHY.subHeading,
    fontSize: 18,
  },
  modalScroll: {
    paddingBottom: 40,
  },
  inputTitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  categoryTile: {
    width: '31%',
    height: 70,
    backgroundColor: COLORS.secondaryBackground,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    padding: 4,
  },
  categoryTileSelected: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  categoryTileText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  categoryTileTextSelected: {
    color: '#FFFFFF',
  },
  inputRow: {
    marginBottom: SPACING.md,
  },
  formInput: {
    backgroundColor: COLORS.background,
  },
  formError: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 11,
    marginTop: 2,
    paddingLeft: 4,
  },
  submitBtn: {
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    justifyContent: 'center',
    ...SHADOWS.soft,
    marginTop: SPACING.md,
  },
});
