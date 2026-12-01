<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed default Admin account for SpiceBox OMS.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@spicebox.local'],
            [
                'name' => 'SpiceBox Admin',
                'password' => Hash::make('SpiceBox@2026'),
                'role' => 'admin',
                'kitchen_id' => null,
            ]
        );
    }
}
