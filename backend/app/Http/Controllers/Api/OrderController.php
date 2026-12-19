<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateOrderRequest;
use App\Models\Kitchen;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderStatusHistory;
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

    public function update(UpdateOrderRequest $request, int $id): JsonResponse
    {
        $validated = $request->validated();

        $result = DB::transaction(function () use ($id, $validated): array {
            $order = Order::where('id', $id)->lockForUpdate()->first();

            if (! $order) {
                return [
                    'status_code' => 404,
                    'payload' => ['message' => 'Order not found.'],
                ];
            }

            if (in_array($order->status, ['Completed', 'Cancelled'], true)) {
                return [
                    'status_code' => 422,
                    'payload' => ['message' => "Cannot edit an order in {$order->status} status."],
                ];
            }

            $order->fill($validated)->save();
            $order->load([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ]);

            return [
                'status_code' => 200,
                'payload' => [
                    'message' => "Order {$order->order_number} updated successfully.",
                    'data' => $order,
                ],
            ];
        });

        return response()->json($result['payload'], $result['status_code']);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        $result = DB::transaction(function () use ($id, $user): array {
            $order = Order::where('id', $id)->lockForUpdate()->first();

            if (! $order) {
                return [
                    'status_code' => 404,
                    'payload' => ['message' => 'Order not found.'],
                ];
            }

            if ($order->status === 'Cancelled') {
                return [
                    'status_code' => 409,
                    'payload' => ['message' => "Order {$order->order_number} is already cancelled."],
                ];
            }

            if ($order->status === 'Completed') {
                return [
                    'status_code' => 422,
                    'payload' => ['message' => 'Cannot cancel a completed order.'],
                ];
            }

            $previousStatus = $order->status;
            $order->status = 'Cancelled';
            $order->save();

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'previous_status' => $previousStatus,
                'new_status' => 'Cancelled',
                'changed_by' => $user?->id,
                'changed_at' => now(),
            ]);

            $order->load([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ]);

            return [
                'status_code' => 200,
                'payload' => [
                    'message' => "Order {$order->order_number} cancelled.",
                    'data' => $order,
                ],
            ];
        });

        return response()->json($result['payload'], $result['status_code']);
    }

    public function history(Request $request, int $id): JsonResponse
    {
        $order = Order::find($id);

        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        $user = $request->user();
        if (! $user || ! $user->canAccessKitchen((int) $order->kitchen_id)) {
            return response()->json([
                'message' => 'Forbidden. You are not authorized to view history for this order.',
            ], 403);
        }

        $histories = $order->statusHistories()
            ->with('changedBy:id,name,email,role')
            ->orderBy('changed_at')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $histories,
            'order_number' => $order->order_number,
        ]);
    }

    public function kitchenOrders(Request $request, int $id): JsonResponse
    {
        $kitchen = Kitchen::where('id', $id)->where('is_active', true)->first();

        if (! $kitchen) {
            return response()->json(['message' => 'Kitchen not found.'], 404);
        }

        $user = $request->user();
        if (! $user || ! $user->canAccessKitchen($kitchen->id)) {
            return response()->json([
                'message' => 'Forbidden. You are not authorized to access this kitchen.',
            ], 403);
        }

        $query = Order::query()
            ->where('kitchen_id', $kitchen->id)
            ->with([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ])
            ->orderBy('created_at')
            ->orderBy('id');

        if ($request->filled('status')) {
            $statuses = array_values(array_filter(array_map(
                'trim',
                explode(',', (string) $request->input('status'))
            )));

            foreach ($statuses as $status) {
                if (! in_array($status, Order::STATUSES, true)) {
                    return response()->json([
                        'message' => "Invalid order status filter: {$status}.",
                    ], 422);
                }
            }

            if ($statuses !== []) {
                $query->whereIn('status', $statuses);
            }
        }

        $orders = $query->get();

        return response()->json([
            'data' => $orders,
            'kitchen' => $kitchen->only(['id', 'name', 'location', 'is_active']),
            'server_time' => now()->toIso8601String(),
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(Order::STATUSES)],
        ]);

        $requestedStatus = $validated['status'];
        $user = $request->user();

        $result = DB::transaction(function () use ($id, $requestedStatus, $user): array {
            $order = Order::where('id', $id)->lockForUpdate()->first();

            if (! $order) {
                return [
                    'status_code' => 404,
                    'payload' => ['message' => 'Order not found.'],
                ];
            }

            if (! $user || ! $user->canAccessKitchen((int) $order->kitchen_id)) {
                return [
                    'status_code' => 403,
                    'payload' => ['message' => 'Forbidden. You are not authorized to update this order.'],
                ];
            }

            if ($order->status === $requestedStatus) {
                return [
                    'status_code' => 409,
                    'payload' => ['message' => "Order {$order->order_number} is already marked as {$requestedStatus}."],
                ];
            }

            if (! $order->canTransitionTo($requestedStatus)) {
                return [
                    'status_code' => 422,
                    'payload' => [
                        'message' => "Cannot change order status from {$order->status} to {$requestedStatus}.",
                    ],
                ];
            }

            $previousStatus = $order->status;
            $order->status = $requestedStatus;
            $order->save();

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'previous_status' => $previousStatus,
                'new_status' => $requestedStatus,
                'changed_by' => $user->id,
                'changed_at' => now(),
            ]);

            $order->load([
                'kitchen:id,name,location',
                'items:id,order_id,menu_item_id,item_name,quantity,unit_price,subtotal,created_at',
            ]);

            return [
                'status_code' => 200,
                'payload' => [
                    'message' => "Order {$order->order_number} updated to {$requestedStatus}.",
                    'data' => $order,
                ],
            ];
        });

        return response()->json($result['payload'], $result['status_code']);
    }

    public function summary(): JsonResponse
    {
        $today = today();

        $totalOrdersToday = Order::whereDate('created_at', $today)->count();
        $pendingOrders = Order::where('status', 'New')->count();
        $preparingOrders = Order::where('status', 'Preparing')->count();
        $readyOrders = Order::where('status', 'Ready')->count();
        $activeKitchens = Kitchen::where('is_active', true)->count();

        $kitchenCounts = Kitchen::query()
            ->where('is_active', true)
            ->withCount([
                'orders as orders_today_count' => fn ($q) => $q->whereDate('created_at', $today),
                'orders as pending_orders_count' => fn ($q) => $q->where('status', 'New'),
                'orders as preparing_orders_count' => fn ($q) => $q->where('status', 'Preparing'),
                'orders as ready_orders_count' => fn ($q) => $q->where('status', 'Ready'),
            ])
            ->orderBy('id')
            ->get(['id', 'name', 'location']);

        return response()->json([
            'data' => [
                'total_orders_today' => $totalOrdersToday,
                'pending_orders' => $pendingOrders,
                'preparing_orders' => $preparingOrders,
                'ready_orders' => $readyOrders,
                'active_kitchens' => $activeKitchens,
                'kitchens' => $kitchenCounts,
            ],
        ]);
    }
}
