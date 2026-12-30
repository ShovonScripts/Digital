<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Reset Your NDC Command Desk Password</title>
</head>
<body style="margin:0;padding:24px;background-color:#F7F8F6;font-family:Arial,Helvetica,sans-serif;color:#0E1116;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E6E2;">
        <tr>
            <td style="background:#0E1116;padding:26px 32px;color:#F7F8F6;">
                <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C6923A;">NDC Command Desk · Security</p>
                <h1 style="margin:8px 0 0;font-size:22px;font-weight:500;">Password Recovery Request</h1>
            </td>
        </tr>
        <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.65;color:#47505B;">
                <p style="margin:0 0 14px;color:#0E1116;">Hello {{ $user->name }},</p>
                <p style="margin:0 0 20px;">
                    We received a request to reset the password for your Nasir Digital Consultancy administrator account (<strong>{{ $user->email }}</strong>).
                </p>

                <p style="margin:24px 0;">
                    <a href="{{ $resetUrl }}" style="display:inline-block;background:#12352C;color:#F7F8F6;text-decoration:none;padding:13px 24px;font-size:14px;font-weight:bold;border-radius:2px;">
                        Reset Administrator Password
                    </a>
                </p>

                <p style="margin:0 0 14px;font-size:13px;">
                    This secure reset link will expire in <strong>{{ $expireMinutes }} minutes</strong> and can only be used once. All existing sessions will be signed out once your new password is set.
                </p>

                <p style="margin:0 0 18px;font-size:13px;">
                    If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.
                </p>

                <p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #E3E6E2;font-size:12px;color:#6E7781;">
                    {{ $site['company_name'] ?? 'NASIR DIGITAL CONSULTANCY LIMITED' }} · Company No. {{ $site['company_number'] ?? '15349586' }}<br>
                    {{ $site['office_address'] ?? '22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom' }}
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
