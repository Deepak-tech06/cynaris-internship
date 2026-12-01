<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kitchen;
use Illuminate\Http\JsonResponse;

class KitchenController extends Controller
{
    public function index(): JsonResponse
    {
        $kitchens = Kitchen::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'location', 'is_active']);

        return response()->json(['data' => $kitchens]);
    }
}
