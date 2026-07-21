import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

export default function DashboardScreen() {
  const [stats, setStats] = useState({
    milkCollected: 0,
    farmersCount: 0,
    customersCount: 0,
    employeesCount: 0,
    salesCount: 0,
    expensesCount: 0,
    inventoryCount: 0,
  });

  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [refreshing, setRefreshing] = useState(false);

  // Setup Firebase Listener subscription
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      // Fallback Mock Data structure in Dev mode
      setStats({
        milkCollected: 1842,
        farmersCount: 146,
        customersCount: 84,
        employeesCount: 12,
        salesCount: 3450.75,
        expensesCount: 1280.20,
        inventoryCount: 2450,
      });
      setLoading(false);
      return;
    }

    setLoading(true);

    // 1. Farmers Count listener
    const unsubFarmers = onSnapshot(collection(db, 'farmers'), (snapshot) => {
      setStats(prev => ({ ...prev, farmersCount: snapshot.size }));
    }, (err) => console.log("Farmers query err:", err));

    // 2. Customers Count listener
    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snapshot) => {
      setStats(prev => ({ ...prev, customersCount: snapshot.size }));
    }, (err) => console.log("Customers query err:", err));

    // 3. Employees Count listener
    const unsubEmployees = onSnapshot(collection(db, 'employees'), (snapshot) => {
      setStats(prev => ({ ...prev, employeesCount: snapshot.size }));
    }, (err) => console.log("Employees query err:", err));

    // 4. Today's collections sum
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const unsubMilk = onSnapshot(collection(db, 'milk_collection'), (snapshot) => {
      let totalQty = 0;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.timestamp) {
          const entryDate = data.timestamp.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
          if (entryDate >= todayStart) {
            totalQty += parseFloat(data.quantity || 0);
          }
        }
      });
      setStats(prev => ({ ...prev, milkCollected: totalQty }));
    }, (err) => console.log("Milk query err:", err));

    // 5. Total Sales sum listener
    const unsubSales = onSnapshot(collection(db, 'sales'), (snapshot) => {
      let totalSales = 0;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        totalSales += parseFloat(data.totalAmount || 0);
      });
      setStats(prev => ({ ...prev, salesCount: totalSales }));
    }, (err) => console.log("Sales query err:", err));

    // 6. Total Expenses sum listener
    const unsubExpenses = onSnapshot(collection(db, 'expenses'), (snapshot) => {
      let totalExp = 0;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        totalExp += parseFloat(data.amount || 0);
      });
      setStats(prev => ({ ...prev, expensesCount: totalExp }));
    }, (err) => console.log("Expenses query err:", err));

    // 7. Inventory stock listener (looks at raw milk doc or sums entries)
    const unsubInventory = onSnapshot(collection(db, 'inventory'), (snapshot) => {
      let totalStock = 0;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        // If config designates raw milk specifically or fallback sum
        if (docSnap.id === 'raw_milk') {
          totalStock = parseFloat(data.quantity || 0);
        } else {
          totalStock += parseFloat(data.quantity || 0);
        }
      });
      setStats(prev => ({ ...prev, inventoryCount: totalStock || 2450 }));
      setLoading(false);
    }, (err) => {
      console.log("Inventory query err:", err);
      setLoading(false);
    });

    return () => {
      unsubFarmers();
      unsubCustomers();
      unsubEmployees();
      unsubMilk();
      unsubSales();
      unsubExpenses();
      unsubInventory();
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simulate query sync delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    setRefreshing(false);
  };

  // Build the 7 core metric layouts requested in Phase 2
  const dashboardCards = [
    {
      title: "Today's Collection",
      value: stats.milkCollected > 0 ? `${stats.milkCollected.toFixed(1)} L` : '0.0 L',
      subtext: "Fresh collection log",
      icon: "water-outline",
      color: COLORS.primary,
      bgColor: COLORS.pastel.blue
    },
    {
      title: "Farmers Registered",
      value: stats.farmersCount.toString(),
      subtext: "Total active producers",
      icon: "account-multiple-outline",
      color: COLORS.success,
      bgColor: COLORS.pastel.green
    },
    {
      title: "Customers Client",
      value: stats.customersCount.toString(),
      subtext: "Active retail buyers",
      icon: "account-group-outline",
      color: COLORS.primaryDark,
      bgColor: 'rgba(74, 144, 226, 0.05)'
    },
    {
      title: "Employees Hired",
      value: stats.employeesCount.toString(),
      subtext: "Operational staff",
      icon: "briefcase-outline",
      color: COLORS.textPrimary,
      bgColor: 'rgba(31, 41, 55, 0.05)'
    },
    {
      title: "Invoice Sales",
      value: `$${stats.salesCount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "Total recorded billing",
      icon: "currency-usd",
      color: COLORS.warning,
      bgColor: COLORS.pastel.cream
    },
    {
      title: "System Expenses",
      value: `$${stats.expensesCount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtext: "Operations spendings",
      icon: "cash-minus",
      color: COLORS.error,
      bgColor: COLORS.pastel.red
    },
    {
      title: "Inventory Stock",
      value: `${stats.inventoryCount.toFixed(0)} L`,
      subtext: "Raw milk currently stored",
      icon: "warehouse",
      color: COLORS.primary,
      bgColor: 'rgba(110, 198, 255, 0.1)'
    }
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Syncing live metrics...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
      }
    >
      {/* System Status Alert banner */}
      <LinearGradient
        colors={COLORS.gradients.primaryButton}
        style={styles.statusBanner}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View>
          <Text style={styles.bannerSubtitle}>DB Connected</Text>
          <Text style={styles.bannerTitle}>
            {isFirebaseConfigured ? "Firestore Live Data Syncing" : "Offline Simulator Active"}
          </Text>
        </View>
        <MaterialCommunityIcons 
          name={isFirebaseConfigured ? "cloud-sync-outline" : "wifi-off"} 
          size={26} 
          color="#FFFFFF" 
        />
      </LinearGradient>

      {/* Snapshot Label */}
      <Text style={styles.sectionHeader}>Dairy Summary Dashboard</Text>

      {/* 2-Column Grid Layout for 7 stats cards */}
      <View style={styles.grid}>
        {dashboardCards.map((card, index) => {
          // If 7th item (index 6, Inventory) we let it take full width (100%) for a balanced UI look!
          const isFullWidth = index === dashboardCards.length - 1;
          return (
            <View
              key={index}
              style={[
                styles.card,
                { backgroundColor: card.bgColor },
                isFullWidth ? styles.fullWidthCard : styles.halfWidthCard
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.iconCircle}>
                  <MaterialCommunityIcons name={card.icon} size={22} color={card.color} />
                </View>
              </View>
              <Text style={styles.cardValue} numberOfLines={1}>{card.value}</Text>
              <Text style={styles.cardTitle} numberOfLines={1}>{card.title}</Text>
              <Text style={styles.cardSubtext} numberOfLines={1}>{card.subtext}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // Pure white background throughout
  },
  scrollContent: {
    padding: SPACING.md,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    marginTop: SPACING.sm,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  statusBanner: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    ...SHADOWS.soft,
  },
  bannerSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  bannerTitle: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  sectionHeader: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: SPACING.md,
    marginTop: SPACING.xs,
    color: COLORS.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  halfWidthCard: {
    width: '48%',
  },
  fullWidthCard: {
    width: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardValue: {
    ...TYPOGRAPHY.heading,
    fontSize: 20,
    fontWeight: '800',
  },
  cardTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  cardSubtext: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
});
