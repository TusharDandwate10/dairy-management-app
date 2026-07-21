import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Card, Divider, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../services/firebase/firebaseConfig';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING, SHADOWS } from '../../theme/colors';

const MOCK_COLLECTIONS_SUM = 4850;
const MOCK_SALES_SUM = 9520;
const MOCK_EXPENSES_SUM = 1350;

const MOCK_FARMERS_LEADERBOARD = [
  { id: 'FMR-1002', name: 'Hari Singh', totalQty: 485.4, count: 12 },
  { id: 'FMR-1001', name: 'Rajesh Kumar', totalQty: 395.2, count: 9 },
  { id: 'FMR-1004', name: 'Ramesh Patel', totalQty: 320.0, count: 8 },
  { id: 'FMR-1003', name: 'Suresh Kumar', totalQty: 180.5, count: 5 }
];

export default function ReportsScreen() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    collectionsPayout: 0,
    salesRevenue: 0,
    expensesAmount: 0,
    cowQty: 0,
    bufQty: 0,
  });
  const [topFarmers, setTopFarmers] = useState([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      // Load simulator data
      setStats({
        collectionsPayout: MOCK_COLLECTIONS_SUM,
        salesRevenue: MOCK_SALES_SUM,
        expensesAmount: MOCK_EXPENSES_SUM,
        cowQty: 1250,
        bufQty: 950,
      });
      setTopFarmers(MOCK_FARMERS_LEADERBOARD);
      setLoading(false);
      return;
    }

    setLoading(true);

    const pullData = async () => {
      try {
        const collSnap = await getDocs(collection(db, 'milk_collection'));
        const salesSnap = await getDocs(collection(db, 'sales'));
        const expSnap = await getDocs(collection(db, 'expenses'));

        let collectionsPayout = 0;
        let cowQty = 0;
        let bufQty = 0;
        const farmerQtyMap = {};

        collSnap.forEach(d => {
          const data = d.data();
          const amt = parseFloat(data.totalAmount || 0);
          const qty = parseFloat(data.quantity || 0);
          collectionsPayout += amt;
          
          if (data.milkType === 'Cow') {
            cowQty += qty;
          } else {
            bufQty += qty;
          }

          if (data.farmerId) {
            if (!farmerQtyMap[data.farmerId]) {
              farmerQtyMap[data.farmerId] = {
                name: data.farmerName || 'Unknown Farmer',
                quantity: 0,
                count: 0
              };
            }
            farmerQtyMap[data.farmerId].quantity += qty;
            farmerQtyMap[data.farmerId].count += 1;
          }
        });

        let salesRevenue = 0;
        salesSnap.forEach(d => {
          salesRevenue += parseFloat(d.data().totalAmount || 0);
        });

        let expensesAmount = 0;
        expSnap.forEach(d => {
          expensesAmount += parseFloat(d.data().amount || 0);
        });

        // Map and sort farmers leaderboard
        const parsedLeaderboard = Object.keys(farmerQtyMap).map(id => ({
          id,
          name: farmerQtyMap[id].name,
          totalQty: parseFloat(farmerQtyMap[id].quantity.toFixed(1)),
          count: farmerQtyMap[id].count
        }));
        parsedLeaderboard.sort((a, b) => b.totalQty - a.totalQty);

        setStats({
          collectionsPayout,
          salesRevenue,
          expensesAmount,
          cowQty,
          bufQty
        });

        setTopFarmers(parsedLeaderboard.slice(0, 5));
      } catch (err) {
        console.error("Reports loading error:", err);
      } finally {
        setLoading(false);
      }
    };

    pullData();
  }, []);

  const netOperations = stats.salesRevenue - stats.collectionsPayout - stats.expensesAmount;
  const isProfitable = netOperations >= 0;

  // Pie chart ratio calculations
  const totalVolume = stats.cowQty + stats.bufQty || 1;
  const cowProp = stats.cowQty / totalVolume;
  const bufProp = stats.bufQty / totalVolume;

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>Compiling reports & chart vectors...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      
      {/* Header Banner */}
      <View style={styles.header}>
        <MaterialCommunityIcons name="chart-bell-curve-cumulative" size={36} color={COLORS.primary} />
        <Text style={styles.title}>Dairy Reports & Analytics</Text>
        <Text style={styles.subtitle}>Consolidated financials, inventory ratios, and producer summaries</Text>
      </View>

      {/* consolidated Profit and Loss balance card */}
      <Card style={styles.balanceCard}>
        <Card.Title 
          title="Consolidated Income Balance Sheet" 
          left={(props) => <MaterialCommunityIcons {...props} name="scale" color={COLORS.primaryDark} size={22} />}
          titleStyle={styles.cardTitle}
        />
        <Divider style={{ marginHorizontal: 16 }} />
        <Card.Content style={{ marginTop: 12 }}>
          {/* Revenue */}
          <View style={styles.finRow}>
            <View style={styles.rowLabelGroup}>
              <MaterialCommunityIcons name="arrow-up-bold-box-outline" size={20} color={COLORS.success} />
              <Text style={styles.finLabel}>Retail Sales Income</Text>
            </View>
            <Text style={[styles.finAmount, { color: COLORS.success }]}>
              +${stats.salesRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>

          {/* Collection payouts */}
          <View style={styles.finRow}>
            <View style={styles.rowLabelGroup}>
              <MaterialCommunityIcons name="arrow-down-bold-box-outline" size={20} color={COLORS.error} />
              <Text style={styles.finLabel}>Milk Collections Payout</Text>
            </View>
            <Text style={[styles.finAmount, { color: COLORS.error }]}>
              -${stats.collectionsPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>

          {/* General Operational Expenses */}
          <View style={styles.finRow}>
            <View style={styles.rowLabelGroup}>
              <MaterialCommunityIcons name="cash-remove" size={20} color={COLORS.error} />
              <Text style={styles.finLabel}>General Operational Costs</Text>
            </View>
            <Text style={[styles.finAmount, { color: COLORS.error }]}>
              -${stats.expensesAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>

          <Divider style={{ marginVertical: 12 }} />

          {/* Consolidated balance summary */}
          <View style={styles.netPremiumRow}>
            <Text style={styles.netLabel}>Net Operating Balance:</Text>
            <View style={[styles.netBadge, { backgroundColor: isProfitable ? 'rgba(46, 204, 113, 0.12)' : 'rgba(231, 76, 60, 0.12)' }]}>
              <Text style={[styles.netValText, { color: isProfitable ? COLORS.success : COLORS.error }]}>
                {isProfitable ? '+' : ''}${netOperations.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Milk Production Breakdown Chart */}
      <Card style={styles.card}>
        <Card.Title 
          title="Milk Production Category Ratio" 
          subtitle={`Total Volume Audited: ${totalVolume.toFixed(1)} Liters`}
          left={(props) => <MaterialCommunityIcons {...props} name="chart-donut-variant" color={COLORS.primary} size={22} />}
          titleStyle={styles.cardTitle}
          subtitleStyle={styles.cardSubtitle}
        />
        <Divider style={{ marginHorizontal: 16 }} />
        <Card.Content style={{ marginTop: 16 }}>
          
          {/* Custom Flex percentage bar chart */}
          <View style={styles.flexChartContainer}>
            <View style={[styles.flexChartBar, { flex: cowProp, backgroundColor: COLORS.primary }]} />
            <View style={[styles.flexChartBar, { flex: bufProp, backgroundColor: COLORS.warning }]} />
          </View>

          {/* Chart Legends */}
          <View style={styles.chartLegendsRow}>
            <View style={styles.legendBlock}>
              <View style={[styles.legendIndicator, { backgroundColor: COLORS.primary }]} />
              <View>
                <Text style={styles.legendLabel}>Cow Milk Volume</Text>
                <Text style={styles.legendStats}>{stats.cowQty.toFixed(1)} L ({(cowProp * 100).toFixed(0)}%)</Text>
              </View>
            </View>

            <View style={styles.legendBlock}>
              <View style={[styles.legendIndicator, { backgroundColor: COLORS.warning }]} />
              <View>
                <Text style={styles.legendLabel}>Buffalo Milk Volume</Text>
                <Text style={styles.legendStats}>{stats.bufQty.toFixed(1)} L ({(bufProp * 100).toFixed(0)}%)</Text>
              </View>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Top Producers Leaderboard */}
      <Card style={styles.card}>
        <Card.Title 
          title="Top Milk Producer Farmers" 
          subtitle="Ranked by total milk volume weighting delivered"
          left={(props) => <MaterialCommunityIcons {...props} name="trophy-outline" color={COLORS.warning} size={22} />}
          titleStyle={styles.cardTitle}
          subtitleStyle={styles.cardSubtitle}
        />
        <Divider style={{ marginHorizontal: 16 }} />
        <Card.Content style={{ marginTop: 12 }}>
          {topFarmers.length === 0 ? (
            <Text style={styles.emptyText}>No collection logs recorded to compile leaderboard.</Text>
          ) : (
            topFarmers.map((farmer, idx) => (
              <View key={farmer.id} style={styles.leaderboardRow}>
                <View style={styles.leaderboardLeft}>
                  {/* Avatar/Badge for placing */}
                  <Avatar.Text 
                    size={32} 
                    label={(idx + 1).toString()} 
                    style={[
                      styles.rankBadge, 
                      idx === 0 ? { backgroundColor: '#FFD700' } :
                      idx === 1 ? { backgroundColor: '#C0C0C0' } :
                      idx === 2 ? { backgroundColor: '#CD7F32' } :
                      { backgroundColor: COLORS.border }
                    ]}
                    labelStyle={{ color: idx < 3 ? '#FFFFFF' : COLORS.textPrimary, fontWeight: '800', fontSize: 13 }}
                  />
                  <View style={styles.farmerDetail}>
                    <Text style={styles.leaderboardName}>{farmer.name}</Text>
                    <Text style={styles.leaderboardId}>{farmer.id} • {farmer.count} intakes</Text>
                  </View>
                </View>
                <Text style={styles.leaderboardQty}>{farmer.totalQty.toFixed(1)} L</Text>
              </View>
            ))
          )}
        </Card.Content>
      </Card>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loaderText: {
    ...TYPOGRAPHY.body,
    marginTop: SPACING.sm,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  title: {
    ...TYPOGRAPHY.subHeading,
    fontSize: 20,
    marginTop: 6,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    fontSize: 12,
    marginTop: 2,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  balanceCard: {
    marginVertical: SPACING.sm,
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    elevation: 2,
    overflow: 'hidden',
  },
  card: {
    marginVertical: SPACING.sm,
    backgroundColor: COLORS.cards,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    elevation: 1,
    overflow: 'hidden',
  },
  cardTitle: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 15,
    fontWeight: '800',
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    marginTop: 1,
  },
  finRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  rowLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  finLabel: {
    ...TYPOGRAPHY.body,
    marginLeft: SPACING.sm,
    fontWeight: '600',
  },
  finAmount: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '750',
    fontSize: 14,
  },
  netPremiumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  netLabel: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 14,
  },
  netBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
  },
  netValText: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 16,
    fontWeight: '900',
  },
  flexChartContainer: {
    flexDirection: 'row',
    height: 24,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  flexChartBar: {
    height: '100%',
  },
  chartLegendsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  legendBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '48%',
  },
  legendIndicator: {
    width: 12,
    height: 12,
    borderRadius: 3,
    marginTop: 3,
    marginRight: SPACING.sm,
  },
  legendLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.placeholder,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  legendStats: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  leaderboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  leaderboardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankBadge: {
    marginRight: SPACING.sm,
  },
  farmerDetail: {
    marginLeft: 4,
  },
  leaderboardName: {
    ...TYPOGRAPHY.bodyHighlight,
    fontSize: 14,
    fontWeight: '700',
  },
  leaderboardId: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    marginTop: 1,
  },
  leaderboardQty: {
    ...TYPOGRAPHY.bodyHighlight,
    fontWeight: '800',
    fontSize: 14,
    color: COLORS.primaryDark,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    textAlign: 'center',
    color: COLORS.placeholder,
    marginVertical: SPACING.md,
  },
});
