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
import { TextInput, Button, SegmentedButtons, Card, Divider, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, onSnapshot, query, orderBy, limit, serverTimestamp, doc, getDoc, setDoc, updateDoc, addDoc, getDocs } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Yup schema for stock alterations
const adjustmentSchema = yup.object().shape({
  quantity: yup
    .number()
    .typeError('Quantity must be a valid number')
    .positive('Quantity must be greater than zero')
    .required('Quantity is required'),
  reason: yup
    .string()
    .min(3, 'Reason must be at least 3 characters')
    .required('Reason / Note is required'),
});

const INITIAL_MOCK_STOCK = {
  cow: 1450,
  buf: 1000
};

const INITIAL_MOCK_LOGS = [
  { id: 'LOG-1', type: 'collection', milkType: 'Cow', quantity: 12.5, entity: 'Rajesh Kumar', timestamp: new Date(Date.now() - 3600000 * 2) },
  { id: 'LOG-2', type: 'sale', milkType: 'Buffalo', quantity: -4.5, entity: 'Sunita Sharma', timestamp: new Date(Date.now() - 3600000 * 6) },
  { id: 'LOG-3', type: 'adjustment', milkType: 'Cow', quantity: -15.0, entity: 'Manual Audit (Wastage / Spill)', timestamp: new Date(Date.now() - 3600000 * 12) }
];

export default function InventoryScreen() {
  const [stock, setStock] = useState({ cow: 0, buf: 0 });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);

  // Form custom state selector
  const [milkType, setMilkType] = useState('Cow');
  const [adjType, setAdjType] = useState('Add'); // 'Add' (restock) or 'Deduct' (wastage/spill)

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(adjustmentSchema),
    defaultValues: {
      quantity: '',
      reason: ''
    }
  });

  // Load Inventory Stock & Transaction Records
  useEffect(() => {
    let unsubInventory = () => {};

    if (!isFirebaseConfigured || !db) {
      setStock(INITIAL_MOCK_STOCK);
      setLogs(INITIAL_MOCK_LOGS);
      setLoading(false);
      return;
    }

    setLoading(true);

    // 1. Subscribe to inventory stock levels
    unsubInventory = onSnapshot(collection(db, 'inventory'), (snapshot) => {
      let cowQty = 0;
      let bufQty = 0;
      snapshot.forEach(docSnap => {
        const id = docSnap.id;
        const data = docSnap.data();
        if (id === 'cow_milk') {
          cowQty = parseFloat(data.quantity || 0);
        } else if (id === 'buffalo_milk') {
          bufQty = parseFloat(data.quantity || 0);
        }
      });
      setStock({ cow: cowQty, buf: bufQty });
    }, (err) => console.error("Error loading inventory stats:", err));

    // 2. Fetch recent collections & sales & adjustments to compile ledger
    const compileLedger = async () => {
      try {
        const collSnap = await getDocs(query(collection(db, 'milk_collection'), orderBy('timestamp', 'desc'), limit(15)));
        const salesSnap = await getDocs(query(collection(db, 'sales'), orderBy('timestamp', 'desc'), limit(15)));
        const adjSnap = await getDocs(query(collection(db, 'inventory_adjustments'), orderBy('timestamp', 'desc'), limit(15)));

        const fetchedLogs = [];

        collSnap.forEach(docSnap => {
          const data = docSnap.data();
          fetchedLogs.push({
            id: docSnap.id,
            type: 'collection',
            milkType: data.milkType,
            quantity: data.quantity,
            entity: `Farmer: ${data.farmerName}`,
            timestamp: data.timestamp ? (data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp)) : new Date()
          });
        });

        salesSnap.forEach(docSnap => {
          const data = docSnap.data();
          fetchedLogs.push({
            id: docSnap.id,
            type: 'sale',
            milkType: data.milkType,
            quantity: -data.quantity,
            entity: `Customer: ${data.customerName}`,
            timestamp: data.timestamp ? (data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp)) : new Date()
          });
        });

        adjSnap.forEach(docSnap => {
          const data = docSnap.data();
          fetchedLogs.push({
            id: docSnap.id,
            type: 'adjustment',
            milkType: data.milkType,
            quantity: data.quantity,
            entity: `Adjustment: ${data.reason}`,
            timestamp: data.timestamp ? (data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp)) : new Date()
          });
        });

        // Merge & Sort newest first
        fetchedLogs.sort((a, b) => b.timestamp - a.timestamp);
        setLogs(fetchedLogs.slice(0, 20));
      } catch (err) {
        console.error("Error compiling ledger sheets:", err);
      } finally {
        setLoading(false);
      }
    };
    compileLedger();

    return () => {
      unsubInventory();
    };
  }, [addModalVisible]); // Re-compile when adjustments modal closes!

  const openAddModal = () => {
    setMilkType('Cow');
    setAdjType('Add');
    reset({
      quantity: '',
      reason: ''
    });
    setAddModalVisible(true);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setAddModalVisible(false);

    const rawQty = parseFloat(data.quantity);
    const qtyChange = adjType === 'Add' ? rawQty : -rawQty;

    try {
      const adjRef = collection(db, 'inventory_adjustments');
      const docRecord = {
        milkType,
        quantity: qtyChange,
        reason: data.reason,
        timestamp: isFirebaseConfigured ? serverTimestamp() : new Date()
      };

      if (isFirebaseConfigured && db) {
        // Save log
        await addDoc(adjRef, docRecord);

        // Update inventory doc
        const invDocId = milkType === 'Cow' ? 'cow_milk' : 'buffalo_milk';
        const invRef = doc(db, 'inventory', invDocId);
        const invSnap = await getDoc(invRef);
        if (invSnap.exists()) {
          const currentQty = parseFloat(invSnap.data().quantity || 0);
          await updateDoc(invRef, {
            quantity: Math.max(0, currentQty + qtyChange),
            lastUpdated: serverTimestamp()
          });
        } else {
          await setDoc(invRef, {
            name: milkType === 'Cow' ? 'Cow Milk Stock' : 'Buffalo Milk Stock',
            quantity: Math.max(0, qtyChange),
            lastUpdated: serverTimestamp()
          });
        }
      } else {
        // Offiline mock updates
        const targetKey = milkType === 'Cow' ? 'cow' : 'buf';
        setStock(prev => ({
          ...prev,
          [targetKey]: Math.max(0, prev[targetKey] + qtyChange)
        }));
        
        setLogs(prev => [
          {
            id: `LOG-${Math.random()}`,
            type: 'adjustment',
            milkType,
            quantity: qtyChange,
            entity: `Adjustment: ${data.reason}`,
            timestamp: new Date()
          },
          ...prev
        ]);
      }
      Alert.alert('Stock Adjusted', `Inventory changed successfully for ${milkType} Milk.`);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not apply adjustment.');
    } finally {
      setLoading(false);
    }
  };

  const getLedgerIconName = (type) => {
    switch (type) {
      case 'collection': return 'plus-circle-outline';
      case 'sale': return 'minus-circle-outline';
      default: return 'alert-circle-outline';
    }
  };

  const getLedgerIconColor = (qty) => {
    return qty > 0 ? COLORS.success : COLORS.error;
  };

  const renderLogItem = ({ item }) => (
    <View style={styles.logCard}>
      <View style={styles.logLeft}>
        <MaterialCommunityIcons 
          name={getLedgerIconName(item.type)} 
          size={24} 
          color={getLedgerIconColor(item.quantity)} 
        />
        <View style={styles.logInfo}>
          <Text style={styles.logEntity}>{item.entity}</Text>
          <Text style={styles.logMeta}>{item.milkType} Milk • {item.timestamp?.toLocaleString()}</Text>
        </View>
      </View>
      <Text style={[styles.logQty, { color: getLedgerIconColor(item.quantity) }]}>
        {item.quantity > 0 ? `+${item.quantity.toFixed(1)} L` : `${item.quantity.toFixed(1)} L`}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Top Cards for Milk stocks */}
      <View style={styles.stockSummaryContainer}>
        <Card style={[styles.stockCard, { marginRight: SPACING.md }]}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="cow" size={24} color={COLORS.primary} />
              <Text style={styles.cardLabel}>Cow Milk Stock</Text>
            </View>
            <Text style={styles.cardValue}>{stock.cow.toFixed(1)} L</Text>
          </Card.Content>
        </Card>

        <Card style={styles.stockCard}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="water" size={24} color={COLORS.primaryDark} />
              <Text style={styles.cardLabel}>Buffalo Stock</Text>
            </View>
            <Text style={styles.cardValue}>{stock.buf.toFixed(1)} L</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Adjust Button */}
      <TouchableOpacity style={styles.adjustBtn} onPress={openAddModal} activeOpacity={0.8}>
        <LinearGradient
          colors={COLORS.gradients.primaryButton}
          style={styles.gradientBtn}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <MaterialCommunityIcons name="plus-minus-box" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={styles.adjustBtnText}>Manually Adjust Stock Levels</Text>
        </LinearGradient>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Transactional Inventory Log</Text>

      {/* Ledger list */}
      {loading && logs.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Syncing stock records...</Text>
        </View>
      ) : logs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="warehouse" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>Warehouse Ledger Empty</Text>
          <Text style={styles.emptySubtitle}>Log collections or sales transactions to record stock movements.</Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          renderItem={renderLogItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal - Manual Adjustment */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manual Stock Correction</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              
              {/* Milk Type segments */}
              <View style={styles.selectorWrapper}>
                <Text style={styles.inputTitle}>Choose Milk Category</Text>
                <SegmentedButtons
                  value={milkType}
                  onValueChange={setMilkType}
                  buttons={[
                    { value: 'Cow', label: 'Cow Milk', icon: 'cow' },
                    { value: 'Buffalo', label: 'Buffalo Milk', icon: 'water' },
                  ]}
                  style={styles.segmentedButtons}
                />
              </View>

              {/* Adjust Type segment */}
              <View style={styles.selectorWrapper}>
                <Text style={styles.inputTitle}>Select Adjustment Action</Text>
                <SegmentedButtons
                  value={adjType}
                  onValueChange={setAdjType}
                  buttons={[
                    { value: 'Add', label: 'Add Stock (audit gain)', icon: 'plus-circle' },
                    { value: 'Deduct', label: 'Deduct (waste / spill)', icon: 'minus-circle' },
                  ]}
                  style={styles.segmentedButtons}
                />
              </View>

              {/* Quantity */}
              <View style={styles.inputRow}>
                <Controller
                  control={control}
                  name="quantity"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Quantity (Liters)"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.quantity}
                      textColor={COLORS.textPrimary}
                      activeOutlineColor={COLORS.primary}
                      outlineColor={COLORS.border}
                      style={styles.formInput}
                    />
                  )}
                />
                {errors.quantity && <Text style={styles.formError}>{errors.quantity.message}</Text>}
              </View>

              {/* Reason / Notes */}
              <View style={styles.inputRow}>
                <Controller
                  control={control}
                  name="reason"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Audit Reason / Correction Note"
                      mode="outlined"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.reason}
                      textColor={COLORS.textPrimary}
                      activeOutlineColor={COLORS.primary}
                      outlineColor={COLORS.border}
                      style={styles.formInput}
                      placeholder="e.g. Spillage during transfer, Audit count correction"
                    />
                  )}
                />
                {errors.reason && <Text style={styles.formError}>{errors.reason.message}</Text>}
              </View>

              {/* Confirm submit button */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
              >
                Apply Inventory Adjustment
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
  stockSummaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  stockCard: {
    flex: 1,
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardLabel: {
    ...TYPOGRAPHY.caption,
    marginLeft: 6,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  cardValue: {
    ...TYPOGRAPHY.heading,
    fontSize: 22,
    fontWeight: '800',
  },
  adjustBtn: {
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
  adjustBtnText: {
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
  logCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    ...SHADOWS.soft,
  },
  logLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  logEntity: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '700',
  },
  logMeta: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  logQty: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 14,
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
    height: '75%',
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
  selectorWrapper: {
    marginBottom: SPACING.lg,
  },
  inputTitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    textTransform: 'uppercase',
  },
  segmentedButtons: {
    width: '100%',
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
