<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kitchen;
use App\Models\Order;
use App\Models\OrderItem;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportController extends Controller
{
    private const REPORT_TIMEZONE = 'Asia/Kolkata';

    public function dailySales(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'kitchen_id' => ['nullable', 'integer', Rule::exists('kitchens', 'id')],
        ]);

        $reportDate = $validated['date'] ?? Carbon::now(self::REPORT_TIMEZONE)->toDateString();
        $kitchenId = isset($validated['kitchen_id']) ? (int) $validated['kitchen_id'] : null;

        $appTimezone = (string) config('app.timezone', 'UTC');
        $startUtc = Carbon::createFromFormat('Y-m-d', $reportDate, self::REPORT_TIMEZONE)
            ->startOfDay()
            ->timezone($appTimezone);
        $endUtc = Carbon::createFromFormat('Y-m-d', $reportDate, self::REPORT_TIMEZONE)
            ->endOfDay()
            ->timezone($appTimezone);

        $kitchens = Kitchen::query()
            ->where('is_active', true)
            ->when($kitchenId, fn ($q) => $q->where('id', $kitchenId))
            ->orderBy('id')
            ->get(['id', 'name', 'location']);

        $orderAggregates = Order::query()
            ->selectRaw('kitchen_id, COUNT(*) as completed_orders, COALESCE(SUM(total_amount), 0) as total_sales')
            ->where('status', 'Completed')
            ->whereBetween('created_at', [$startUtc, $endUtc])
            ->when($kitchenId, fn ($q) => $q->where('kitchen_id', $kitchenId))
            ->groupBy('kitchen_id')
            ->get()
            ->keyBy('kitchen_id');

        $itemAggregates = OrderItem::query()
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->selectRaw('orders.kitchen_id as kitchen_id, COALESCE(SUM(order_items.quantity), 0) as items_sold')
            ->where('orders.status', 'Completed')
            ->whereBetween('orders.created_at', [$startUtc, $endUtc])
            ->when($kitchenId, fn ($q) => $q->where('orders.kitchen_id', $kitchenId))
            ->groupBy('orders.kitchen_id')
            ->get()
            ->keyBy('kitchen_id');

        $breakdown = [];
        $totalSales = 0.0;
        $totalCompletedOrders = 0;
        $totalItemsSold = 0;

        foreach ($kitchens as $kitchen) {
            $orderRow = $orderAggregates->get($kitchen->id);
            $itemRow = $itemAggregates->get($kitchen->id);

            $completedCount = $orderRow ? (int) $orderRow->completed_orders : 0;
            $kitchenSales = $orderRow ? round((float) $orderRow->total_sales, 2) : 0.0;
            $itemsSold = $itemRow ? (int) $itemRow->items_sold : 0;

            $breakdown[] = [
                'kitchen_id' => $kitchen->id,
                'kitchen_name' => $kitchen->name,
                'kitchen_location' => $kitchen->location,
                'completed_orders' => $completedCount,
                'items_sold' => $itemsSold,
                'total_sales' => $kitchenSales,
            ];

            $totalCompletedOrders += $completedCount;
            $totalItemsSold += $itemsSold;
            $totalSales = round($totalSales + $kitchenSales, 2);
        }

        $averageOrderValue = $totalCompletedOrders > 0
            ? round($totalSales / $totalCompletedOrders, 2)
            : 0.0;

        $orders = Order::query()
            ->with(['kitchen:id,name,location'])
            ->withSum('items as items_count', 'quantity')
            ->where('status', 'Completed')
            ->whereBetween('created_at', [$startUtc, $endUtc])
            ->when($kitchenId, fn ($q) => $q->where('kitchen_id', $kitchenId))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(function (Order $order): array {
                return [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'kitchen_id' => $order->kitchen_id,
                    'kitchen' => $order->kitchen,
                    'created_at' => $order->created_at?->toIso8601String(),
                    'order_source' => $order->order_source,
                    'table_number' => $order->table_number,
                    'delivery_details' => $order->delivery_details,
                    'items_count' => (int) ($order->items_count ?? 0),
                    'total_amount' => round((float) $order->total_amount, 2),
                    'status' => $order->status,
                ];
            });

        return response()->json([
            'data' => [
                'date' => $reportDate,
                'timezone' => self::REPORT_TIMEZONE,
                'kitchen_id' => $kitchenId,
                'summary' => [
                    'total_sales' => $totalSales,
                    'completed_orders' => $totalCompletedOrders,
                    'average_order_value' => $averageOrderValue,
                    'total_items_sold' => $totalItemsSold,
                ],
                'breakdown' => $breakdown,
                'orders' => $orders,
            ],
        ]);
    }
}
