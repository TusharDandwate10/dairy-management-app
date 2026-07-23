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
import { collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, getDocs, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { getSettings } from '../../services/settings/settingsService';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Validation validation schema for Milk Collection
const collectionSchema = yup.object().shape({
  quantity: yup
    .number()
    .typeError('Quantity must be a valid number')
    .positive('Quantity must be greater than zero')
    .required('Quantity is required'),
  fat: yup
    .number()
    .typeError('FAT must be a valid number')
    .min(1.5, 'FAT percentage is too low')
    .max(15, 'FAT percentage must be 15 or less')
    .required('FAT % is required'),
  snf: yup
    .number()
    .typeError('SNF must be a valid number')
    .min(5, 'SNF percentage is too low')
    .max(12, 'SNF percentage must be 12 or less')
    .required('SNF % is required'),
});

const MOCK_FARMERS = [
  { id: 'FMR-1001', name: 'Rajesh Kumar', village: 'Rampur', status: true },
  { id: 'FMR-1002', name: 'Hari Singh', village: 'Jaipur Rural', status: true },
  { id: 'FMR-1003', name: 'Suresh Patel', village: 'Kheda', status: false },
];

const INITIAL_MOCK_COLLECTIONS = [
  {
    id: 'COL-4001',
    farmerId: 'FMR-1001',
    farmerName: 'Rajesh Kumar',
    milkType: 'Cow',
    shift: 'Morning',
    quantity: 12.5,
    fat: 4.2,
    snf: 8.6,
    rate: 59.6,
    totalAmount: 745.0,
    timestamp: new Date(Date.now() - 3600000 * 2), // 2 hours ago
  },
  {
    id: 'COL-4002',
    farmerId: 'FMR-1002',
    farmerName: 'Hari Singh',
    milkType: 'Buffalo',
    shift: 'Morning',
    quantity: 18.0,
    fat: 6.8,
    snf: 9.0,
    rate: 82.0,
    totalAmount: 1476.0,
    timestamp: new Date(Date.now() - 3600000 * 4), // 4 hours ago
  }
];

export default function MilkCollectionScreen() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState([]);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [pricing, setPricing] = useState({
    cowFatCoeff: 6.0,
    cowSnfCoeff: 3.8,
    bufFatCoeff: 6.5,
    bufSnfCoeff: 4.2,
  });
  
  // Selection modal state
  const [farmerModalVisible, setFarmerModalVisible] = useState(false);
  const [farmerSearch, setFarmerSearch] = useState('');
  
  // Add collection modal state
  const [addModalVisible, setAddModalVisible] = useState(false);

  // Form custom selectors
  const [milkType, setMilkType] = useState('Cow');
  const [shift, setShift] = useState('Morning');

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(collectionSchema),
    defaultValues: {
      quantity: '',
      fat: '',
      snf: '',
    },
  });

  // Watch values to dynamically show calculated totals
  const watchQty = watch('quantity', '');
  const watchFat = watch('fat', '');
  const watchSnf = watch('snf', '');

  const [liveRate, setLiveRate] = useState(0);
  const [liveTotal, setLiveTotal] = useState(0);

  // Calculate live values as user types
  useEffect(() => {
    const qty = parseFloat(watchQty) || 0;
    const fat = parseFloat(watchFat) || 0;
    const snf = parseFloat(watchSnf) || 0;

    let rate = 0;
    if (fat > 0 && snf > 0) {
      if (milkType === 'Cow') {
        rate = (fat * pricing.cowFatCoeff) + (snf * pricing.cowSnfCoeff);
      } else {
        rate = (fat * pricing.bufFatCoeff) + (snf * pricing.bufSnfCoeff);
      }
    }
    setLiveRate(rate);
    setLiveTotal(qty * rate);
  }, [watchQty, watchFat, watchSnf, milkType, pricing]);

  // Load live farmers and collections sync
  useEffect(() => {
    let unsubFarmers = () => {};
    let unsubCollections = () => {};

    const loadPricing = async () => {
      try {
        const config = await getSettings();
        setPricing({
          cowFatCoeff: config.cowFatCoeff,
          cowSnfCoeff: config.cowSnfCoeff,
          bufFatCoeff: config.bufFatCoeff,
          bufSnfCoeff: config.bufSnfCoeff,
        });
      } catch (err) {
        console.log("Error loading dynamic rates:", err);
      }
    };
    loadPricing();

    if (!isFirebaseConfigured || !db) {
      setFarmers(MOCK_FARMERS);
      setCollections(INITIAL_MOCK_COLLECTIONS);
      setLoading(false);
      return;
    }

    setLoading(true);

    // 1. Subscribe to farmers to select from it
    const farmersQuery = query(collection(db, 'farmers'), orderBy('name'));
    unsubFarmers = onSnapshot(farmersQuery, (snapshot) => {
      const dbFarmers = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.status !== false) { // only show active farmers
          dbFarmers.push({
            uid: docSnap.id,
            ...data
          });
        }
      });
      setFarmers(dbFarmers);
    }, (err) => console.error("Farmers fetch in collection screen err:", err));

    // 2. Subscribe to collections
    const collectionsQuery = query(collection(db, 'milk_collection'), orderBy('timestamp', 'desc'));
    unsubCollections = onSnapshot(collectionsQuery, (snapshot) => {
      const dbCollections = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        let timestampVal = new Date();
        if (data.timestamp) {
          timestampVal = data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
        }
        dbCollections.push({
          uid: docSnap.id,
          ...data,
          timestamp: timestampVal
        });
      });
      setCollections(dbCollections);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => {
      unsubFarmers();
      unsubCollections();
    };
  }, []);

  const openAddModal = () => {
    setSelectedFarmer(null);
    setMilkType('Cow');
    setShift('Morning');
    reset({
      quantity: '',
      fat: '',
      snf: '',
    });
    setAddModalVisible(true);
  };

  const selectFarmer = (farmer) => {
    setSelectedFarmer(farmer);
    setFarmerModalVisible(false);
  };

  const onSubmit = async (data) => {
    if (!selectedFarmer) {
      Alert.alert('Selection Error', 'Please select a registered producer.');
      return;
    }
    
    setLoading(true);
    setAddModalVisible(false);

    const qty = parseFloat(data.quantity);
    const fat = parseFloat(data.fat);
    const snf = parseFloat(data.snf);
    
    // Final check rate formula
    const rate = milkType === 'Cow' 
      ? (fat * pricing.cowFatCoeff) + (snf * pricing.cowSnfCoeff) 
      : (fat * pricing.bufFatCoeff) + (snf * pricing.bufSnfCoeff);
    
    const payout = qty * rate;
    const newId = `COL-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const record = {
        id: newId,
        farmerId: selectedFarmer.id,
        farmerName: selectedFarmer.name,
        milkType,
        shift,
        quantity: qty,
        fat,
        snf,
        rate: parseFloat(rate.toFixed(2)),
        totalAmount: parseFloat(payout.toFixed(2)),
        timestamp: isFirebaseConfigured ? serverTimestamp() : new Date()
      };

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'milk_collection'), record);

        // Dynamic stock inventory increment
        const invDocId = milkType === 'Cow' ? 'cow_milk' : 'buffalo_milk';
        const invRef = doc(db, 'inventory', invDocId);
        try {
          const invSnap = await getDoc(invRef);
          if (invSnap.exists()) {
            const currentQty = parseFloat(invSnap.data().quantity || 0);
            await updateDoc(invRef, {
              quantity: currentQty + qty,
              lastUpdated: serverTimestamp()
            });
          } else {
            await setDoc(invRef, {
              name: milkType === 'Cow' ? 'Cow Milk Stock' : 'Buffalo Milk Stock',
              quantity: qty,
              lastUpdated: serverTimestamp()
            });
          }
        } catch (invErr) {
          console.log("Could not update inventory doc:", invErr);
        }
      } else {
        // Appending to mock list
        setCollections(prev => [
          { ...record, timestamp: new Date() },
          ...prev
        ]);
      }
      Alert.alert('Success', `Milk Record logged successfully!\nPay to ${selectedFarmer.name}: ₹${payout.toFixed(2)}`);
    } catch (err) {
      console.error("Save Collection Error", err);
      Alert.alert('Error', 'Failed to log milk collection.');
    } finally {
      setLoading(false);
    }
  };

  // Filter farmers in modal
  const filteredFarmers = farmers.filter(f =>
    f.name.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    f.id.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    (f.village && f.village.toLowerCase().includes(farmerSearch.toLowerCase()))
  );

  const renderCollectionItem = ({ item }) => (
    <View style={styles.recordCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.farmerName}>{item.farmerName}</Text>
          <Text style={styles.farmerId}>{item.farmerId} • {item.shift} Shift</Text>
        </View>
        <Chip
          selected={false}
          style={[styles.typeChip, { backgroundColor: item.milkType === 'Cow' ? 'rgba(74, 144, 226, 0.08)' : 'rgba(110, 198, 255, 0.15)' }]}
          textStyle={{ color: COLORS.primaryDark, fontWeight: '700', fontSize: 11 }}
        >
          {item.milkType} Milk
        </Chip>
      </View>

      <View style={styles.cardDetails}>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <Text style={styles.detailVal}>{item.quantity.toFixed(1)} L</Text>
        </View>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>FAT / SNF</Text>
          <Text style={styles.detailVal}>{item.fat.toFixed(1)}% / {item.snf.toFixed(1)}%</Text>
        </View>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Rate/L</Text>
          <Text style={styles.detailVal}>₹{item.rate.toFixed(2)}</Text>
        </View>
        <View style={[styles.detailBox, { alignItems: 'flex-end' }]}>
          <Text style={styles.detailLabel}>Amount</Text>
          <Text style={styles.payoutText}>₹{item.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <MaterialCommunityIcons name="clock-outline" size={13} color={COLORS.textSecondary} />
        <Text style={styles.timestamp}>
          {item.timestamp?.toLocaleString() || 'Syncing...'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Top Header Card Info */}
      <View style={styles.headerBanner}>
        <Text style={styles.headerSubtitle}>Operational Module</Text>
        <Text style={styles.headerTitle}>Weighing Milk Collections</Text>
        
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.8}>
          <LinearGradient
            colors={COLORS.gradients.primaryButton}
            style={styles.gradientBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <MaterialCommunityIcons name="scale-balance" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.addBtnText}>New Collection Weight</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Transaction Log Lists */}
      {loading && collections.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Syncing collection database...</Text>
        </View>
      ) : collections.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="water-off-outline" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>No Collections Recorded</Text>
          <Text style={styles.emptySubtitle}>Touch "New Collection Weight" to log milk collection data for today.</Text>
        </View>
      ) : (
        <FlatList
          data={collections}
          renderItem={renderCollectionItem}
          keyExtractor={(item) => item.uid || item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Select Farmer Slide up Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={farmerModalVisible}
        onRequestClose={() => setFarmerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentSmall}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Producer Farmer</Text>
              <TouchableOpacity onPress={() => setFarmerModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Searchbar
              placeholder="Search by name, ID..."
              onChangeText={setFarmerSearch}
              value={farmerSearch}
              style={styles.searchBar}
              inputStyle={styles.searchInput}
              placeholderTextColor={COLORS.placeholder}
              elevation={1}
            />

            {filteredFarmers.length === 0 ? (
              <View style={styles.emptyListModal}>
                <Text style={styles.emptyText}>No registered active farmers found.</Text>
              </View>
            ) : (
              <FlatList
                data={filteredFarmers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.farmerSelectRow}
                    onPress={() => selectFarmer(item)}
                  >
                    <View>
                      <Text style={styles.modalFarmerName}>{item.name}</Text>
                      <Text style={styles.modalFarmerSubText}>{item.id} • Village: {item.village}</Text>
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

      {/* Weighing Entry Form Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enter Milk Quantity & Quality</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              
              {/* Selected Farmer trigger */}
              <TouchableOpacity
                style={styles.farmerPickerTrigger}
                onPress={() => setFarmerModalVisible(true)}
                activeOpacity={0.7}
              >
                <View style={styles.pickerLeft}>
                  <MaterialCommunityIcons name="account-search-outline" size={24} color={COLORS.primary} />
                  <View style={styles.pickerTextColumn}>
                    <Text style={styles.pickerLabel}>Producer Farmer</Text>
                    <Text style={styles.pickerValue}>
                      {selectedFarmer ? `${selectedFarmer.name} (${selectedFarmer.id})` : 'Tap to select farmer...'}
                    </Text>
                  </View>
                </View>
                <MaterialCommunityIcons name="swap-horizontal" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>

              {/* Segmented Selectors for Milk Type and Shift */}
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

              <View style={styles.selectorWrapper}>
                <Text style={styles.inputTitle}>Collection Shift</Text>
                <SegmentedButtons
                  value={shift}
                  onValueChange={setShift}
                  buttons={[
                    { value: 'Morning', label: 'Morning (AM)', icon: 'weather-sunset-up' },
                    { value: 'Evening', label: 'Evening (PM)', icon: 'weather-sunset-down' },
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

              {/* FAT & SNF Inputs inline */}
              <View style={styles.inlineInputs}>
                <View style={[styles.inputRow, { flex: 1, marginRight: SPACING.md }]}>
                  <Controller
                    control={control}
                    name="fat"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        label="FAT percentage (%)"
                        mode="outlined"
                        keyboardType="numeric"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        value={value}
                        error={!!errors.fat}
                        textColor={COLORS.textPrimary}
                        activeOutlineColor={COLORS.primary}
                        outlineColor={COLORS.border}
                        style={styles.formInput}
                      />
                    )}
                  />
                  {errors.fat && <Text style={styles.formError}>{errors.fat.message}</Text>}
                </View>

                <View style={[styles.inputRow, { flex: 1 }]}>
                  <Controller
                    control={control}
                    name="snf"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        label="SNF percentage (%)"
                        mode="outlined"
                        keyboardType="numeric"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        value={value}
                        error={!!errors.snf}
                        textColor={COLORS.textPrimary}
                        activeOutlineColor={COLORS.primary}
                        outlineColor={COLORS.border}
                        style={styles.formInput}
                      />
                    )}
                  />
                  {errors.snf && <Text style={styles.formError}>{errors.snf.message}</Text>}
                </View>
              </View>

              {/* Live Calculator Payout Panel */}
              <View style={styles.calcPreviewPanel}>
                <Text style={styles.calcTitle}>Billing Transaction Preview</Text>
                
                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Milk Type Chosen:</Text>
                  <Text style={styles.calcVal}>{milkType} Milk</Text>
                </View>
                
                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Calculated Rate/Liter:</Text>
                  <Text style={styles.calcRateAccent}>₹{liveRate.toFixed(2)} / Liter</Text>
                </View>

                <View style={[styles.calcRow, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 5 }]}>
                  <Text style={styles.totalLabel}>Total Payout Estim.:</Text>
                  <Text style={styles.totalValueAccent}>₹{liveTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                </View>
              </View>

              {/* Submit Buttons */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
                disabled={!selectedFarmer}
              >
                Log weighing Collection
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
  recordCard: {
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
  farmerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 15,
    fontWeight: '800',
  },
  farmerId: {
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
  payoutText: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '850',
    color: COLORS.success,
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
    height: '85%',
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
  farmerSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalFarmerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '700',
  },
  modalFarmerSubText: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
    fontWeight: '600',
  },
  farmerPickerTrigger: {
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
  inlineInputs: {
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
  calcRateAccent: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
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
    color: COLORS.success,
  },
  submitBtn: {
    borderRadius: BORDER_RADIUS.lg,
    height: 52,
    justifyContent: 'center',
    ...SHADOWS.soft,
    marginBottom: 20,
  },
});
