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
import { TextInput, Button, HelperText, Searchbar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

// Customer Form validations schema
const customerSchema = yup.object().shape({
  name: yup.string().required('Customer Name is required'),
  mobile: yup
    .string()
    .matches(/^[0-9]{10}$/, 'Mobile must be exactly 10 digits')
    .required('Mobile number is required'),
  address: yup.string().required('Delivery Address is required'),
});

const INITIAL_MOCK_CUSTOMERS = [
  {
    id: 'CST-2001',
    name: 'Amit Verma',
    mobile: '9123456789',
    address: 'Apartment 402, Royal Residency',
  },
  {
    id: 'CST-2002',
    name: 'Sunita Sharma',
    mobile: '8123456789',
    address: 'Villa 14, Lotus Green Colony',
  },
  {
    id: 'CST-2003',
    name: 'Vikram Malhotra',
    mobile: '7123456789',
    address: 'Shop No. 5, Central Market Area',
  }
];

export default function CustomersScreen() {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals & form state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Pagination states
  const [pageSize, setPageSize] = useState(10);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(customerSchema),
    defaultValues: {
      name: '',
      mobile: '',
      address: '',
    },
  });

  // Dynamic search triggers
  useEffect(() => {
    const list = customers.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.address.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredCustomers(list);
  }, [searchQuery, customers]);

  // Load/subscribe to database
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setCustomers(INITIAL_MOCK_CUSTOMERS);
      setFilteredCustomers(INITIAL_MOCK_CUSTOMERS);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'customers'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbCustomers = [];
      snapshot.forEach(docSnap => {
        dbCustomers.push({
          uid: docSnap.id,
          ...docSnap.data()
        });
      });
      setCustomers(dbCustomers);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const openAddModal = () => {
    setEditingCustomer(null);
    reset({
      name: '',
      mobile: '',
      address: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    reset({
      name: customer.name,
      mobile: customer.mobile,
      address: customer.address,
    });
    setModalVisible(true);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setModalVisible(false);

    try {
      if (editingCustomer) {
        // Edit flow
        if (isFirebaseConfigured && db) {
          const docRef = doc(db, 'customers', editingCustomer.uid);
          await updateDoc(docRef, { ...data });
        } else {
          // Mock Edit mutation
          setCustomers(prev => prev.map(c => 
            c.id === editingCustomer.id ? { ...c, ...data } : c
          ));
        }
        Alert.alert('Success', 'Customer profile updated successfully.');
      } else {
        // Create flow
        const newId = `CST-${Math.floor(2000 + Math.random() * 9000)}`;
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'customers'), {
            id: newId,
            ...data
          });
        } else {
          // Mock Add mutation
          const newCustomer = {
            id: newId,
            ...data
          };
          setCustomers(prev => [newCustomer, ...prev]);
        }
        Alert.alert('Success', `Customer registered with ID: ${newId}`);
      }
    } catch (err) {
      Alert.alert('Error', 'Operation failed. Try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (customer) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete customer: ${customer.name} (${customer.id})?\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Customer',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              if (isFirebaseConfigured && db) {
                await deleteDoc(doc(db, 'customers', customer.uid));
              } else {
                // Mock Delete mutation
                setCustomers(prev => prev.filter(c => c.id !== customer.id));
              }
              Alert.alert('Deleted', 'Customer profile removed.');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete customer.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const loadMoreData = () => {
    if (pageSize < filteredCustomers.length) {
      setPageSize(prev => prev + 5);
    }
  };

  const renderCustomerItem = ({ item }) => (
    <View style={styles.customerCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.customerName}>{item.name}</Text>
          <Text style={styles.customerId}>{item.id}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="phone-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.mobile}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.address}</Text>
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
          placeholder="Search by name, ID or address..."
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
          <Text style={styles.loaderText}>Querying customers database...</Text>
        </View>
      ) : filteredCustomers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="account-search-outline" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>No Customers Found</Text>
          <Text style={styles.emptySubtitle}>Try adjusting your search query or add a new record.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredCustomers.slice(0, pageSize)}
          renderItem={renderCustomerItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.2}
          ListFooterComponent={() => (
            pageSize < filteredCustomers.length ? (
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
                {editingCustomer ? 'Edit Customer Profile' : 'Register New Customer'}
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
                    label="Customer Name"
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

              {/* Address */}
              <Controller
                control={control}
                name="address"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Delivery Address details"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.address}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                    multiline
                  />
                )}
              />
              {errors.address && <Text style={styles.formError}>{errors.address.message}</Text>}

              {/* Action buttons */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
              >
                {editingCustomer ? 'Save Changes' : 'Register Customer'}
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
  customerCard: {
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
  customerName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '800',
  },
  customerId: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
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
  submitBtn: {
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    height: 48,
    justifyContent: 'center',
  },
});
