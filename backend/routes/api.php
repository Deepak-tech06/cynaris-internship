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
    Route::get('/orders/{id}/history', [OrderController::class, 'history']);
    Route::get('/menu-items', [MenuItemController::class, 'index']);

    Route::middleware('admin')->group(function (): void {
        Route::get('/dashboard/summary', [OrderController::class, 'summary']);

        Route::post('/kitchens', [KitchenController::class, 'store']);
        Route::get('/kitchens/{id}', [KitchenController::class, 'show']);
        Route::match(['put', 'patch'], '/kitchens/{id}', [KitchenController::class, 'update']);

        Route::post('/menu-items', [MenuItemController::class, 'store']);
        Route::get('/menu-items/{id}', [MenuItemController::class, 'show']);
        Route::match(['put', 'patch'], '/menu-items/{id}', [MenuItemController::class, 'update']);
        Route::delete('/menu-items/{id}', [MenuItemController::class, 'destroy']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{id}', [OrderController::class, 'show']);
        Route::match(['put', 'patch'], '/orders/{id}', [OrderController::class, 'update']);
        Route::post('/orders/{id}/cancel', [OrderController::class, 'cancel']);

        Route::get('/reports/daily-sales', [ReportController::class, 'dailySales']);
    });
});
