<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;

class MenuItemController extends Controller
{
    public function index(): JsonResponse
    {
        $items = MenuItem::query()
            ->where('is_available', true)
            ->orderBy('name')
            ->get(['id', 'name', 'description', 'price', 'is_available']);

        return response()->json(['data' => $items]);
    }
}
