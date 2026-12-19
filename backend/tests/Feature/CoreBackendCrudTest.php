<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\User;
use Database\Seeders\KitchenSeeder;
use Database\Seeders\MenuItemSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class CoreBackendCrudTest extends TestCase
{
    use RefreshDatabase;

    private string $adminToken;
    private string $kitchen1Token;
    private string $kitchen2Token;
    private string $testPassword;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            KitchenSeeder::class,
            MenuItemSeeder::class,
            UserSeeder::class,
        ]);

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

    public function test_admin_menu_item_crud_and_safe_deletion(): void
    {
        // Create
        $createRes = $this->withToken($this->adminToken)->postJson('/api/menu-items', [
            'name' => 'Tandoori Roti',
            'description' => 'Whole wheat clay oven flatbread',
            'price' => 45.5,
            'is_available' => true,
        ]);
        $createRes->assertCreated()->assertJsonPath('data.name', 'Tandoori Roti');
        $itemId = (int) $createRes->json('data.id');

        // Duplicate name rejected (422)
        $this->withToken($this->adminToken)->postJson('/api/menu-items', [
            'name' => 'Tandoori Roti',
            'price' => 50,
        ])->assertUnprocessable();

        // Show
        $this->withToken($this->adminToken)->getJson("/api/menu-items/{$itemId}")
            ->assertOk()
            ->assertJsonPath('data.price', '45.50');

        // Update price and mark unavailable
        $this->withToken($this->adminToken)->patchJson("/api/menu-items/{$itemId}", [
            'price' => 55,
            'is_available' => false,
        ])->assertOk()->assertJsonPath('data.is_available', false);

        // Default index excludes unavailable; ?include_unavailable=1 includes it for admin
        $defaultIds = collect($this->withToken($this->adminToken)->getJson('/api/menu-items')->json('data'))->pluck('id');
        $this->assertFalse($defaultIds->contains($itemId));

        $allIds = collect($this->withToken($this->adminToken)->getJson('/api/menu-items?include_unavailable=1')->json('data'))->pluck('id');
        $this->assertTrue($allIds->contains($itemId));

        // Delete unused menu item succeeds
        $this->withToken($this->adminToken)->deleteJson("/api/menu-items/{$itemId}")->assertOk();
        $this->assertDatabaseMissing('menu_items', ['id' => $itemId]);

        // Deleting a menu item referenced by an order returns 409 Conflict
        $existingItem = MenuItem::firstOrFail();
        $this->withToken($this->adminToken)->postJson('/api/orders', [
            'order_source' => 'Walk-in',
            'kitchen_id' => 1,
            'items' => [['menu_item_id' => $existingItem->id, 'quantity' => 1]],
        ])->assertCreated();

        $this->withToken($this->adminToken)->deleteJson("/api/menu-items/{$existingItem->id}")
            ->assertStatus(409);
    }

    public function test_admin_kitchen_crud_and_validation(): void
    {
        $createRes = $this->withToken($this->adminToken)->postJson('/api/kitchens', [
            'name' => 'SpiceBox Kitchen 4',
            'location' => 'Indiranagar Hub',
            'is_active' => true,
        ]);
        $createRes->assertCreated()->assertJsonPath('data.name', 'SpiceBox Kitchen 4');
        $kitchenId = (int) $createRes->json('data.id');

        // Show with counts
        $this->withToken($this->adminToken)->getJson("/api/kitchens/{$kitchenId}")
            ->assertOk()
            ->assertJsonPath('data.orders_today_count', 0);

        // Update
        $this->withToken($this->adminToken)->putJson("/api/kitchens/{$kitchenId}", [
            'name' => 'SpiceBox Kitchen 4 East',
            'location' => 'Indiranagar 100ft Road',
            'is_active' => false,
        ])->assertOk()->assertJsonPath('data.is_active', false);

        // Inactive kitchen excluded by default, included with ?include_inactive=1
        $activeIds = collect($this->withToken($this->adminToken)->getJson('/api/kitchens')->json('data'))->pluck('id');
        $this->assertFalse($activeIds->contains($kitchenId));

        $allIds = collect($this->withToken($this->adminToken)->getJson('/api/kitchens?include_inactive=1')->json('data'))->pluck('id');
        $this->assertTrue($allIds->contains($kitchenId));

        // 404 for nonexistent kitchen
        $this->withToken($this->adminToken)->getJson('/api/kitchens/9999')->assertNotFound();
    }

    public function test_order_update_cancellation_and_status_history(): void
    {
        $item = MenuItem::firstOrFail();

        $orderRes = $this->withToken($this->adminToken)->postJson('/api/orders', [
            'customer_name' => 'Initial Name',
            'order_source' => 'Phone',
            'kitchen_id' => 1,
            'table_number' => 'T-1',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $orderRes->assertCreated();
        $orderId = (int) $orderRes->json('data.id');

        // Update order details
        $this->withToken($this->adminToken)->patchJson("/api/orders/{$orderId}", [
            'customer_name' => 'Updated Guest',
            'special_instructions' => 'Less spicy',
        ])->assertOk()
            ->assertJsonPath('data.customer_name', 'Updated Guest')
            ->assertJsonPath('data.special_instructions', 'Less spicy');

        // Transition New -> Preparing
        $this->withToken($this->kitchen1Token)->patchJson("/api/orders/{$orderId}/status", [
            'status' => 'Preparing',
        ])->assertOk();

        // Cancel Preparing order
        $this->withToken($this->adminToken)->postJson("/api/orders/{$orderId}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'Cancelled');

        // Duplicate cancel returns 409
        $this->withToken($this->adminToken)->postJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(409);

        // Cannot edit cancelled order
        $this->withToken($this->adminToken)->patchJson("/api/orders/{$orderId}", [
            'customer_name' => 'Blocked Edit',
        ])->assertUnprocessable();

        // History visible to admin and assigned Kitchen 1 staff, blocked for Kitchen 2 staff
        $this->withToken($this->adminToken)->getJson("/api/orders/{$orderId}/history")
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->withToken($this->kitchen1Token)->getJson("/api/orders/{$orderId}/history")
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->withToken($this->kitchen2Token)->getJson("/api/orders/{$orderId}/history")
            ->assertForbidden();
    }

    public function test_kitchen_staff_cannot_access_admin_crud_endpoints(): void
    {
        $this->withToken($this->kitchen1Token)->postJson('/api/menu-items', [
            'name' => 'Blocked Item',
            'price' => 100,
        ])->assertForbidden();

        $this->withToken($this->kitchen1Token)->postJson('/api/kitchens', [
            'name' => 'Blocked Kitchen',
            'location' => 'Nowhere',
        ])->assertForbidden();

        $this->flushHeaders();
        $this->postJson('/api/menu-items', ['name' => 'No Auth', 'price' => 100])->assertUnauthorized();
    }
}
