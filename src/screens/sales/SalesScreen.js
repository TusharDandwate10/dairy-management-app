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
import { TextInput, Button, HelperText, Searchbar, SegmentedButtons, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { getSettings } from '../../services/settings/settingsService';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Validation validation schema for Retail Sales
const salesSchema = yup.object().shape({
  quantity: yup
    .number()
    .typeError('Quantity must be a valid number')
    .positive('Quantity must be greater than zero')
    .required('Quantity is required'),
  pricePerLiter: yup
    .number()
    .typeError('Price per liter must be a valid number')
    .positive('Price must be greater than zero')
    .required('Price per liter is required'),
});

const MOCK_CUSTOMERS = [
  { id: 'CST-2001', name: 'Amit Verma', mobile: '9123456789', address: 'Apartment 402, Royal Residency' },
  { id: 'CST-2002', name: 'Sunita Sharma', mobile: '8123456789', address: 'Villa 14, Lotus Green Colony' },
  { id: 'CST-2003', name: 'Vikram Malhotra', mobile: '7123456789', address: 'Shop No. 5, Central Market Area' }
];

const INITIAL_MOCK_SALES = [
  {
    id: 'SAL-5001',
    customerId: 'CST-2001',
    customerName: 'Amit Verma',
    milkType: 'Cow',
    quantity: 2.0,
    pricePerLiter: 50.0,
    totalAmount: 100.0,
    timestamp: new Date(Date.now() - 3600000 * 3), // 3 hours ago
  },
  {
    id: 'SAL-5002',
    customerId: 'CST-2002',
    customerName: 'Sunita Sharma',
    milkType: 'Buffalo',
    quantity: 4.5,
    pricePerLiter: 70.0,
    totalAmount: 315.0,
    timestamp: new Date(Date.now() - 3600000 * 6), // 6 hours ago
  }
];

export default function SalesScreen() {
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pricing, setPricing] = useState({
    cowRetailPrice: 50.0,
    bufRetailPrice: 70.0,
  });

  // Modal Open states
  const [customerModalVisible, setCustomerModalVisible] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [addModalVisible, setAddModalVisible] = useState(false);

  // Form custom selectors
  const [milkType, setMilkType] = useState('Cow');

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(salesSchema),
    defaultValues: {
      quantity: '',
      pricePerLiter: '50.00', // Default cow rate
    },
  });

  // Watch inputs for dynamic calculations
  const watchQty = watch('quantity', '');
  const watchPrice = watch('pricePerLiter', '50.00');

  const [liveTotal, setLiveTotal] = useState(0);

  // Set default sale rates when switching Milk Types
  useEffect(() => {
    if (milkType === 'Cow') {
      setValue('pricePerLiter', pricing.cowRetailPrice.toFixed(2));
    } else {
      setValue('pricePerLiter', pricing.bufRetailPrice.toFixed(2));
    }
  }, [milkType, pricing]);

  // Recalculate totals
  useEffect(() => {
    const qty = parseFloat(watchQty) || 0;
    const price = parseFloat(watchPrice) || 0;
    setLiveTotal(qty * price);
  }, [watchQty, watchPrice]);

  // Load clients and historic sales sync
  useEffect(() => {
    let unsubCustomers = () => {};
    let unsubSales = () => {};

    const loadPricesConf = async () => {
      try {
        const config = await getSettings();
        setPricing({
          cowRetailPrice: config.cowRetailPrice,
          bufRetailPrice: config.bufRetailPrice,
        });
      } catch (err) {
        console.log("Could not load sales prices config", err);
      }
    };
    loadPricesConf();

    if (!isFirebaseConfigured || !db) {
      setCustomers(MOCK_CUSTOMERS);
      setSales(INITIAL_MOCK_SALES);
      setLoading(false);
      return;
    }

    setLoading(true);

    // 1. Subscribe to Customer listings
    const custQuery = query(collection(db, 'customers'), orderBy('name'));
    unsubCustomers = onSnapshot(custQuery, (snapshot) => {
      const dbCust = [];
      snapshot.forEach(docSnap => {
        dbCust.push({
          uid: docSnap.id,
          ...docSnap.data()
        });
      });
      setCustomers(dbCust);
    }, (err) => console.error("Error fetching customers client list:", err));

    // 2. Subscribe to Sales records
    const salesQuery = query(collection(db, 'sales'), orderBy('timestamp', 'desc'));
    unsubSales = onSnapshot(salesQuery, (snapshot) => {
      const dbSales = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        let timestampVal = new Date();
        if (data.timestamp) {
          timestampVal = data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
        }
        dbSales.push({
          uid: docSnap.id,
          ...data,
          timestamp: timestampVal
        });
      });
      setSales(dbSales);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => {
      unsubCustomers();
      unsubSales();
    };
  }, []);

  const openAddModal = () => {
    setSelectedCustomer(null);
    setMilkType('Cow');
    reset({
      quantity: '',
      pricePerLiter: '50.00',
    });
    setAddModalVisible(true);
  };

  const selectCustomer = (client) => {
    setSelectedCustomer(client);
    setCustomerModalVisible(false);
  };

  const onSubmit = async (data) => {
    if (!selectedCustomer) {
      Alert.alert('Selection Error', 'Please select a retail buyer/customer.');
      return;
    }

    setLoading(true);
    setAddModalVisible(false);

    const qty = parseFloat(data.quantity);
    const price = parseFloat(data.pricePerLiter);
    const amount = qty * price;
    const newId = `SAL-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const record = {
        id: newId,
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name,
        milkType,
        quantity: qty,
        pricePerLiter: price,
        totalAmount: parseFloat(amount.toFixed(2)),
        timestamp: isFirebaseConfigured ? serverTimestamp() : new Date()
      };

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'sales'), record);

        // Dynamic stock inventory decrement
        const invDocId = milkType === 'Cow' ? 'cow_milk' : 'buffalo_milk';
        const invRef = doc(db, 'inventory', invDocId);
        try {
          const invSnap = await getDoc(invRef);
          if (invSnap.exists()) {
            const currentQty = parseFloat(invSnap.data().quantity || 0);
            await updateDoc(invRef, {
              quantity: Math.max(0, currentQty - qty),
              lastUpdated: serverTimestamp()
            });
          } else {
            await setDoc(invRef, {
              name: milkType === 'Cow' ? 'Cow Milk Stock' : 'Buffalo Milk Stock',
              quantity: 0,
              lastUpdated: serverTimestamp()
            });
          }
        } catch (invErr) {
          console.log("Could not update inventory doc:", invErr);
        }
      } else {
        // Mock data logic
        setSales(prev => [
          { ...record, timestamp: new Date() },
          ...prev
        ]);
      }
      Alert.alert('Invoiced', `Sales invoice saved for ${selectedCustomer.name}.\nTotal Bill: $${amount.toFixed(2)}`);
    } catch (err) {
      console.error("Sales Save Error:", err);
      Alert.alert('Error', 'Could not record invoice.');
    } finally {
      setLoading(false);
    }
  };

  // Search Filter customers
  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.id.toLowerCase().includes(customerSearch.toLowerCase()) ||
    (c.address && c.address.toLowerCase().includes(customerSearch.toLowerCase()))
  );

  const renderSalesItem = ({ item }) => (
    <View style={styles.salesCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.customerName}>{item.customerName}</Text>
          <Text style={styles.customerId}>{item.customerId}</Text>
        </View>
        <Chip
          selected={false}
          style={[styles.typeChip, { backgroundColor: item.milkType === 'Cow' ? 'rgba(74, 144, 226, 0.08)' : 'rgba(110, 198, 255, 0.15)' }]}
          textStyle={{ color: COLORS.primaryDark, fontWeight: '700', fontSize: 11 }}
        >
          {item.milkType}
        </Chip>
      </View>

      <View style={styles.cardDetails}>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Dispatched Qty</Text>
          <Text style={styles.detailVal}>{item.quantity.toFixed(1)} L</Text>
        </View>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Price/L</Text>
          <Text style={styles.detailVal}>${item.pricePerLiter.toFixed(2)}</Text>
        </View>
        <View style={[styles.detailBox, { alignItems: 'flex-end' }]}>
          <Text style={styles.detailLabel}>Total Bill</Text>
          <Text style={styles.amountVal}>${item.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <MaterialCommunityIcons name="receipt" size={13} color={COLORS.textSecondary} />
        <Text style={styles.timestamp}>
          {item.timestamp?.toLocaleString() || 'Syncing...'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Top Banner layout */}
      <View style={styles.headerBanner}>
        <Text style={styles.headerSubtitle}>Billing & Operations</Text>
        <Text style={styles.headerTitle}>Retail Sales & Invoices</Text>

        <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.8}>
          <LinearGradient
            colors={COLORS.gradients.primaryButton}
            style={styles.gradientBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <MaterialCommunityIcons name="cart-plus" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.addBtnText}>Create Sales Invoice</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Main invoices list */}
      {loading && sales.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Syncing retail sales register...</Text>
        </View>
      ) : sales.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="cart-off" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>No Invoices Generated</Text>
          <Text style={styles.emptySubtitle}>Log your retail customer milk deliveries to compile sales statistics.</Text>
        </View>
      ) : (
        <FlatList
          data={sales}
          renderItem={renderSalesItem}
          keyExtractor={(item) => item.uid || item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal - Select Customer */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={customerModalVisible}
        onRequestClose={() => setCustomerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentSmall}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Retail Client</Text>
              <TouchableOpacity onPress={() => setCustomerModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Searchbar
              placeholder="Search by client name, ID..."
              onChangeText={setCustomerSearch}
              value={customerSearch}
              style={styles.searchBar}
              inputStyle={styles.searchInput}
              placeholderTextColor={COLORS.placeholder}
              elevation={1}
            />

            {filteredCustomers.length === 0 ? (
              <View style={styles.emptyListModal}>
                <Text style={styles.emptyText}>No registered active customers found.</Text>
              </View>
            ) : (
              <FlatList
                data={filteredCustomers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.customerSelectRow}
                    onPress={() => selectCustomer(item)}
                  >
                    <View>
                      <Text style={styles.modalCustomerName}>{item.name}</Text>
                      <Text style={styles.modalCustomerSubText}>{item.id} • Mobile: {item.mobile}</Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.primary} />
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Modal - New Sales invoice Form */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Generate Bill Invoice</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              
              {/* Select Customer Trigger */}
              <TouchableOpacity
                style={styles.customerPickerTrigger}
                onPress={() => setCustomerModalVisible(true)}
                activeOpacity={0.7}
              >
                <View style={styles.pickerLeft}>
                  <MaterialCommunityIcons name="account-search-outline" size={24} color={COLORS.primary} />
                  <View style={styles.pickerTextColumn}>
                    <Text style={styles.pickerLabel}>Retail Customer</Text>
                    <Text style={styles.pickerValue}>
                      {selectedCustomer ? `${selectedCustomer.name} (${selectedCustomer.id})` : 'Select buyer customer...'}
                    </Text>
                  </View>
                </View>
                <MaterialCommunityIcons name="swap-horizontal" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>

              {/* Segmented Selectors for Milk Type */}
              <View style={styles.selectorWrapper}>
                <Text style={styles.inputTitle}>Milk Category Selection</Text>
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

              {/* Price per Liter */}
              <View style={styles.inputRow}>
                <Controller
                  control={control}
                  name="pricePerLiter"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Sale Price per Liter ($/L)"
                      mode="outlined"
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      error={!!errors.pricePerLiter}
                      textColor={COLORS.textPrimary}
                      activeOutlineColor={COLORS.primary}
                      outlineColor={COLORS.border}
                      style={styles.formInput}
                    />
                  )}
                />
                {errors.pricePerLiter && <Text style={styles.formError}>{errors.pricePerLiter.message}</Text>}
              </View>

              {/* Calc Preview invoice */}
              <View style={styles.calcPreviewPanel}>
                <Text style={styles.calcTitle}>Invoice Billing Summary</Text>

                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Milk Category:</Text>
                  <Text style={styles.calcVal}>{milkType} Milk</Text>
                </View>

                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Delivery Quantity:</Text>
                  <Text style={styles.calcVal}>{(parseFloat(watchQty) || 0).toFixed(1)} L</Text>
                </View>

                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Selling Price Rate:</Text>
                  <Text style={styles.calcVal}>${(parseFloat(watchPrice) || 0).toFixed(2)}/L</Text>
                </View>

                <View style={[styles.calcRow, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 5 }]}>
                  <Text style={styles.totalLabel}>Grand Total Bill:</Text>
                  <Text style={styles.totalValueAccent}>${liveTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                </View>
              </View>

              {/* Submit button */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
                disabled={!selectedCustomer}
              >
                Log Sales Invoice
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
  },
  headerBanner: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.secondaryBackground,
  },
  headerSubtitle: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textTransform: 'uppercase',
  },
  headerTitle: {
    ...TYPOGRAPHY.subHeading,
    fontSize: 22,
    marginTop: 2,
  },
  addBtn: {
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
    overflow: 'hidden',
    marginTop: SPACING.md,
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
    padding: SPACING.md,
  },
  salesCard: {
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOWS.soft,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    paddingBottom: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  customerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 15,
    fontWeight: '800',
  },
  customerId: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  typeChip: {
    height: 24,
    justifyContent: 'center',
  },
  cardDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  detailBox: {
    flex: 1,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.placeholder,
    textTransform: 'uppercase',
  },
  detailVal: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  amountVal: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '850',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingTop: SPACING.sm,
    marginTop: SPACING.sm,
  },
  timestamp: {
    ...TYPOGRAPHY.caption,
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
  modalContentSmall: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    height: '70%',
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
  searchBar: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
    marginBottom: SPACING.md,
  },
  searchInput: {
    minHeight: 48,
  },
  emptyListModal: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body,
  },
  customerSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCustomerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '700',
  },
  modalCustomerSubText: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
    fontWeight: '600',
  },
  customerPickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.secondaryBackground,
    marginBottom: SPACING.lg,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerTextColumn: {
    marginLeft: SPACING.md,
  },
  pickerLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.placeholder,
    textTransform: 'uppercase',
  },
  pickerValue: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '750',
    color: COLORS.textPrimary,
    marginTop: 2,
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
  calcPreviewPanel: {
    backgroundColor: COLORS.secondaryBackground,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginVertical: SPACING.lg,
  },
  calcTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 14,
    color: COLORS.primaryDark,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    paddingBottom: 4,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  calcLabel: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
  },
  calcVal: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 13,
    fontWeight: '700',
  },
  totalLabel: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 14,
  },
  totalValueAccent: {
    ...TYPOGRAPHY.heading,
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  submitBtn: {
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    justifyContent: 'center',
    ...SHADOWS.soft,
    marginBottom: 20,
  },
});
