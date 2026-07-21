import { collection, getDocs, addDoc, doc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';

const MOCK_FARMERS = [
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
    status: true,
  }
];

const MOCK_CUSTOMERS = [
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

const MOCK_EMPLOYEES = [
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

const MOCK_EXPENSES = [
  { category: 'Animal Feed', amount: 450.0, description: 'Purchased 10 bags dry cattle feed', timestamp: new Date(Date.now() - 3600000 * 5) },
  { category: 'Fuel', amount: 85.5, description: 'Diesel fuel for pickup transport truck', timestamp: new Date(Date.now() - 3600000 * 24) },
  { category: 'Utilities', amount: 120.0, description: 'Power grid electricity charge for chillers', timestamp: new Date(Date.now() - 3600000 * 48) },
];

export async function seedDatabaseIfEmpty() {
  if (!isFirebaseConfigured || !db) {
    console.log('Firebase not configured, skipping auto-seed.');
    return;
  }

  try {
    // 1. Farmers Seeding
    const farmersRef = collection(db, 'farmers');
    const farmersSnap = await getDocs(farmersRef);
    if (farmersSnap.empty) {
      console.log('Seeding database farmers collection...');
      for (const farmer of MOCK_FARMERS) {
        await addDoc(farmersRef, farmer);
      }
    }

    // 2. Customers Seeding
    const customersRef = collection(db, 'customers');
    const customersSnap = await getDocs(customersRef);
    if (customersSnap.empty) {
      console.log('Seeding database customers collection...');
      for (const customer of MOCK_CUSTOMERS) {
        await addDoc(customersRef, customer);
      }
    }

    // 3. Employees Seeding
    const employeesRef = collection(db, 'employees');
    const employeesSnap = await getDocs(employeesRef);
    if (employeesSnap.empty) {
      console.log('Seeding database employees collection...');
      for (const employee of MOCK_EMPLOYEES) {
        await addDoc(employeesRef, employee);
      }
    }

    // 4. Expenses Seeding
    const expensesRef = collection(db, 'expenses');
    const expensesSnap = await getDocs(expensesRef);
    if (expensesSnap.empty) {
      console.log('Seeding database expenses collection...');
      for (const expense of MOCK_EXPENSES) {
        await addDoc(expensesRef, expense);
      }
    }

    // 5. Inventory Seeding
    const invRef = collection(db, 'inventory');
    const invSnap = await getDocs(invRef);
    if (invSnap.empty) {
      console.log('Seeding database inventory collection...');
      await setDoc(doc(db, 'inventory', 'cow_milk'), {
        name: 'Cow Milk Stock',
        quantity: 1450,
        lastUpdated: new Date()
      });
      await setDoc(doc(db, 'inventory', 'buffalo_milk'), {
        name: 'Buffalo Milk Stock',
        quantity: 1000,
        lastUpdated: new Date()
      });
    }

    console.log('Database check/seeding finished successfully.');
  } catch (err) {
    console.error('Failed to auto-seed database:', err);
  }
}
