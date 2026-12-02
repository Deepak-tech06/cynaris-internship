<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserSeeder extends Seeder
{
    /**
     * Seed default Admin and Kitchen Staff accounts for SpiceBox OMS.
     */
    public function run(): void
    {
        $adminPassword = env('SEED_ADMIN_PASSWORD') ?: Str::password(16);
        $kitchenPassword = env('SEED_KITCHEN_PASSWORD') ?: Str::password(16);

        User::updateOrCreate(
            ['email' => 'admin@spicebox.local'],
            [
                'name' => 'SpiceBox Admin',
                'password' => Hash::make($adminPassword),
                'role' => 'admin',
                'kitchen_id' => null,
            ]
        );

        foreach ([1, 2, 3] as $kitchenId) {
            User::updateOrCreate(
                ['email' => "kitchen{$kitchenId}@spicebox.local"],
                [
                    'name' => "Kitchen {$kitchenId} Staff",
                    'password' => Hash::make($kitchenPassword),
                    'role' => 'kitchen_staff',
                    'kitchen_id' => $kitchenId,
                ]
            );
        }
    }
}
