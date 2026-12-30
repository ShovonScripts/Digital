<?php

namespace App\Support;

class Money
{
    public const SYMBOLS = [
        'GBP' => '£',
        'USD' => '$',
        'EUR' => '€',
        'BDT' => '৳',
    ];

    public static function toMinor(int|float|string|null $major): int
    {
        if ($major === null || $major === '') {
            return 0;
        }

        return max(0, (int) round(((float) $major) * 100));
    }

    public static function format(int $minor, string $currency = 'GBP'): string
    {
        $symbol = self::SYMBOLS[strtoupper($currency)] ?? (strtoupper($currency).' ');
        $sign = $minor < 0 ? '-' : '';
        $abs = abs($minor) / 100;

        return $sign.$symbol.number_format($abs, 2);
    }

    /**
     * Calculate exact integer minor totals from validated line items.
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return array{items: array<int, array<string, mixed>>, subtotal_minor: int, discount_minor: int, tax_minor: int, total_minor: int}
     */
    public static function calculateLines(array $items, int $discountMinor = 0, float $taxRate = 0.0): array
    {
        $normalized = [];
        $subtotal = 0;

        foreach (array_values($items) as $index => $item) {
            $qty = max(0.01, round((float) ($item['quantity'] ?? 1), 2));
            $unitMinor = isset($item['unit_price_minor'])
                ? max(0, (int) $item['unit_price_minor'])
                : self::toMinor($item['unit_price'] ?? 0);
            $lineTotal = (int) round($qty * $unitMinor);

            $subtotal += $lineTotal;
            $normalized[] = [
                'title' => trim((string) $item['title']),
                'description' => isset($item['description']) && trim((string) $item['description']) !== ''
                    ? trim((string) $item['description'])
                    : null,
                'quantity' => $qty,
                'unit_price_minor' => $unitMinor,
                'line_total_minor' => $lineTotal,
                'sort_order' => $index + 1,
            ];
        }

        $safeDiscount = min(max(0, $discountMinor), $subtotal);
        $taxableBase = max(0, $subtotal - $safeDiscount);
        $safeTaxRate = max(0.0, min(50.0, round($taxRate, 2)));
        $taxMinor = (int) round($taxableBase * ($safeTaxRate / 100));
        $totalMinor = $taxableBase + $taxMinor;

        return [
            'items' => $normalized,
            'subtotal_minor' => $subtotal,
            'discount_minor' => $safeDiscount,
            'tax_minor' => $taxMinor,
            'total_minor' => $totalMinor,
        ];
    }
}
