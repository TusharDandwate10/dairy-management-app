import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import FarmersScreen from '../screens/farmers/FarmersScreen';
import CustomersScreen from '../screens/customers/CustomersScreen';
import EmployeesScreen from '../screens/employees/EmployeesScreen';
import MilkCollectionScreen from '../screens/collection/MilkCollectionScreen';
import SalesScreen from '../screens/sales/SalesScreen';
import InventoryScreen from '../screens/inventory/InventoryScreen';
import ExpensesScreen from '../screens/expenses/ExpensesScreen';
import ReportsScreen from '../screens/reports/ReportsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import CustomSidebar from '../components/common/CustomSidebar';
import { COLORS } from '../theme/colors';

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomSidebar {...props} />}
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#FFFFFF',
          elevation: 2,
          shadowOpacity: 0.05,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
        },
        headerTitleStyle: {
          fontWeight: '800',
          color: COLORS.textPrimary,
          fontSize: 18,
          letterSpacing: 0.5,
        },
        headerTintColor: COLORS.primary, // Menu hamburger button gets Milk Blue
        drawerStyle: {
          width: 280,
        },
      }}
    >
      <Drawer.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{ title: 'Management Dashboard' }}
      />
      <Drawer.Screen 
        name="Farmers" 
        component={FarmersScreen} 
        options={{ title: 'Farmers Portal' }}
      />
      <Drawer.Screen 
        name="Customers" 
        component={CustomersScreen} 
        options={{ title: 'Customers Portal' }}
      />
      <Drawer.Screen 
        name="Employees" 
        component={EmployeesScreen} 
        options={{ title: 'Employees Hub' }}
      />
      <Drawer.Screen 
        name="MilkCollection" 
        component={MilkCollectionScreen} 
        options={{ title: 'Milk Collection' }}
      />
      <Drawer.Screen 
        name="Sales" 
        component={SalesScreen} 
        options={{ title: 'Retail Sales' }}
      />
      <Drawer.Screen 
        name="Inventory" 
        component={InventoryScreen} 
        options={{ title: 'Stock Inventory' }}
      />
      <Drawer.Screen 
        name="Expenses" 
        component={ExpensesScreen} 
        options={{ title: 'Expense Tracker' }}
      />
      <Drawer.Screen 
        name="Reports" 
        component={ReportsScreen} 
        options={{ title: 'Financial Reports' }}
      />
      <Drawer.Screen 
        name="Settings" 
        component={SettingsScreen} 
        options={{ title: 'System Settings' }}
      />
    </Drawer.Navigator>
  );
}
