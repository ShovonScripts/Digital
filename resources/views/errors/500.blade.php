<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>500 — Service Interruption | Nasir Digital Consultancy</title>
    <style>
        body { margin: 0; background: #0E1116; color: #F7F8F6; font-family: system-ui, sans-serif; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
        .card { max-width: 540px; width: 100%; border: 1px solid rgba(255,255,255,0.12); padding: 48px 40px; }
        .code { color: #C6923A; font-size: 12px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; margin: 0 0 12px; }
        h1 { font-family: Georgia, serif; font-weight: 400; font-size: 36px; line-height: 1.15; margin: 0 0 16px; }
        p { color: #A1AAB5; font-size: 15px; line-height: 1.65; margin: 0 0 28px; }
        a { text-decoration: none; display: inline-block; padding: 12px 22px; font-size: 14px; font-weight: 600; border-radius: 2px; background: #C6923A; color: #0E1116; }
    </style>
</head>
<body>
    <main class="card">
        <p class="code">Error 500 · Nasir Digital Consultancy</p>
        <h1>Something interrupted this request.</h1>
        <p>Our team has been notified via system logs. Please retry in a moment or contact info@ndc-agency.co.uk directly.</p>
        @php($refId = request()?->attributes?->get('request_id'))
        @if($refId)
        <p style="font-size: 12px; color: #7C8794; margin: -12px 0 24px; font-family: ui-monospace, monospace;">Reference ID: {{ $refId }}</p>
        @endif
        <a href="/">Return Home</a>
    </main>
</body>
</html>
