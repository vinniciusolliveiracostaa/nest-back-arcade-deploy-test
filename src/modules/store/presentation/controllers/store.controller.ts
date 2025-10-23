import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from "@nestjs/common";
import { FindAllItemsUseCase } from "../../application/use-cases/find-all-items.use-case";
import { GetUserItemsUseCase } from "../../application/use-cases/get-user-items.use-case";
import { PurchaseItemUseCase } from "../../application/use-cases/purchase-item.use-case";
import { FindItemByIdUseCase } from "../../application/use-cases/find-item-by-id.use-case";
import { CreateItemUseCase } from "../../application/use-cases/create-item.use-case";
import { UpdateItemUseCase } from "../../application/use-cases/update-item.use-case";
import { DeleteItemUseCase } from "../../application/use-cases/delete-item.use-case";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { RolesGuard } from "../../../auth/presentation/guards/roles.guard";
import { Roles } from "../../../auth/presentation/decorators/roles.decorator";
import { UserRole } from "../../../auth/domain/enums/user-role.enum";
import { ItemType } from "../../domain/entities/item.entity";
import { CurrentUser } from "../../../../shared/decorators/current-user.decorator";

// DTOs
import { PurchaseItemDto } from "../dtos/purchase-item.dto";
import { CreateItemDto } from "../dtos/create-item.dto";
import { UpdateItemDto } from "../dtos/update-item.dto";

// Interfaces
import {
  ItemAnalytics,
  CategoryDistribution,
  AnalyticsOverview,
  RevenueData,
} from "../interfaces/analytics.interface";

@Controller("store")
@UseGuards(JwtAuthGuard)
export class StoreController {
  constructor(
    private readonly findAllItemsUseCase: FindAllItemsUseCase,
    private readonly getUserItemsUseCase: GetUserItemsUseCase,
    private readonly purchaseItemUseCase: PurchaseItemUseCase,
    private readonly findItemByIdUseCase: FindItemByIdUseCase,
    private readonly createItemUseCase: CreateItemUseCase,
    private readonly updateItemUseCase: UpdateItemUseCase,
    private readonly deleteItemUseCase: DeleteItemUseCase
  ) {}

  @Get("items")
  async getAllItems(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("type") type?: ItemType,
    @Query("sortBy") sortBy?: "name" | "price" | "createdAt",
    @Query("sortOrder") sortOrder?: "asc" | "desc",
    @Query("minPrice") minPrice?: string,
    @Query("maxPrice") maxPrice?: string,
    @Query("search") search?: string
  ) {
    return this.findAllItemsUseCase.execute({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      type,
      sortBy,
      sortOrder,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      search,
    });
  }

  @Get("inventory")
  async getUserItems(@CurrentUser("id") userId: string) {
    return this.getUserItemsUseCase.execute({ userId });
  }

  @Post("purchase")
  async purchaseItem(
    @Body() purchaseItemDto: PurchaseItemDto,
    @CurrentUser("id") userId: string
  ) {
    return this.purchaseItemUseCase.execute({
      userId,
      itemId: purchaseItemDto.itemId,
    });
  }

  @Get(":id")
  async getItemById(@Param("id") id: string) {
    return this.findItemByIdUseCase.execute({ id });
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async createItem(@Body() createItemDto: CreateItemDto) {
    return this.createItemUseCase.execute({
      name: createItemDto.name,
      type: createItemDto.type,
      price: createItemDto.price,
      imageRef: createItemDto.imageRef,
    });
  }

  @Put(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateItem(
    @Param("id") id: string,
    @Body() updateItemDto: UpdateItemDto
  ) {
    return this.updateItemUseCase.execute({
      id,
      name: updateItemDto.name,
      price: updateItemDto.price,
      imageRef: updateItemDto.imageRef,
    });
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async deleteItem(@Param("id") id: string) {
    return this.deleteItemUseCase.execute({ id });
  }

  @Get("analytics/overview")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getAnalyticsOverview(): Promise<AnalyticsOverview> {
    try {
      // Buscar dados básicos de analytics
      const [allItemsResult, allPurchases] = await Promise.all([
        this.findAllItemsUseCase.execute({}),
        // Simular dados de purchase por enquanto
        Promise.resolve([]),
      ]);

      const allItems = allItemsResult.items;
      const now = new Date();
      const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));

      return {
        overview: {
          totalItems: allItems.length,
          activeItems: allItems.length, // Simplificado - todos considerados ativos
          totalSales: 0, // Simplificado por enquanto
          totalRevenue: 0, // Simplificado por enquanto
        },
        popular: {
          topSellingItems: allItems.slice(0, 5).map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            salesCount: 0, // Simplificado
            revenue: 0, // Simplificado
          })),
        },
        trends: {
          dailySales: [], // Dados simulados
          categoryDistribution: this.getCategoryDistribution(allItems),
        },
        period: {
          from: thirtyDaysAgo.toISOString(),
          to: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        overview: {
          totalItems: 0,
          activeItems: 0,
          totalSales: 0,
          totalRevenue: 0,
        },
        popular: { topSellingItems: [] },
        trends: { dailySales: [], categoryDistribution: [] },
        period: { from: "", to: "" },
      };
    }
  }

  @Get("analytics/items")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getItemsAnalytics(
    @Query("period") period: string = "30d",
    @Query("category") category?: string
  ): Promise<{ items: ItemAnalytics[]; summary: any }> {
    try {
      const allItemsResult = await this.findAllItemsUseCase.execute({});
      const allItems = allItemsResult.items;

      let filteredItems = allItems;
      // Simplificado - sem filtro por categoria por enquanto
      // if (category) {
      //   filteredItems = allItems.filter(item =>
      //     item.category?.toLowerCase() === category.toLowerCase()
      //   );
      // }

      const items: ItemAnalytics[] = filteredItems.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        category: "general", // Simplificado
        isActive: true, // Simplificado
        createdAt: item.createdAt,
        analytics: {
          views: Math.floor(Math.random() * 1000), // Simulado
          purchases: Math.floor(Math.random() * 50), // Simulado
          revenue: Math.floor(Math.random() * 5000), // Simulado
          conversionRate: `${(Math.random() * 10).toFixed(1)}%`, // Simulado
        },
      }));

      return {
        items,
        summary: {
          totalItems: filteredItems.length,
          averagePrice:
            filteredItems.reduce((sum, item) => sum + item.price, 0) /
              filteredItems.length || 0,
          category: category || "all",
          period,
        },
      };
    } catch (error) {
      return {
        items: [],
        summary: { totalItems: 0, averagePrice: 0, category: "all", period },
      };
    }
  }

  @Get("analytics/revenue")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getRevenueAnalytics(
    @Query("period") period: string = "30d",
    @Query("granularity") granularity: "daily" | "weekly" | "monthly" = "daily"
  ): Promise<{ revenue: RevenueData[]; summary: any }> {
    // Dados simulados para revenue analytics
    const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
    const revenueData: RevenueData[] = [];

    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      revenueData.push({
        date: date.toISOString().split("T")[0],
        revenue: Math.floor(Math.random() * 1000),
        transactions: Math.floor(Math.random() * 50),
        averageOrder: Math.floor(Math.random() * 100) + 20,
      });
    }

    return {
      revenue: revenueData,
      summary: {
        totalRevenue: revenueData.reduce((sum, day) => sum + day.revenue, 0),
        totalTransactions: revenueData.reduce(
          (sum, day) => sum + day.transactions,
          0
        ),
        averageDaily:
          revenueData.reduce((sum, day) => sum + day.revenue, 0) /
          revenueData.length,
        period,
        granularity,
      },
    };
  }

  private getCategoryDistribution(items: any[]): CategoryDistribution[] {
    const distribution: Record<string, number> = {};

    items.forEach((item) => {
      const category = item.category || "uncategorized";
      distribution[category] = (distribution[category] || 0) + 1;
    });

    return Object.entries(distribution).map(([category, count]) => ({
      category,
      count,
      percentage: ((count / items.length) * 100).toFixed(1) + "%",
    }));
  }
}
