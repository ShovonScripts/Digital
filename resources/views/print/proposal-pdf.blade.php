<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $proposal->proposal_number }} — {{ $proposal->title }}</title>
    <style>
        @page { margin: 22mm 18mm; }
        body {
            font-family: "DejaVu Sans", sans-serif;
            color: #0E1116;
            font-size: 10.5pt;
            line-height: 1.45;
            margin: 0;
        }
        table { width: 100%; border-collapse: collapse; }
        .header-table td { vertical-align: top; padding-bottom: 14px; border-bottom: 2px solid #0E1116; }
        .brand { font-size: 16pt; font-weight: bold; color: #0E1116; }
        .muted { color: #5B6470; font-size: 8.5pt; }
        .badge {
            display: inline-block;
            padding: 3px 8px;
            font-size: 8pt;
            font-weight: bold;
            text-transform: uppercase;
            background: #EDF5F1;
            color: #12352C;
            border: 1px solid #B7D4C6;
        }
        .meta-box {
            margin: 16px 0;
            background: #F7F8F6;
            border: 1px solid #E3E6E2;
            padding: 12px 14px;
        }
        .meta-box td { vertical-align: top; width: 50%; padding: 0 8px; }
        h2 {
            font-size: 12pt;
            color: #12352C;
            margin: 18px 0 6px;
            padding-bottom: 4px;
            border-bottom: 1px solid #E3E6E2;
        }
        .items th {
            text-align: left;
            font-size: 8pt;
            text-transform: uppercase;
            color: #5B6470;
            padding: 7px 6px;
            border-bottom: 1.5px solid #0E1116;
        }
        .items td {
            padding: 8px 6px;
            border-bottom: 1px solid #ECEEEB;
            vertical-align: top;
            font-size: 9.5pt;
        }
        .right { text-align: right; }
        .totals-wrap { width: 42%; margin-left: auto; margin-top: 12px; }
        .totals-wrap td { padding: 4px 6px; font-size: 9.5pt; }
        .grand td {
            border-top: 2px solid #0E1116;
            font-weight: bold;
            font-size: 11pt;
            color: #12352C;
            padding-top: 8px;
        }
        .scope-md p { margin: 5px 0; font-size: 9.5pt; }
        .scope-md ul, .scope-md ol { margin: 5px 0 8px 18px; padding: 0; font-size: 9.5pt; }
        .scope-md h1, .scope-md h2, .scope-md h3 { font-size: 10.5pt; border: none; margin: 10px 0 4px; padding: 0; color: #0E1116; }
        .footer {
            margin-top: 28px;
            padding-top: 10px;
            border-top: 1px solid #E3E6E2;
            font-size: 8pt;
            color: #5B6470;
        }
    </style>
</head>
@php
    $pdfMoney = static fn (int $minor, string $currency): string => str_replace('৳', 'BDT ', \App\Support\Money::format($minor, $currency));
@endphp
<body>
    <table class="header-table">
        <tr>
            <td>
                <div class="brand">{{ $site['short_name'] ?? 'Nasir Digital Consultancy' }}</div>
                <div class="muted">{{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }}</div>
                <div class="muted">UK Company No. {{ $site['company_number'] ?? '15349586' }} · {{ $site['contact_email'] ?? 'info@ndc-agency.co.uk' }}</div>
                <div class="muted">{{ $site['office_address'] ?? '' }}</div>
            </td>
            <td class="right">
                <span class="badge">{{ \App\Models\Proposal::STATUSES[$proposal->effectiveStatus()] ?? $proposal->status }}</span>
                <div style="font-size:14pt;font-weight:bold;margin-top:6px;">COMMERCIAL PROPOSAL</div>
                <div class="muted">{{ $proposal->proposal_number }} · Version {{ $proposal->version }}</div>
                @if($proposal->valid_until)
                    <div class="muted">Valid Until: {{ $proposal->valid_until->format('d M Y') }}</div>
                @endif
            </td>
        </tr>
    </table>

    <div class="meta-box">
        <table>
            <tr>
                <td>
                    <div class="muted" style="text-transform:uppercase;font-weight:bold;">Prepared For</div>
                    <div style="font-weight:bold;font-size:11pt;margin-top:3px;">{{ $proposal->client->company_name }}</div>
                    @if($proposal->client->legal_name)
                        <div class="muted">{{ $proposal->client->legal_name }}</div>
                    @endif
                    <div class="muted">{{ $proposal->client->primary_email }}</div>
                    @if($proposal->client->billing_address)
                        <div class="muted">{{ $proposal->client->billing_address }}</div>
                    @endif
                </td>
                <td>
                    <div class="muted" style="text-transform:uppercase;font-weight:bold;">Engagement Summary</div>
                    <div style="font-weight:bold;font-size:11pt;margin-top:3px;">{{ $proposal->title }}</div>
                    <div class="muted">Currency: {{ $proposal->currency }}</div>
                    <div class="muted">Prepared: {{ $proposal->created_at->format('d M Y') }}</div>
                    @if($proposal->accepted_at)
                        <div style="color:#12352C;font-weight:bold;font-size:8.5pt;margin-top:4px;">
                            Accepted by {{ $proposal->accepted_by_name }} on {{ $proposal->accepted_at->format('d M Y H:i') }} UTC
                        </div>
                    @endif
                </td>
            </tr>
        </table>
    </div>

    @if($proposal->executive_summary)
        <h2>Executive Summary</h2>
        <p style="font-size:9.5pt;">{!! nl2br(e($proposal->executive_summary)) !!}</p>
    @endif

    @if($proposal->scope_markdown)
        <h2>Scope of Work &amp; Deliverables</h2>
        <div class="scope-md">{!! \Illuminate\Support\Str::markdown($proposal->scope_markdown, ['html_input' => 'strip', 'allow_unsafe_links' => false]) !!}</div>
    @endif

    <h2>Commercial Investment Breakdown</h2>
    <table class="items">
        <thead>
            <tr>
                <th>Deliverable / Phase</th>
                <th class="right" style="width:55px;">Qty</th>
                <th class="right" style="width:105px;">Unit Price</th>
                <th class="right" style="width:105px;">Line Total</th>
            </tr>
        </thead>
        <tbody>
            @foreach($proposal->items as $item)
                <tr>
                    <td>
                        <strong>{{ $item->title }}</strong>
                        @if($item->description)
                            <div class="muted" style="margin-top:2px;">{!! nl2br(e($item->description)) !!}</div>
                        @endif
                    </td>
                    <td class="right">{{ rtrim(rtrim(number_format($item->quantity, 2), '0'), '.') }}</td>
                    <td class="right">{{ $pdfMoney($item->unit_price_minor, $proposal->currency) }}</td>
                    <td class="right"><strong>{{ $pdfMoney($item->line_total_minor, $proposal->currency) }}</strong></td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals-wrap">
        <tr>
            <td class="muted">Subtotal</td>
            <td class="right">{{ $pdfMoney($proposal->subtotal_minor, $proposal->currency) }}</td>
        </tr>
        @if($proposal->discount_minor > 0)
            <tr>
                <td class="muted">Discount</td>
                <td class="right">-{{ $pdfMoney($proposal->discount_minor, $proposal->currency) }}</td>
            </tr>
        @endif
        @if($proposal->tax_rate > 0)
            <tr>
                <td class="muted">Tax / VAT ({{ number_format($proposal->tax_rate, 2) }}%)</td>
                <td class="right">{{ $pdfMoney($proposal->tax_minor, $proposal->currency) }}</td>
            </tr>
        @endif
        <tr class="grand">
            <td>Total Investment</td>
            <td class="right">{{ $pdfMoney($proposal->total_minor, $proposal->currency) }}</td>
        </tr>
    </table>

    @if($proposal->terms_conditions)
        <h2>Commercial Terms &amp; Conditions</h2>
        <p class="muted">{!! nl2br(e($proposal->terms_conditions)) !!}</p>
    @endif

    <div class="footer">
        {{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }} · Registered in England &amp; Wales (Company No. {{ $site['company_number'] ?? '15349586' }}) · {{ $site['office_address'] ?? '' }}
    </div>
</body>
</html>
