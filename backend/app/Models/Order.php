<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    public const SOURCES = ['Walk-in', 'Phone', 'Online', 'Other'];
    public const STATUSES = ['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
    public const ALLOWED_TRANSITIONS = [
        'New' => ['Preparing'],
        'Preparing' => ['Ready'],
        'Ready' => ['Completed'],
        'Completed' => [],
        'Cancelled' => [],
    ];

    protected $fillable = [
        'order_number',
        'customer_name',
        'order_source',
        'kitchen_id',
        'table_number',
        'delivery_details',
        'special_instructions',
        'total_amount',
        'status',
        'payment_method',
    ];

    protected function casts(): array
    {
        return [
            'total_amount' => 'decimal:2',
        ];
    }

    public function kitchen(): BelongsTo
    {
        return $this->belongsTo(Kitchen::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class);
    }

    public function canTransitionTo(string $newStatus): bool
    {
        return in_array($newStatus, self::ALLOWED_TRANSITIONS[$this->status] ?? [], true);
    }
}
