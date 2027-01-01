<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Confirm your subscription</title>
</head>
<body style="margin:0;padding:24px;background-color:#F7F8F6;font-family:Arial,Helvetica,sans-serif;color:#0E1116;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E6E2;">
        <tr>
            <td style="background:#0E1116;padding:24px 32px;color:#F7F8F6;">
                <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C6923A;">{{ $site['short_name'] ?? 'Nasir Digital Consultancy' }}</p>
                <h1 style="margin:8px 0 0;font-size:22px;font-weight:500;">Confirm your executive briefings subscription</h1>
            </td>
        </tr>
        <tr>
            <td style="padding:28px 32px;font-size:14.5px;line-height:1.65;color:#47505B;">
                <p style="margin:0 0 18px;">Please confirm that you would like to receive occasional strategy briefings and technical insights from <strong>{{ $site['short_name'] ?? 'Nasir Digital Consultancy' }}</strong>.</p>
                <p style="margin:24px 0;">
                    <a href="{{ $confirmUrl }}" style="display:inline-block;background:#12352C;color:#F7F8F6;text-decoration:none;padding:12px 24px;font-size:14px;font-weight:bold;border-radius:2px;">Confirm Subscription</a>
                </p>
                <p style="margin:18px 0 0;font-size:12px;color:#6E7781;border-top:1px solid #E3E6E2;padding-top:14px;">
                    Did not request this? Ignore this message or <a href="{{ $unsubscribeUrl }}" style="color:#12352C;">unsubscribe immediately</a>.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
