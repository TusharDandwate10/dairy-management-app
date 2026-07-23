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

// Employee Form validations schema
const employeeSchema = yup.object().shape({
  name: yup.string().required('Employee Name is required'),
  role: yup.string().required('Job Role / Designation is required'),
  salary: yup
    .number()
    .typeError('Salary must be a valid number')
    .positive('Salary must be a positive number')
    .required('Salary is required'),
  mobile: yup
    .string()
    .matches(/^[0-9]{10}$/, 'Mobile must be exactly 10 digits')
    .required('Mobile number is required'),
});

const INITIAL_MOCK_EMPLOYEES = [
  {
    id: 'EMP-3001',
    name: 'Vijay Deshmukh',
    role: 'Milk Collector',
    salary: 15000,
    mobile: '9567891234',
  },
  {
    id: 'EMP-3002',
    name: 'Meena Iyer',
    role: 'Accountant Manager',
    salary: 28000,
    mobile: '8567891234',
  },
  {
    id: 'EMP-3003',
    name: 'Ramesh Sawant',
    role: 'Delivery Driver',
    salary: 12000,
    mobile: '7567891234',
  }
];

export default function EmployeesScreen() {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals & form state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  // Pagination states
  const [pageSize, setPageSize] = useState(10);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(employeeSchema),
    defaultValues: {
      name: '',
      role: '',
      salary: '',
      mobile: '',
    },
  });

  // Dynamic search triggers
  useEffect(() => {
    const list = employees.filter(e => 
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredEmployees(list);
  }, [searchQuery, employees]);

  // Load/subscribe to database
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setEmployees(INITIAL_MOCK_EMPLOYEES);
      setFilteredEmployees(INITIAL_MOCK_EMPLOYEES);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'employees'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbEmployees = [];
      snapshot.forEach(docSnap => {
        dbEmployees.push({
          uid: docSnap.id,
          ...docSnap.data()
        });
      });
      setEmployees(dbEmployees);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const openAddModal = () => {
    setEditingEmployee(null);
    reset({
      name: '',
      role: '',
      salary: '',
      mobile: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);
    reset({
      name: employee.name,
      role: employee.role,
      salary: String(employee.salary),
      mobile: employee.mobile,
    });
    setModalVisible(true);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setModalVisible(false);

    try {
      if (editingEmployee) {
        // Edit flow
        if (isFirebaseConfigured && db) {
          const docRef = doc(db, 'employees', editingEmployee.uid);
          await updateDoc(docRef, { ...data });
        } else {
          // Mock Edit mutation
          setEmployees(prev => prev.map(e => 
            e.id === editingEmployee.id ? { ...e, ...data } : e
          ));
        }
        Alert.alert('Success', 'Employee profile updated successfully.');
      } else {
        // Create flow
        const newId = `EMP-${Math.floor(3000 + Math.random() * 9000)}`;
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'employees'), {
            id: newId,
            ...data
          });
        } else {
          // Mock Add mutation
          const newEmployee = {
            id: newId,
            ...data
          };
          setEmployees(prev => [newEmployee, ...prev]);
        }
        Alert.alert('Success', `Employee registered with ID: ${newId}`);
      }
    } catch (err) {
      Alert.alert('Error', 'Operation failed. Try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (employee) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete employee: ${employee.name} (${employee.id})?\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Employee',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              if (isFirebaseConfigured && db) {
                await deleteDoc(doc(db, 'employees', employee.uid));
              } else {
                // Mock Delete mutation
                setEmployees(prev => prev.filter(e => e.id !== employee.id));
              }
              Alert.alert('Deleted', 'Employee profile removed.');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete employee.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const loadMoreData = () => {
    if (pageSize < filteredEmployees.length) {
      setPageSize(prev => prev + 5);
    }
  };

  const renderEmployeeItem = ({ item }) => (
    <View style={styles.employeeCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.employeeName}>{item.name}</Text>
          <Text style={styles.employeeId}>{item.id}</Text>
        </View>
        <View style={styles.roleContainer}>
          <Text style={styles.roleText}>{item.role}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="phone-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>{item.mobile}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons name="cash-multiple" size={16} color={COLORS.textSecondary} />
          <Text style={styles.infoText}>Salary: ₹{Number(item.salary).toLocaleString()}/month</Text>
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
          placeholder="Search by name, ID or designation..."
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
          <Text style={styles.loaderText}>Querying employee directory...</Text>
        </View>
      ) : filteredEmployees.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="account-search-outline" size={60} color={COLORS.placeholder} />
          <Text style={styles.emptyHeading}>No Employees Found</Text>
          <Text style={styles.emptySubtitle}>Try adjusting your search query or add a new record.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredEmployees.slice(0, pageSize)}
          renderItem={renderEmployeeItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.2}
          ListFooterComponent={() => (
            pageSize < filteredEmployees.length ? (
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
                {editingEmployee ? 'Edit Employee Profile' : 'Register New Employee'}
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
                    label="Employee Name"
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

              {/* Role */}
              <Controller
                control={control}
                name="role"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Role / Designation (e.g. Staff)"
                    mode="outlined"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.role}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.role && <Text style={styles.formError}>{errors.role.message}</Text>}

              {/* Salary */}
              <Controller
                control={control}
                name="salary"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Monthly Salary Amount"
                    mode="outlined"
                    keyboardType="numeric"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    error={!!errors.salary}
                    activeOutlineColor={COLORS.primary}
                    outlineColor={COLORS.border}
                    style={styles.modalInput}
                  />
                )}
              />
              {errors.salary && <Text style={styles.formError}>{errors.salary.message}</Text>}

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

              {/* Action buttons */}
              <Button
                mode="contained"
                onPress={handleSubmit(onSubmit)}
                style={styles.submitBtn}
                buttonColor={COLORS.primary}
              >
                {editingEmployee ? 'Save Changes' : 'Register Employee'}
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
  employeeCard: {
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
  employeeName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '800',
  },
  employeeId: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
  },
  roleContainer: {
    backgroundColor: COLORS.pastel.blue,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  roleText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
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
