<?php

namespace Tests\Feature;

use App\Models\Kitchen;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;
use Database\Seeders\KitchenSeeder;
use Database\Seeders\MenuItemSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class KitchenDisplayTest extends TestCase
{
    use RefreshDatabase;

    private string $adminToken;
    private string $kitchen1Token;
    private string $kitchen2Token;
    private string $testPassword;
    private MenuItem $menuItem;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            KitchenSeeder::class,
            MenuItemSeeder::class,
            UserSeeder::class,
        ]);

        $this->menuItem = MenuItem::firstOrFail();
        $this->testPassword = Str::password(16);

        $this->adminToken = $this->loginAs('admin@spicebox.local');
        $this->kitchen1Token = $this->loginAs('kitchen1@spicebox.local');
        $this->kitchen2Token = $this->loginAs('kitchen2@spicebox.local');
    }

    private function loginAs(string $email): string
    {
        $user = User::where('email', $email)->firstOrFail();
        $user->forceFill([
            'password' => Hash::make($this->testPassword),
        ])->save();

        $response = $this->postJson('/api/login', [
            'email' => $email,
            'password' => $this->testPassword,
        ]);

        $response->assertOk();

        return (string) $response->json('token');
    }

    private function createOrderForKitchen(int $kitchenId, string $instructions = 'Extra spicy'): int
    {
        $response = $this->withToken($this->adminToken)->postJson('/api/orders', [
            'customer_name' => 'Test Guest',
            'order_source' => 'Walk-in',
            'kitchen_id' => $kitchenId,
            'table_number' => 'T-4',
            'special_instructions' => $instructions,
            'items' => [
                ['menu_item_id' => $this->menuItem->id, 'quantity' => 2],
            ],
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.status', 'New');
        $response->assertJsonPath('data.kitchen_id', $kitchenId);

        return (int) $response->json('data.id');
    }

    public function test_orders_are_isolated_by_kitchen_and_staff_cannot_access_other_kitchens(): void
    {
        $orderK1 = $this->createOrderForKitchen(1, 'No onions');
        $orderK2 = $this->createOrderForKitchen(2, 'Less oil');
        $orderK3 = $this->createOrderForKitchen(3, 'Pack separately');

        // Kitchen 1 staff sees only Kitchen 1 order
        $res1 = $this->withToken($this->kitchen1Token)->getJson('/api/kitchens/1/orders');
        $res1->assertOk();
        $res1->assertJsonCount(1, 'data');
        $res1->assertJsonPath('data.0.id', $orderK1);
        $res1->assertJsonPath('data.0.special_instructions', 'No onions');

        // Kitchen 1 staff is blocked from Kitchen 2 and Kitchen 3
        $this->withToken($this->kitchen1Token)->getJson('/api/kitchens/2/orders')->assertForbidden();
        $this->withToken($this->kitchen1Token)->getJson('/api/kitchens/3/orders')->assertForbidden();

        // Admin can inspect all three kitchens independently
        $adminK2 = $this->withToken($this->adminToken)->getJson('/api/kitchens/2/orders');
        $adminK2->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $orderK2);

        $adminK3 = $this->withToken($this->adminToken)->getJson('/api/kitchens/3/orders');
        $adminK3->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $orderK3);

        // Nonexistent kitchen returns 404
        $this->withToken($this->adminToken)->getJson('/api/kitchens/999/orders')->assertNotFound();
    }

    public function test_status_workflow_transitions_history_and_admin_sync(): void
    {
        $orderId = $this->createOrderForKitchen(1);

        // Cannot skip directly from New to Ready
        $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'Ready'])
            ->assertUnprocessable();

        // New -> Preparing
        $prepRes = $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'Preparing']);
        $prepRes->assertOk()->assertJsonPath('data.status', 'Preparing');

        // Duplicate Preparing -> Preparing returns 409
        $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'Preparing'])
            ->assertStatus(409);

        // Cannot move backward Preparing -> New
        $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'New'])
            ->assertUnprocessable();

        // Preparing -> Ready
        $readyRes = $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'Ready']);
        $readyRes->assertOk()->assertJsonPath('data.status', 'Ready');

        // Cannot move backward Ready -> Preparing
        $this->withToken($this->kitchen1Token)
            ->patchJson("/api/orders/{$orderId}/status", ['status' => 'Preparing'])
            ->assertUnprocessable();

        // Verify database and status history
        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'status' => 'Ready',
        ]);
        $this->assertEquals(2, OrderStatusHistory::where('order_id', $orderId)->count());

        // Verify admin /api/orders reflects Ready status
        $adminOrders = $this->withToken($this->adminToken)->getJson('/api/orders');
        $adminOrders->assertOk()->assertJsonPath('data.0.status', 'Ready');

        // Verify status filter on kitchen orders
        $readyFiltered = $this->withToken($this->kitchen1Token)->getJson('/api/kitchens/1/orders?status=Ready');
        $readyFiltered->assertOk()->assertJsonCount(1, 'data');

        $newFiltered = $this->withToken($this->kitchen1Token)->getJson('/api/kitchens/1/orders?status=New');
        $newFiltered->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_kitchen_staff_cannot_update_another_kitchens_order_or_access_admin_orders(): void
    {
        $orderK1 = $this->createOrderForKitchen(1);

        // Kitchen 2 staff cannot update Kitchen 1 order
        $this->withToken($this->kitchen2Token)
            ->patchJson("/api/orders/{$orderK1}/status", ['status' => 'Preparing'])
            ->assertForbidden();

        // Kitchen staff cannot access admin-only /api/orders
        $this->withToken($this->kitchen1Token)
            ->getJson('/api/orders')
            ->assertForbidden();
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $orderK1 = $this->createOrderForKitchen(1);

        $this->flushHeaders();
        $this->getJson('/api/kitchens/1/orders')->assertUnauthorized();
        $this->patchJson("/api/orders/{$orderK1}/status", ['status' => 'Preparing'])->assertUnauthorized();
    }
}
