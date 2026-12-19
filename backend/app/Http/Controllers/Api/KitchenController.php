<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreKitchenRequest;
use App\Http\Requests\UpdateKitchenRequest;
use App\Models\Kitchen;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KitchenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $includeInactive = $request->boolean('include_inactive') && ($request->user()?->isAdmin() ?? false);

        $kitchens = Kitchen::query()
            ->when(! $includeInactive, fn ($q) => $q->where('is_active', true))
            ->orderBy('id')
            ->get(['id', 'name', 'location', 'is_active']);

        return response()->json(['data' => $kitchens]);
    }

    public function store(StoreKitchenRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $kitchen = Kitchen::create([
            'name' => $validated['name'],
            'location' => $validated['location'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Kitchen created successfully.',
            'data' => $kitchen,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $kitchen = Kitchen::withCount([
            'orders as orders_today_count' => fn ($q) => $q->whereDate('created_at', today()),
            'orders as pending_orders_count' => fn ($q) => $q->where('status', 'New'),
        ])->find($id);

        if (! $kitchen) {
            return response()->json(['message' => 'Kitchen not found.'], 404);
        }

        return response()->json(['data' => $kitchen]);
    }

    public function update(UpdateKitchenRequest $request, int $id): JsonResponse
    {
        $kitchen = Kitchen::find($id);

        if (! $kitchen) {
            return response()->json(['message' => 'Kitchen not found.'], 404);
        }

        $kitchen->fill($request->validated())->save();

        return response()->json([
            'message' => 'Kitchen updated successfully.',
            'data' => $kitchen,
        ]);
    }
}
