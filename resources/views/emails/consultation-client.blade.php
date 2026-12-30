<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Strategy Audit Brief Received</title>
</head>
<body style="margin:0;padding:24px;background-color:#F7F8F6;font-family:Arial,Helvetica,sans-serif;color:#0E1116;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E6E2;">
        @php
            $clientHeading = trim((string) ($site['email_client_heading'] ?? '')) ?: 'Your Strategy Audit brief is confirmed.';
            $introTemplate = trim((string) ($site['email_client_intro'] ?? '')) ?: 'Thank you for submitting a diagnostic inquiry for {{company_name}}. A senior consultant will review your stated priorities and respond within one business day ({{business_hours}}).';
            $introText = strtr($introTemplate, [
                '{{company_name}}' => (string) $lead->company_name,
                '{{business_hours}}' => (string) ($site['business_hours'] ?? 'Monday – Saturday, 9:00 AM – 8:00 PM GMT'),
                '{{reference_code}}' => (string) $lead->reference_code,
                '{{short_name}}' => (string) ($site['short_name'] ?? 'Nasir Digital Consultancy'),
            ]);
        @endphp
        <tr>
            <td style="background:#0E1116;padding:28px 32px;color:#F7F8F6;">
                <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C6923A;">{{ $site['company_name'] ?? 'Nasir Digital Consultancy Limited' }}</p>
                <h1 style="margin:8px 0 0;font-size:24px;font-weight:500;">{{ $clientHeading }}</h1>
            </td>
        </tr>
        <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#47505B;">
                <p style="margin:0 0 16px;color:#0E1116;">Dear {{ $lead->full_name }},</p>
                <p style="margin:0 0 18px;">
                    {{ $introText }}
                </p>

                <div style="background:#F7F8F6;border:1px solid #E3E6E2;border-left:3px solid #12352C;padding:16px 20px;margin:20px 0;">
                    <p style="margin:0;font-size:12px;color:#47505B;">Executive Reference Code</p>
                    <p style="margin:4px 0 0;font-size:20px;font-family:monospace;font-weight:bold;color:#12352C;letter-spacing:1px;">{{ $lead->reference_code }}</p>
                </div>

                <p style="margin:0 0 12px;"><strong>Selected Disciplines:</strong> {{ implode(', ', $lead->selected_disciplines ?? []) }}</p>
                <p style="margin:0 0 22px;">Need to share additional context immediately? Reply directly to this email or message our WhatsApp Executive Desk at <strong>{{ $site['whatsapp_number'] ?? '+44 7449 728800' }}</strong> quoting your reference code.</p>

                <p style="margin:0;font-size:12px;color:#6E7781;border-top:1px solid #E3E6E2;padding-top:16px;">
                    {{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }} · Company No. {{ $site['company_number'] ?? '15349586' }}<br>
                    {{ $site['office_address'] ?? '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom' }}
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
