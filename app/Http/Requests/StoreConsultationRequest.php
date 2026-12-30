<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:180'],
            'company_name' => ['required', 'string', 'max:150'],
            'website_url' => [
                'nullable',
                'string',
                'max:255',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $trimmed = trim((string) $value);
                    if ($trimmed === '') {
                        return;
                    }
                    if (preg_match('/^(javascript|data|vbscript|file):/i', $trimmed)) {
                        $fail('Please enter a valid http or https website address.');

                        return;
                    }
                    $candidate = preg_match('#^https?://#i', $trimmed) ? $trimmed : 'https://'.$trimmed;
                    if (! filter_var($candidate, FILTER_VALIDATE_URL)) {
                        $fail('Please enter a valid website URL (for example, yourcompany.co.uk).');
                    }
                },
            ],
            'whatsapp_phone' => ['nullable', 'string', 'max:40'],
            'business_stage' => ['required', 'string', 'max:80'],
            'selected_disciplines' => ['required', 'array', 'min:1'],
            'selected_disciplines.*' => ['string', 'max:80'],
            'budget_tier' => ['required', 'string', 'max:80'],
            'timeline' => ['required', 'string', 'max:80'],
            'brief' => ['required', 'string', 'min:20', 'max:3000'],
            'preferred_channel' => ['required', 'in:email,whatsapp,call'],
            'company_fax' => ['nullable', 'max:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'selected_disciplines.required' => 'Please select at least one discipline to focus our diagnostic review.',
            'selected_disciplines.min' => 'Please select at least one discipline to focus our diagnostic review.',
            'brief.min' => 'Please share at least 20 characters describing your current goals or bottlenecks.',
            'company_fax.max' => 'Spam submission detected.',
        ];
    }
}
