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
import { TextInput, Button, HelperText, Searchbar, Switch, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Farmer Form validations schema
const farmerSchema = yup.object().shape({
  name: yup.string().required('Full Name is required'),
  mobile: yup
    .string()
    .matches(/^[0-9]{10}$/, 'Mobile must be exactly 10 digits')
    .required('Mobile number is required'),
  address: yup.string().required('Address is required'),
  village: yup.string().required('Village is required'),
  aadhaar: yup
    .string()
    .matches(/^[0-9]{12}$/, 'Aadhaar Card must be exactly 12 digits')
    .required('Aadhaar number is required'),
  bankName: yup.string().required('Bank Name is required'),
  accountNumber: yup.string().required('Account Number is required'),
  ifsc: yup
    .string()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Format must be valid IFSC (e.g. SBIN0123456)')
    .required('IFSC code is required'),
});

const INITIAL_MOCK_FARMERS = [
  {
    id: 'FMR-1001',
    name: 'Rajesh Kumar',
    mobile: '9876543210',
    address: 'Sweet Farms, Block A',
    village: 'Rampur',
    aadhaar: '123456789012',
    bankName: 'State Bank of India',
    accountNumber: '304561002345',
    ifsc: 'SBIN0001234',
    status: true,
  },
  {
    id: 'FMR-1002',
    name: 'Hari Singh',
    mobile: '9988776655',
    address: 'Green Meadows, Gali 2',
    village: 'Jaipur Rural',
    aadhaar: '987654321098',
    bankName: 'Punjab National Bank',
    accountNumber: '023400150002874',
    ifsc: 'PUNB0023400',
    status: true,
  },
  {
    id: 'FMR-1003',
    name: 'Suresh Patel',
    mobile: '8877665544',
    address: 'Dairy Colony, House 5',
    village: 'Kheda',
    aadhaar: '456789123045',
    bankName: 'Bank of Baroda',
    accountNumber: '102938475610',
    ifsc: 'BARB0KHEDAA',
    status: false,
  }
];

export default function FarmersScreen() {
  const [farmers, setFarmers] = useState([]);
  const [filteredFarmers, setFilteredFarmers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals & form state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingFarmer, setEditingFarmer] = useState(null);
  const [farmerStatus, setFarmerStatus] = useState(true);

  // Pagination states
  const [pageSize, setPageSize] = useState(10);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(farmerSchema),
    defaultValues: {
      name: '',
      mobile: '',
      address: '',
      village: '',
      aadhaar: '',
      bankName: '',
      accountNumber: '',
      ifsc: '',
    },
  });

  // Dynamic search triggers
  useEffect(() => {
    const list = farmers.filter(f => 
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.village.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredFarmers(list);
  }, [searchQuery, farmers]);

  // Load/subscribe to database
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setFarmers(INITIAL_MOCK_FARMERS);
      setFilteredFarmers(INITIAL_MOCK_FARMERS);
      setLoading(false);
      return;
    }

    setLoading(true);
    // Simple ordered query
    const q = query(collection(db, 'farmers'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbFarmers = [];
      snapshot.forEach(docSnap => {
        dbFarmers.push({
          uid: docSnap.id,
          ...docSnap.data()
        });
      });
      setFarmers(dbFarmers);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const openAddModal = () => {
    setEditingFarmer(null);
    setFarmerStatus(true);
    reset({
      name: '',
      mobile: '',
      address: '',
      village: '',
      aadhaar: '',
      bankName: '',
      accountNumber: '',
      ifsc: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (farmer) => {
    setEditingFarmer(farmer);
    setFarmerStatus(farmer.status);
    reset({
      name: farmer.name,
      mobile: farmer.mobile,
      address: farmer.address,
      village: farmer.village,
      aadhaar: farmer.aadhaar,
      bankName: farmer.bankName,
      accountNumber: farmer.accountNumber,
      ifsc: farmer.ifsc,
    });
    setModalVisible(true);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setModalVisible(false);

    try {
      if (editingFarmer) {
        // Edit flow
        if (isFirebaseConfigured && db) {
          const docRef = doc(db, 'farmers', editingFarmer.uid);
          await updateDoc(docRef, {
            ...data,
            status: farmerStatus
          });
        } else {
          // Mock Edit mutation
          setFarmers(prev => prev.map(f => 
            f.id === editingFarmer.id ? { ...f, ...data, status: farmerStatus } : f
          ));
        }
        Alert.alert('Success', 'Farmer profile updated successfully.');
      } else {
        // Create flow
        const newId = `FMR-${Math.floor(1000 + Math.random() * 9000)}`;
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'farmers'), {
            id: newId,
            ...data,
            status: farmerStatus
          });
        } else {
          // Mock Add mutation
          const newFarmer = {
            id: newId,
            ...data,
            status: farmerStatus
          };
          setFarmers(prev => [newFarmer, ...prev]);
        }
        Alert.alert('Success', `Farmer registered with ID: ${newId}`);
      }
    } catch (err) {
      Alert.alert('Error', 'Operation failed. Try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (farmer) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete farmer: ${farmer.name} (${farmer.id})?\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Farmer',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              if (isFirebaseConfigured && db) {
                await deleteDoc(doc(db, 'farmers', farmer.uid));
              } else {
                // Mock Delete mutation
                setFarmers(prev => prev.filter(f => f.id !== farmer.id));
              }
              Alert.alert('Deleted', 'Farmer profile removed.');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete farmer.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const loadMoreData = () => {
    // Pagination multiplier
    if (pageSize < filteredFarmers.length) {
      setPageSize(prev => prev + 5);
    }
  };

  const renderFarmerItem = ({ item }) => (
    <View style={styles.farmerCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.farmerName}>{item.name}</Text>
          <Text style={styles.farmerId}>{item.id}</Text>
        </View>
        <Chip
          selected={false}
          style={[styles.statusChip, { backgroundColor: item.status ? 'rgba(52, 199, 89, 0.08)' : 'rgba(255, 90, 95, 0.08)' }]}
          textStyle={{ color: item.status ? COLORS.success : COLORS.error, fontWeight: '700', fontSize: 11 }}
        >
          {item.status ? 'Active' : 'Inactive'}
        </Chip>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="phone-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.mobile}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.village} • {item.address}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="card-account-details-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>Aadhaar: {item.aadhaar}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="bank-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.bankName} - A/C: {item.accountNumber}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <Button
          mode="outlined"
          compact
          onPress={() => openEditModal(item)}
          textColor={COLORS.primary}
          style={styles.actionBtn}
          labelStyle={styles.btnLabel}
        >
          Edit Profile
        </Button>
        <Button
          mode="outlined"
          compact
          onPress={() => handleDelete(item)}
          textColor={COLORS.error}
          style={styles.actionBtn}
          labelStyle={styles.btnLabel}
        >
          Delete
        </Button>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Search and Action bar */}
      <View style={styles.searchBarContainer}>
        <Searchbar
          placeholder="Search by name, ID or village..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          placeholderTextColor={COLORS.placeholder}
          elevation={1}
        />
        <TouchableOpacity style={styles.addButton} onPress={openAddModal} activeOpacity={0.8}>
          <LinearGradient
            colors={COLORS.gradients.primaryButton}
            style={styles.gradientAdd}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <MaterialCommunityIcons name="plus" size={24} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Main listings */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Querying farmers database...</Text>
        </View>
      ) : filteredFarmers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="account-search-outline" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>No Farmers Found</Text>
          <Text style={styles.emptySubtitle}>Try adjusting your search query or add a new record.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredFarmers.slice(0, pageSize)}
          renderItem={renderFarmerItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.2}
          ListFooterComponent={() => (
            pageSize < filteredFarmers.length ? (
              <Button mode="text" onPress={loadMoreData} style={styles.loadMoreBtn}>
                Load More Records
              </Button>
            ) : null
          )}
        />
      )}

      {/* Add / Edit Form Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header Modal */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingFarmer ? 'Edit Farmer Profile' : 'Register New Farmer'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Name */}
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Full Name"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.name}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.name && <Text style={styles.formError}>{errors.name.message}</Text>}

              {/* Mobile */}
              <Controller
                control={control}
                name="mobile"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Mobile Number (10 digits)"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.mobile}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                    maxLength={10}
                  />
                )}
              />
              {errors.mobile && <Text style={styles.formError}>{errors.mobile.message}</Text>}

              {/* Village */}
              <Controller
                control={control}
                name="village"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Village Name"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.village}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.village && <Text style={styles.formError}>{errors.village.message}</Text>}

              {/* Address */}
              <Controller
                control={control}
                name="address"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Full Address details"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.address}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.address && <Text style={styles.formError}>{errors.address.message}</Text>}

              {/* Aadhaar */}
              <Controller
                control={control}
                name="aadhaar"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Aadhaar Card Number (12 digits)"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.aadhaar}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                    maxLength={12}
                  />
                )}
              />
              {errors.aadhaar && <Text style={styles.formError}>{errors.aadhaar.message}</Text>}

              {/* Bank Details section Header */}
              <Text style={styles.formSectionTitle}>Bank Account Profile</Text>

              {/* Bank Name */}
              <Controller
                control={control}
                name="bankName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Bank Name (e.g. HDFC Bank)"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.bankName}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.bankName && <Text style={styles.formError}>{errors.bankName.message}</Text>}

              {/* Account Number */}
              <Controller
                control={control}
                name="accountNumber"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Account Number"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.accountNumber}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.accountNumber && <Text style={styles.formError}>{errors.accountNumber.message}</Text>}

              {/* IFSC Code */}
              <Controller
                control={control}
                name="ifsc"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="IFSC Code (e.g. HDFC0001234)"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={(text) => onChange(text.toUpperCase())}
                    value={value}
                    error={!!errors.ifsc}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                    autoCapitalize="characters"
                  />
                )}
              />
              {errors.ifsc && <Text style={styles.formError}>{errors.ifsc.message}</Text>}

              {/* Status Switch */}
              <View style={styles.statusSwitchRow}>
                <Text style={styles.switchLabel}>Farmer Status (Active)</Text>
                <Switch
                  value={farmerStatus}
                  onValueChange={setFarmerStatus}
                  color={COLORS.primary}
                />
              </View>

              {/* Action buttons */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
              >
                {editingFarmer ? 'Save Changes' : 'Register Farmer'}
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
    backgroundColor: COLORS.background, // Pure white background throughout
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  searchBar: {
    flex: 1,
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
  },
  searchInput: {
    minHeight: 48,
  },
  addButton: {
    marginLeft: SPACING.sm,
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.soft,
  },
  gradientAdd: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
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
  farmerCard: {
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
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    paddingBottom: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  farmerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '800',
  },
  farmerId: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statusChip: {
    height: 24,
    justifyContent: 'center',
  },
  cardBody: {
    paddingVertical: SPACING.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    marginLeft: SPACING.sm,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingTop: SPACING.xs,
    marginTop: SPACING.xs,
  },
  actionBtn: {
    marginLeft: SPACING.xs,
    borderColor: COLORS.border,
  },
  btnLabel: {
    fontWeight: '700',
    fontSize: 11,
  },
  loadMoreBtn: {
    marginVertical: SPACING.sm,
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
    fontSize: 20,
  },
  modalScroll: {
    paddingBottom: 40,
  },
  modalInput: {
    marginBottom: SPACING.xs,
    backgroundColor: COLORS.background,
  },
  formError: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 11,
    marginBottom: SPACING.xs,
    paddingLeft: 4,
  },
  formSectionTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
    color: COLORS.primaryDark,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 2,
  },
  statusSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.md,
    paddingHorizontal: 4,
  },
  switchLabel: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
    justifyContent: 'center',
  },
});
