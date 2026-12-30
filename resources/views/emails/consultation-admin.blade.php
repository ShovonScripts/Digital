<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>New Strategy Audit Brief</title>
</head>
<body style="margin:0;padding:24px;background-color:#F7F8F6;font-family:Arial,Helvetica,sans-serif;color:#0E1116;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E6E2;">
        <tr>
            <td style="background:#0E1116;padding:24px 32px;color:#F7F8F6;">
                <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C6923A;">New Executive Strategy Audit</p>
                <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;">{{ $lead->company_name }}</h1>
                <p style="margin:6px 0 0;font-size:13px;color:#A1AAB5;">Reference: <strong style="color:#F7F8F6;">{{ $lead->reference_code }}</strong></p>
            </td>
        </tr>
        <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.6;">
                <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;margin-bottom:20px;">
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;width:160px;">Contact Name</td>
                        <td style="border-bottom:1px solid #E3E6E2;"><strong>{{ $lead->full_name }}</strong></td>
                    </tr>
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Work Email</td>
                        <td style="border-bottom:1px solid #E3E6E2;"><a href="mailto:{{ $lead->email }}" style="color:#12352C;">{{ $lead->email }}</a></td>
                    </tr>
                    @if($lead->whatsapp_phone)
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">WhatsApp / Phone</td>
                        <td style="border-bottom:1px solid #E3E6E2;">{{ $lead->whatsapp_phone }}</td>
                    </tr>
                    @endif
                    @if($lead->website_url)
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Website</td>
                        <td style="border-bottom:1px solid #E3E6E2;"><a href="{{ $lead->website_url }}" style="color:#12352C;">{{ $lead->website_url }}</a></td>
                    </tr>
                    @endif
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Business Stage</td>
                        <td style="border-bottom:1px solid #E3E6E2;">{{ $lead->business_stage }}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Budget Range</td>
                        <td style="border-bottom:1px solid #E3E6E2;">{{ $lead->budget_tier }}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Timeline</td>
                        <td style="border-bottom:1px solid #E3E6E2;">{{ $lead->timeline }}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Preferred Channel</td>
                        <td style="border-bottom:1px solid #E3E6E2;text-transform:capitalize;">{{ $lead->preferred_channel }}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom:1px solid #E3E6E2;color:#47505B;">Disciplines</td>
                        <td style="border-bottom:1px solid #E3E6E2;">{{ implode(', ', $lead->selected_disciplines ?? []) }}</td>
                    </tr>
                </table>

                <p style="margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#12352C;font-weight:bold;">Executive Brief</p>
                <div style="background:#F7F8F6;border:1px solid #E3E6E2;padding:16px;white-space:pre-line;color:#0E1116;">{{ $lead->brief }}</div>

                <p style="margin:24px 0 0;">
                    <a href="{{ url('/admin/leads') }}" style="display:inline-block;background:#12352C;color:#F7F8F6;text-decoration:none;padding:12px 22px;font-size:13px;font-weight:bold;">Open Lead in Admin CRM</a>
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
