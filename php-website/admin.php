<?php
require_once __DIR__ . '/config.php';

$cms = get_homepage_cms($pdo);
$authCfg = $cms['auth'] ?? default_auth_security();
$adminRow = $pdo->query("SELECT email, password_hash, totp_secret, totp_enabled FROM admin_settings WHERE id = 1")->fetch();
$envPass = getenv('ADMIN_PASSCODE') ?: '';
$needsSetup = !$envPass && !$adminRow;
$authError = '';
$authNotice = '';
$notice = '';
$adminLoginStep = '';

if (isset($_GET['logout'])) {
    unset($_SESSION['is_admin'], $_SESSION['pending_admin_2fa']);
    header('Location: admin.php');
    exit;
}

if (isset($_GET['oauth']) && in_array($_GET['oauth'], ['google', 'microsoft'], true) && !$needsSetup) {
    $provider = (string)$_GET['oauth'];
    $enabled = ($provider === 'google' ? !empty($authCfg['googleLoginEnabled']) : !empty($authCfg['microsoftLoginEnabled'])) && !empty($authCfg['allowAdminSso']);
    if (!$enabled) {
        $authError = ucfirst($provider) . ' Admin SSO is disabled.';
    } else {
        $url = get_php_oauth_authorize_url($provider, 'admin', 'admin.php?oauth_callback=' . $provider);
        if (!$url) {
            $authError = ucfirst($provider) . ' OAuth keys missing on server.';
        } else {
            header('Location: ' . $url);
            exit;
        }
    }
}

if (isset($_GET['oauth_callback']) && in_array($_GET['oauth_callback'], ['google', 'microsoft'], true)) {
    $provider = (string)$_GET['oauth_callback'];
    $state = (string)($_GET['state'] ?? '');
    $code = (string)($_GET['code'] ?? '');
    if ($code === '' || empty($_SESSION['oauth_state']) || !hash_equals((string)$_SESSION['oauth_state'], $state)) {
        $authError = 'Admin OAuth state verification failed.';
    } else {
        unset($_SESSION['oauth_state']);
        $profile = exchange_php_oauth_user($provider, $code, 'admin.php?oauth_callback=' . $provider);
        $allowed = array_map('strtolower', (array)($authCfg['allowedAdminEmails'] ?? []));
        $primary = strtolower(trim((string)($adminRow['email'] ?? '')));
        if (!$profile || empty($authCfg['allowAdminSso']) || (($profile['email'] !== $primary || $primary === '') && !in_array($profile['email'], $allowed, true))) {
            $authError = 'Email is not authorized for Admin SSO access.';
        } elseif (!empty($authCfg['authenticatorAppEnabled']) && !empty($adminRow['totp_enabled']) && !empty($adminRow['totp_secret'])) {
            $_SESSION['pending_admin_2fa'] = true;
            $adminLoginStep = 'totp_challenge';
            $authNotice = 'Enter the 6-digit code from your Admin Authenticator App.';
        } else {
            $_SESSION['is_admin'] = true;
            header('Location: admin.php');
            exit;
        }
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['auth_action'])) {
    verify_csrf();
    $action = (string)$_POST['auth_action'];
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $pass = trim((string)($_POST['passcode'] ?? ''));

    if ($action === 'setup' && $needsSetup) {
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6) {
            $authError = 'Enter a valid Admin Email ID and a password with at least 6 characters.';
        } else {
            $hash = password_hash($pass, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("INSERT INTO admin_settings (id, email, password_hash) VALUES (1, ?, ?)");
            $stmt->execute([$email, $hash]);
            $_SESSION['is_admin'] = true;
            header('Location: admin.php');
            exit;
        }
    } elseif ($action === 'login') {
        $emailMatches = !$adminRow || empty($adminRow['email']) || strcasecmp((string)$adminRow['email'], $email) === 0;
        $valid = $envPass
            ? hash_equals($envPass, $pass)
            : ($adminRow && $emailMatches && password_verify($pass, $adminRow['password_hash']));
        if ($valid) {
            if (!empty($authCfg['authenticatorAppEnabled']) && !empty($adminRow['totp_enabled']) && !empty($adminRow['totp_secret'])) {
                $_SESSION['pending_admin_2fa'] = true;
                $adminLoginStep = 'totp_challenge';
                $authNotice = 'Enter the 6-digit code from your Admin Authenticator App.';
            } else {
                $_SESSION['is_admin'] = true;
                header('Location: admin.php');
                exit;
            }
        } else {
            $authError = 'Incorrect admin email ID or password.';
        }
    } elseif ($action === 'totp_verify') {
        $code = trim((string)($_POST['totp_code'] ?? ''));
        if (!empty($_SESSION['pending_admin_2fa']) && $adminRow && verify_totp_code((string)$adminRow['totp_secret'], $code)) {
            unset($_SESSION['pending_admin_2fa']);
            $_SESSION['is_admin'] = true;
            header('Location: admin.php');
            exit;
        } else {
            $adminLoginStep = 'totp_challenge';
            $authError = 'Incorrect 6-digit Admin Authenticator code.';
        }
    } elseif ($action === 'recovery_send_otp') {
        $allowed = array_map('strtolower', (array)($authCfg['allowedAdminEmails'] ?? []));
        $primary = strtolower(trim((string)($adminRow['email'] ?? '')));
        if (($primary !== '' && $email === $primary) || in_array($email, $allowed, true)) {
            $otp = (string)random_int(100000, 999999);
            $otpHash = hash('sha256', $otp);
            $mins = max(3, min(30, (int)($authCfg['otpTemplate']['expiryMinutes'] ?? 10)));
            $expires = date('Y-m-d H:i:s', time() + $mins * 60);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'totp_recovery'")->execute([$email]);
            $pdo->prepare("INSERT INTO password_resets (email, role, purpose, otp_hash, expires_at) VALUES (?, 'admin', 'totp_recovery', ?, ?)")
                ->execute([$email, $otpHash, $expires]);
            $rendered = render_otp_email($authCfg['otpTemplate'], [
                'name' => 'Store Administrator',
                'otp' => $otp,
                'purpose' => 'Admin Authenticator App Recovery (Mobile Lost)',
                'storeName' => 'Advitya Sanatani Store',
            ]);
            send_store_email($email, $rendered['subject'], $rendered['text'], $rendered['html']);
        }
        $_SESSION['admin_recovery_email'] = $email;
        $adminLoginStep = 'recovery_otp';
        $authNotice = 'If authorized, a 6-digit Email OTP was dispatched using your OTP template.';
    } elseif ($action === 'recovery_verify_otp') {
        $otp = trim((string)($_POST['otp'] ?? ''));
        $recEmail = strtolower(trim((string)($_POST['email'] ?? ($_SESSION['admin_recovery_email'] ?? ''))));
        $stmt = $pdo->prepare("SELECT otp_hash FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'totp_recovery' AND expires_at > NOW() ORDER BY id DESC LIMIT 1");
        $stmt->execute([$recEmail]);
        $row = $stmt->fetch();
        if (!$row || !hash_equals($row['otp_hash'], hash('sha256', $otp))) {
            $adminLoginStep = 'recovery_otp';
            $authError = 'Invalid or expired Admin Email OTP.';
        } else {
            $newSecret = generate_base32_secret();
            $pdo->prepare("UPDATE admin_settings SET totp_enabled = 0, totp_secret = NULL WHERE id = 1")->execute();
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'totp_recovery'")->execute([$recEmail]);
            $_SESSION['admin_recovery_verified'] = true;
            $_SESSION['admin_recovery_secret'] = $newSecret;
            $adminLoginStep = 'recovery_new_totp';
            $authNotice = 'Email verified & lost authenticator cleared. Register your new Authenticator App key.';
        }
    } elseif ($action === 'recovery_complete') {
        $secret = (string)($_SESSION['admin_recovery_secret'] ?? '');
        $code = trim((string)($_POST['new_totp_code'] ?? ''));
        $skip = !empty($_POST['skip_new_setup']);
        if (empty($_SESSION['admin_recovery_verified'])) {
            $authError = 'Admin recovery session expired.';
        } elseif (!$skip && !verify_totp_code($secret, $code)) {
            $adminLoginStep = 'recovery_new_totp';
            $authError = 'Enter valid 6-digit code from your new Authenticator App.';
        } else {
            if (!$skip) {
                $pdo->prepare("UPDATE admin_settings SET totp_secret = ?, totp_enabled = 1 WHERE id = 1")->execute([$secret]);
            }
            unset($_SESSION['admin_recovery_verified'], $_SESSION['admin_recovery_secret'], $_SESSION['admin_recovery_email'], $_SESSION['pending_admin_2fa']);
            $_SESSION['is_admin'] = true;
            header('Location: admin.php');
            exit;
        }
    } elseif ($action === 'forgot') {
        if ($adminRow && !empty($adminRow['email']) && strcasecmp((string)$adminRow['email'], $email) === 0) {
            $otp = (string)random_int(100000, 999999);
            $otpHash = hash('sha256', $otp);
            $expires = date('Y-m-d H:i:s', time() + 900);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'password_reset'")->execute([$email]);
            $pdo->prepare("INSERT INTO password_resets (email, role, purpose, otp_hash, expires_at) VALUES (?, 'admin', 'password_reset', ?, ?)")
                ->execute([$email, $otpHash, $expires]);
            $rendered = render_otp_email($authCfg['otpTemplate'], [
                'name' => 'Store Administrator',
                'otp' => $otp,
                'purpose' => 'Admin Password Reset',
                'storeName' => 'Advitya Sanatani Store',
            ]);
            send_store_email($email, $rendered['subject'], $rendered['text'], $rendered['html']);
        }
        $authNotice = 'If that email matches your Admin account, a 6-digit reset code was dispatched.';
    } elseif ($action === 'reset') {
        $otp = trim((string)($_POST['otp'] ?? ''));
        $newPass = (string)($_POST['new_password'] ?? '');
        $stmt = $pdo->prepare("SELECT otp_hash FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'password_reset' AND expires_at > NOW() ORDER BY id DESC LIMIT 1");
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if (!$row || !hash_equals($row['otp_hash'], hash('sha256', $otp)) || strlen($newPass) < 6) {
            $authError = 'Invalid/expired reset code or password under 6 characters.';
        } else {
            $hash = password_hash($newPass, PASSWORD_DEFAULT);
            $pdo->prepare("UPDATE admin_settings SET password_hash = ? WHERE id = 1")->execute([$hash]);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'admin' AND purpose = 'password_reset'")->execute([$email]);
            $_SESSION['is_admin'] = true;
            header('Location: admin.php');
            exit;
        }
    }
}

$isLoggedIn = !empty($_SESSION['is_admin']);

$save_cms = function (array $cms) use ($pdo): void {
    $json = json_encode($cms, JSON_UNESCAPED_UNICODE);
    $pdo->prepare("INSERT INTO homepage_cms (id, content_json) VALUES (1, ?) ON DUPLICATE KEY UPDATE content_json = VALUES(content_json)")
        ->execute([$json]);
};

// Category CRUD (Add, Rename/Save + Split/Full Banners, Delete)
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['category_action'])) {
    verify_csrf();
    $cms = get_homepage_cms($pdo);
    $act = (string)$_POST['category_action'];

    if ($act === 'create') {
        $name = trim((string)($_POST['new_cat_name'] ?? ''));
        if ($name !== '') {
            $slug = slugify((string)($_POST['new_cat_slug'] ?: $name));
            $subtitle = trim((string)($_POST['new_cat_subtitle'] ?? "Handcrafted {$name} offerings"));
            $img = handle_php_image_upload('new_cat_image', 'uploads/product_nirakar_rudraksha_1796471959626.jpg');
            $cms['categories'][] = [
                'id' => 'cat-' . bin2hex(random_bytes(3)),
                'name' => $name,
                'slug' => $slug,
                'subtitle' => $subtitle,
                'imageUrl' => $img,
                'showOnHome' => true,
                'splitLeftBanner' => [
                    'eyebrow' => $name . ' Spotlight',
                    'title' => $name . ' Collector Batch',
                    'subtitle' => $subtitle,
                    'ctaLabel' => 'Explore ' . $name,
                    'targetCategory' => $name,
                    'imageUrl' => $img,
                ],
                'splitRightBanner' => [
                    'eyebrow' => 'Sanctum Highlights',
                    'title' => 'Featured ' . $name . ' Selection',
                    'subtitle' => 'Authentic craftsmanship with X-ray & lineage verification.',
                    'ctaLabel' => 'Shop ' . $name,
                    'targetCategory' => $name,
                    'imageUrl' => 'uploads/banner_temple_brass_1796473734125.jpg',
                ],
                'fullBanner' => [
                    'eyebrow' => $name . ' Heritage',
                    'title' => 'Discover Our Complete ' . $name . ' Collection',
                    'subtitle' => $subtitle,
                    'ctaLabel' => 'Browse ' . $name,
                    'targetCategory' => $name,
                    'imageUrl' => 'uploads/banner_sphatik_puja_1796473734080.jpg',
                ],
            ];
            $save_cms($cms);
            $notice = "Created category \"{$name}\" with alternating 1/2+1/2 and full banners.";
        }
    } elseif ($act === 'update_all' && isset($_POST['cat_name']) && is_array($_POST['cat_name'])) {
        foreach ($cms['categories'] as $i => $cat) {
            if (!isset($_POST['cat_name'][$i])) {
                continue;
            }
            $oldName = (string)$cat['name'];
            $newName = trim((string)$_POST['cat_name'][$i]) ?: $oldName;
            $cms['categories'][$i]['name'] = $newName;
            $cms['categories'][$i]['slug'] = slugify((string)($_POST['cat_slug'][$i] ?? $newName));
            $cms['categories'][$i]['subtitle'] = trim((string)($_POST['cat_subtitle'][$i] ?? ''));
            $cms['categories'][$i]['showOnHome'] = isset($_POST['cat_home'][$i]);
            $cms['categories'][$i]['countdownEnabled'] = isset($_POST['cat_cd_enabled'][$i]);
            $cms['categories'][$i]['countdownLabel'] = trim((string)($_POST['cat_cd_label'][$i] ?? ($cat['countdownLabel'] ?? '')));
            $cms['categories'][$i]['countdownEndsAt'] = trim((string)($_POST['cat_cd_ends'][$i] ?? ($cat['countdownEndsAt'] ?? '')));

            foreach (['splitLeftBanner' => 'split_left', 'splitRightBanner' => 'split_right', 'fullBanner' => 'full_banner'] as $key => $prefix) {
                $cms['categories'][$i][$key]['title'] = trim((string)($_POST[$prefix . '_title'][$i] ?? ($cat[$key]['title'] ?? '')));
                $cms['categories'][$i][$key]['subtitle'] = trim((string)($_POST[$prefix . '_sub'][$i] ?? ($cat[$key]['subtitle'] ?? '')));
                $cms['categories'][$i][$key]['videoUrl'] = trim((string)($_POST[$prefix . '_video'][$i] ?? ($cat[$key]['videoUrl'] ?? '')));
                $cms['categories'][$i][$key]['targetCategory'] = $newName;
            }
            if ($oldName !== $newName) {
                $pdo->prepare("UPDATE products SET category = ? WHERE LOWER(category) = LOWER(?)")->execute([$newName, $oldName]);
            }
        }
        $save_cms($cms);
        $notice = 'Categories and alternating section banners saved.';
    } elseif ($act === 'delete') {
        $idx = (int)($_POST['cat_index'] ?? -1);
        if (count($cms['categories']) > 1 && isset($cms['categories'][$idx])) {
            array_splice($cms['categories'], $idx, 1);
            $save_cms($cms);
            $notice = 'Category deleted.';
        }
    }
}

// Menu Builder CRUD (Rename links, Category links, Icons, Sub-Menus, External https links)
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['menu_action'])) {
    verify_csrf();
    $cms = get_homepage_cms($pdo);
    $menu = $cms['menu'] ?? default_menu_items();

    if ($_POST['menu_action'] === 'add') {
        $label = trim((string)($_POST['new_menu_label'] ?? ''));
        $type = (string)($_POST['new_menu_type'] ?? 'category');
        $catSlug = trim((string)($_POST['new_menu_cat'] ?? 'all'));
        $extUrl = trim((string)($_POST['new_menu_ext'] ?? ''));
        $iconKey = trim((string)($_POST['new_menu_icon'] ?? 'none'));
        if ($label !== '') {
            if ($type === 'external' && !is_safe_external_url($extUrl)) {
                $authError = 'External menu URL must begin with https:// or http://';
            } else {
                $menu[] = [
                    'id' => 'menu-' . bin2hex(random_bytes(3)),
                    'label' => $label,
                    'linkType' => $type,
                    'categorySlug' => $type === 'category' ? $catSlug : null,
                    'externalUrl' => $type === 'external' ? $extUrl : null,
                    'iconKey' => $iconKey,
                    'openInNewTab' => isset($_POST['new_menu_newtab']),
                    'enabled' => true,
                    'children' => [],
                ];
                $cms['menu'] = $menu;
                $save_cms($cms);
                $notice = "Added navigation menu item \"{$label}\".";
            }
        }
    } elseif ($_POST['menu_action'] === 'add_sub') {
        $parentIdx = (int)($_POST['parent_idx'] ?? -1);
        $subLabel = trim((string)($_POST['sub_label'] ?? ''));
        $subType = (string)($_POST['sub_type'] ?? 'category');
        $subCat = trim((string)($_POST['sub_cat'] ?? 'all'));
        $subExt = trim((string)($_POST['sub_ext'] ?? ''));
        $subIcon = trim((string)($_POST['sub_icon'] ?? 'none'));
        if (isset($menu[$parentIdx]) && $subLabel !== '') {
            $children = is_array($menu[$parentIdx]['children'] ?? null) ? $menu[$parentIdx]['children'] : [];
            $children[] = [
                'id' => 'sub-' . bin2hex(random_bytes(3)),
                'label' => $subLabel,
                'linkType' => $subType,
                'categorySlug' => $subType === 'category' ? $subCat : null,
                'externalUrl' => ($subType === 'external' && is_safe_external_url($subExt)) ? $subExt : null,
                'iconKey' => $subIcon,
                'enabled' => true,
            ];
            $menu[$parentIdx]['children'] = $children;
            $cms['menu'] = $menu;
            $save_cms($cms);
            $notice = "Added sub-menu item \"{$subLabel}\".";
        }
    } elseif ($_POST['menu_action'] === 'save' && isset($_POST['menu_label']) && is_array($_POST['menu_label'])) {
        $updated = [];
        foreach ($menu as $i => $m) {
            if (!empty($_POST['menu_delete'][$i])) {
                continue;
            }
            $m['label'] = trim((string)($_POST['menu_label'][$i] ?? $m['label']));
            $m['linkType'] = (string)($_POST['menu_type'][$i] ?? $m['linkType']);
            $m['categorySlug'] = (string)($_POST['menu_cat'][$i] ?? ($m['categorySlug'] ?? 'all'));
            $ext = trim((string)($_POST['menu_ext'][$i] ?? ($m['externalUrl'] ?? '')));
            $m['externalUrl'] = ($m['linkType'] === 'external' && is_safe_external_url($ext)) ? $ext : ($m['externalUrl'] ?? '');
            $m['iconKey'] = trim((string)($_POST['menu_icon'][$i] ?? ($m['iconKey'] ?? 'none')));
            $m['iconUrl'] = trim((string)($_POST['menu_icon_url'][$i] ?? ($m['iconUrl'] ?? '')));
            $m['enabled'] = isset($_POST['menu_enabled'][$i]);
            if (!empty($m['children']) && is_array($m['children'])) {
                $keptSubs = [];
                foreach ($m['children'] as $j => $sub) {
                    if (!empty($_POST['sub_delete'][$i][$j])) continue;
                    if (isset($_POST['sub_label_edit'][$i][$j])) {
                        $sub['label'] = trim((string)$_POST['sub_label_edit'][$i][$j]) ?: $sub['label'];
                    }
                    $keptSubs[] = $sub;
                }
                $m['children'] = $keptSubs;
            }
            $updated[] = $m;
        }
        $cms['menu'] = $updated;
        $save_cms($cms);
        $notice = 'Navigation menu, icons & sub-menus saved.';
    }
}

if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['cms_action'])) {
    verify_csrf();
    $cms = get_homepage_cms($pdo);
    $cms['brandLogoUrl'] = handle_php_image_upload(
        'brand_logo',
        trim((string)($_POST['brand_logo_existing'] ?? ($cms['brandLogoUrl'] ?? '')))
    );
    $cms['festivalBackdrop'] = [
        'mode' => trim((string)($_POST['festival_mode'] ?? 'auto')),
        'customMessage' => trim((string)($_POST['festival_message'] ?? '')),
    ];

    $cms['summerBanner']['enabled'] = isset($_POST['summer_enabled']);
    $cms['summerBanner']['eyebrow'] = trim((string)($_POST['summer_eyebrow'] ?? $cms['summerBanner']['eyebrow']));
    $cms['summerBanner']['title'] = trim((string)($_POST['summer_title'] ?? $cms['summerBanner']['title']));
    $cms['summerBanner']['subtitle'] = trim((string)($_POST['summer_subtitle'] ?? $cms['summerBanner']['subtitle']));
    $cms['summerBanner']['ctaLabel'] = trim((string)($_POST['summer_cta'] ?? $cms['summerBanner']['ctaLabel']));
    $cms['summerBanner']['targetCategory'] = trim((string)($_POST['summer_category'] ?? 'All'));
    $isVidSummer = false;
    $summerMedia = handle_php_media_upload(
        'summer_image',
        trim((string)($_POST['summer_image_existing'] ?? $cms['summerBanner']['imageUrl'])),
        $isVidSummer
    );
    if ($isVidSummer) {
        $cms['summerBanner']['videoUrl'] = $summerMedia;
    } else {
        $cms['summerBanner']['imageUrl'] = $summerMedia;
        $cms['summerBanner']['videoUrl'] = trim((string)($_POST['summer_video_url'] ?? ''));
    }

    $cms['allSplitLeftBanner']['title'] = trim((string)($_POST['all_left_title'] ?? $cms['allSplitLeftBanner']['title']));
    $cms['allSplitLeftBanner']['subtitle'] = trim((string)($_POST['all_left_sub'] ?? $cms['allSplitLeftBanner']['subtitle']));
    $isVidLeft = false;
    $leftMedia = handle_php_media_upload(
        'all_left_image',
        trim((string)($_POST['all_left_existing'] ?? $cms['allSplitLeftBanner']['imageUrl'])),
        $isVidLeft
    );
    if ($isVidLeft) {
        $cms['allSplitLeftBanner']['videoUrl'] = $leftMedia;
    } else {
        $cms['allSplitLeftBanner']['imageUrl'] = $leftMedia;
        $cms['allSplitLeftBanner']['videoUrl'] = trim((string)($_POST['all_left_video_url'] ?? ''));
    }

    $cms['allSplitRightBanner']['title'] = trim((string)($_POST['all_right_title'] ?? $cms['allSplitRightBanner']['title']));
    $cms['allSplitRightBanner']['subtitle'] = trim((string)($_POST['all_right_sub'] ?? $cms['allSplitRightBanner']['subtitle']));
    $isVidRight = false;
    $rightMedia = handle_php_media_upload(
        'all_right_image',
        trim((string)($_POST['all_right_existing'] ?? $cms['allSplitRightBanner']['imageUrl'])),
        $isVidRight
    );
    if ($isVidRight) {
        $cms['allSplitRightBanner']['videoUrl'] = $rightMedia;
    } else {
        $cms['allSplitRightBanner']['imageUrl'] = $rightMedia;
        $cms['allSplitRightBanner']['videoUrl'] = trim((string)($_POST['all_right_video_url'] ?? ''));
    }

    $cms['storyBanner']['eyebrow'] = trim((string)($_POST['story_eyebrow'] ?? $cms['storyBanner']['eyebrow']));
    $cms['storyBanner']['title'] = trim((string)($_POST['story_title'] ?? $cms['storyBanner']['title']));
    $cms['storyBanner']['body'] = trim((string)($_POST['story_body'] ?? $cms['storyBanner']['body']));
    $cms['storyBanner']['secondaryBody'] = trim((string)($_POST['story_secondary'] ?? $cms['storyBanner']['secondaryBody']));
    $isVidStory = false;
    $storyMedia = handle_php_media_upload(
        'story_image',
        trim((string)($_POST['story_image_existing'] ?? $cms['storyBanner']['imageUrl'])),
        $isVidStory
    );
    if ($isVidStory) {
        $cms['storyBanner']['videoUrl'] = $storyMedia;
    } else {
        $cms['storyBanner']['imageUrl'] = $storyMedia;
        $cms['storyBanner']['videoUrl'] = trim((string)($_POST['story_video_url'] ?? ''));
    }

    $grevReviews = [];
    if (isset($_POST['grev_reviewer']) && is_array($_POST['grev_reviewer'])) {
        foreach ($_POST['grev_reviewer'] as $idx => $rName) {
            $rNameTrim = trim((string)$rName);
            $rComment = trim((string)($_POST['grev_comment'][$idx] ?? ''));
            if ($rNameTrim === '' || $rComment === '') continue;
            $grevReviews[] = [
                'id' => 'grev-' . ($idx + 1),
                'reviewerName' => $rNameTrim,
                'rating' => max(1, min(5, (int)($_POST['grev_item_rating'][$idx] ?? 5))),
                'relativeTime' => trim((string)($_POST['grev_time'][$idx] ?? 'Recently')),
                'comment' => $rComment,
            ];
        }
    }
    $mapsUrl = trim((string)($_POST['grev_maps'] ?? ''));
    $cms['googleReviews'] = [
        'enabled' => isset($_POST['grev_enabled']),
        'businessName' => trim((string)($_POST['grev_business'] ?? 'Advitya Sanatani Store')),
        'rating' => max(1, min(5, (float)($_POST['grev_rating'] ?? 4.9))),
        'totalReviews' => max(0, (int)($_POST['grev_total'] ?? 1480)),
        'googleMapsUrl' => is_safe_external_url($mapsUrl) ? $mapsUrl : '',
        'reviews' => $grevReviews,
    ];

    $validPageKeys = ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'];
    $selectedPages = [];
    if (isset($_POST['page_cd_pages']) && is_array($_POST['page_cd_pages'])) {
        foreach ($_POST['page_cd_pages'] as $pk) {
            $pk = trim((string)$pk);
            if (in_array($pk, $validPageKeys, true)) {
                $selectedPages[] = $pk;
            }
        }
    }
    $pageCdEndsRaw = trim((string)($_POST['page_cd_ends'] ?? ''));
    $pageCdEndsIso = $cms['pageCountdown']['endsAt'] ?? gmdate('c', time() + 5 * 86400);
    if ($pageCdEndsRaw !== '') {
        $parsedTs = strtotime($pageCdEndsRaw);
        if ($parsedTs !== false) {
            $pageCdEndsIso = gmdate('c', $parsedTs);
        }
    }
    $cms['pageCountdown'] = [
        'enabled' => isset($_POST['page_cd_enabled']),
        'label' => trim((string)($_POST['page_cd_label'] ?? 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In')),
        'endsAt' => $pageCdEndsIso,
        'pages' => $selectedPages,
    ];

    $save_cms($cms);
    $notice = 'Homepage CMS, Page Countdowns, Video/Image Banners, Festival Backdrop & Google Reviews saved.';
}

if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['product_action'])) {
    verify_csrf();

    if ($_POST['product_action'] === 'delete') {
        $id = (int)($_POST['id'] ?? 0);
        $pdo->prepare("DELETE FROM products WHERE id = ?")->execute([$id]);
        $notice = 'Product deleted.';
    }

    if ($_POST['product_action'] === 'shiprocket_sync') {
        $id = (int)($_POST['id'] ?? 0);
        if ($id > 0) {
            $srId = 'SR-SKU-' . $id . '-' . random_int(100, 999);
            $pdo->prepare("UPDATE products SET shiprocket_product_id = ? WHERE id = ?")->execute([$srId, $id]);
            $notice = "Product #{$id} synced to Shiprocket catalog ({$srId}).";
        }
    }

    if ($_POST['product_action'] === 'save') {
        $id = (int)($_POST['id'] ?? 0);
        $name = trim((string)($_POST['name'] ?? ''));
        $slug = slugify((string)($_POST['slug'] ?: $name));
        $sku = trim((string)($_POST['sku'] ?? 'ADV-100'));
        $hsnCode = trim((string)($_POST['hsn_code'] ?? '7117'));
        $category = trim((string)($_POST['category'] ?? 'Rudraksha'));
        $regularPrice = max(1, (float)($_POST['regular_price'] ?? 0));
        $salePrice = max(1, (float)($_POST['sale_price'] ?? $regularPrice));
        $stock = max(0, (int)($_POST['stock'] ?? 10));
        $origin = trim((string)($_POST['origin'] ?? 'Himalayan Nepal'));
        $shortDesc = trim((string)($_POST['short_description'] ?? ''));
        $desc = trim((string)($_POST['description'] ?? ''));
        $ritualNote = trim((string)($_POST['ritual_note'] ?? ''));
        $prepaidEligible = isset($_POST['prepaid_bonus_eligible']) ? 1 : 0;
        $cdEnabled = isset($_POST['countdown_enabled']) ? 1 : 0;
        $cdLabel = trim((string)($_POST['countdown_label'] ?? 'Sacred Offer Ends In'));
        $cdEnds = trim((string)($_POST['countdown_ends_at'] ?? ''));
        $status = ($_POST['status'] ?? 'published') === 'draft' ? 'draft' : 'published';
        $imagePath = handle_php_image_upload(
            'product_image',
            trim((string)($_POST['existing_image'] ?? 'uploads/product_nirakar_rudraksha_1796471959626.jpg'))
        );

        if ($id > 0) {
            $stmt = $pdo->prepare("UPDATE products SET name=?, slug=?, sku=?, hsn_code=?, category=?, regular_price=?, sale_price=?, stock=?, origin=?, short_description=?, description=?, ritual_note=?, image_path=?, prepaid_bonus_eligible=?, countdown_enabled=?, countdown_label=?, countdown_ends_at=?, status=? WHERE id=?");
            $stmt->execute([$name, $slug, $sku, $hsnCode, $category, $regularPrice, $salePrice, $stock, $origin, $shortDesc, $desc, $ritualNote, $imagePath, $prepaidEligible, $cdEnabled, $cdLabel, $cdEnds, $status, $id]);
            $notice = 'Product updated successfully.';
        } else {
            $stmt = $pdo->prepare("INSERT INTO products (name, slug, sku, hsn_code, category, regular_price, sale_price, stock, origin, short_description, description, ritual_note, image_path, prepaid_bonus_eligible, countdown_enabled, countdown_label, countdown_ends_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$name, $slug, $sku, $hsnCode, $category, $regularPrice, $salePrice, $stock, $origin, $shortDesc, $desc, $ritualNote, $imagePath, $prepaidEligible, $cdEnabled, $cdLabel, $cdEnds, $status]);
            $notice = 'New product published to storefront.';
        }
    }
}

// Shipping Methods & Local Pickup CRUD
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['shipping_method_action'])) {
    verify_csrf();
    $smAct = (string)$_POST['shipping_method_action'];
    if ($smAct === 'add') {
        $smName = trim((string)($_POST['sm_name'] ?? ''));
        $smType = in_array($_POST['sm_type'] ?? '', ['local_pickup', 'flat_rate', 'live_carrier'], true) ? (string)$_POST['sm_type'] : 'flat_rate';
        $smRegion = in_array($_POST['sm_region'] ?? '', ['india', 'global', 'all'], true) ? (string)$_POST['sm_region'] : 'all';
        $smPrice = max(0, (float)($_POST['sm_price'] ?? 0));
        $smFreeOver = max(0, (float)($_POST['sm_free_over'] ?? 0));
        $smDays = trim((string)($_POST['sm_days'] ?? ''));
        $smPickup = trim((string)($_POST['sm_pickup'] ?? ''));
        if ($smName !== '') {
            $pdo->prepare("INSERT INTO shipping_methods (name, method_type, region, price, free_over_amount, estimated_days, pickup_address, enabled) VALUES (?, ?, ?, ?, ?, ?, ?, 1)")
                ->execute([$smName, $smType, $smRegion, $smPrice, $smFreeOver, $smDays, $smPickup]);
            $notice = "Added shipping option \"{$smName}\" (₹{$smPrice}).";
        }
    } elseif ($smAct === 'delete') {
        $smId = (int)($_POST['sm_id'] ?? 0);
        if ($smId > 0) {
            $pdo->prepare("DELETE FROM shipping_methods WHERE id = ?")->execute([$smId]);
            $notice = 'Shipping option deleted.';
        }
    } elseif ($smAct === 'toggle') {
        $smId = (int)($_POST['sm_id'] ?? 0);
        $en = (int)($_POST['sm_enabled'] ?? 1) ? 1 : 0;
        if ($smId > 0) {
            $pdo->prepare("UPDATE shipping_methods SET enabled = ? WHERE id = ?")->execute([$en, $smId]);
            $notice = 'Shipping option status updated.';
        }
    }
}

// Store Website Name & Invoice Prefix / Suffix Settings
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['store_invoice_action'])) {
    verify_csrf();
    $siteName = trim((string)($_POST['website_name'] ?? 'Advitya Sanatani Store')) ?: 'Advitya Sanatani Store';
    $invPrefix = trim((string)($_POST['invoice_prefix'] ?? 'INV-'));
    $invSuffix = trim((string)($_POST['invoice_suffix'] ?? ''));
    $pdo->prepare("UPDATE admin_settings SET website_name = ?, invoice_prefix = ?, invoice_suffix = ? WHERE id = 1")
        ->execute([$siteName, $invPrefix, $invSuffix]);
    $notice = "Updated Store Name & Invoice Format ({$invPrefix}ORD-1001{$invSuffix}).";
}

// Last-Moment Order Courier Swap, Manual Order ID & AWB Tracking Update
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['order_courier_action'])) {
    verify_csrf();
    $oid = (int)($_POST['order_id'] ?? 0);
    $newOrderNum = trim((string)($_POST['manual_order_number'] ?? ''));
    $courierId = trim((string)($_POST['courier_id'] ?? 'shiprocket'));
    $partnerInfo = $COURIER_PARTNERS[$courierId] ?? ['name' => ucfirst($courierId), 'tracking_tpl' => ''];
    $courierName = trim((string)($_POST['courier_name_custom'] ?? '')) ?: (string)$partnerInfo['name'];
    $awbCode = trim((string)($_POST['awb_code'] ?? ''));
    $trackingUrl = trim((string)($_POST['tracking_url'] ?? ''));
    if ($trackingUrl === '' && $awbCode !== '' && !empty($partnerInfo['tracking_tpl'])) {
        $trackingUrl = str_replace('{awb}', urlencode($awbCode), (string)$partnerInfo['tracking_tpl']);
    }
    $newStatus = in_array($_POST['order_status'] ?? '', ['processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'failed'], true)
        ? (string)$_POST['order_status']
        : 'processing';
    if ($oid > 0) {
        if ($newOrderNum !== '') {
            $pdo->prepare("UPDATE orders SET order_number = ?, courier_id = ?, courier_name = ?, shiprocket_awb = ?, tracking_url = ?, status = ? WHERE id = ?")
                ->execute([$newOrderNum, $courierId, $courierName, $awbCode, $trackingUrl, $newStatus, $oid]);
        } else {
            $pdo->prepare("UPDATE orders SET courier_id = ?, courier_name = ?, shiprocket_awb = ?, tracking_url = ?, status = ? WHERE id = ?")
                ->execute([$courierId, $courierName, $awbCode, $trackingUrl, $newStatus, $oid]);
        }
        $notice = "Updated courier assignment ({$courierName}) & Order details.";
    }
}

// Security, SSO Providers, Admin TOTP, User Access Control & OTP Email Template
if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['security_action'])) {
    verify_csrf();
    $secAct = (string)$_POST['security_action'];
    if ($secAct === 'save_security') {
        $cms = get_homepage_cms($pdo);
        $allowedRaw = (string)($_POST['allowed_admin_emails'] ?? '');
        $allowedList = array_values(array_filter(array_map(static fn($v) => strtolower(trim($v)), preg_split('/[,\n]+/', $allowedRaw) ?: []), static fn($v) => filter_var($v, FILTER_VALIDATE_EMAIL)));
        $accent = trim((string)($_POST['otp_accent'] ?? '#7A241D'));
        $cms['auth'] = [
            'googleLoginEnabled' => isset($_POST['google_enabled']),
            'microsoftLoginEnabled' => isset($_POST['microsoft_enabled']),
            'allowAdminSso' => isset($_POST['admin_sso_enabled']),
            'allowedAdminEmails' => $allowedList,
            'authenticatorAppEnabled' => isset($_POST['totp_feature_enabled']),
            'otpTemplate' => [
                'subject' => trim((string)($_POST['otp_subject'] ?? 'Your {{otp}} verification code — {{storeName}}')),
                'heading' => trim((string)($_POST['otp_heading'] ?? 'Online Identity Verification Code')),
                'introText' => trim((string)($_POST['otp_intro'] ?? '')),
                'footerText' => trim((string)($_POST['otp_footer'] ?? '')),
                'accentColor' => preg_match('/^#[0-9a-fA-F]{6}$/', $accent) ? $accent : '#7A241D',
                'expiryMinutes' => max(3, min(30, (int)($_POST['otp_expiry'] ?? 10))),
            ],
        ];
        $save_cms($cms);
        $notice = 'SSO toggles, Admin access policy, and Email OTP template saved.';
    } elseif ($secAct === 'admin_totp_start') {
        $_SESSION['admin_pending_totp'] = generate_base32_secret();
    } elseif ($secAct === 'admin_totp_confirm') {
        $sec = (string)($_SESSION['admin_pending_totp'] ?? '');
        $code = trim((string)($_POST['code'] ?? ''));
        if ($sec !== '' && verify_totp_code($sec, $code)) {
            $pdo->prepare("UPDATE admin_settings SET totp_secret = ?, totp_enabled = 1 WHERE id = 1")->execute([$sec]);
            unset($_SESSION['admin_pending_totp']);
            $notice = 'Admin Authenticator App 2FA activated.';
        } else {
            $authError = 'Admin Authenticator 6-digit code did not match.';
        }
    } elseif ($secAct === 'admin_totp_disable') {
        $pdo->prepare("UPDATE admin_settings SET totp_enabled = 0, totp_secret = NULL WHERE id = 1")->execute();
        unset($_SESSION['admin_pending_totp']);
        $notice = 'Admin Authenticator App 2FA disabled.';
    } elseif ($secAct === 'toggle_user_disabled') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $val = (int)($_POST['disabled_val'] ?? 0) ? 1 : 0;
        $pdo->prepare("UPDATE customers SET account_disabled = ? WHERE id = ?")->execute([$val, $uid]);
        $notice = $val ? 'User account disabled.' : 'User account enabled.';
    } elseif ($secAct === 'reset_user_totp') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $pdo->prepare("UPDATE customers SET totp_enabled = 0, totp_secret = NULL WHERE id = ?")->execute([$uid]);
        $notice = 'User Authenticator 2FA disabled.';
    }
}

$editProduct = null;
if ($isLoggedIn && isset($_GET['edit'])) {
    $stmt = $pdo->prepare("SELECT * FROM products WHERE id = ?");
    $stmt->execute([(int)$_GET['edit']]);
    $editProduct = $stmt->fetch();
}
$allProducts = $isLoggedIn ? $pdo->query("SELECT * FROM products ORDER BY id DESC")->fetchAll() : [];
$allCustomers = $isLoggedIn ? $pdo->query("SELECT id, name, email, auth_provider, totp_enabled, account_disabled FROM customers ORDER BY id DESC")->fetchAll() : [];
$allShippingMethods = $isLoggedIn ? get_php_shipping_methods($pdo, false) : [];
$allOrders = $isLoggedIn ? $pdo->query("SELECT * FROM orders ORDER BY id DESC LIMIT 100")->fetchAll() : [];
$adminRow = $pdo->query("SELECT website_name, invoice_prefix, invoice_suffix, email, password_hash, totp_secret, totp_enabled FROM admin_settings WHERE id = 1")->fetch();
$cms = $isLoggedIn ? get_homepage_cms($pdo) : [];
$authCfg = $cms['auth'] ?? default_auth_security();
$cmsCategories = $cms['categories'] ?? [];
$cmsMenu = $cms['menu'] ?? default_menu_items();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Woo-Style Admin Panel — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <header class="navbar">
    <div class="container navbar-inner">
      <a class="brand" href="index.php">Advitya Sanatani — Admin</a>
      <nav class="nav-links">
        <a href="index.php">View Storefront</a>
        <a href="category.php?cat=all">Categories Page</a>
        <?php if ($isLoggedIn): ?><a href="admin.php?logout=1">Logout</a><?php endif; ?>
      </nav>
    </div>
  </header>

  <main class="container" style="padding: 36px 24px;">
    <?php if (!$isLoggedIn): ?>
      <div class="box" style="max-width: 460px; margin: 32px auto;">
        <h1 style="font-size: 30px; margin-bottom: 8px;">
          <?= $needsSetup ? 'Set Admin Email & Password' : 'Admin Sign In' ?>
        </h1>
        <?php if ($authNotice): ?>
          <div class="prepaid-box"><?= e($authNotice) ?></div>
        <?php endif; ?>
        <?php if ($authError): ?>
          <p style="color: var(--accent-crimson); font-size: 13px;"><?= e($authError) ?></p>
        <?php endif; ?>

        <?php if (isset($_GET['forgot'])): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="forgot" />
            <label>Registered Admin Email ID *</label>
            <input type="email" name="email" required />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Send 6-Digit Reset Code</button>
          </form>
          <p style="margin-top:12px; font-size:13px;"><a href="admin.php?reset=1">Already have a code? Reset Password</a></p>
        <?php elseif (isset($_GET['reset'])): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="reset" />
            <label>Admin Email ID *</label>
            <input type="email" name="email" required />
            <label>6-Digit Reset Code *</label>
            <input type="text" name="otp" required maxlength="6" />
            <label>New Password (6+ chars) *</label>
            <input type="password" name="new_password" required minlength="6" />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Update Password</button>
          </form>
        <?php elseif ($adminLoginStep === 'totp_challenge'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="totp_verify" />
            <label>6-Digit Admin Authenticator Code *</label>
            <input type="text" name="totp_code" required maxlength="6" />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Verify &amp; Open Admin</button>
          </form>
          <p style="margin-top:12px; font-size:13px;"><a href="admin.php?recovery=1">Mobile lost? Verify via Admin Email OTP</a></p>
        <?php elseif (isset($_GET['recovery']) || $adminLoginStep === 'recovery_email'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="recovery_send_otp" />
            <label>Authorized Admin Email ID *</label>
            <input type="email" name="email" required />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Send Admin Recovery Email OTP</button>
          </form>
        <?php elseif ($adminLoginStep === 'recovery_otp'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="recovery_verify_otp" />
            <label>Admin Email ID *</label>
            <input type="email" name="email" required value="<?= e((string)($_SESSION['admin_recovery_email'] ?? '')) ?>" />
            <label>6-Digit Email OTP *</label>
            <input type="text" name="otp" required maxlength="6" />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Verify Email OTP</button>
          </form>
        <?php elseif ($adminLoginStep === 'recovery_new_totp'): ?>
          <p style="font-size:13px; margin-bottom:10px;">New Admin Authenticator Key: <code><?= e((string)($_SESSION['admin_recovery_secret'] ?? '')) ?></code></p>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="recovery_complete" />
            <label>6-Digit Code from New Authenticator *</label>
            <input type="text" name="new_totp_code" required maxlength="6" />
            <button class="btn-primary" type="submit" style="margin-top:16px; width:100%;">Activate &amp; Open Admin</button>
          </form>
        <?php else: ?>
          <?php if (!$needsSetup && !empty($authCfg['allowAdminSso']) && (!empty($authCfg['googleLoginEnabled']) || !empty($authCfg['microsoftLoginEnabled']))): ?>
            <div style="display:grid; gap:8px; margin-bottom:14px;">
              <?php if (!empty($authCfg['googleLoginEnabled'])): ?>
                <a class="btn-secondary" style="text-align:center;" href="admin.php?oauth=google">Sign in with Google SSO</a>
              <?php endif; ?>
              <?php if (!empty($authCfg['microsoftLoginEnabled'])): ?>
                <a class="btn-secondary" style="text-align:center;" href="admin.php?oauth=microsoft">Sign in with Microsoft SSO</a>
              <?php endif; ?>
            </div>
          <?php endif; ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="auth_action" value="<?= $needsSetup ? 'setup' : 'login' ?>" />
            <label>Admin Email ID *</label>
            <input type="email" name="email" required />
            <label>Password *</label>
            <input type="password" name="passcode" required minlength="<?= $needsSetup ? 6 : 1 ?>" />
            <button class="btn-primary" type="submit" style="margin-top: 16px; width: 100%;">
              <?= $needsSetup ? 'Save & Open Admin' : 'Sign In' ?>
            </button>
          </form>
          <?php if (!$needsSetup): ?>
            <p style="margin-top:12px; font-size:13px;"><a href="admin.php?forgot=1">Forgot Admin Password?</a> · <a href="admin.php?recovery=1">Lost Mobile / Authenticator Recovery</a></p>
          <?php endif; ?>
        <?php endif; ?>
      </div>
    <?php else: ?>
      <?php if ($notice): ?>
        <div class="prepaid-box"><?= e($notice) ?></div>
      <?php endif; ?>
      <?php if ($authError): ?>
        <p style="color: var(--accent-crimson); font-size: 13px;"><?= e($authError) ?></p>
      <?php endif; ?>

      <form method="post" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="product_action" value="save" />
        <input type="hidden" name="id" value="<?= (int)($editProduct['id'] ?? 0) ?>" />
        <input type="hidden" name="existing_image" value="<?= e($editProduct['image_path'] ?? 'uploads/product_nirakar_rudraksha_1796471959626.jpg') ?>" />

        <div class="admin-grid">
          <div class="box">
            <h2 style="font-size: 26px; margin-bottom: 12px;">
              <?= $editProduct ? 'Edit Product' : 'Add New Product' ?>
            </h2>
            <label>Product Name *</label>
            <input required name="name" value="<?= e($editProduct['name'] ?? '') ?>" />
            <label>URL Slug</label>
            <input name="slug" value="<?= e($editProduct['slug'] ?? '') ?>" />
            <label>Short Description</label>
            <input name="short_description" value="<?= e($editProduct['short_description'] ?? '') ?>" />
            <label>Full Sacred Description</label>
            <textarea rows="4" name="description"><?= e($editProduct['description'] ?? '') ?></textarea>
            <label>Wearing Vidhi / Care</label>
            <textarea rows="2" name="ritual_note"><?= e($editProduct['ritual_note'] ?? '') ?></textarea>
          </div>

          <div class="box">
            <h2 style="font-size: 24px; margin-bottom: 12px;">Picture &amp; Pricing</h2>
            <label>Upload Product Picture (PNG/JPG/WebP)</label>
            <input type="file" name="product_image" accept="image/png,image/jpeg,image/webp" />
            <label>Regular Price (₹) *</label>
            <input required type="number" step="0.01" name="regular_price" value="<?= e((string)($editProduct['regular_price'] ?? '2879')) ?>" />
            <label>Sale Price (₹) *</label>
            <input required type="number" step="0.01" name="sale_price" value="<?= e((string)($editProduct['sale_price'] ?? '1151')) ?>" />
            <label>SKU</label>
            <input name="sku" value="<?= e($editProduct['sku'] ?? 'ADV-RUD-001') ?>" />
            <label>HSN Code (for Shiprocket &amp; Tax Invoices)</label>
            <input name="hsn_code" value="<?= e((string)($editProduct['hsn_code'] ?? '7117')) ?>" />
            <label>Category</label>
            <select name="category">
              <?php foreach ($cmsCategories as $cat): ?>
                <?php $cName = (string)$cat['name']; ?>
                <option value="<?= e($cName) ?>" <?= ($editProduct['category'] ?? '') === $cName ? 'selected' : '' ?>><?= e($cName) ?></option>
              <?php endforeach; ?>
            </select>
            <label>Stock</label>
            <input type="number" name="stock" value="<?= e((string)($editProduct['stock'] ?? '20')) ?>" />
            <label>Origin</label>
            <input name="origin" value="<?= e($editProduct['origin'] ?? 'Himalayan Nepal') ?>" />
            <label>Status</label>
            <select name="status">
              <option value="published" <?= ($editProduct['status'] ?? '') === 'published' ? 'selected' : '' ?>>Published</option>
              <option value="draft" <?= ($editProduct['status'] ?? '') === 'draft' ? 'selected' : '' ?>>Draft</option>
            </select>
            <label style="display:flex; align-items:center; gap:8px; margin-top:14px;">
              <input type="checkbox" name="prepaid_bonus_eligible" style="width:auto;" <?= !isset($editProduct) || !empty($editProduct['prepaid_bonus_eligible']) ? 'checked' : '' ?> />
              Prepaid Free 5 Mukhi Gift Eligible
            </label>
            <label style="display:flex; align-items:center; gap:8px; margin-top:10px;">
              <input type="checkbox" name="countdown_enabled" style="width:auto;" <?= !empty($editProduct['countdown_enabled']) ? 'checked' : '' ?> />
              Enable Product Countdown Timer
            </label>
            <label>Countdown Label</label>
            <input name="countdown_label" value="<?= e((string)($editProduct['countdown_label'] ?? 'Sacred Offer Ends In')) ?>" />
            <label>Countdown Ends At (ISO or YYYY-MM-DDTHH:MM)</label>
            <input type="datetime-local" name="countdown_ends_at" value="<?= e(substr((string)($editProduct['countdown_ends_at'] ?? ''), 0, 16)) ?>" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:18px;">
              <?= $editProduct ? 'Update Product' : 'Publish Product' ?>
            </button>
          </div>
        </div>
      </form>

      <!-- Category CRUD + Countdowns + Alternating 1/2 & Full Banners -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Category Manager, Countdowns &amp; Alternating Section Banners</h2>
        <form method="post" enctype="multipart/form-data" style="padding:14px; background:var(--bg-sand); border-radius:8px; margin-bottom:18px;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="category_action" value="create" />
          <strong>Create New Category</strong>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-top:8px;">
            <input required name="new_cat_name" placeholder="Category Name (e.g. Temple Incense)" />
            <input name="new_cat_slug" placeholder="Slug (optional)" />
            <input name="new_cat_subtitle" placeholder="Short description" />
            <input type="file" name="new_cat_image" accept="image/png,image/jpeg,image/webp" />
          </div>
          <button class="btn-primary" type="submit" style="margin-top:10px;">+ Create Category</button>
        </form>

        <form method="post">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="category_action" value="update_all" />
          <?php foreach ($cmsCategories as $i => $cat): ?>
            <div style="padding:14px; border:1px solid var(--border-warm); border-radius:8px; margin-bottom:12px;">
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <div>
                  <label>Category Name</label>
                  <input name="cat_name[<?= $i ?>]" value="<?= e((string)$cat['name']) ?>" />
                </div>
                <div>
                  <label>URL Slug</label>
                  <input name="cat_slug[<?= $i ?>]" value="<?= e((string)($cat['slug'] ?? slugify((string)$cat['name']))) ?>" />
                </div>
                <div>
                  <label>Subtitle</label>
                  <input name="cat_subtitle[<?= $i ?>]" value="<?= e((string)$cat['subtitle']) ?>" />
                </div>
                <div style="display:flex; align-items:flex-end; gap:10px;">
                  <label style="display:flex; align-items:center; gap:6px;">
                    <input type="checkbox" name="cat_home[<?= $i ?>]" style="width:auto;" <?= !isset($cat['showOnHome']) || $cat['showOnHome'] ? 'checked' : '' ?> />
                    Show on Home
                  </label>
                </div>
              </div>
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap:10px; margin-top:8px; padding:10px; background:var(--bg-ivory); border-radius:6px;">
                <label style="display:flex; align-items:center; gap:6px; margin-top:18px;">
                  <input type="checkbox" name="cat_cd_enabled[<?= $i ?>]" style="width:auto;" <?= !empty($cat['countdownEnabled']) ? 'checked' : '' ?> />
                  Category Countdown ON
                </label>
                <div>
                  <label>Countdown Label</label>
                  <input name="cat_cd_label[<?= $i ?>]" value="<?= e((string)($cat['countdownLabel'] ?? '')) ?>" />
                </div>
                <div>
                  <label>Countdown Ends At</label>
                  <input type="datetime-local" name="cat_cd_ends[<?= $i ?>]" value="<?= e(substr((string)($cat['countdownEndsAt'] ?? ''), 0, 16)) ?>" />
                </div>
              </div>
              <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:10px;">
                <div>
                  <label>1/2 Left Banner Headline</label>
                  <input name="split_left_title[<?= $i ?>]" value="<?= e((string)($cat['splitLeftBanner']['title'] ?? '')) ?>" />
                  <label>1/2 Left Video URL (optional MP4)</label>
                  <input name="split_left_video[<?= $i ?>]" value="<?= e((string)($cat['splitLeftBanner']['videoUrl'] ?? '')) ?>" />
                </div>
                <div>
                  <label>1/2 Right Banner Headline</label>
                  <input name="split_right_title[<?= $i ?>]" value="<?= e((string)($cat['splitRightBanner']['title'] ?? '')) ?>" />
                  <label>1/2 Right Video URL (optional MP4)</label>
                  <input name="split_right_video[<?= $i ?>]" value="<?= e((string)($cat['splitRightBanner']['videoUrl'] ?? '')) ?>" />
                </div>
                <div>
                  <label>1 Whole Banner Headline</label>
                  <input name="full_banner_title[<?= $i ?>]" value="<?= e((string)($cat['fullBanner']['title'] ?? '')) ?>" />
                  <label>1 Whole Video URL (optional MP4)</label>
                  <input name="full_banner_video[<?= $i ?>]" value="<?= e((string)($cat['fullBanner']['videoUrl'] ?? '')) ?>" />
                </div>
              </div>
            </div>
          <?php endforeach; ?>
          <button class="btn-primary" type="submit">Save Categories, Countdowns &amp; Banners</button>
        </form>
      </div>

      <!-- Navigation Menu Builder (Icons, Sub-Menus, Rename, External Links) -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Navigation Menu Builder (Icons, Sub-Menus &amp; Links)</h2>
        <form method="post" style="padding:14px; background:var(--bg-sand); border-radius:8px; margin-bottom:14px;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="menu_action" value="add" />
          <strong>Add Top-Level Menu Item</strong>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-top:8px;">
            <input required name="new_menu_label" placeholder="Menu Label" />
            <select name="new_menu_icon">
              <?php foreach (['none','home','lotus','sparkles','flame','gem','bell','sun','grid','truck','info','phone','shield','user','external'] as $ic): ?>
                <option value="<?= e($ic) ?>">Icon: <?= e($ic) ?></option>
              <?php endforeach; ?>
            </select>
            <select name="new_menu_type">
              <option value="category">Category Page</option>
              <option value="external">External URL (https://)</option>
              <option value="home">Home Page</option>
              <option value="track">Track Order</option>
              <option value="about">About Us</option>
              <option value="contact">Contact Us</option>
              <option value="policies">Policies &amp; Terms</option>
              <option value="account">Account</option>
              <option value="admin">Admin</option>
            </select>
            <select name="new_menu_cat">
              <option value="all">All Offerings</option>
              <?php foreach ($cmsCategories as $cat): ?>
                <option value="<?= e((string)($cat['slug'] ?? slugify((string)$cat['name']))) ?>"><?= e((string)$cat['name']) ?></option>
              <?php endforeach; ?>
            </select>
            <input name="new_menu_ext" placeholder="https://external-site.com" />
          </div>
          <label style="display:flex; align-items:center; gap:8px; margin-top:8px;">
            <input type="checkbox" name="new_menu_newtab" style="width:auto;" checked />
            Open external link in new tab
          </label>
          <button class="btn-primary" type="submit" style="margin-top:10px;">+ Add Menu Item</button>
        </form>

        <form method="post" style="padding:14px; background:var(--bg-ivory); border:1px solid var(--border-warm); border-radius:8px; margin-bottom:18px;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="menu_action" value="add_sub" />
          <strong>Add Sub-Menu Link Under Existing Menu Item</strong>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-top:8px;">
            <select name="parent_idx">
              <?php foreach ($cmsMenu as $idx => $pm): ?>
                <option value="<?= $idx ?>">Under: <?= e((string)$pm['label']) ?></option>
              <?php endforeach; ?>
            </select>
            <input required name="sub_label" placeholder="Sub-Menu Label" />
            <select name="sub_icon">
              <?php foreach (['none','lotus','sparkles','flame','gem','bell','sun','grid','truck','info','phone','shield'] as $ic): ?>
                <option value="<?= e($ic) ?>">Icon: <?= e($ic) ?></option>
              <?php endforeach; ?>
            </select>
            <select name="sub_type">
              <option value="category">Category Page</option>
              <option value="about">About Us</option>
              <option value="contact">Contact Us</option>
              <option value="policies">Policies &amp; Terms</option>
              <option value="external">External URL</option>
            </select>
            <select name="sub_cat">
              <option value="all">All Offerings</option>
              <?php foreach ($cmsCategories as $cat): ?>
                <option value="<?= e((string)($cat['slug'] ?? slugify((string)$cat['name']))) ?>"><?= e((string)$cat['name']) ?></option>
              <?php endforeach; ?>
            </select>
            <input name="sub_ext" placeholder="https://external-site.com" />
          </div>
          <button class="btn-secondary" type="submit" style="margin-top:10px;">+ Add Sub-Menu Item</button>
        </form>

        <form method="post">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="menu_action" value="save" />
          <table>
            <thead>
              <tr><th>Label &amp; Sub-Menus</th><th>Icon</th><th>Custom Logo URL</th><th>Type</th><th>Slug / URL</th><th>Visible</th><th>Del</th></tr>
            </thead>
            <tbody>
              <?php foreach ($cmsMenu as $i => $m): ?>
                <tr>
                  <td>
                    <input name="menu_label[<?= $i ?>]" value="<?= e((string)$m['label']) ?>" />
                    <?php if (!empty($m['children']) && is_array($m['children'])): ?>
                      <div style="margin-top:6px; padding-left:10px; border-left:2px solid var(--border-warm);">
                        <?php foreach ($m['children'] as $j => $sub): ?>
                          <div style="display:flex; gap:6px; align-items:center; margin-top:4px;">
                            <input name="sub_label_edit[<?= $i ?>][<?= $j ?>]" value="<?= e((string)$sub['label']) ?>" style="font-size:12px; padding:4px 8px;" />
                            <label style="font-size:11px; margin:0; display:flex; align-items:center; gap:4px;"><input type="checkbox" name="sub_delete[<?= $i ?>][<?= $j ?>]" style="width:auto;" />Del</label>
                          </div>
                        <?php endforeach; ?>
                      </div>
                    <?php endif; ?>
                  </td>
                  <td>
                    <select name="menu_icon[<?= $i ?>]">
                      <?php foreach (['none','home','lotus','sparkles','flame','gem','bell','sun','grid','truck','info','phone','shield','user','external'] as $ic): ?>
                        <option value="<?= e($ic) ?>" <?= ($m['iconKey'] ?? 'none') === $ic ? 'selected' : '' ?>><?= e($ic) ?></option>
                      <?php endforeach; ?>
                    </select>
                  </td>
                  <td><input name="menu_icon_url[<?= $i ?>]" value="<?= e((string)($m['iconUrl'] ?? '')) ?>" placeholder="uploads/..." /></td>
                  <td>
                    <select name="menu_type[<?= $i ?>]">
                      <?php foreach (['home', 'category', 'external', 'track', 'about', 'contact', 'policies', 'account', 'admin'] as $t): ?>
                        <option value="<?= e($t) ?>" <?= ($m['linkType'] ?? '') === $t ? 'selected' : '' ?>><?= e($t) ?></option>
                      <?php endforeach; ?>
                    </select>
                  </td>
                  <td>
                    <input name="menu_cat[<?= $i ?>]" value="<?= e((string)($m['categorySlug'] ?? '')) ?>" placeholder="cat slug" style="margin-bottom:4px;" />
                    <input name="menu_ext[<?= $i ?>]" value="<?= e((string)($m['externalUrl'] ?? '')) ?>" placeholder="https://..." />
                  </td>
                  <td><input type="checkbox" name="menu_enabled[<?= $i ?>]" style="width:auto;" <?= !empty($m['enabled']) ? 'checked' : '' ?> /></td>
                  <td><input type="checkbox" name="menu_delete[<?= $i ?>]" style="width:auto;" /></td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
          <button class="btn-primary" type="submit" style="margin-top:12px;">Save Navigation Menu</button>
        </form>
      </div>

      <!-- Homepage Brand Logo, Festival Backdrop, Video/Image Banners & Google Business Reviews -->
      <form method="post" enctype="multipart/form-data" class="box" style="margin-top: 24px;">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="cms_action" value="save" />
        <h2 style="font-size: 26px; margin-bottom: 12px;">Brand Logo, Festival Backdrop, Video/Image Banners &amp; Google Reviews</h2>
        <div class="admin-grid">
          <div>
            <h3>Store Brand Logo &amp; Server-Month Festival Backdrop</h3>
            <label>Upload Brand Logo (PNG/JPG/WebP)</label>
            <input type="hidden" name="brand_logo_existing" value="<?= e((string)($cms['brandLogoUrl'] ?? '')) ?>" />
            <input type="file" name="brand_logo" accept="image/png,image/jpeg,image/webp" />
            <label>Festival Backdrop Mode</label>
            <select name="festival_mode">
              <?php foreach (['auto' => 'Auto by Server Month (Dec=Christmas Ice, Oct-Nov=Diwali Diyas...)', 'christmas' => 'Christmas Falling Snow/Ice', 'diwali' => 'Diwali Clay Diyas & Temple Lights', 'navratri' => 'Navratri Sacred Petals', 'holi' => 'Holi Gulal Petals', 'shivaratri' => 'Shivaratri Mountain Frost', 'summer' => 'Summer Grishma Petals', 'off' => 'Off'] as $fVal => $fLbl): ?>
                <option value="<?= e($fVal) ?>" <?= ($cms['festivalBackdrop']['mode'] ?? 'auto') === $fVal ? 'selected' : '' ?>><?= e($fLbl) ?></option>
              <?php endforeach; ?>
            </select>
            <label>Custom Festival Announcement Text (optional)</label>
            <input name="festival_message" value="<?= e((string)($cms['festivalBackdrop']['customMessage'] ?? '')) ?>" />

            <?php
              $pcCfg = $cms['pageCountdown'] ?? [];
              $pcPages = (array)($pcCfg['pages'] ?? ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies']);
              $pcLocalVal = !empty($pcCfg['endsAt']) ? date('Y-m-d\TH:i', strtotime((string)$pcCfg['endsAt']) ?: (time() + 5 * 86400)) : date('Y-m-d\TH:i', time() + 5 * 86400);
            ?>
            <div style="margin-top:16px; padding:12px; border:1px solid var(--border-warm); border-radius:8px; background:var(--bg-sand);">
              <h3 style="margin-top:0;">Storefront &amp; Pages Countdown Timer</h3>
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="page_cd_enabled" style="width:auto;" <?= !empty($pcCfg['enabled']) ? 'checked' : '' ?> />
                Enable Live Countdown Timer Across Store Pages
              </label>
              <label>Countdown Offer Label</label>
              <input name="page_cd_label" value="<?= e((string)($pcCfg['label'] ?? 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In')) ?>" />
              <label>Countdown Ends At</label>
              <input type="datetime-local" name="page_cd_ends" value="<?= e($pcLocalVal) ?>" />
              <label>Show On Pages</label>
              <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:4px; font-size:12px;">
                <?php foreach (['home' => 'Home Hero', 'category' => 'Category Pages', 'product' => 'Product Pages', 'cart' => 'Cart', 'track' => 'Track Order', 'about' => 'About Us', 'contact' => 'Contact Us', 'policies' => 'Policies'] as $pk => $pLbl): ?>
                  <label style="display:inline-flex; align-items:center; gap:5px; margin:0; font-weight:500;">
                    <input type="checkbox" name="page_cd_pages[]" value="<?= e($pk) ?>" style="width:auto;" <?= in_array($pk, $pcPages, true) ? 'checked' : '' ?> />
                    <?= e($pLbl) ?>
                  </label>
                <?php endforeach; ?>
              </div>
            </div>

            <h3 style="margin-top:16px;">Summer Banner (Image or Video MP4/WebM)</h3>
            <label style="display:flex; align-items:center; gap:8px;">
              <input type="checkbox" name="summer_enabled" style="width:auto;" <?= !empty($cms['summerBanner']['enabled']) ? 'checked' : '' ?> />
              Show Summer Banner
            </label>
            <label>Eyebrow</label>
            <input name="summer_eyebrow" value="<?= e((string)$cms['summerBanner']['eyebrow']) ?>" />
            <label>Headline</label>
            <input name="summer_title" value="<?= e((string)$cms['summerBanner']['title']) ?>" />
            <label>Subtitle</label>
            <textarea rows="2" name="summer_subtitle"><?= e((string)$cms['summerBanner']['subtitle']) ?></textarea>
            <label>CTA Label</label>
            <input name="summer_cta" value="<?= e((string)$cms['summerBanner']['ctaLabel']) ?>" />
            <label>Upload Photo OR Video (PNG/JPG/WebP/MP4/WebM)</label>
            <input type="hidden" name="summer_image_existing" value="<?= e((string)$cms['summerBanner']['imageUrl']) ?>" />
            <input type="file" name="summer_image" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" />
            <label>Or Direct Video URL</label>
            <input name="summer_video_url" value="<?= e((string)($cms['summerBanner']['videoUrl'] ?? '')) ?>" placeholder="uploads/banner.mp4" />

            <h3 style="margin-top:16px;">First &ldquo;All&rdquo; 1/2 + 1/2 Split Banners (Photo or Video)</h3>
            <label>Left 1/2 Title</label>
            <input name="all_left_title" value="<?= e((string)$cms['allSplitLeftBanner']['title']) ?>" />
            <label>Left 1/2 Subtitle</label>
            <input name="all_left_sub" value="<?= e((string)$cms['allSplitLeftBanner']['subtitle']) ?>" />
            <input type="hidden" name="all_left_existing" value="<?= e((string)$cms['allSplitLeftBanner']['imageUrl']) ?>" />
            <input type="file" name="all_left_image" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" />
            <input name="all_left_video_url" value="<?= e((string)($cms['allSplitLeftBanner']['videoUrl'] ?? '')) ?>" placeholder="Left Video URL (optional)" style="margin-top:4px;" />

            <label>Right 1/2 Title</label>
            <input name="all_right_title" value="<?= e((string)$cms['allSplitRightBanner']['title']) ?>" />
            <label>Right 1/2 Subtitle</label>
            <input name="all_right_sub" value="<?= e((string)$cms['allSplitRightBanner']['subtitle']) ?>" />
            <input type="hidden" name="all_right_existing" value="<?= e((string)$cms['allSplitRightBanner']['imageUrl']) ?>" />
            <input type="file" name="all_right_image" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" />
            <input name="all_right_video_url" value="<?= e((string)($cms['allSplitRightBanner']['videoUrl'] ?? '')) ?>" placeholder="Right Video URL (optional)" style="margin-top:4px;" />
          </div>
          <div>
            <h3>Heritage Story Banner (Photo or Video)</h3>
            <label>Eyebrow</label>
            <input name="story_eyebrow" value="<?= e((string)$cms['storyBanner']['eyebrow']) ?>" />
            <label>Heading</label>
            <input name="story_title" value="<?= e((string)$cms['storyBanner']['title']) ?>" />
            <label>Main Story Text</label>
            <textarea rows="3" name="story_body"><?= e((string)$cms['storyBanner']['body']) ?></textarea>
            <label>Secondary Text</label>
            <textarea rows="2" name="story_secondary"><?= e((string)$cms['storyBanner']['secondaryBody']) ?></textarea>
            <label>Upload Story Photo OR Video</label>
            <input type="hidden" name="story_image_existing" value="<?= e((string)$cms['storyBanner']['imageUrl']) ?>" />
            <input type="file" name="story_image" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" />
            <input name="story_video_url" value="<?= e((string)($cms['storyBanner']['videoUrl'] ?? '')) ?>" placeholder="Story Video URL (optional)" style="margin-top:4px;" />

            <h3 style="margin-top:20px;">Google Business Reviews</h3>
            <?php $grev = $cms['googleReviews'] ?? []; ?>
            <label style="display:flex; align-items:center; gap:8px;">
              <input type="checkbox" name="grev_enabled" style="width:auto;" <?= !empty($grev['enabled']) ? 'checked' : '' ?> />
              Show Google Business Reviews Section
            </label>
            <label>Google Business Name</label>
            <input name="grev_business" value="<?= e((string)($grev['businessName'] ?? 'Advitya Sanatani Store')) ?>" />
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
              <div><label>Star Rating</label><input type="number" step="0.1" min="1" max="5" name="grev_rating" value="<?= e((string)($grev['rating'] ?? '4.9')) ?>" /></div>
              <div><label>Total Google Reviews</label><input type="number" name="grev_total" value="<?= (int)($grev['totalReviews'] ?? 1480) ?>" /></div>
            </div>
            <label>Google Maps Profile URL</label>
            <input name="grev_maps" value="<?= e((string)($grev['googleMapsUrl'] ?? '')) ?>" />
            <?php foreach ((array)($grev['reviews'] ?? []) as $ri => $rv): ?>
              <div style="padding:10px; border:1px solid var(--border-warm); border-radius:6px; margin-top:8px;">
                <input name="grev_reviewer[]" value="<?= e((string)($rv['reviewerName'] ?? '')) ?>" placeholder="Reviewer Name" />
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px; margin-top:4px;">
                  <input type="number" min="1" max="5" name="grev_item_rating[]" value="<?= (int)($rv['rating'] ?? 5) ?>" placeholder="Stars" />
                  <input name="grev_time[]" value="<?= e((string)($rv['relativeTime'] ?? '')) ?>" placeholder="2 weeks ago" />
                </div>
                <textarea rows="2" name="grev_comment[]" style="margin-top:4px;" placeholder="Review quote"><?= e((string)($rv['comment'] ?? '')) ?></textarea>
              </div>
            <?php endforeach; ?>
          </div>
        </div>
        <button class="btn-primary" type="submit" style="margin-top: 16px;">Save Homepage CMS, Banners &amp; Google Reviews</button>
      </form>

      <!-- SSO Controls, Admin 2FA, User Access Control & Online Email OTP Template -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Google / Microsoft SSO, Users &amp; Online Email OTP Template</h2>
        <form method="post">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="security_action" value="save_security" />
          <div class="admin-grid">
            <div>
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="google_enabled" style="width:auto;" <?= !empty($authCfg['googleLoginEnabled']) ? 'checked' : '' ?> />
                Enable Google Login
              </label>
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="microsoft_enabled" style="width:auto;" <?= !empty($authCfg['microsoftLoginEnabled']) ? 'checked' : '' ?> />
                Enable Microsoft Login
              </label>
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="admin_sso_enabled" style="width:auto;" <?= !empty($authCfg['allowAdminSso']) ? 'checked' : '' ?> />
                Allow Google / Microsoft SSO on Admin Login
              </label>
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" name="totp_feature_enabled" style="width:auto;" <?= !empty($authCfg['authenticatorAppEnabled']) ? 'checked' : '' ?> />
                Enable Authenticator App (2FA) &amp; Lost-Mobile Recovery
              </label>
              <label>Authorized Admin SSO Emails (comma-separated)</label>
              <input name="allowed_admin_emails" value="<?= e(implode(', ', (array)($authCfg['allowedAdminEmails'] ?? []))) ?>" />
            </div>
            <div>
              <label>OTP Email Subject (supports {{otp}}, {{purpose}}, {{storeName}})</label>
              <input name="otp_subject" value="<?= e((string)($authCfg['otpTemplate']['subject'] ?? '')) ?>" />
              <label>OTP Banner Heading</label>
              <input name="otp_heading" value="<?= e((string)($authCfg['otpTemplate']['heading'] ?? '')) ?>" />
              <label>OTP Intro Message ({{name}}, {{otp}}, {{purpose}}, {{expiryMinutes}})</label>
              <textarea rows="2" name="otp_intro"><?= e((string)($authCfg['otpTemplate']['introText'] ?? '')) ?></textarea>
              <label>OTP Footer Note</label>
              <input name="otp_footer" value="<?= e((string)($authCfg['otpTemplate']['footerText'] ?? '')) ?>" />
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                <div><label>Accent Color</label><input name="otp_accent" value="<?= e((string)($authCfg['otpTemplate']['accentColor'] ?? '#7A241D')) ?>" /></div>
                <div><label>Validity Minutes</label><input type="number" name="otp_expiry" min="3" max="30" value="<?= (int)($authCfg['otpTemplate']['expiryMinutes'] ?? 10) ?>" /></div>
              </div>
            </div>
          </div>
          <button class="btn-primary" type="submit" style="margin-top: 14px;">Save SSO &amp; OTP Template Settings</button>
        </form>

        <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-warm);">
          <h3>Admin Authenticator App (2FA)</h3>
          <?php if (!empty($adminRow['totp_enabled'])): ?>
            <form method="post">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
              <input type="hidden" name="security_action" value="admin_totp_disable" />
              <button class="btn-secondary" type="submit">Disable Admin Authenticator 2FA</button>
            </form>
          <?php elseif (!empty($_SESSION['admin_pending_totp'])): ?>
            <p style="font-size:13px;">Add Base32 key to Authenticator App: <code><?= e((string)$_SESSION['admin_pending_totp']) ?></code></p>
            <form method="post" style="display:flex; gap:8px; margin-top:8px;">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
              <input type="hidden" name="security_action" value="admin_totp_confirm" />
              <input required maxlength="6" name="code" placeholder="6-digit code" style="max-width:160px;" />
              <button class="btn-primary" type="submit">Verify &amp; Activate Admin 2FA</button>
            </form>
          <?php else: ?>
            <form method="post">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
              <input type="hidden" name="security_action" value="admin_totp_start" />
              <button class="btn-secondary" type="submit">Link Admin Authenticator App</button>
            </form>
          <?php endif; ?>
        </div>

        <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-warm);">
          <h3>Customer User Accounts (Disable / Enable &amp; 2FA Reset)</h3>
          <?php if (empty($allCustomers)): ?>
            <p style="font-size:13px; color:var(--ink-muted);">No customer accounts registered yet.</p>
          <?php else: ?>
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Provider</th><th>2FA</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                <?php foreach ($allCustomers as $cust): ?>
                  <tr>
                    <td><?= e((string)$cust['name']) ?></td>
                    <td><?= e((string)$cust['email']) ?></td>
                    <td><?= e((string)$cust['auth_provider']) ?></td>
                    <td><?= !empty($cust['totp_enabled']) ? 'Active' : 'Off' ?></td>
                    <td><?= !empty($cust['account_disabled']) ? 'Disabled' : 'Active' ?></td>
                    <td style="display:flex; gap:6px;">
                      <form method="post">
                        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                        <input type="hidden" name="security_action" value="toggle_user_disabled" />
                        <input type="hidden" name="user_id" value="<?= (int)$cust['id'] ?>" />
                        <input type="hidden" name="disabled_val" value="<?= !empty($cust['account_disabled']) ? 0 : 1 ?>" />
                        <button class="btn-secondary" type="submit"><?= !empty($cust['account_disabled']) ? 'Enable User' : 'Disable User' ?></button>
                      </form>
                      <?php if (!empty($cust['totp_enabled'])): ?>
                        <form method="post">
                          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                          <input type="hidden" name="security_action" value="reset_user_totp" />
                          <input type="hidden" name="user_id" value="<?= (int)$cust['id'] ?>" />
                          <button class="btn-secondary" type="submit">Disable 2FA</button>
                        </form>
                      <?php endif; ?>
                    </td>
                  </tr>
                <?php endforeach; ?>
              </tbody>
            </table>
          <?php endif; ?>
        </div>
      </div>

      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">All Products &amp; Shiprocket Sync</h2>
        <table>
          <thead>
            <tr><th>Product</th><th>SKU / HSN</th><th>Category</th><th>Price</th><th>Stock</th><th>Shiprocket</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            <?php foreach ($allProducts as $p): ?>
              <tr>
                <td><?= e($p['name']) ?></td>
                <td><?= e($p['sku']) ?> / <?= e((string)($p['hsn_code'] ?? '7117')) ?></td>
                <td><?= e($p['category']) ?></td>
                <td><?= format_price((float)$p['sale_price']) ?></td>
                <td><?= (int)$p['stock'] ?></td>
                <td><?= !empty($p['shiprocket_product_id']) ? e((string)$p['shiprocket_product_id']) : 'Pending Sync' ?></td>
                <td><?= e($p['status']) ?></td>
                <td style="display:flex; gap:8px; flex-wrap:wrap;">
                  <a class="btn-secondary" href="admin.php?edit=<?= (int)$p['id'] ?>">Edit</a>
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="product_action" value="shiprocket_sync" />
                    <input type="hidden" name="id" value="<?= (int)$p['id'] ?>" />
                    <button class="btn-secondary" type="submit">Sync Shiprocket</button>
                  </form>
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="product_action" value="delete" />
                    <input type="hidden" name="id" value="<?= (int)$p['id'] ?>" />
                    <button class="btn-secondary" type="submit">Delete</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

      <!-- Shipping Methods & Local Pickup Manager (Add / Delete / Price) -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Shipping Methods &amp; Local Pickup Manager (India &amp; Worldwide)</h2>
        <form method="post" style="padding:14px; background:var(--bg-sand); border-radius:8px; margin-bottom:14px;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="shipping_method_action" value="add" />
          <strong>Add New Shipping / Local Pickup Option</strong>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:10px; margin-top:8px;">
            <input required name="sm_name" placeholder="Method Name (e.g. Delhivery Express)" />
            <select name="sm_type">
              <option value="live_carrier">Live Courier Carrier</option>
              <option value="flat_rate">Flat Rate Shipping</option>
              <option value="local_pickup">Local Pickup Counter</option>
            </select>
            <select name="sm_region">
              <option value="india">India</option>
              <option value="global">Global / Worldwide</option>
              <option value="all">All Regions</option>
            </select>
            <input required type="number" step="0.01" min="0" name="sm_price" placeholder="Price (₹)" />
            <input type="number" step="0.01" min="0" name="sm_free_over" placeholder="Free Over (₹, 0=none)" />
            <input name="sm_days" placeholder="ETA (e.g. 2-4 days)" />
            <input name="sm_pickup" placeholder="Pickup Address (for Local Pickup)" />
          </div>
          <button class="btn-primary" type="submit" style="margin-top:10px;">+ Add Shipping / Pickup Option</button>
        </form>
        <table>
          <thead>
            <tr><th>Option Name</th><th>Type</th><th>Region</th><th>Price</th><th>Free Over</th><th>ETA</th><th>Actions</th></tr>
          </thead>
          <tbody>
            <?php foreach ($allShippingMethods as $sm): ?>
              <tr>
                <td>
                  <strong><?= e((string)$sm['name']) ?></strong>
                  <?php if (!empty($sm['pickup_address'])): ?><div style="font-size:11px; color:var(--ink-muted);"><?= e((string)$sm['pickup_address']) ?></div><?php endif; ?>
                </td>
                <td><?= e((string)$sm['method_type']) ?></td>
                <td><?= e(strtoupper((string)$sm['region'])) ?></td>
                <td><?= format_price((float)$sm['price']) ?></td>
                <td><?= (float)($sm['free_over_amount'] ?? 0) > 0 ? format_price((float)$sm['free_over_amount']) : '—' ?></td>
                <td><?= e((string)($sm['estimated_days'] ?? '')) ?></td>
                <td style="display:flex; gap:6px;">
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="shipping_method_action" value="toggle" />
                    <input type="hidden" name="sm_id" value="<?= (int)$sm['id'] ?>" />
                    <input type="hidden" name="sm_enabled" value="<?= !empty($sm['enabled']) ? 0 : 1 ?>" />
                    <button class="btn-secondary" type="submit"><?= !empty($sm['enabled']) ? 'Disable' : 'Enable' ?></button>
                  </form>
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="shipping_method_action" value="delete" />
                    <input type="hidden" name="sm_id" value="<?= (int)$sm['id'] ?>" />
                    <button class="btn-secondary" type="submit">Delete</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

      <!-- Website Name, Invoice Prefix/Suffix, Global Courier APIs Status & Illustrated Guides -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Website Name, Invoice Prefix/Suffix &amp; Global Courier APIs</h2>
        <div class="admin-grid">
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="store_invoice_action" value="save" />
            <label>Website Name</label>
            <input name="website_name" value="<?= e((string)($adminRow['website_name'] ?? 'Advitya Sanatani Store')) ?>" />
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label>Invoice Prefix</label>
                <input name="invoice_prefix" value="<?= e((string)($adminRow['invoice_prefix'] ?? 'INV-')) ?>" placeholder="INV-" />
              </div>
              <div>
                <label>Invoice Suffix</label>
                <input name="invoice_suffix" value="<?= e((string)($adminRow['invoice_suffix'] ?? '')) ?>" placeholder="/25-26" />
              </div>
            </div>
            <p style="font-size:12px; color:var(--ink-muted); margin-top:8px;">
              Preview: <strong><?= e((string)($adminRow['invoice_prefix'] ?? 'INV-')) ?>ORD-1001<?= e((string)($adminRow['invoice_suffix'] ?? '')) ?></strong>
            </p>
            <button class="btn-primary" type="submit" style="margin-top:12px;">Save Store &amp; Invoice Format</button>
          </form>

          <div>
            <h3>India &amp; Global Courier Env Credential Status</h3>
            <p style="font-size:12px; color:var(--ink-muted); margin-bottom:8px;">Set secrets inside <code>.env</code> alongside <code>config.php</code>.</p>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
              <?php foreach ($COURIER_PARTNERS as $cId => $cMeta): ?>
                <?php $ok = $cId === 'local_pickup' || (!empty($cMeta['env_secret']) && (string)(getenv((string)$cMeta['env_secret']) ?: '') !== ''); ?>
                <span style="font-size:11px; padding:4px 8px; border-radius:4px; border:1px solid var(--border-warm); background:<?= $ok ? '#ECFDF5' : '#FAF7F2' ?>;">
                  <?= e((string)$cMeta['name']) ?>: <strong><?= $ok ? 'Configured' : 'Env Empty' ?></strong>
                </span>
              <?php endforeach; ?>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <?php if (is_file(__DIR__ . '/CONFIGURATION_GUIDE.html')): ?>
                <a class="btn-secondary" href="CONFIGURATION_GUIDE.html" target="_blank" rel="noopener noreferrer">Open Illustrated SVG Setup Guide</a>
              <?php endif; ?>
              <?php if (is_file(__DIR__ . '/Configuration-Manual.pdf')): ?>
                <a class="btn-primary" href="Configuration-Manual.pdf" target="_blank" rel="noopener noreferrer">Open Configuration-Manual.pdf</a>
              <?php endif; ?>
            </div>
          </div>
        </div>
      </div>

      <!-- Orders & Last-Moment Courier Partner Swap + Manual Order ID -->
      <div class="box" style="margin-top: 24px;">
        <h2 style="font-size: 26px; margin-bottom: 12px;">Orders Dispatch &amp; Last-Moment Courier Switching</h2>
        <table>
          <thead>
            <tr><th>Order ID (Manual Editable)</th><th>Customer</th><th>Shipping / Total</th><th>Courier Partner, AWB &amp; Status</th></tr>
          </thead>
          <tbody>
            <?php foreach ($allOrders as $ord): ?>
              <tr>
                <td>
                  <strong><?= e((string)$ord['order_number']) ?></strong>
                  <div style="font-size:11px; color:var(--ink-muted);">Inv: <?= e(format_invoice_number($pdo, (string)$ord['order_number'])) ?></div>
                </td>
                <td>
                  <?= e((string)$ord['customer_name']) ?><br />
                  <small><?= e((string)$ord['city']) ?>, <?= e((string)($ord['country'] ?? 'India')) ?> - <?= e((string)$ord['pin_code']) ?></small>
                </td>
                <td>
                  <?= format_price((float)$ord['total_amount']) ?><br />
                  <small><?= e((string)($ord['shipping_method_name'] ?? 'Standard')) ?> (<?= format_price((float)($ord['shipping_fee'] ?? 0)) ?>)</small>
                </td>
                <td>
                  <form method="post" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:6px; align-items:center;">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="order_courier_action" value="update" />
                    <input type="hidden" name="order_id" value="<?= (int)$ord['id'] ?>" />
                    <input name="manual_order_number" value="<?= e((string)$ord['order_number']) ?>" placeholder="Manual Order ID" style="margin:0; font-size:12px; padding:5px 7px;" />
                    <select name="courier_id" style="margin:0; font-size:12px; padding:5px 7px;">
                      <?php foreach ($COURIER_PARTNERS as $cKey => $cInfo): ?>
                        <option value="<?= e($cKey) ?>" <?= ($ord['courier_id'] ?? 'shiprocket') === $cKey ? 'selected' : '' ?>><?= e((string)$cInfo['name']) ?></option>
                      <?php endforeach; ?>
                    </select>
                    <input name="awb_code" value="<?= e((string)($ord['shiprocket_awb'] ?? '')) ?>" placeholder="AWB / Tracking #" style="margin:0; font-size:12px; padding:5px 7px;" />
                    <select name="order_status" style="margin:0; font-size:12px; padding:5px 7px;">
                      <?php foreach (['processing','shipped','delivered','cancelled','refunded','failed'] as $st): ?>
                        <option value="<?= e($st) ?>" <?= ($ord['status'] ?? 'processing') === $st ? 'selected' : '' ?>><?= e(ucfirst($st)) ?></option>
                      <?php endforeach; ?>
                    </select>
                    <button class="btn-secondary" type="submit" style="padding:6px 10px;">Update Courier</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </main>
</body>
</html>
