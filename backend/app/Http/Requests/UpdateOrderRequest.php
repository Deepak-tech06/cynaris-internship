<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        return [
            'customer_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'table_number' => ['sometimes', 'nullable', 'string', 'max:50'],
            'delivery_details' => ['sometimes', 'nullable', 'string', 'max:500'],
            'special_instructions' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ];
    }
}
