<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\KitchenController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ReportController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('api.auth')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/kitchens', [KitchenController::class, 'index']);
    Route::get('/kitchens/{id}/orders', [OrderController::class, 'kitchenOrders']);
    Route::patch('/orders/{id}/status', [OrderController::class, 'updateStatus']);
    Route::get('/menu-items', [MenuItemController::class, 'index']);

    Route::middleware('admin')->group(function (): void {
        Route::get('/dashboard/summary', [OrderController::class, 'summary']);
        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{id}', [OrderController::class, 'show']);
        Route::get('/reports/daily-sales', [ReportController::class, 'dailySales']);
    });
});
