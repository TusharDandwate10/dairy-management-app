import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING } from '../../theme/colors';

export default function CustomSidebar(props) {
  const { user, logout } = useAuth();
  const { state, navigation } = props;
  const activeRouteName = state.routeNames[state.index];

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to log out of the Dairy Management System?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive', 
          onPress: async () => {
            try {
              navigation.closeDrawer();
              await logout();
            } catch (error) {
              Alert.alert('Error', 'Logout operation failed.');
            }
          }
        }
      ]
    );
  };

  // Nav items corresponding to the roadmap phases
  const menuItems = [
    { name: 'Dashboard', label: 'Dashboard', icon: 'view-dashboard-outline' },
    { name: 'Farmers', label: 'Farmers Portal', icon: 'account-multiple-outline' },
    { name: 'Customers', label: 'Customers Portal', icon: 'account-group-outline' },
    { name: 'Employees', label: 'Employees Hub', icon: 'briefcase-outline' },
    { name: 'MilkCollection', label: 'Milk Collection', icon: 'water-outline' },
    { name: 'Inventory', label: 'Inventory & Stock', icon: 'warehouse' },
    { name: 'Sales', label: 'Retail Sales', icon: 'cart-outline' },
    { name: 'Expenses', label: 'Expense Manager', icon: 'wallet-outline' },
    { name: 'Reports', label: 'Reports & Analytics', icon: 'chart-bar' },
    { name: 'Settings', label: 'System Settings', icon: 'cog-outline' },
  ];

  const navigateTo = (routeName) => {
    const unlockedRoutes = [
      'Dashboard',
      'Farmers',
      'Customers',
      'Employees',
      'MilkCollection',
      'Inventory',
      'Sales',
      'Expenses',
      'Reports',
      'Settings',
    ];
    
    if (unlockedRoutes.includes(routeName)) {
      navigation.navigate(routeName);
    } else {
      Alert.alert(
        'Feature Locked',
        `${routeName} module will be unlocked in later phases (Phase 4+) of the development roadmap.`,
        [{ text: 'Dismiss' }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} forceInset={{ top: 'always', horizontal: 'never' }}>
      {/* Sidebar Profile Card Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons name="cow" size={26} color={COLORS.primary} />
          </View>
          <View style={styles.titleColumn}>
            <Text style={styles.brandTitle}>Dairy System</Text>
            <Text style={styles.brandSubtitle}>Management Suite</Text>
          </View>
        </View>

        <View style={styles.profileContainer}>
          <Text style={styles.roleLabel}>Logged In As:</Text>
          <Text style={styles.emailLabel} numberOfLines={1}>
            {user?.email || 'admin@dairy.com'}
          </Text>
        </View>
      </View>

      {/* Menu Links */}
      <ScrollView contentContainerStyle={styles.scrollList} showsVerticalScrollIndicator={false}>
        {menuItems.map((item, index) => {
          const isActive = activeRouteName === item.name;
          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                isActive && styles.menuItemActive,
              ]}
              onPress={() => navigateTo(item.name)}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={22}
                color={isActive ? COLORS.primary : COLORS.textSecondary}
                style={styles.menuIcon}
              />
              <Text
                style={[
                  styles.menuLabel,
                  isActive && styles.menuLabelActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Bottom Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="logout" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Sign Out Account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // Pure white background throughout
  },
  header: {
    padding: SPACING.md,
    backgroundColor: COLORS.secondaryBackground,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  titleColumn: {
    marginLeft: SPACING.sm,
  },
  brandTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 16,
  },
  brandSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  profileContainer: {
    marginTop: SPACING.xs,
  },
  roleLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  emailLabel: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
    color: COLORS.primaryDark,
  },
  scrollList: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: 4,
  },
  menuItemActive: {
    backgroundColor: COLORS.pastel.blue,
  },
  menuIcon: {
    marginRight: SPACING.md,
  },
  menuLabel: {
    ...TYPOGRAPHY.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  menuLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  footer: {
    padding: SPACING.md,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: 'rgba(255, 90, 95, 0.06)',
  },
  logoutText: {
    ...TYPOGRAPHY.bodyHighlight,
    color: COLORS.error,
    fontWeight: '700',
    marginLeft: SPACING.sm,
    fontSize: 14,
  },
});
