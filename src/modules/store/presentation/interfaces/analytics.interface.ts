export interface ItemAnalytics {
  id: string;
  name: string;
  price: number;
  category: string;
  isActive: boolean;
  createdAt: Date;
  analytics: {
    views: number;
    purchases: number;
    revenue: number;
    conversionRate: string;
  };
}

export interface CategoryDistribution {
  category: string;
  count: number;
  percentage: string;
}

export interface RevenueData {
  date: string;
  revenue: number;
  transactions: number;
  averageOrder: number;
}

export interface AnalyticsOverview {
  overview: {
    totalItems: number;
    activeItems: number;
    totalSales: number;
    totalRevenue: number;
  };
  popular: {
    topSellingItems: Array<{
      id: string;
      name: string;
      price: number;
      salesCount: number;
      revenue: number;
    }>;
  };
  trends: {
    dailySales: RevenueData[];
    categoryDistribution: CategoryDistribution[];
  };
  period: {
    from: string;
    to: string;
  };
}
