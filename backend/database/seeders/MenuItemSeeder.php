<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use Illuminate\Database\Seeder;

class MenuItemSeeder extends Seeder
{
    /**
     * Seed available menu items for SpiceBox Cloud Kitchen.
     */
    public function run(): void
    {
        $items = [
            [
                'name' => 'Hyderabadi Chicken Biryani',
                'description' => 'Fragrant basmati rice layered with spiced marinated chicken and saffron.',
                'price' => 280.00,
                'is_available' => true,
            ],
            [
                'name' => 'Paneer Tikka Masala',
                'description' => 'Char-grilled cottage cheese cubes simmered in rich spiced tomato gravy.',
                'price' => 240.00,
                'is_available' => true,
            ],
            [
                'name' => 'Butter Chicken Bowl',
                'description' => 'Classic creamy tomato butter chicken served with jeera rice.',
                'price' => 290.00,
                'is_available' => true,
            ],
            [
                'name' => 'Garlic Naan (2 pcs)',
                'description' => 'Tandoor-baked flatbread brushed with roasted garlic butter.',
                'price' => 80.00,
                'is_available' => true,
            ],
            [
                'name' => 'Dal Makhani',
                'description' => 'Slow-cooked black lentils finished with cream and fenugreek.',
                'price' => 190.00,
                'is_available' => true,
            ],
            [
                'name' => 'Crispy Chilli Paneer',
                'description' => 'Wok-tossed paneer with bell peppers, scallions, and house chilli sauce.',
                'price' => 210.00,
                'is_available' => true,
            ],
            [
                'name' => 'Veg Dum Biryani',
                'description' => 'Aromatic basmati rice slow-cooked with seasonal vegetables and whole spices.',
                'price' => 220.00,
                'is_available' => true,
            ],
            [
                'name' => 'Masala Chaas',
                'description' => 'Chilled spiced buttermilk with roasted cumin and fresh coriander.',
                'price' => 60.00,
                'is_available' => true,
            ],
            [
                'name' => 'Tandoori Chicken (Half)',
                'description' => 'Smoky yogurt-and-spice marinated chicken roasted in clay oven.',
                'price' => 310.00,
                'is_available' => true,
            ],
            [
                'name' => 'Gulab Jamun (2 pcs)',
                'description' => 'Warm milk-solid dumplings soaked in cardamom rose syrup.',
                'price' => 90.00,
                'is_available' => true,
            ],
        ];

        foreach ($items as $item) {
            MenuItem::updateOrCreate(['name' => $item['name']], $item);
        }
    }
}
