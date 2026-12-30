<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $proposal->proposal_number }} — {{ $proposal->title }}</title>
    <style>
        @page { size: A4; margin: 18mm; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 32px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #0E1116;
            background: #F7F8F6;
            line-height: 1.55;
            font-size: 13.5px;
        }
        .sheet {
            max-width: 820px;
            margin: 0 auto;
            background: #FFFFFF;
            border: 1px solid #E3E6E2;
            padding: 40px 44px;
        }
        .toolbar {
            max-width: 820px;
            margin: 0 auto 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .btn {
            background: #12352C;
            color: #F7F8F6;
            border: none;
            padding: 10px 18px;
            font-weight: 600;
            font-size: 13px;
            cursor: pointer;
            border-radius: 2px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            gap: 24px;
            padding-bottom: 24px;
            border-bottom: 2px solid #0E1116;
        }
        .brand { font-family: Georgia, serif; font-size: 22px; font-weight: 600; color: #0E1116; }
        .muted { color: #5B6470; font-size: 12px; }
        .badge {
            display: inline-block;
            padding: 3px 8px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            background: #EDF5F1;
            color: #12352C;
            border: 1px solid #B7D4C6;
        }
        .meta-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin: 24px 0;
            padding: 16px;
            background: #F7F8F6;
            border: 1px solid #E3E6E2;
        }
        h2 {
            font-family: Georgia, serif;
            font-size: 18px;
            margin: 26px 0 10px;
            color: #0E1116;
            border-bottom: 1px solid #E3E6E2;
            padding-bottom: 6px;
        }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th {
            text-align: left;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #5B6470;
            padding: 10px 8px;
            border-bottom: 1px solid #0E1116;
        }
        td { padding: 11px 8px; border-bottom: 1px solid #ECEEEB; vertical-align: top; }
        .right { text-align: right; font-variant-numeric: tabular-nums; }
        .totals { margin-top: 18px; margin-left: auto; width: 280px; }
        .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
        .totals-grand {
            border-top: 2px solid #0E1116;
            margin-top: 6px;
            padding-top: 10px;
            font-size: 16px;
            font-weight: 700;
            color: #12352C;
        }
        .pre-wrap { white-space: pre-line; }
        .scope-md h1, .scope-md h2, .scope-md h3 { font-family: Georgia, serif; margin: 14px 0 6px; border: none; padding: 0; font-size: 15px; color: #0E1116; }
        .scope-md p { margin: 6px 0; }
        .scope-md ul, .scope-md ol { margin: 6px 0 10px 20px; padding: 0; }
        .scope-md li { margin: 3px 0; }
        .footer {
            margin-top: 36px;
            padding-top: 14px;
            border-top: 1px solid #E3E6E2;
            font-size: 11.5px;
            color: #5B6470;
        }
        @media print {
            body { background: #FFF; padding: 0; }
            .toolbar { display: none; }
            .sheet { border: none; padding: 0; max-width: 100%; }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <span class="muted">Executive Proposal Print View · {{ $proposal->proposal_number }} (v{{ $proposal->version }})</span>
        <button type="button" id="ndc-print-btn" class="btn">Print / Save as PDF</button>
    </div>

    <div class="sheet">
        <div class="header">
            <div>
                <div class="brand">{{ $site['short_name'] ?? 'Nasir Digital Consultancy' }}</div>
                <div class="muted">{{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }}</div>
                <div class="muted">UK Company No. {{ $site['company_number'] ?? '15349586' }} · {{ $site['contact_email'] ?? 'info@ndc-agency.co.uk' }}</div>
                <div class="muted">{{ $site['office_address'] ?? '' }}</div>
            </div>
            <div style="text-align:right">
                <span class="badge">{{ \App\Models\Proposal::STATUSES[$proposal->effectiveStatus()] ?? $proposal->status }}</span>
                <div style="font-size:20px;font-weight:700;margin-top:8px;">COMMERCIAL PROPOSAL</div>
                <div class="muted">{{ $proposal->proposal_number }} · Version {{ $proposal->version }}</div>
                @if($proposal->valid_until)
                    <div class="muted">Valid Until: {{ $proposal->valid_until->format('d M Y') }}</div>
                @endif
            </div>
        </div>

        <div class="meta-grid">
            <div>
                <div class="muted" style="text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Prepared For</div>
                <div style="font-weight:700;font-size:15px;margin-top:4px;">{{ $proposal->client->company_name }}</div>
                @if($proposal->client->legal_name)
                    <div class="muted">{{ $proposal->client->legal_name }}</div>
                @endif
                <div class="muted">{{ $proposal->client->primary_email }}</div>
                @if($proposal->client->billing_address)
                    <div class="muted pre-wrap">{{ $proposal->client->billing_address }}</div>
                @endif
            </div>
            <div>
                <div class="muted" style="text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Engagement Summary</div>
                <div style="font-weight:700;font-size:15px;margin-top:4px;">{{ $proposal->title }}</div>
                <div class="muted">Currency: {{ $proposal->currency }}</div>
                <div class="muted">Prepared Date: {{ $proposal->created_at->format('d M Y') }}</div>
                @if($proposal->accepted_at)
                    <div style="color:#12352C;font-weight:600;margin-top:4px;">
                        Accepted by {{ $proposal->accepted_by_name }} on {{ $proposal->accepted_at->format('d M Y H:i') }}
                    </div>
                @endif
            </div>
        </div>

        @if($proposal->executive_summary)
            <h2>Executive Summary</h2>
            <p class="pre-wrap">{{ $proposal->executive_summary }}</p>
        @endif

        @if($proposal->scope_markdown)
            <h2>Scope of Work &amp; Deliverables</h2>
            <div class="scope-md">{!! \Illuminate\Support\Str::markdown($proposal->scope_markdown, ['html_input' => 'strip', 'allow_unsafe_links' => false]) !!}</div>
        @endif

        <h2>Commercial Investment Breakdown</h2>
        <table>
            <thead>
                <tr>
                    <th>Deliverable / Phase</th>
                    <th class="right" style="width:70px;">Qty</th>
                    <th class="right" style="width:120px;">Unit Price</th>
                    <th class="right" style="width:120px;">Line Total</th>
                </tr>
            </thead>
            <tbody>
                @foreach($proposal->items as $item)
                    <tr>
                        <td>
                            <strong>{{ $item->title }}</strong>
                            @if($item->description)
                                <div class="muted pre-wrap" style="margin-top:3px;">{{ $item->description }}</div>
                            @endif
                        </td>
                        <td class="right">{{ rtrim(rtrim(number_format($item->quantity, 2), '0'), '.') }}</td>
                        <td class="right">{{ \App\Support\Money::format($item->unit_price_minor, $proposal->currency) }}</td>
                        <td class="right"><strong>{{ \App\Support\Money::format($item->line_total_minor, $proposal->currency) }}</strong></td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <div class="totals">
            <div class="totals-row">
                <span>Subtotal</span>
                <span>{{ \App\Support\Money::format($proposal->subtotal_minor, $proposal->currency) }}</span>
            </div>
            @if($proposal->discount_minor > 0)
                <div class="totals-row">
                    <span>Discount</span>
                    <span>-{{ \App\Support\Money::format($proposal->discount_minor, $proposal->currency) }}</span>
                </div>
            @endif
            @if($proposal->tax_rate > 0)
                <div class="totals-row">
                    <span>Tax / VAT ({{ number_format($proposal->tax_rate, 2) }}%)</span>
                    <span>{{ \App\Support\Money::format($proposal->tax_minor, $proposal->currency) }}</span>
                </div>
            @endif
            <div class="totals-row totals-grand">
                <span>Total Investment</span>
                <span>{{ \App\Support\Money::format($proposal->total_minor, $proposal->currency) }}</span>
            </div>
        </div>

        @if($proposal->terms_conditions)
            <h2>Commercial Terms &amp; Conditions</h2>
            <p class="pre-wrap muted" style="font-size:12.5px;">{{ $proposal->terms_conditions }}</p>
        @endif

        <div class="footer">
            {{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }} · Registered in England &amp; Wales (Company No. {{ $site['company_number'] ?? '15349586' }}) · {{ $site['office_address'] ?? '' }}
        </div>
    </div>
    <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        document.getElementById('ndc-print-btn')?.addEventListener('click', function () {
            window.print();
        });
    </script>
</body>
</html>
