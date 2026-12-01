<?php

namespace Database\Seeders;

use App\Models\Kitchen;
use Illuminate\Database\Seeder;

class KitchenSeeder extends Seeder
{
    /**
     * Seed the three configurable kitchen locations (temporary placeholders until client confirms).
     */
    public function run(): void
    {
        $kitchens = [
            [
                'id' => 1,
                'name' => 'SpiceBox Kitchen 1',
                'location' => 'Location 1 (Placeholder)',
                'is_active' => true,
            ],
            [
                'id' => 2,
                'name' => 'SpiceBox Kitchen 2',
                'location' => 'Location 2 (Placeholder)',
                'is_active' => true,
            ],
            [
                'id' => 3,
                'name' => 'SpiceBox Kitchen 3',
                'location' => 'Location 3 (Placeholder)',
                'is_active' => true,
            ],
        ];

        foreach ($kitchens as $kitchen) {
            Kitchen::updateOrCreate(['id' => $kitchen['id']], $kitchen);
        }
    }
}
