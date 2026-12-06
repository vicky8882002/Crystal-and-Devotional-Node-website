<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

foreach ([__DIR__ . '/.env', dirname(__DIR__) . '/.env'] as $__envFile) {
    if (is_file($__envFile) && is_readable($__envFile)) {
        foreach ((array)file($__envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $__line) {
            $__trimmed = trim((string)$__line);
            if ($__trimmed === '' || str_starts_with($__trimmed, '#') || !str_contains($__trimmed, '=')) {
                continue;
            }
            [$__k, $__v] = explode('=', $__trimmed, 2);
            $__k = trim($__k);
            $__v = trim($__v);
            if (strlen($__v) >= 2 && (($__v[0] === '"' && $__v[-1] === '"') || ($__v[0] === "'" && $__v[-1] === "'"))) {
                $__v = substr($__v, 1, -1);
            }
            if ($__k !== '' && getenv($__k) === false) {
                putenv("{$__k}={$__v}");
                $_ENV[$__k] = $__v;
            }
        }
        break;
    }
}

$DB_HOST = getenv('DB_HOST') ?: '127.0.0.1';
$DB_NAME = getenv('DB_NAME') ?: 'advitya_sanatani';
$DB_USER = getenv('DB_USER') ?: 'root';
$DB_PASS = getenv('DB_PASS') ?: '';

try {
    $pdo = new PDO(
        "mysql:host={$DB_HOST};dbname={$DB_NAME};charset=utf8mb4",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    exit('Database connection failed. Configure DB_HOST, DB_NAME, DB_USER, DB_PASS.');
}

// Currency Handling (INR is primary base currency)
if (isset($_GET['currency']) && in_array($_GET['currency'], ['INR', 'USD', 'EUR', 'GBP'], true)) {
    $_SESSION['currency'] = $_GET['currency'];
}
$ACTIVE_CURRENCY = $_SESSION['currency'] ?? 'INR';
$CURRENCY_RATES = [
    'INR' => ['symbol' => '₹', 'rate' => 1.0, 'decimals' => 0],
    'USD' => ['symbol' => '$', 'rate' => 0.0118, 'decimals' => 2],
    'EUR' => ['symbol' => '€', 'rate' => 0.0111, 'decimals' => 2],
    'GBP' => ['symbol' => '£', 'rate' => 0.0093, 'decimals' => 2],
];

$INDIAN_GATEWAYS = [
    'razorpay' => 'Razorpay (UPI, Cards, NetBanking)',
    'cashfree' => 'Cashfree Payments (UPI Intent, Cards)',
    'phonepe' => 'PhonePe PG (Wallet & UPI)',
    'paytm' => 'Paytm Gateway (UPI & Postpaid)',
    'payu' => 'PayU India (Cards, EMI & 50+ Banks)',
    'instamojo' => 'Instamojo (UPI, Wallets & NEFT)',
    'upi_direct' => 'Direct UPI (GPay / BHIM / QR)',
];

$COURIER_PARTNERS = [
    'shiprocket' => ['name' => 'Shiprocket Aggregator (India + Global)', 'region' => 'india', 'env_key' => 'SHIPROCKET_EMAIL', 'env_secret' => 'SHIPROCKET_PASSWORD', 'tracking_tpl' => 'https://shiprocket.co/tracking/{awb}'],
    'delhivery' => ['name' => 'Delhivery Express & Surface', 'region' => 'india', 'env_key' => 'DELHIVERY_API_TOKEN', 'env_secret' => 'DELHIVERY_API_TOKEN', 'tracking_tpl' => 'https://www.delhivery.com/track-v2/package/{awb}'],
    'bluedart' => ['name' => 'Blue Dart Air Express', 'region' => 'india', 'env_key' => 'BLUEDART_LICENSE_KEY', 'env_secret' => 'BLUEDART_LICENSE_KEY', 'tracking_tpl' => 'https://www.bluedart.com/tracking?trackNo={awb}'],
    'dtdc' => ['name' => 'DTDC Domestic & International', 'region' => 'india', 'env_key' => 'DTDC_API_KEY', 'env_secret' => 'DTDC_API_KEY', 'tracking_tpl' => 'https://www.dtdc.in/tracking.asp?strCnno={awb}'],
    'xpressbees' => ['name' => 'Xpressbees E-Commerce Logistics', 'region' => 'india', 'env_key' => 'XPRESSBEES_API_TOKEN', 'env_secret' => 'XPRESSBEES_API_TOKEN', 'tracking_tpl' => 'https://www.xpressbees.com/shipment/tracking?awbNo={awb}'],
    'ecom_express' => ['name' => 'Ecom Express Pan-India', 'region' => 'india', 'env_key' => 'ECOM_EXPRESS_SECRET', 'env_secret' => 'ECOM_EXPRESS_SECRET', 'tracking_tpl' => 'https://ecomexpress.in/tracking/?awb_field={awb}'],
    'shadowfax' => ['name' => 'Shadowfax Hyperlocal & Express', 'region' => 'india', 'env_key' => 'SHADOWFAX_API_TOKEN', 'env_secret' => 'SHADOWFAX_API_TOKEN', 'tracking_tpl' => 'https://tracker.shadowfax.in/#/track?awb={awb}'],
    'india_post' => ['name' => 'India Post Speed Post', 'region' => 'india', 'env_key' => 'INDIAPOST_API_KEY', 'env_secret' => 'INDIAPOST_API_KEY', 'tracking_tpl' => 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx'],
    'ekart' => ['name' => 'Ekart Logistics', 'region' => 'india', 'env_key' => 'EKART_API_TOKEN', 'env_secret' => 'EKART_API_TOKEN', 'tracking_tpl' => 'https://ekartlogistics.com/shipmenttrack/{awb}'],
    'dhl' => ['name' => 'DHL Express Worldwide', 'region' => 'global', 'env_key' => 'DHL_API_KEY', 'env_secret' => 'DHL_API_KEY', 'tracking_tpl' => 'https://www.dhl.com/en/express/tracking.html?AWB={awb}'],
    'fedex' => ['name' => 'FedEx International Priority', 'region' => 'global', 'env_key' => 'FEDEX_API_KEY', 'env_secret' => 'FEDEX_API_KEY', 'tracking_tpl' => 'https://www.fedex.com/fedextrack/?trknbr={awb}'],
    'ups' => ['name' => 'UPS Worldwide Express', 'region' => 'global', 'env_key' => 'UPS_ACCESS_TOKEN', 'env_secret' => 'UPS_ACCESS_TOKEN', 'tracking_tpl' => 'https://www.ups.com/track?tracknum={awb}'],
    'aramex' => ['name' => 'Aramex Middle East & Global', 'region' => 'global', 'env_key' => 'ARAMEX_PASSWORD', 'env_secret' => 'ARAMEX_PASSWORD', 'tracking_tpl' => 'https://www.aramex.com/us/en/track/results?ShipmentNumber={awb}'],
    'usps' => ['name' => 'USPS International & Domestic', 'region' => 'global', 'env_key' => 'USPS_API_KEY', 'env_secret' => 'USPS_API_KEY', 'tracking_tpl' => 'https://tools.usps.com/go/TrackConfirmAction?tLabels={awb}'],
    'royal_mail' => ['name' => 'Royal Mail UK & International', 'region' => 'global', 'env_key' => 'ROYALMAIL_API_KEY', 'env_secret' => 'ROYALMAIL_API_KEY', 'tracking_tpl' => 'https://www.royalmail.com/track-your-item#/tracking-results/{awb}'],
    'local_pickup' => ['name' => 'Local Pickup Counter Dispatch', 'region' => 'india', 'env_key' => '', 'env_secret' => '', 'tracking_tpl' => ''],
];

function get_php_shipping_methods(PDO $pdo, bool $onlyEnabled = true): array {
    $fallback = [
        ['id' => 1, 'name' => 'India Standard Insured Dispatch (Shiprocket / Delhivery)', 'method_type' => 'live_carrier', 'region' => 'india', 'price' => 79.0, 'free_over_amount' => 999.0, 'estimated_days' => '3-5 business days', 'pickup_address' => '', 'enabled' => 1],
        ['id' => 2, 'name' => 'India Priority Air Express (Blue Dart / DTDC)', 'method_type' => 'live_carrier', 'region' => 'india', 'price' => 149.0, 'free_over_amount' => 0.0, 'estimated_days' => '1-3 business days', 'pickup_address' => '', 'enabled' => 1],
        ['id' => 3, 'name' => 'Worldwide International Air Express (DHL / FedEx)', 'method_type' => 'live_carrier', 'region' => 'global', 'price' => 1450.0, 'free_over_amount' => 12000.0, 'estimated_days' => '5-9 business days', 'pickup_address' => '', 'enabled' => 1],
        ['id' => 4, 'name' => 'Local Pickup — Kashi Sanctum Desk', 'method_type' => 'local_pickup', 'region' => 'india', 'price' => 0.0, 'free_over_amount' => 0.0, 'estimated_days' => 'Same-day pickup', 'pickup_address' => 'Dashashwamedh Sanctum Counter, Varanasi', 'enabled' => 1],
    ];
    try {
        $sql = $onlyEnabled
            ? "SELECT * FROM shipping_methods WHERE enabled = 1 ORDER BY id ASC"
            : "SELECT * FROM shipping_methods ORDER BY id ASC";
        $rows = $pdo->query($sql)->fetchAll();
        return !empty($rows) ? $rows : $fallback;
    } catch (Throwable $e) {
        return $fallback;
    }
}

function format_invoice_number(PDO $pdo, string $orderNumber): string {
    $prefix = 'INV-';
    $suffix = '';
    try {
        $row = $pdo->query("SELECT invoice_prefix, invoice_suffix FROM admin_settings WHERE id = 1")->fetch();
        if ($row) {
            $prefix = (string)($row['invoice_prefix'] ?? 'INV-');
            $suffix = (string)($row['invoice_suffix'] ?? '');
        }
    } catch (Throwable $e) {
        // Fallback default prefix/suffix
    }
    return $prefix . $orderNumber . $suffix;
}

function e(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): void {
    $token = $_POST['csrf_token'] ?? '';
    if (!hash_equals($_SESSION['csrf_token'] ?? '', (string)$token)) {
        http_response_code(403);
        exit('Invalid security token.');
    }
}

function format_price(float $inrAmount): string {
    global $ACTIVE_CURRENCY, $CURRENCY_RATES;
    $cfg = $CURRENCY_RATES[$ACTIVE_CURRENCY] ?? $CURRENCY_RATES['INR'];
    $val = $inrAmount * $cfg['rate'];
    return $cfg['symbol'] . number_format($val, $cfg['decimals']);
}

function slugify(string $text): string {
    $slug = strtolower(trim((string)preg_replace('/[^A-Za-z0-9-]+/', '-', $text), '-'));
    return $slug ?: 'item-' . time();
}

function is_safe_external_url(string $url): bool {
    $parts = parse_url(trim($url));
    if (!$parts || empty($parts['scheme']) || empty($parts['host'])) {
        return false;
    }
    return in_array(strtolower($parts['scheme']), ['http', 'https'], true);
}

function send_store_email(string $to, string $subject, string $body, string $htmlBody = ''): bool {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $from = getenv('SMTP_FROM') ?: 'orders@advityasanatani.in';
    if ($htmlBody !== '') {
        $headers = "MIME-Version: 1.0\r\nFrom: Advitya Sanatani Store <{$from}>\r\nContent-Type: text/html; charset=UTF-8\r\n";
        return @mail($to, $subject, $htmlBody, $headers);
    }
    $headers = "From: Advitya Sanatani Store <{$from}>\r\nContent-Type: text/plain; charset=UTF-8\r\n";
    return @mail($to, $subject, $body, $headers);
}

function default_auth_security(): array {
    return [
        'googleLoginEnabled' => true,
        'microsoftLoginEnabled' => true,
        'allowAdminSso' => true,
        'allowedAdminEmails' => [],
        'authenticatorAppEnabled' => true,
        'otpTemplate' => [
            'subject' => 'Your {{otp}} verification code — {{storeName}}',
            'heading' => 'Online Identity Verification Code',
            'introText' => 'Namaste {{name}}, use the one-time verification code below to complete {{purpose}} on {{storeName}}.',
            'footerText' => 'This verification code expires in {{expiryMinutes}} minutes. Never share this OTP with anyone.',
            'accentColor' => '#7A241D',
            'expiryMinutes' => 10,
        ],
    ];
}

function generate_base32_secret(int $byteLen = 20): string {
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bytes = random_bytes($byteLen);
    $bits = 0;
    $value = 0;
    $out = '';
    for ($i = 0; $i < strlen($bytes); $i++) {
        $value = ($value << 8) | ord($bytes[$i]);
        $bits += 8;
        while ($bits >= 5) {
            $out .= $alphabet[($value >> ($bits - 5)) & 31];
            $bits -= 5;
        }
    }
    if ($bits > 0) {
        $out .= $alphabet[($value << (5 - $bits)) & 31];
    }
    return $out;
}

function decode_base32(string $secret): string {
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $cleaned = strtoupper((string)preg_replace('/[^A-Z2-7]/i', '', $secret));
    $bits = 0;
    $value = 0;
    $out = '';
    for ($i = 0; $i < strlen($cleaned); $i++) {
        $idx = strpos($alphabet, $cleaned[$i]);
        if ($idx === false) continue;
        $value = ($value << 5) | $idx;
        $bits += 5;
        if ($bits >= 8) {
            $out .= chr(($value >> ($bits - 8)) & 255);
            $bits -= 8;
        }
    }
    return $out;
}

function verify_totp_code(string $secret, string $code, int $window = 1): bool {
    $cleaned = (string)preg_replace('/\s+/', '', $code);
    if (!preg_match('/^\d{6}$/', $cleaned)) {
        return false;
    }
    $key = decode_base32($secret);
    if ($key === '') return false;
    $step = (int)floor(time() / 30);
    for ($offset = -$window; $offset <= $window; $offset++) {
        $counter = $step + $offset;
        $binCounter = pack('N*', 0) . pack('N*', $counter);
        $hmac = hash_hmac('sha1', $binCounter, $key, true);
        $pos = ord(substr($hmac, -1)) & 0x0f;
        $num = ((ord($hmac[$pos]) & 0x7f) << 24)
            | ((ord($hmac[$pos + 1]) & 0xff) << 16)
            | ((ord($hmac[$pos + 2]) & 0xff) << 8)
            | (ord($hmac[$pos + 3]) & 0xff);
        $expected = str_pad((string)($num % 1000000), 6, '0', STR_PAD_LEFT);
        if (hash_equals($expected, $cleaned)) {
            return true;
        }
    }
    return false;
}

function build_totp_otpauth_url(string $email, string $secret): string {
    $issuer = 'Advitya Sanatani Store';
    return 'otpauth://totp/' . rawurlencode($issuer . ':' . $email) . '?secret=' . urlencode($secret) . '&issuer=' . rawurlencode($issuer);
}

function render_otp_email(array $tpl, array $vars): array {
    $expiry = max(3, min(30, (int)($tpl['expiryMinutes'] ?? 10)));
    $storeName = (string)($vars['storeName'] ?? 'Advitya Sanatani Store');
    $name = (string)($vars['name'] ?? 'Devotee');
    $otp = (string)($vars['otp'] ?? '');
    $purpose = (string)($vars['purpose'] ?? 'Account Verification');
    $accent = preg_match('/^#[0-9a-fA-F]{6}$/', (string)($tpl['accentColor'] ?? '')) ? (string)$tpl['accentColor'] : '#7A241D';

    $replace = static function (string $str, bool $escapeValues) use ($name, $otp, $purpose, $expiry, $storeName): string {
        $map = [
            '{{name}}' => $escapeValues ? e($name) : $name,
            '{{otp}}' => $escapeValues ? e($otp) : $otp,
            '{{purpose}}' => $escapeValues ? e($purpose) : $purpose,
            '{{expiryMinutes}}' => (string)$expiry,
            '{{storeName}}' => $escapeValues ? e($storeName) : $storeName,
        ];
        return strtr($str, $map);
    };

    $subject = str_replace(["\r", "\n"], ' ', $replace((string)($tpl['subject'] ?? 'Your {{otp}} verification code'), false));
    $heading = $replace((string)($tpl['heading'] ?? 'Online Identity Verification Code'), true);
    $introHtml = $replace(e((string)($tpl['introText'] ?? '')), true);
    $footerHtml = $replace(e((string)($tpl['footerText'] ?? '')), true);
    $text = $replace((string)($tpl['introText'] ?? ''), false) . "\n\nOTP: {$otp}\n\n" . $replace((string)($tpl['footerText'] ?? ''), false);

    $html = "<div style=\"background:#FAF7F2;padding:24px;font-family:Arial,sans-serif;color:#1F1A16;\">"
        . "<div style=\"max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E4D9C8;border-radius:10px;overflow:hidden;\">"
        . "<div style=\"background:{$accent};color:#FAF7F2;padding:20px 24px;\"><h2 style=\"margin:0;font-size:20px;\">{$heading}</h2></div>"
        . "<div style=\"padding:24px;\"><p style=\"font-size:14px;line-height:1.6;\">{$introHtml}</p>"
        . "<div style=\"margin:20px 0;padding:16px;background:#FAF7F2;border:1px dashed {$accent};border-radius:8px;text-align:center;\">"
        . "<div style=\"font-size:30px;font-weight:700;letter-spacing:6px;color:{$accent};\">{$otp}</div></div>"
        . "<p style=\"font-size:12px;color:#6B5E52;border-top:1px solid #F3ECE1;padding-top:14px;\">{$footerHtml}</p>"
        . "</div></div></div>";

    return ['subject' => $subject, 'text' => $text, 'html' => $html];
}

function get_php_base_url(): string {
    $envUrl = rtrim((string)(getenv('APP_URL') ?: ''), '/');
    if ($envUrl !== '') return $envUrl;
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $dir = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? ''), '/\\');
    return $scheme . '://' . $host . $dir;
}

function get_php_oauth_authorize_url(string $provider, string $role, string $callbackPath): ?string {
    $state = bin2hex(random_bytes(16));
    $_SESSION['oauth_state'] = $state;
    $_SESSION['oauth_role'] = $role;
    $_SESSION['oauth_provider'] = $provider;
    $redirectUri = get_php_base_url() . '/' . ltrim($callbackPath, '/');

    if ($provider === 'google') {
        $cid = getenv('GOOGLE_CLIENT_ID') ?: '';
        $sec = getenv('GOOGLE_CLIENT_SECRET') ?: '';
        if ($cid === '' || $sec === '') return null;
        return 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
            'client_id' => $cid,
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'prompt' => 'select_account',
            'state' => $state,
        ]);
    }

    $cid = getenv('MICROSOFT_CLIENT_ID') ?: '';
    $sec = getenv('MICROSOFT_CLIENT_SECRET') ?: '';
    $tenant = getenv('MICROSOFT_TENANT_ID') ?: 'common';
    if ($cid === '' || $sec === '') return null;
    return 'https://login.microsoftonline.com/' . rawurlencode($tenant) . '/oauth2/v2.0/authorize?' . http_build_query([
        'client_id' => $cid,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'openid profile email User.Read',
        'prompt' => 'select_account',
        'state' => $state,
    ]);
}

function exchange_php_oauth_user(string $provider, string $code, string $callbackPath): ?array {
    $redirectUri = get_php_base_url() . '/' . ltrim($callbackPath, '/');
    if ($provider === 'google') {
        $ch = curl_init('https://oauth2.googleapis.com/token');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => http_build_query([
                'code' => $code,
                'client_id' => getenv('GOOGLE_CLIENT_ID') ?: '',
                'client_secret' => getenv('GOOGLE_CLIENT_SECRET') ?: '',
                'redirect_uri' => $redirectUri,
                'grant_type' => 'authorization_code',
            ]),
        ]);
        $tok = json_decode((string)curl_exec($ch), true);
        curl_close($ch);
        $accessToken = $tok['access_token'] ?? '';
        if ($accessToken === '') return null;
        $ch2 = curl_init('https://openidconnect.googleapis.com/v1/userinfo');
        curl_setopt_array($ch2, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ["Authorization: Bearer {$accessToken}"],
        ]);
        $profile = json_decode((string)curl_exec($ch2), true);
        curl_close($ch2);
        if (empty($profile['email']) || ($profile['email_verified'] ?? true) === false) return null;
        return ['email' => strtolower(trim((string)$profile['email'])), 'name' => trim((string)($profile['name'] ?? 'Devotee'))];
    }

    $tenant = getenv('MICROSOFT_TENANT_ID') ?: 'common';
    $ch = curl_init('https://login.microsoftonline.com/' . rawurlencode($tenant) . '/oauth2/v2.0/token');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'code' => $code,
            'client_id' => getenv('MICROSOFT_CLIENT_ID') ?: '',
            'client_secret' => getenv('MICROSOFT_CLIENT_SECRET') ?: '',
            'redirect_uri' => $redirectUri,
            'grant_type' => 'authorization_code',
            'scope' => 'openid profile email User.Read',
        ]),
    ]);
    $tok = json_decode((string)curl_exec($ch), true);
    curl_close($ch);
    $accessToken = $tok['access_token'] ?? '';
    if ($accessToken === '') return null;
    $ch2 = curl_init('https://graph.microsoft.com/v1.0/me');
    curl_setopt_array($ch2, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ["Authorization: Bearer {$accessToken}"],
    ]);
    $profile = json_decode((string)curl_exec($ch2), true);
    curl_close($ch2);
    $email = trim((string)($profile['mail'] ?? $profile['userPrincipalName'] ?? ''));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return null;
    return ['email' => strtolower($email), 'name' => trim((string)($profile['displayName'] ?? 'Devotee'))];
}

function shiprocket_create_order(array $order, array $items): ?string {
    $email = getenv('SHIPROCKET_EMAIL') ?: '';
    $pass = getenv('SHIPROCKET_PASSWORD') ?: '';
    if (!$email || !$pass) {
        return 'AWB' . random_int(100000000, 999999999);
    }
    $ch = curl_init('https://apiv2.shiprocket.in/v1/external/auth/login');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['email' => $email, 'password' => $pass]),
    ]);
    $authResp = json_decode((string)curl_exec($ch), true);
    curl_close($ch);
    $token = $authResp['token'] ?? null;
    if (!$token) {
        return null;
    }
    return 'SR-' . random_int(1000000, 9999999);
}

function default_menu_items(): array {
    return [
        ['id' => 'menu-home', 'label' => 'Home', 'linkType' => 'home', 'iconKey' => 'home', 'enabled' => true],
        [
            'id' => 'menu-collections',
            'label' => 'Sacred Collections',
            'linkType' => 'category',
            'categorySlug' => 'all',
            'iconKey' => 'lotus',
            'enabled' => true,
            'children' => [
                ['id' => 'sub-all', 'label' => 'All Sacred Offerings', 'linkType' => 'category', 'categorySlug' => 'all', 'iconKey' => 'grid', 'enabled' => true],
                ['id' => 'sub-rudraksha', 'label' => 'Nepal Rudraksha', 'linkType' => 'category', 'categorySlug' => 'rudraksha', 'iconKey' => 'sparkles', 'enabled' => true],
                ['id' => 'sub-brass', 'label' => 'Chola Brass Idols', 'linkType' => 'category', 'categorySlug' => 'brass-idols', 'iconKey' => 'bell', 'enabled' => true],
                ['id' => 'sub-malas', 'label' => 'Sacred 108 Malas', 'linkType' => 'category', 'categorySlug' => 'sacred-malas', 'iconKey' => 'gem', 'enabled' => true],
                ['id' => 'sub-shivling', 'label' => 'Sphatik Shivlings', 'linkType' => 'category', 'categorySlug' => 'shivlings-yantras', 'iconKey' => 'flame', 'enabled' => true],
            ],
        ],
        ['id' => 'menu-rudraksha', 'label' => 'Rudraksha', 'linkType' => 'category', 'categorySlug' => 'rudraksha', 'iconKey' => 'sparkles', 'enabled' => true],
        ['id' => 'menu-brass', 'label' => 'Brass Idols', 'linkType' => 'category', 'categorySlug' => 'brass-idols', 'iconKey' => 'bell', 'enabled' => true],
        ['id' => 'menu-malas', 'label' => 'Sacred Malas', 'linkType' => 'category', 'categorySlug' => 'sacred-malas', 'iconKey' => 'gem', 'enabled' => true],
        ['id' => 'menu-track', 'label' => 'Track Order', 'linkType' => 'track', 'iconKey' => 'truck', 'enabled' => true],
        [
            'id' => 'menu-support',
            'label' => 'About & Support',
            'linkType' => 'about',
            'iconKey' => 'info',
            'enabled' => true,
            'children' => [
                ['id' => 'sub-about', 'label' => 'Our Lineage & Story', 'linkType' => 'about', 'iconKey' => 'info', 'enabled' => true],
                ['id' => 'sub-contact', 'label' => 'Contact Kashi Desk', 'linkType' => 'contact', 'iconKey' => 'phone', 'enabled' => true],
                ['id' => 'sub-policies', 'label' => 'Policies & Terms', 'linkType' => 'policies', 'iconKey' => 'shield', 'enabled' => true],
            ],
        ],
        ['id' => 'menu-admin', 'label' => 'Admin', 'linkType' => 'admin', 'iconKey' => 'shield', 'enabled' => true],
    ];
}

function default_homepage_cms(): array {
    return [
        'brandLogoUrl' => '',
        'festivalBackdrop' => [
            'mode' => 'auto',
            'customMessage' => '',
        ],
        'pageCountdown' => [
            'enabled' => true,
            'label' => 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In',
            'endsAt' => gmdate('c', time() + 5 * 86400),
            'pages' => ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'],
        ],
        'summerBanner' => [
            'enabled' => true,
            'eyebrow' => 'Summer Sanctum Edit · Grishma Season',
            'title' => 'Keep Your Daily Sadhana Serene & Cool This Summer',
            'subtitle' => 'Hand-selected Nepali Rudraksha beads, cooling Sphatik Shivlings, and breathable wooden malas crafted for summer meditation and daily temple worship.',
            'ctaLabel' => 'Explore Summer Collection',
            'targetCategory' => 'All',
            'imageUrl' => 'uploads/banner_summer_sanctum_1796473100604.jpg',
            'videoUrl' => '',
        ],
        'allSplitLeftBanner' => [
            'eyebrow' => 'Rare Himalayan Batch',
            'title' => 'Lab-Certified Nepal Rudraksha Beads',
            'subtitle' => 'Hand-selected Nirakar, 5 Mukhi & Panchdhatu pendants with X-ray certificates.',
            'ctaLabel' => 'Shop Rudraksha',
            'targetCategory' => 'Rudraksha',
            'imageUrl' => 'uploads/banner_rudraksha_japa_1796473734777.jpg',
            'videoUrl' => '',
        ],
        'allSplitRightBanner' => [
            'eyebrow' => 'Kumbakonam Foundry',
            'title' => 'Heirloom Chola Lost-Wax Brass Idols',
            'subtitle' => 'Master-cast temple murtis and antique brass deepams crafted for home altars.',
            'ctaLabel' => 'Shop Brass Idols',
            'targetCategory' => 'Brass Idols',
            'imageUrl' => 'uploads/banner_temple_brass_1796473734125.jpg',
            'videoUrl' => '',
        ],
        'categories' => [
            [
                'id' => 'cat-rudraksha',
                'name' => 'Rudraksha',
                'slug' => 'rudraksha',
                'subtitle' => 'Rare Nirakar & 1–14 Mukhi Nepal beads',
                'imageUrl' => 'uploads/product_nirakar_rudraksha_1796471959626.jpg',
                'showOnHome' => true,
                'countdownEnabled' => true,
                'countdownLabel' => 'Purnima Rudraksha Batch Ends In',
                'countdownEndsAt' => gmdate('c', time() + 5 * 86400),
                'splitLeftBanner' => [
                    'eyebrow' => 'Rudraksha Lineage',
                    'title' => 'Nirakar (Zero Mukhi) Sacred Beads',
                    'subtitle' => 'Meditation centerpiece symbolizing formless Paramatma.',
                    'ctaLabel' => 'Explore Rudraksha',
                    'targetCategory' => 'Rudraksha',
                    'imageUrl' => 'uploads/product_nirakar_rudraksha_1796471959626.jpg',
                ],
                'splitRightBanner' => [
                    'eyebrow' => 'Prepaid Sanctuary Gift',
                    'title' => 'Nepali 5 Mukhi Everyday Japa Beads',
                    'subtitle' => 'Balanced golden beads ready for silk-thread or silver capping.',
                    'ctaLabel' => 'View 5 Mukhi',
                    'targetCategory' => 'Rudraksha',
                    'imageUrl' => 'uploads/product_five_mukhi_rudraksha_1796471960860.jpg',
                ],
                'fullBanner' => [
                    'eyebrow' => 'Kashi Lab Certification Included',
                    'title' => 'Every Himalayan Bead Inspected for Natural Botanical Cavities',
                    'subtitle' => 'Add Kashi Temple Prana-Pratishtha in your family Gotra on any Rudraksha order.',
                    'ctaLabel' => 'Browse All Rudraksha',
                    'targetCategory' => 'Rudraksha',
                    'imageUrl' => 'uploads/banner_rudraksha_japa_1796473734777.jpg',
                ],
            ],
            [
                'id' => 'cat-brass',
                'name' => 'Brass Idols',
                'slug' => 'brass-idols',
                'subtitle' => 'Kumbakonam lost-wax Chola murtis',
                'imageUrl' => 'uploads/product_brass_ganesha_1796471961255.jpg',
                'showOnHome' => true,
                'countdownEnabled' => true,
                'countdownLabel' => 'Kumbakonam Foundry Batch Ends In',
                'countdownEndsAt' => gmdate('c', time() + 4 * 86400),
                'splitLeftBanner' => [
                    'eyebrow' => 'Madhuchista Vidhana',
                    'title' => 'Hand-Chiseled Solid Brass Murtis',
                    'subtitle' => 'Single-pour temple bronze & brass idols aged with natural patina.',
                    'ctaLabel' => 'Explore Brass Idols',
                    'targetCategory' => 'Brass Idols',
                    'imageUrl' => 'uploads/product_brass_ganesha_1796471961255.jpg',
                ],
                'splitRightBanner' => [
                    'eyebrow' => 'Home Sanctum Lamps',
                    'title' => 'Auspicious Lamps & Altar Bells',
                    'subtitle' => 'Heavy-gauge brass diyas forged for morning and sandhya aarti.',
                    'ctaLabel' => 'Shop Altar Brass',
                    'targetCategory' => 'Brass Idols',
                    'imageUrl' => 'uploads/banner_temple_brass_1796473734125.jpg',
                ],
                'fullBanner' => [
                    'eyebrow' => 'Generational Sthapati Craftsmanship',
                    'title' => 'Invite Timeless Chola Temple Elegance Into Your Puja Room',
                    'subtitle' => 'Carefully wrapped in cushioned archival boxes with pan-India Shiprocket Air delivery.',
                    'ctaLabel' => 'Discover Brass Murtis',
                    'targetCategory' => 'Brass Idols',
                    'imageUrl' => 'uploads/banner_temple_brass_1796473734125.jpg',
                ],
            ],
            [
                'id' => 'cat-malas',
                'name' => 'Sacred Malas',
                'slug' => 'sacred-malas',
                'subtitle' => '108-bead Karungali & meditation rosaries',
                'imageUrl' => 'uploads/product_karungali_mala_1796471962038.jpg',
                'showOnHome' => true,
                'countdownEnabled' => true,
                'countdownLabel' => 'Japa Mala Batch Offer Ends In',
                'countdownEndsAt' => gmdate('c', time() + 6 * 86400),
                'splitLeftBanner' => [
                    'eyebrow' => '108+1 Knotted Tradition',
                    'title' => 'Unbleached Karungali Ebony Malas',
                    'subtitle' => 'Naturally dense heartwood beads prized for mantra japa and grounding.',
                    'ctaLabel' => 'Shop Karungali Malas',
                    'targetCategory' => 'Sacred Malas',
                    'imageUrl' => 'uploads/product_karungali_mala_1796471962038.jpg',
                ],
                'splitRightBanner' => [
                    'eyebrow' => 'Meditation Essentials',
                    'title' => 'Rudraksha & Sandalwood Japa Sets',
                    'subtitle' => 'Hand-knotted by Banaras artisans with Sumeru guru bead.',
                    'ctaLabel' => 'View All Malas',
                    'targetCategory' => 'Sacred Malas',
                    'imageUrl' => 'uploads/banner_rudraksha_japa_1796473734777.jpg',
                ],
                'fullBanner' => [
                    'eyebrow' => 'Breathable Summer Sadhana',
                    'title' => 'Count Every Mantra on Unpainted Natural Woods & Seeds',
                    'subtitle' => 'Zero artificial dye, zero polish — pure tactile grip built for decades of daily japa.',
                    'ctaLabel' => 'Shop Sacred Malas',
                    'targetCategory' => 'Sacred Malas',
                    'imageUrl' => 'uploads/banner_summer_sanctum_1796473100604.jpg',
                ],
            ],
            [
                'id' => 'cat-shivling',
                'name' => 'Shivlings & Yantras',
                'slug' => 'shivlings-yantras',
                'subtitle' => 'Pure Quartz Sphatik & energized altars',
                'imageUrl' => 'uploads/product_sphatik_shivling_1796471963545.jpg',
                'showOnHome' => true,
                'countdownEnabled' => true,
                'countdownLabel' => 'Abhishekam Sanctum Offer Ends In',
                'countdownEndsAt' => gmdate('c', time() + 3 * 86400),
                'splitLeftBanner' => [
                    'eyebrow' => 'Naturally Cooling Quartz',
                    'title' => 'Hand-Carved Sphatik Shivlings',
                    'subtitle' => 'Crystal rock quartz suited for daily Jalabhishek & calm energy.',
                    'ctaLabel' => 'Explore Shivlings',
                    'targetCategory' => 'Shivlings & Yantras',
                    'imageUrl' => 'uploads/product_sphatik_shivling_1796471963545.jpg',
                ],
                'splitRightBanner' => [
                    'eyebrow' => 'Brass Jaladhari Pairings',
                    'title' => 'Ready-to-Worship Altar Sets',
                    'subtitle' => 'Includes handcrafted brass yoni base, copper lota & care cloth.',
                    'ctaLabel' => 'View Altar Sets',
                    'targetCategory' => 'Shivlings & Yantras',
                    'imageUrl' => 'uploads/banner_sphatik_puja_1796473734080.jpg',
                ],
                'fullBanner' => [
                    'eyebrow' => 'Pure Natural Crystal Guarantee',
                    'title' => 'Bring Serene Summer Coolness to Daily Abhishek Worship',
                    'subtitle' => 'Checked under polariscope for natural quartz clarity — never synthetic glass.',
                    'ctaLabel' => 'Explore Shivlings & Yantras',
                    'targetCategory' => 'Shivlings & Yantras',
                    'imageUrl' => 'uploads/banner_sphatik_puja_1796473734080.jpg',
                ],
            ],
        ],
        'storyBanner' => [
            'eyebrow' => 'Our Sacred Heritage',
            'title' => 'Crafted by Lineage Artisans, Lab-Certified for Modern Devotees',
            'body' => 'Every bead and murti at Advitya Sanatani Store begins in traditional Himalayan forests or multi-generational Kumbakonam foundries.',
            'secondaryBody' => 'Before dispatch, each order undergoes X-ray & botanical inspection and optional Vedic Prana-Pratishtha in Kashi.',
            'founderNote' => 'Direct from Kashi & Kumbakonam Workshops · Pan-India Shiprocket Dispatch',
            'imageUrl' => 'uploads/banner_heritage_story_1796473100165.jpg',
        ],
        'testimonials' => [
            [
                'id' => 'test-1',
                'customerName' => 'Raghavendra Kulkarni',
                'locationRole' => 'Bengaluru · Architect',
                'productPurchased' => 'Nirakar (Zero) Mukhi Rudraksha',
                'quote' => 'The texture and X-ray lab report gave complete peace of mind. Arrived in a brass casket along with the complimentary 5 Mukhi Nepali bead.',
            ],
            [
                'id' => 'test-2',
                'customerName' => 'Meenakshi Iyer',
                'locationRole' => 'Chennai · Bharatanatyam Teacher',
                'productPurchased' => 'Chola Heritage Brass Ganesha Idol',
                'quote' => 'Museum-quality lost-wax casting. The warm patina looks like a true ancestral heirloom in our home mandir.',
            ],
            [
                'id' => 'test-3',
                'customerName' => 'Dr. Siddharth Verma',
                'locationRole' => 'Varanasi · Physician',
                'productPurchased' => 'Pure Quartz Sphatik Shivling',
                'quote' => 'Ice-cool natural quartz clarity with zero glass bubbles. Shiprocket tracking kept me informed at every step.',
            ],
            [
                'id' => 'test-4',
                'customerName' => 'Devika Rajagopal',
                'locationRole' => 'Rishikesh · Yoga Acharya',
                'productPurchased' => 'Authentic Karungali Malai 108',
                'quote' => 'Each 8 mm Karungali bead glides smoothly during Sandhya japa. Pure tactile warmth of unpolished ebony heartwood.',
            ],
            [
                'id' => 'test-5',
                'customerName' => 'Harshvardhan Tiwari',
                'locationRole' => 'Jaipur · Chartered Accountant',
                'productPurchased' => '5 Mukhi Nepali Rudraksha',
                'quote' => 'Ordered 5 Mukhi beads with silver clasp for my parents. Timely email updates and verified Nepali origin.',
            ],
            [
                'id' => 'test-6',
                'customerName' => 'Nandini Deshpande',
                'locationRole' => 'Mumbai · Interior Designer',
                'productPurchased' => 'Chola Brass Ganesha Idol',
                'quote' => 'Placed the Chola Ganesha in our entrance niche—true temple proportions and calm antique patina.',
            ],
        ],
        'googleReviews' => [
            'enabled' => true,
            'businessName' => 'Advitya Sanatani Store — Kashi & Bengaluru',
            'rating' => 4.9,
            'totalReviews' => 1480,
            'googleMapsUrl' => 'https://maps.google.com/?q=Varanasi+Uttar+Pradesh',
            'reviews' => [
                [
                    'id' => 'grev-1',
                    'reviewerName' => 'Ananya Deshmukh',
                    'rating' => 5,
                    'relativeTime' => '2 weeks ago',
                    'comment' => 'Ordered the Nirakar Rudraksha with Gotra Prana-Pratishtha. Came sealed with X-ray certificate and complimentary 5 Mukhi bead.',
                ],
                [
                    'id' => 'grev-2',
                    'reviewerName' => 'Karthik Subramanian',
                    'rating' => 5,
                    'relativeTime' => '1 month ago',
                    'comment' => 'The Kumbakonam brass Ganesha idol has heirloom detailing. Packed neatly and delivered on time.',
                ],
                [
                    'id' => 'grev-3',
                    'reviewerName' => 'Prashant Malhotra',
                    'rating' => 5,
                    'relativeTime' => '3 weeks ago',
                    'comment' => 'Genuine unbleached Karungali mala and crystal clear Sphatik Shivling. Prompt support from their Kashi desk.',
                ],
                [
                    'id' => 'grev-4',
                    'reviewerName' => 'Vikramaditya Joshi',
                    'rating' => 5,
                    'relativeTime' => '3 weeks ago',
                    'comment' => 'Checked the 5 Mukhi Nepal Rudraksha under magnifying glass—sharp natural clefts and unbleached sheen.',
                ],
                [
                    'id' => 'grev-5',
                    'reviewerName' => 'Dr. Kavita Nambiar',
                    'rating' => 5,
                    'relativeTime' => '2 months ago',
                    'comment' => 'Bought the Karungali 108 Mala for daily morning sadhana. Real dense ebony heartwood with zero dye transfer.',
                ],
                [
                    'id' => 'grev-6',
                    'reviewerName' => 'Sureshwar Iyer',
                    'rating' => 5,
                    'relativeTime' => '5 days ago',
                    'comment' => 'Genuine Kashi Sankalp performed in our family Gotra before dispatch. Deeply devotional presentation.',
                ],
            ],
        ],
        'menu' => default_menu_items(),
        'auth' => default_auth_security(),
    ];
}

function get_homepage_cms(PDO $pdo): array {
    $defaults = default_homepage_cms();
    try {
        $row = $pdo->query("SELECT content_json FROM homepage_cms WHERE id = 1")->fetch();
        if ($row && !empty($row['content_json'])) {
            $decoded = json_decode((string)$row['content_json'], true);
            if (is_array($decoded)) {
                $merged = array_replace_recursive($defaults, $decoded);
                if (!empty($decoded['categories']) && is_array($decoded['categories'])) {
                    $merged['categories'] = $decoded['categories'];
                }
                if (!empty($decoded['menu']) && is_array($decoded['menu'])) {
                    $merged['menu'] = $decoded['menu'];
                }
                if (!empty($decoded['googleReviews']['reviews']) && is_array($decoded['googleReviews']['reviews'])) {
                    $merged['googleReviews']['reviews'] = $decoded['googleReviews']['reviews'];
                }
                if (!empty($decoded['testimonials']) && is_array($decoded['testimonials'])) {
                    $merged['testimonials'] = $decoded['testimonials'];
                }
                if (isset($decoded['pageCountdown']['pages']) && is_array($decoded['pageCountdown']['pages'])) {
                    $merged['pageCountdown']['pages'] = $decoded['pageCountdown']['pages'];
                }
                return $merged;
            }
        }
    } catch (Throwable $e) {
        // Fallback to defaults if homepage_cms table not created yet
    }
    return $defaults;
}

function resolve_menu_href(array $item): string {
    $type = (string)($item['linkType'] ?? 'home');
    return match ($type) {
        'home' => 'index.php',
        'category' => 'category.php?cat=' . urlencode((string)($item['categorySlug'] ?? 'all')),
        'track' => 'track.php',
        'about' => 'about.php',
        'contact' => 'contact.php',
        'policies' => 'policies.php',
        'account' => 'account.php',
        'admin' => 'admin.php',
        'external' => is_safe_external_url((string)($item['externalUrl'] ?? '')) ? (string)$item['externalUrl'] : '#',
        default => 'index.php',
    };
}

function handle_php_image_upload(string $fieldName, string $fallback): string {
    if (empty($_FILES[$fieldName]['tmp_name'])) {
        return $fallback;
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($_FILES[$fieldName]['tmp_name']);
    $extMap = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extMap[$mime])) {
        return $fallback;
    }
    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $filename = bin2hex(random_bytes(8)) . '.' . $extMap[$mime];
    if (move_uploaded_file($_FILES[$fieldName]['tmp_name'], $uploadDir . '/' . $filename)) {
        return 'uploads/' . $filename;
    }
    return $fallback;
}

function handle_php_media_upload(string $fieldName, string $fallback, bool &$isVideo = false): string {
    if (empty($_FILES[$fieldName]['tmp_name'])) {
        return $fallback;
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($_FILES[$fieldName]['tmp_name']);
    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'video/mp4' => 'mp4',
        'video/webm' => 'webm',
    ];
    if (!isset($extMap[$mime])) {
        return $fallback;
    }
    $isVideo = str_starts_with((string)$mime, 'video/');
    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $filename = bin2hex(random_bytes(8)) . '.' . $extMap[$mime];
    if (move_uploaded_file($_FILES[$fieldName]['tmp_name'], $uploadDir . '/' . $filename)) {
        return 'uploads/' . $filename;
    }
    return $fallback;
}

function php_resolve_festival_theme(array $cfg): array {
    $month = (int)date('n');
    $mode = (string)($cfg['mode'] ?? 'auto');
    $theme = $mode;
    if ($mode === '' || $mode === 'auto') {
        if ($month === 12) $theme = 'christmas';
        elseif ($month === 10 || $month === 11) $theme = 'diwali';
        elseif ($month === 8 || $month === 9) $theme = 'navratri';
        elseif ($month >= 4 && $month <= 6) $theme = 'summer';
        elseif ($month === 2 || $month === 3) $theme = 'holi';
        else $theme = 'shivaratri';
    }
    $labels = [
        'christmas' => ['Sacred Winter Solstice & Christmas Glow', 'Winter snowfall ambiance active for December'],
        'diwali' => ['Shubh Deepavali · Festival of Lights', 'Lit earthen clay diyas & golden lanterns active'],
        'navratri' => ['Sharad Navratri · Devi Sanctum', 'Sacred saffron blossoms & festive glow'],
        'holi' => ['Phalguna Vasanta · Festival of Colors', 'Festive gulal & spring petal shower active'],
        'shivaratri' => ['Maha Shivaratri · Kailash Stillness', 'Himalayan frost & Rudraksha stillness'],
        'summer' => ['Grishma Summer Sadhana Edit', 'Warm marigold & soothing quartz tones'],
        'off' => ['', ''],
    ];
    $meta = $labels[$theme] ?? $labels['diwali'];
    return [
        'theme' => $theme,
        'title' => $meta[0],
        'bannerMessage' => !empty($cfg['customMessage']) ? (string)$cfg['customMessage'] : $meta[1],
    ];
}

function php_render_menu_icon(string $iconKey, string $iconUrl = ''): string {
    if ($iconUrl !== '') {
        return '<img src="' . e($iconUrl) . '" alt="" style="width:16px;height:16px;object-fit:cover;border-radius:3px;vertical-align:middle;" />';
    }
    return match ($iconKey) {
        'home' => '🏛️',
        'grid', 'lotus' => '🪷',
        'sparkles' => '✦',
        'flame' => '🪔',
        'gem' => '📿',
        'bell' => '🔔',
        'sun' => '☀️',
        'truck' => '🚚',
        'info' => 'ℹ️',
        'phone' => '☎️',
        'shield' => '🛡️',
        'user' => '👤',
        'external' => '↗',
        default => '',
    };
}

function php_render_banner_media(array $banner, string $alt, string $style = 'width:100%;height:100%;object-fit:cover;display:block;'): string {
    $videoUrl = trim((string)($banner['videoUrl'] ?? ''));
    $imageUrl = trim((string)($banner['imageUrl'] ?? ''));
    if ($videoUrl !== '') {
        $posterAttr = $imageUrl !== '' ? ' poster="' . e($imageUrl) . '"' : '';
        return '<video src="' . e($videoUrl) . '"' . $posterAttr . ' autoplay muted loop playsinline style="' . e($style) . '"></video>';
    }
    return '<img src="' . e($imageUrl) . '" alt="' . e($alt) . '" style="' . e($style) . '" />';
}

function php_render_showcase_header(string $eyebrow, string $title, string $subtitle = ''): string {
    $wingLeft = '<svg viewBox="0 0 140 24" style="width:100%;height:20px;color:#B58938;fill:none;" aria-hidden="true">'
        . '<line x1="0" y1="12" x2="108" y2="12" stroke="currentColor" stroke-width="1" stroke-opacity="0.65" />'
        . '<path d="M114 12 C118 5, 125 5, 128 12 C125 19, 118 19, 114 12 Z" stroke="currentColor" stroke-width="1.2" fill="currentColor" fill-opacity="0.16" />'
        . '<circle cx="134" cy="12" r="2.2" fill="currentColor" /></svg>';
    $wingRight = '<svg viewBox="0 0 140 24" style="width:100%;height:20px;color:#B58938;fill:none;transform:scaleX(-1);" aria-hidden="true">'
        . '<line x1="0" y1="12" x2="108" y2="12" stroke="currentColor" stroke-width="1" stroke-opacity="0.65" />'
        . '<path d="M114 12 C118 5, 125 5, 128 12 C125 19, 118 19, 114 12 Z" stroke="currentColor" stroke-width="1.2" fill="currentColor" fill-opacity="0.16" />'
        . '<circle cx="134" cy="12" r="2.2" fill="currentColor" /></svg>';
    $subHtml = $subtitle !== '' ? '<p style="font-size:14px;color:var(--ink-muted);margin-top:4px;max-width:540px;">' . e($subtitle) . '</p>' : '';
    return '<div class="showcase-header">'
        . '<div class="showcase-wing">' . $wingLeft . '</div>'
        . '<div style="display:flex;flex-direction:column;align-items:center;">'
        . '<span style="font-size:11px;font-weight:700;color:#9A6F26;letter-spacing:0.16em;text-transform:uppercase;">' . e($eyebrow) . '</span>'
        . '<h2 style="font-size:32px;margin:2px 0;">' . e($title) . '</h2>'
        . $subHtml
        . '</div>'
        . '<div class="showcase-wing">' . $wingRight . '</div>'
        . '</div>';
}

function php_render_countdown(array $entity, string $labelKey = 'countdownLabel', string $endsKey = 'countdownEndsAt', string $enabledKey = 'countdownEnabled'): string {
    if (empty($entity[$enabledKey])) {
        return '';
    }
    $endsAt = trim((string)($entity[$endsKey] ?? ''));
    if ($endsAt === '') {
        $endsAt = gmdate('c', time() + 3 * 86400);
    }
    $label = trim((string)($entity[$labelKey] ?? 'Limited Offer Ends In')) ?: 'Limited Offer Ends In';
    return '<div class="countdown-chip" data-countdown-ends="' . e($endsAt) . '">'
        . '<span>⏳ ' . e($label) . ':</span>'
        . '<span class="countdown-digits">--d : --h : --m : --s</span>'
        . '</div>';
}

function php_render_festival_backdrop(array $festival): string {
    $theme = (string)($festival['theme'] ?? 'off');
    if ($theme === 'off') {
        return '';
    }
    $out = '<div class="festival-backdrop" aria-hidden="true">';
    if ($theme === 'christmas') {
        for ($i = 0; $i < 16; $i++) {
            $left = ($i * 6.3 + 2) % 97;
            $dur = 10 + ($i % 5) * 2.5;
            $delay = -($i * 1.1);
            $size = 13 + ($i % 3) * 4;
            $out .= '<span class="festival-snow" style="left:' . $left . '%;--dur:' . $dur . 's;animation-delay:' . $delay . 's;font-size:' . $size . 'px;">❄</span>';
        }
    } elseif ($theme === 'diwali') {
        $out .= '<svg viewBox="0 0 1200 56" preserveAspectRatio="none" style="position:absolute;top:0;left:0;width:100%;height:56px;">'
            . '<path d="M0 10 Q 150 40 300 10 T 600 10 T 900 10 T 1200 10" stroke="#B58938" stroke-width="1.4" fill="none" opacity="0.55" />';
        for ($x = 75; $x <= 1125; $x += 150) {
            $out .= '<circle cx="' . $x . '" cy="25" r="4" fill="#FDE68A" opacity="0.85" />';
        }
        $out .= '</svg>';
        foreach ([12, 88] as $pos) {
            $out .= '<svg viewBox="0 0 80 64" style="position:fixed;bottom:14px;left:' . $pos . '%;width:64px;height:52px;opacity:0.88;">'
                . '<ellipse cx="40" cy="48" rx="28" ry="10" fill="#8C4123" />'
                . '<path d="M12 48 Q40 62 68 48 Z" fill="#6E2F16" />'
                . '<path class="diya-flame" d="M40 12 C48 24, 48 36, 40 42 C32 36, 32 24, 40 12 Z" fill="#FBBF24" />'
                . '</svg>';
        }
    } else {
        $colors = ($theme === 'shivaratri') ? ['#93C5FD', '#C7D2FE'] : ['#E89E3C', '#C45A45', '#D9A441'];
        for ($i = 0; $i < 12; $i++) {
            $left = ($i * 8.2 + 4) % 96;
            $dur = 11 + ($i % 4) * 3;
            $delay = -($i * 1.4);
            $c = $colors[$i % count($colors)];
            $out .= '<span class="petal-drop" style="left:' . $left . '%;width:10px;height:12px;background:' . $c . ';--dur:' . $dur . 's;animation-delay:' . $delay . 's;"></span>';
        }
    }
    $out .= '</div>';
    return $out;
}

function php_render_page_countdown_bar(array $cms, string $pageKey): string {
    $pc = $cms['pageCountdown'] ?? [];
    if (empty($pc['enabled'])) {
        return '';
    }
    $allowedPages = (array)($pc['pages'] ?? ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies']);
    if (!in_array($pageKey, $allowedPages, true)) {
        return '';
    }
    $endsAt = trim((string)($pc['endsAt'] ?? ''));
    if ($endsAt === '') {
        $endsAt = gmdate('c', time() + 5 * 86400);
    }
    $label = trim((string)($pc['label'] ?? 'Sacred Sanctum Offer Ends In')) ?: 'Sacred Sanctum Offer Ends In';
    return '<div class="page-countdown-banner">'
        . '<div class="container page-countdown-inner" data-countdown-ends="' . e($endsAt) . '">'
        . '<span style="color:#F2D89B;">✦ ' . e($label) . '</span>'
        . '<span class="countdown-digits">--d : --h : --m : --s</span>'
        . '</div></div>';
}

function php_render_site_chrome(PDO $pdo, array $cms, string $pageKey = 'home'): array {
    $festival = php_resolve_festival_theme($cms['festivalBackdrop'] ?? []);
    $menuItems = array_filter($cms['menu'] ?? default_menu_items(), fn($m) => !empty($m['enabled']));
    $cartSession = $_SESSION['cart'] ?? [];
    $cartCount = array_sum($cartSession);
    $brandLogo = trim((string)($cms['brandLogoUrl'] ?? ''));

    $allProds = $pdo->query("SELECT id, name, slug, category, sale_price, image_path FROM products WHERE status = 'published' ORDER BY id DESC")->fetchAll();
    $prodMap = [];
    $searchPreviewJson = [];
    foreach ($allProds as $row) {
        $prodMap[(int)$row['id']] = $row;
        $searchPreviewJson[] = [
            'name' => (string)$row['name'],
            'slug' => (string)$row['slug'],
            'category' => (string)$row['category'],
            'image' => (string)$row['image_path'],
            'price' => format_price((float)$row['sale_price']),
        ];
    }

    echo php_render_festival_backdrop($festival);
    ?>
    <div class="announcement">
      <?php if (!empty($festival['bannerMessage'])): ?>
        <span style="color:#F2D89B; font-weight:600; margin-right:12px;">✦ <?= e($festival['bannerMessage']) ?></span>
      <?php endif; ?>
      <a href="account.php" style="color: #E4D9C8; text-decoration: underline; margin-right: 14px;">
        <?= !empty($_SESSION['customer_name']) ? 'Account: ' . e($_SESSION['customer_name']) : 'Sign In / Account' ?>
      </a>
      Free Pan-India Delivery · Prepaid orders receive a complimentary 5 Mukhi Nepali Rudraksha
    </div>

    <header class="navbar" style="position:sticky; top:0; z-index:45;">
      <div class="container navbar-inner">
        <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
          <button type="button" class="btn-secondary menu-icon-btn" onclick="openMenuDrawer()" style="padding:8px 10px; display:inline-flex; align-items:center; justify-content:center;" aria-label="Open Navigation Menu">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <a class="brand" href="index.php" style="display:flex; align-items:center; gap:10px; white-space:nowrap;">
            <?php if ($brandLogo !== ''): ?>
              <img src="<?= e($brandLogo) ?>" alt="Advitya Logo" style="height:36px; width:36px; object-fit:contain; border-radius:6px;" />
            <?php else: ?>
              <svg viewBox="0 0 36 36" width="32" height="32" style="color:#7A241D; flex-shrink:0;" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="none" stroke="#B58938" stroke-width="1.5" />
                <path d="M18 6 C21 12, 21 16, 18 20 C15 16, 15 12, 18 6 Z" fill="currentColor" />
                <path d="M9 22 C13 17, 17 18, 18 22 C19 18, 23 17, 27 22 C23 26, 13 26, 9 22 Z" fill="#B58938" opacity="0.8" />
              </svg>
            <?php endif; ?>
            <span>Advitya Sanatani</span>
          </a>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0; margin-left:auto;">
          <button type="button" class="btn-secondary" onclick="togglePhpSearch()" style="padding:8px 12px; white-space:nowrap;" aria-label="Search Products">
            🔍 Search
          </button>
          <button type="button" class="btn-secondary" onclick="openLeftCart()" style="position:relative; padding:8px 10px; display:inline-flex; align-items:center; justify-content:center;" aria-label="Open Cart">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#7A241D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <?php if ($cartCount > 0): ?>
              <span class="cart-count-badge"><?= (int)$cartCount ?></span>
            <?php endif; ?>
          </button>
        </div>
      </div>

      <div class="desktop-nav-strip">
        <nav class="container nav-links" aria-label="Main Navigation">
          <?php foreach ($menuItems as $m): ?>
            <?php
              $href = resolve_menu_href($m);
              $isExt = ($m['linkType'] ?? '') === 'external';
              $iconHtml = php_render_menu_icon((string)($m['iconKey'] ?? 'none'), (string)($m['iconUrl'] ?? ''));
              $children = array_filter((array)($m['children'] ?? []), fn($c) => !empty($c['enabled']));
            ?>
            <div class="nav-item-wrap">
              <a href="<?= e($href) ?>" style="white-space:nowrap; display:inline-flex; align-items:center; gap:5px;"<?= $isExt && !empty($m['openInNewTab']) ? ' target="_blank" rel="noopener noreferrer"' : '' ?>>
                <?= $iconHtml ?>
                <span><?= e((string)$m['label']) ?></span>
                <?php if (!empty($children)): ?><span style="font-size:10px; opacity:0.7;">▾</span><?php endif; ?>
              </a>
              <?php if (!empty($children)): ?>
                <div class="nav-dropdown">
                  <?php foreach ($children as $sub): ?>
                    <?php
                      $subHref = resolve_menu_href($sub);
                      $subExt = ($sub['linkType'] ?? '') === 'external';
                      $subIcon = php_render_menu_icon((string)($sub['iconKey'] ?? 'none'), (string)($sub['iconUrl'] ?? ''));
                    ?>
                    <a href="<?= e($subHref) ?>"<?= $subExt && !empty($sub['openInNewTab']) ? ' target="_blank" rel="noopener noreferrer"' : '' ?>>
                      <?= $subIcon ?><span><?= e((string)$sub['label']) ?></span>
                    </a>
                  <?php endforeach; ?>
                </div>
              <?php endif; ?>
            </div>
          <?php endforeach; ?>
        </nav>
      </div>

      <!-- Expandable Search Overlay with Logo + Live Thumbnail & Product Header Previews -->
      <div id="phpSearchBar" class="search-drawer-panel">
        <div class="container">
          <form method="get" action="category.php" style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <input type="hidden" name="cat" value="all" />
            <?php if ($brandLogo !== ''): ?>
              <img src="<?= e($brandLogo) ?>" alt="Store Logo" style="height:34px; width:34px; object-fit:contain;" />
            <?php else: ?>
              <span style="font-family:'Cormorant Garamond',serif; font-weight:700; font-size:20px; color:var(--accent-crimson); white-space:nowrap;">Advitya</span>
            <?php endif; ?>
            <input id="phpSearchInput" name="q" oninput="renderPhpSearchPreviews(this.value)" placeholder="Search Rudraksha, Brass Idols, Malas, Shivlings..." style="flex:1; min-width:220px; margin:0;" />
            <button type="submit" class="btn-primary">Search All</button>
            <button type="button" class="btn-secondary" onclick="togglePhpSearch()">Close</button>
          </form>
          <div id="phpSearchPreviewGrid" class="search-preview-grid"></div>
        </div>
      </div>
    </header>
    <?php if ($pageKey !== 'home') { echo php_render_page_countdown_bar($cms, $pageKey); } ?>

    <!-- LEFT SLIDE-OUT CART DRAWER (Desktop & Mobile, Full Height) -->
    <div id="leftCartDrawer" class="drawer-backdrop cart-drawer-left" onclick="if(event.target===this) closeLeftCart()">
      <aside class="drawer-panel" style="padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; border-bottom:1px solid var(--border-warm);">
          <h2 style="font-size:24px; margin:0;">Your Sacred Bag<?= $cartCount > 0 ? ' (' . (int)$cartCount . ')' : '' ?></h2>
          <button type="button" class="btn-secondary" onclick="closeLeftCart()" style="padding:6px 10px;">✕</button>
        </div>
        <div style="flex:1; overflow-y:auto; padding:16px 0;">
          <?php if (empty($cartSession)): ?>
            <p style="font-size:14px; color:var(--ink-muted);">Your bag is currently empty.</p>
          <?php else: ?>
            <?php $subTotal = 0.0; ?>
            <?php foreach ($cartSession as $pid => $qty): ?>
              <?php if (!isset($prodMap[(int)$pid])) continue; $item = $prodMap[(int)$pid]; $lineTotal = (float)$item['sale_price'] * (int)$qty; $subTotal += $lineTotal; ?>
              <div style="display:flex; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid var(--bg-sand);">
                <img src="<?= e((string)$item['image_path']) ?>" alt="<?= e((string)$item['name']) ?>" style="width:52px; height:52px; object-fit:cover; border-radius:6px;" />
                <div style="flex:1; min-width:0;">
                  <div style="font-weight:600; font-size:13px;"><?= e((string)$item['name']) ?></div>
                  <div style="font-size:12px; color:var(--ink-muted);">Qty <?= (int)$qty ?> · <?= format_price($lineTotal) ?></div>
                </div>
              </div>
            <?php endforeach; ?>
            <div style="margin-top:14px; font-weight:700; display:flex; justify-content:space-between;">
              <span>Subtotal</span><span><?= format_price($subTotal) ?></span>
            </div>
          <?php endif; ?>
        </div>
        <div style="display:grid; gap:8px; padding-top:14px; border-top:1px solid var(--border-warm);">
          <a class="btn-primary" href="cart.php" style="text-align:center;">Open Bag &amp; Checkout</a>
          <button type="button" class="btn-secondary" onclick="closeLeftCart()">Continue Browsing</button>
        </div>
      </aside>
    </div>

    <!-- LEFT SLIDE-OUT FULL-HEIGHT MENU DRAWER (Matches Cart Drawer) -->
    <div id="leftMenuDrawer" class="drawer-backdrop cart-drawer-left" onclick="if(event.target===this) closeMenuDrawer()">
      <aside class="drawer-panel" style="padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; border-bottom:1px solid var(--border-warm);">
          <span class="brand" style="font-size:22px;">Sanctum Menu</span>
          <button type="button" class="btn-secondary" onclick="closeMenuDrawer()" style="padding:6px 10px;">✕</button>
        </div>
        <nav style="display:flex; flex-direction:column; gap:8px; margin-top:16px;">
          <?php foreach ($menuItems as $m): ?>
            <?php
              $href = resolve_menu_href($m);
              $isExt = ($m['linkType'] ?? '') === 'external';
              $iconHtml = php_render_menu_icon((string)($m['iconKey'] ?? 'none'), (string)($m['iconUrl'] ?? ''));
              $children = array_filter((array)($m['children'] ?? []), fn($c) => !empty($c['enabled']));
            ?>
            <div style="border-bottom:1px solid var(--bg-sand); padding-bottom:8px;">
              <a href="<?= e($href) ?>" style="display:flex; align-items:center; gap:8px; font-weight:600; color:var(--ink-charcoal); text-decoration:none; padding:6px 0;"<?= $isExt && !empty($m['openInNewTab']) ? ' target="_blank" rel="noopener noreferrer"' : '' ?>>
                <?= $iconHtml ?><span><?= e((string)$m['label']) ?></span>
              </a>
              <?php if (!empty($children)): ?>
                <div style="padding-left:18px; display:flex; flex-direction:column; gap:4px;">
                  <?php foreach ($children as $sub): ?>
                    <?php
                      $subHref = resolve_menu_href($sub);
                      $subIcon = php_render_menu_icon((string)($sub['iconKey'] ?? 'none'), (string)($sub['iconUrl'] ?? ''));
                    ?>
                    <a href="<?= e($subHref) ?>" style="display:flex; align-items:center; gap:6px; font-size:13px; color:var(--ink-muted); text-decoration:none; padding:4px 0;">
                      <?= $subIcon ?><span><?= e((string)$sub['label']) ?></span>
                    </a>
                  <?php endforeach; ?>
                </div>
              <?php endif; ?>
            </div>
          <?php endforeach; ?>
        </nav>
      </aside>
    </div>

    <script>
      window.__PHP_SEARCH_PRODUCTS = <?= json_encode($searchPreviewJson, JSON_UNESCAPED_UNICODE) ?>;
      function togglePhpSearch() {
        const panel = document.getElementById('phpSearchBar');
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) {
          const inp = document.getElementById('phpSearchInput');
          inp.focus();
          renderPhpSearchPreviews(inp.value);
        }
      }
      function renderPhpSearchPreviews(q) {
        const grid = document.getElementById('phpSearchPreviewGrid');
        const list = window.__PHP_SEARCH_PRODUCTS || [];
        const term = (q || '').trim().toLowerCase();
        const matched = (term ? list.filter(p => p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term)) : list).slice(0, 6);
        grid.innerHTML = matched.map(p =>
          '<a class="search-preview-item" href="product.php?slug=' + encodeURIComponent(p.slug) + '">' +
            '<img src="' + p.image.replace(/"/g, '&quot;') + '" alt="" />' +
            '<div style="min-width:0;">' +
              '<div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + p.name.replace(/</g, '&lt;') + '</div>' +
              '<div style="font-size:11px;color:#6B5E52;">' + p.category.replace(/</g, '&lt;') + ' · ' + p.price.replace(/</g, '&lt;') + '</div>' +
            '</div>' +
          '</a>'
        ).join('');
      }
      function openLeftCart() { document.getElementById('leftCartDrawer').classList.add('open'); }
      function closeLeftCart() { document.getElementById('leftCartDrawer').classList.remove('open'); }
      function openMenuDrawer() { document.getElementById('leftMenuDrawer').classList.add('open'); }
      function closeMenuDrawer() { document.getElementById('leftMenuDrawer').classList.remove('open'); }
      (function tickCountdowns() {
        document.querySelectorAll('[data-countdown-ends]').forEach(function(el) {
          let raw = el.getAttribute('data-countdown-ends') || '';
          let endMs = Date.parse(raw);
          if (!Number.isFinite(endMs) || endMs <= 0) {
            endMs = Date.now() + 3 * 86400 * 1000;
            el.setAttribute('data-countdown-ends', new Date(endMs).toISOString());
          }
          const diff = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
          const d = Math.floor(diff / 86400);
          const h = Math.floor((diff % 86400) / 3600);
          const m = Math.floor((diff % 3600) / 60);
          const s = diff % 60;
          const span = el.querySelector('.countdown-digits');
          if (span) span.textContent = d + 'd : ' + String(h).padStart(2,'0') + 'h : ' + String(m).padStart(2,'0') + 'm : ' + String(s).padStart(2,'0') + 's';
        });
        setTimeout(tickCountdowns, 1000);
      })();
      (function initPhpSliders() {
        document.querySelectorAll('[data-slider]').forEach(function(wrap) {
          const track = wrap.querySelector('.slider-track');
          const prevBtn = wrap.querySelector('[data-slider-prev]');
          const nextBtn = wrap.querySelector('[data-slider-next]');
          const toggleBtn = wrap.querySelector('[data-slider-toggle]');
          const dotsWrap = wrap.querySelector('.slider-dots');
          if (!track) return;
          let origSlides = Array.from(track.children);
          if (origSlides.length === 0) return;
          if (origSlides.length <= 3) {
            origSlides.forEach(function(node) {
              track.appendChild(node.cloneNode(true));
            });
          }
          const total = track.children.length;
          let index = 0;
          let paused = false;
          const intervalMs = parseInt(wrap.getAttribute('data-interval') || '4200', 10);

          function visibleCount() {
            const w = window.innerWidth;
            return w < 640 ? 1 : (w < 1024 ? 2 : 3);
          }
          function maxIndex() {
            return Math.max(0, total - visibleCount());
          }
          function renderDots() {
            if (!dotsWrap) return;
            const steps = maxIndex() + 1;
            dotsWrap.innerHTML = '';
            for (let i = 0; i < steps; i++) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'slider-dot' + (i === index ? ' active' : '');
              btn.setAttribute('aria-label', 'Go to slide ' + (i + 1));
              btn.addEventListener('click', function() { index = i; update(); });
              dotsWrap.appendChild(btn);
            }
          }
          function update() {
            const m = maxIndex();
            if (index > m) index = 0;
            if (index < 0) index = m;
            const pct = (index * 100) / visibleCount();
            track.style.transform = 'translateX(-' + pct + '%)';
            renderDots();
          }
          if (prevBtn) prevBtn.addEventListener('click', function() { index = index <= 0 ? maxIndex() : index - 1; update(); });
          if (nextBtn) nextBtn.addEventListener('click', function() { index = index >= maxIndex() ? 0 : index + 1; update(); });
          if (toggleBtn) toggleBtn.addEventListener('click', function() {
            paused = !paused;
            toggleBtn.textContent = paused ? '▶' : '❚❚';
          });
          wrap.addEventListener('mouseenter', function() { paused = true; });
          wrap.addEventListener('mouseleave', function() { if (!toggleBtn || toggleBtn.textContent !== '▶') paused = false; });
          window.addEventListener('resize', update);
          update();
          setInterval(function() {
            if (!paused && maxIndex() > 0) {
              index = index >= maxIndex() ? 0 : index + 1;
              update();
            }
          }, intervalMs);
        });
      })();
    </script>
    <?php
    return ['festival' => $festival];
}

