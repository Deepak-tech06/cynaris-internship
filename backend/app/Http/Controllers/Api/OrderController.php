<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kitchen;
use App\Models\MenuItem;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()
            ->with([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        if ($request->filled('kitchen_id')) {
            $query->where('kitchen_id', (int) $request->input('kitchen_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%");
            });
        }

        $orders = $query->get();

        return response()->json(['data' => $orders]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:255'],
            'order_source' => ['required', 'string', Rule::in(Order::SOURCES)],
            'kitchen_id' => [
                'required',
                'integer',
                Rule::exists('kitchens', 'id')->where('is_active', true),
            ],
            'table_number' => ['nullable', 'string', 'max:50'],
            'delivery_details' => ['nullable', 'string', 'max:500'],
            'special_instructions' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => [
                'required',
                'integer',
                Rule::exists('menu_items', 'id')->where('is_available', true),
            ],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
        ], [
            'kitchen_id.exists' => 'Selected kitchen location is invalid or inactive.',
            'items.required' => 'Please add at least one item to the order.',
            'items.min' => 'Please add at least one item to the order.',
        ]);

        $order = DB::transaction(function () use ($validated): Order {
            $menuItemIds = collect($validated['items'])
                ->pluck('menu_item_id')
                ->unique()
                ->values();

            $menuItems = MenuItem::whereIn('id', $menuItemIds)
                ->get()
                ->keyBy('id');

            $groupedQuantities = [];
            foreach ($validated['items'] as $entry) {
                $id = (int) $entry['menu_item_id'];
                $groupedQuantities[$id] = ($groupedQuantities[$id] ?? 0) + (int) $entry['quantity'];
            }

            $totalAmount = 0;
            $orderItemsPayload = [];

            foreach ($groupedQuantities as $menuItemId => $quantity) {
                $menuItem = $menuItems->get($menuItemId);
                $unitPrice = round((float) $menuItem->price, 2);
                $subtotal = round($unitPrice * $quantity, 2);
                $totalAmount = round($totalAmount + $subtotal, 2);

                $orderItemsPayload[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                    'created_at' => now(),
                ];
            }

            $todayCount = Order::whereDate('created_at', today())
                ->lockForUpdate()
                ->count();

            $orderNumber = sprintf('SB-%s-%04d', now()->format('Ymd'), $todayCount + 1);

            while (Order::where('order_number', $orderNumber)->exists()) {
                $todayCount++;
                $orderNumber = sprintf('SB-%s-%04d', now()->format('Ymd'), $todayCount + 1);
            }

            $order = Order::create([
                'order_number' => $orderNumber,
                'customer_name' => $validated['customer_name'] ?? null,
                'order_source' => $validated['order_source'],
                'kitchen_id' => (int) $validated['kitchen_id'],
                'table_number' => $validated['table_number'] ?? null,
                'delivery_details' => $validated['delivery_details'] ?? null,
                'special_instructions' => $validated['special_instructions'] ?? null,
                'total_amount' => $totalAmount,
                'status' => 'New',
                'payment_method' => null,
            ]);

            $order->items()->createMany($orderItemsPayload);

            return $order->load([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ]);
        });

        return response()->json([
            'message' => 'Order created and routed to ' . $order->kitchen->name . '.',
            'data' => $order,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $order = Order::with([
            'kitchen:id,name,location',
            'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
        ])->find($id);

        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        return response()->json(['data' => $order]);
    }

    public function summary(): JsonResponse
    {
        $today = today();

        $totalOrdersToday = Order::whereDate('created_at', $today)->count();
        $pendingOrders = Order::where('status', 'New')->count();
        $activeKitchens = Kitchen::where('is_active', true)->count();

        $kitchenCounts = Kitchen::query()
            ->where('is_active', true)
            ->withCount([
                'orders as orders_today_count' => fn ($q) => $q->whereDate('created_at', $today),
                'orders as pending_orders_count' => fn ($q) => $q->where('status', 'New'),
            ])
            ->orderBy('id')
            ->get(['id', 'name', 'location']);

        return response()->json([
            'data' => [
                'total_orders_today' => $totalOrdersToday,
                'pending_orders' => $pendingOrders,
                'active_kitchens' => $activeKitchens,
                'kitchens' => $kitchenCounts,
            ],
        ]);
    }
}
