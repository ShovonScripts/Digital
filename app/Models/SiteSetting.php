<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class SiteSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'group',
    ];

    public const CACHE_KEY = 'ndc_site_settings';

    private const OPTIONAL_KEYS = [
        'youtube_url',
        'showreel_url',
    ];

    public static function defaults(): array
    {
        return [
            'company_name' => 'NASIR DIGITAL CONSULTANCY LIMITED',
            'short_name' => 'Nasir Digital Consultancy',
            'company_number' => '15349586',
            'registration_jurisdiction' => 'Registered in England & Wales',
            'office_address' => '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom',
            'contact_email' => 'info@ndc-agency.co.uk',
            'whatsapp_number' => '+44 7449 728800',
            'whatsapp_link' => 'https://wa.me/447449728800',
            'business_hours' => 'Monday – Saturday, 9:00 AM – 8:00 PM GMT',
            'youtube_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
            'availability_label' => 'Accepting Q1 2027 Advisory Partners',
            'showreel_url' => 'https://www.youtube.com/@Nasdigitalgrowth',
        ];
    }

    public static function getAllCached(): array
    {
        try {
            if (! Schema::hasTable('site_settings')) {
                return static::defaults();
            }

            return Cache::remember(static::CACHE_KEY, now()->addHours(12), function () {
                $defaults = static::defaults();
                $stored = static::query()->pluck('value', 'key')->toArray();

                $merged = $defaults;
                foreach ($stored as $key => $val) {
                    if (in_array($key, self::OPTIONAL_KEYS, true)) {
                        $merged[$key] = (string) ($val ?? '');
                    } elseif ($val !== null && $val !== '') {
                        $merged[$key] = $val;
                    }
                }

                return $merged;
            });
        } catch (\Throwable) {
            return static::defaults();
        }
    }

    public static function clearCache(): void
    {
        Cache::forget(static::CACHE_KEY);
    }
}
