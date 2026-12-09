<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\KitchenSeeder;
use Database\Seeders\MenuItemSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class DailySalesReportTest extends TestCase
{
    use RefreshDatabase;

    private string $adminToken;
    private string $kitchen1Token;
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

    private function createOrderWithStatus(int $kitchenId, string $status, array $items, ?Carbon $createdAtUtc = null): Order
    {
        $response = $this->withToken($this->adminToken)->postJson('/api/orders', [
            'customer_name' => 'Report Guest',
            'order_source' => 'Walk-in',
            'kitchen_id' => $kitchenId,
            'table_number' => 'T-2',
            'items' => $items,
        ]);

        $response->assertCreated();
        $order = Order::findOrFail((int) $response->json('data.id'));

        if ($status !== 'New') {
            $order->status = $status;
        }
        if ($createdAtUtc) {
            $order->created_at = $createdAtUtc;
            $order->updated_at = $createdAtUtc;
        }
        $order->save();

        return $order;
    }

    public function test_daily_sales_report_calculates_completed_orders_and_kitchen_breakdown(): void
    {
        $menuItems = MenuItem::take(2)->get();
        $itemA = $menuItems[0];
        $itemB = $menuItems[1];

        $todayIst = Carbon::now('Asia/Kolkata')->toDateString();

        // Kitchen 1: 1 Completed order with 2 distinct items (qty 2 + 1 = 3 items)
        $k1Completed = $this->createOrderWithStatus(1, 'Completed', [
            ['menu_item_id' => $itemA->id, 'quantity' => 2],
            ['menu_item_id' => $itemB->id, 'quantity' => 1],
        ]);
        // Kitchen 1: 1 Preparing order (must NOT be counted)
        $this->createOrderWithStatus(1, 'Preparing', [
            ['menu_item_id' => $itemA->id, 'quantity' => 5],
        ]);

        // Kitchen 2: 1 Completed order (qty 2)
        $k2Completed = $this->createOrderWithStatus(2, 'Completed', [
            ['menu_item_id' => $itemB->id, 'quantity' => 2],
        ]);
        // Kitchen 2: 1 Ready order (must NOT be counted)
        $this->createOrderWithStatus(2, 'Ready', [
            ['menu_item_id' => $itemA->id, 'quantity' => 1],
        ]);

        // Kitchen 3: 1 Completed order (qty 1)
        $k3Completed = $this->createOrderWithStatus(3, 'Completed', [
            ['menu_item_id' => $itemA->id, 'quantity' => 1],
        ]);

        $expectedTotalSales = round(
            (float) $k1Completed->total_amount + (float) $k2Completed->total_amount + (float) $k3Completed->total_amount,
            2
        );
        $expectedAvg = round($expectedTotalSales / 3, 2);

        $res = $this->withToken($this->adminToken)
            ->getJson("/api/reports/daily-sales?date={$todayIst}");

        $res->assertOk();
        $res->assertJsonPath('data.date', $todayIst);
        $res->assertJsonPath('data.timezone', 'Asia/Kolkata');
        $res->assertJsonPath('data.summary.completed_orders', 3);
        $res->assertJsonPath('data.summary.total_items_sold', 6);
        $this->assertEquals($expectedTotalSales, (float) $res->json('data.summary.total_sales'));
        $this->assertEquals($expectedAvg, (float) $res->json('data.summary.average_order_value'));

        $breakdown = $res->json('data.breakdown');
        $this->assertCount(3, $breakdown);
        $this->assertEquals(3, $breakdown[0]['items_sold']);
        $this->assertEquals(2, $breakdown[1]['items_sold']);
        $this->assertEquals(1, $breakdown[2]['items_sold']);

        // Kitchen-specific filter
        $k1Res = $this->withToken($this->adminToken)
            ->getJson("/api/reports/daily-sales?date={$todayIst}&kitchen_id=1");
        $k1Res->assertOk();
        $k1Res->assertJsonPath('data.summary.completed_orders', 1);
        $k1Res->assertJsonPath('data.summary.total_items_sold', 3);
        $this->assertCount(1, $k1Res->json('data.breakdown'));
        $this->assertCount(1, $k1Res->json('data.orders'));
    }

    public function test_daily_sales_respects_asia_kolkata_day_boundaries_and_empty_dates(): void
    {
        $item = MenuItem::firstOrFail();

        // 2026-12-08 18:45:00 UTC === 2026-12-09 00:15:00 Asia/Kolkata (belongs to 2026-12-09 IST)
        $istMidnightOrder = $this->createOrderWithStatus(
            1,
            'Completed',
            [['menu_item_id' => $item->id, 'quantity' => 2]],
            Carbon::create(2026, 12, 8, 18, 45, 0, 'UTC')
        );

        $dec9 = $this->withToken($this->adminToken)
            ->getJson('/api/reports/daily-sales?date=2026-12-09');
        $dec9->assertOk();
        $dec9->assertJsonPath('data.summary.completed_orders', 1);
        $dec9->assertJsonPath('data.orders.0.id', $istMidnightOrder->id);

        // 2026-12-08 in Asia/Kolkata should have 0 orders (no division-by-zero)
        $dec8 = $this->withToken($this->adminToken)
            ->getJson('/api/reports/daily-sales?date=2026-12-08');
        $dec8->assertOk();
        $dec8->assertJsonPath('data.summary.completed_orders', 0);
        $this->assertEquals(0, (float) $dec8->json('data.summary.total_sales'));
        $this->assertEquals(0, (float) $dec8->json('data.summary.average_order_value'));
        $dec8->assertJsonPath('data.summary.total_items_sold', 0);
    }

    public function test_daily_sales_validates_inputs_and_enforces_admin_only_access(): void
    {
        $this->withToken($this->adminToken)
            ->getJson('/api/reports/daily-sales?date=invalid-date')
            ->assertUnprocessable();

        $this->withToken($this->kitchen1Token)
            ->getJson('/api/reports/daily-sales')
            ->assertForbidden();

        $this->flushHeaders();
        $this->getJson('/api/reports/daily-sales')->assertUnauthorized();
    }
}
