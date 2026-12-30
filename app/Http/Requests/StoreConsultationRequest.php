<?php

namespace App\Http\Requests;

use App\Services\TurnstileVerifier;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class StoreConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $turnstileEnabled = filled(config('services.turnstile.site_key')) && filled(config('services.turnstile.secret_key'));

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
            'selected_disciplines' => ['required', 'array', 'min:1', 'max:10'],
            'selected_disciplines.*' => ['string', 'max:80'],
            'budget_tier' => ['required', 'string', 'max:80'],
            'timeline' => ['required', 'string', 'max:80'],
            'brief' => [
                'required',
                'string',
                'min:20',
                'max:3000',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $urlCount = preg_match_all('#https?://#i', (string) $value);
                    if ($urlCount !== false && $urlCount > 5) {
                        $fail('Please include no more than 5 links in your project brief.');
                    }
                },
            ],
            'preferred_channel' => ['required', 'in:email,whatsapp,call'],
            'company_fax' => ['nullable', 'max:0'],
            '_form_started_at' => [
                'nullable',
                'integer',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value === null || $value === '') {
                        return;
                    }
                    $elapsedMs = (int) round(microtime(true) * 1000) - (int) $value;
                    if ($elapsedMs < 2000) {
                        Log::warning('abuse.fast_submit_detected', [
                            'ip' => $this->ip(),
                            'elapsed_ms' => $elapsedMs,
                            'path' => $this->path(),
                        ]);
                        $fail('Please take a moment to review your brief before submitting.');
                    }
                },
            ],
            'cf_turnstile_response' => $turnstileEnabled
                ? [
                    'required',
                    'string',
                    'max:4096',
                    function (string $attribute, mixed $value, \Closure $fail): void {
                        $result = app(TurnstileVerifier::class)->verify((string) $value, $this->ip());
                        if (! $result['ok']) {
                            if ($result['reason'] === 'unavailable') {
                                $fail('Unable to verify security check right now. Please try again shortly.');
                            } else {
                                $fail('Bot verification failed. Please retry the security check.');
                            }
                        }
                    },
                ]
                : ['nullable', 'string', 'max:4096'],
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

    protected function failedValidation(Validator $validator): void
    {
        if ($validator->errors()->has('company_fax')) {
            Log::warning('abuse.honeypot_triggered', [
                'ip' => $this->ip(),
                'path' => $this->path(),
                'user_agent' => Str::limit((string) $this->userAgent(), 160, ''),
            ]);
        }

        parent::failedValidation($validator);
    }
}
