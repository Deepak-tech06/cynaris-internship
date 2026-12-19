<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMenuItemRequest;
use App\Http\Requests\UpdateMenuItemRequest;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MenuItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $includeUnavailable = $request->boolean('include_unavailable') && ($request->user()?->isAdmin() ?? false);

        $items = MenuItem::query()
            ->when(! $includeUnavailable, fn ($q) => $q->where('is_available', true))
            ->orderBy('name')
            ->get(['id', 'name', 'description', 'price', 'is_available']);

        return response()->json(['data' => $items]);
    }

    public function store(StoreMenuItemRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $item = MenuItem::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'price' => round((float) $validated['price'], 2),
            'is_available' => $validated['is_available'] ?? true,
        ]);

        return response()->json([
            'message' => 'Menu item created successfully.',
            'data' => $item,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $item = MenuItem::find($id);

        if (! $item) {
            return response()->json(['message' => 'Menu item not found.'], 404);
        }

        return response()->json(['data' => $item]);
    }

    public function update(UpdateMenuItemRequest $request, int $id): JsonResponse
    {
        $item = MenuItem::find($id);

        if (! $item) {
            return response()->json(['message' => 'Menu item not found.'], 404);
        }

        $validated = $request->validated();
        if (array_key_exists('price', $validated)) {
            $validated['price'] = round((float) $validated['price'], 2);
        }

        $item->fill($validated)->save();

        return response()->json([
            'message' => 'Menu item updated successfully.',
            'data' => $item,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $item = MenuItem::find($id);

        if (! $item) {
            return response()->json(['message' => 'Menu item not found.'], 404);
        }

        if ($item->orderItems()->exists()) {
            return response()->json([
                'message' => 'Cannot delete menu item with existing order history. Set is_available to false instead.',
            ], 409);
        }

        $item->delete();

        return response()->json([
            'message' => 'Menu item deleted successfully.',
        ]);
    }
}
