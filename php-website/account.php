<?php
require_once __DIR__ . '/config.php';

if (isset($_GET['logout'])) {
    unset($_SESSION['customer_id'], $_SESSION['customer_name'], $_SESSION['customer_email'], $_SESSION['pending_2fa_cust_id']);
    header('Location: account.php');
    exit;
}

$cms = get_homepage_cms($pdo);
$authCfg = $cms['auth'] ?? default_auth_security();
$error = '';
$notice = '';
$mode = (string)($_GET['mode'] ?? 'login');

// Initiate Google / Microsoft SSO redirect
if (isset($_GET['oauth']) && in_array($_GET['oauth'], ['google', 'microsoft'], true)) {
    $provider = (string)$_GET['oauth'];
    $enabled = $provider === 'google' ? !empty($authCfg['googleLoginEnabled']) : !empty($authCfg['microsoftLoginEnabled']);
    if (!$enabled) {
        $error = ucfirst($provider) . ' login has been disabled by the store administrator.';
    } else {
        $authUrl = get_php_oauth_authorize_url($provider, 'customer', 'account.php?oauth_callback=' . $provider);
        if (!$authUrl) {
            $error = ucfirst($provider) . ' OAuth keys are not configured on the server environment.';
        } else {
            header('Location: ' . $authUrl);
            exit;
        }
    }
}

// Handle Google / Microsoft OAuth Callback
if (isset($_GET['oauth_callback']) && in_array($_GET['oauth_callback'], ['google', 'microsoft'], true)) {
    $provider = (string)$_GET['oauth_callback'];
    $state = (string)($_GET['state'] ?? '');
    $code = (string)($_GET['code'] ?? '');
    if ($code === '' || empty($_SESSION['oauth_state']) || !hash_equals((string)$_SESSION['oauth_state'], $state)) {
        $error = 'OAuth state validation failed. Please try signing in again.';
    } else {
        unset($_SESSION['oauth_state']);
        $profile = exchange_php_oauth_user($provider, $code, 'account.php?oauth_callback=' . $provider);
        if (!$profile) {
            $error = 'Could not verify account with ' . ucfirst($provider) . '.';
        } else {
            $stmt = $pdo->prepare("SELECT * FROM customers WHERE email = ?");
            $stmt->execute([$profile['email']]);
            $cust = $stmt->fetch();
            if ($cust && !empty($cust['account_disabled'])) {
                $error = 'This account has been disabled by the store administrator.';
            } else {
                if (!$cust) {
                    $randomHash = password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT);
                    $pdo->prepare("INSERT INTO customers (name, email, phone, password_hash, auth_provider) VALUES (?, ?, '', ?, ?)")
                        ->execute([$profile['name'], $profile['email'], $randomHash, $provider]);
                    $custId = (int)$pdo->lastInsertId();
                    $stmt = $pdo->prepare("SELECT * FROM customers WHERE id = ?");
                    $stmt->execute([$custId]);
                    $cust = $stmt->fetch();
                }
                if (!empty($authCfg['authenticatorAppEnabled']) && !empty($cust['totp_enabled']) && !empty($cust['totp_secret'])) {
                    $_SESSION['pending_2fa_cust_id'] = (int)$cust['id'];
                    $mode = 'totp_challenge';
                    $notice = 'Enter the 6-digit code from your Authenticator App.';
                } else {
                    $_SESSION['customer_id'] = (int)$cust['id'];
                    $_SESSION['customer_name'] = $cust['name'];
                    $_SESSION['customer_email'] = $cust['email'];
                    header('Location: account.php');
                    exit;
                }
            }
        }
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    verify_csrf();
    $action = (string)$_POST['action'];
    $email = strtolower(trim((string)($_POST['email'] ?? '')));

    if ($action === 'register') {
        $name = trim((string)($_POST['name'] ?? ''));
        $phone = trim((string)($_POST['phone'] ?? ''));
        $pass = (string)($_POST['password'] ?? '');
        if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6) {
            $error = 'Enter your name, a valid email address, and password (6+ characters).';
            $mode = 'register';
        } else {
            $exists = $pdo->prepare("SELECT id FROM customers WHERE email = ?");
            $exists->execute([$email]);
            if ($exists->fetch()) {
                $error = 'An account with this email already exists.';
                $mode = 'register';
            } else {
                $hash = password_hash($pass, PASSWORD_DEFAULT);
                $pdo->prepare("INSERT INTO customers (name, email, phone, password_hash, auth_provider) VALUES (?, ?, ?, ?, 'email')")
                    ->execute([$name, $email, $phone, $hash]);
                $_SESSION['customer_id'] = (int)$pdo->lastInsertId();
                $_SESSION['customer_name'] = $name;
                $_SESSION['customer_email'] = $email;
                header('Location: account.php');
                exit;
            }
        }
    } elseif ($action === 'login') {
        $pass = (string)($_POST['password'] ?? '');
        $stmt = $pdo->prepare("SELECT * FROM customers WHERE email = ?");
        $stmt->execute([$email]);
        $cust = $stmt->fetch();
        if ($cust && !empty($cust['account_disabled'])) {
            $error = 'This account has been disabled by the store administrator.';
            $mode = 'login';
        } elseif ($cust && password_verify($pass, $cust['password_hash'])) {
            if (!empty($authCfg['authenticatorAppEnabled']) && !empty($cust['totp_enabled']) && !empty($cust['totp_secret'])) {
                $_SESSION['pending_2fa_cust_id'] = (int)$cust['id'];
                $mode = 'totp_challenge';
                $notice = 'Enter the 6-digit code from your Authenticator App.';
            } else {
                $_SESSION['customer_id'] = (int)$cust['id'];
                $_SESSION['customer_name'] = $cust['name'];
                $_SESSION['customer_email'] = $cust['email'];
                header('Location: account.php');
                exit;
            }
        } else {
            $error = 'Invalid email ID or password.';
            $mode = 'login';
        }
    } elseif ($action === 'totp_verify') {
        $code = trim((string)($_POST['totp_code'] ?? ''));
        $cid = (int)($_SESSION['pending_2fa_cust_id'] ?? 0);
        $stmt = $pdo->prepare("SELECT * FROM customers WHERE id = ?");
        $stmt->execute([$cid]);
        $cust = $stmt->fetch();
        if (!$cust || !empty($cust['account_disabled'])) {
            $error = 'Session expired or account disabled.';
            $mode = 'login';
        } elseif (!verify_totp_code((string)$cust['totp_secret'], $code)) {
            $error = 'Incorrect 6-digit Authenticator App code.';
            $mode = 'totp_challenge';
        } else {
            unset($_SESSION['pending_2fa_cust_id']);
            $_SESSION['customer_id'] = (int)$cust['id'];
            $_SESSION['customer_name'] = $cust['name'];
            $_SESSION['customer_email'] = $cust['email'];
            header('Location: account.php');
            exit;
        }
    } elseif ($action === 'recovery_send_otp') {
        $stmt = $pdo->prepare("SELECT id, name, account_disabled FROM customers WHERE email = ?");
        $stmt->execute([$email]);
        $cust = $stmt->fetch();
        if ($cust && empty($cust['account_disabled'])) {
            $otp = (string)random_int(100000, 999999);
            $otpHash = hash('sha256', $otp);
            $expiryMins = max(3, min(30, (int)($authCfg['otpTemplate']['expiryMinutes'] ?? 10)));
            $expires = date('Y-m-d H:i:s', time() + $expiryMins * 60);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'totp_recovery'")->execute([$email]);
            $pdo->prepare("INSERT INTO password_resets (email, role, purpose, otp_hash, expires_at) VALUES (?, 'customer', 'totp_recovery', ?, ?)")
                ->execute([$email, $otpHash, $expires]);
            $rendered = render_otp_email($authCfg['otpTemplate'], [
                'name' => (string)$cust['name'],
                'otp' => $otp,
                'purpose' => 'Authenticator App Recovery (Mobile Lost)',
                'storeName' => 'Advitya Sanatani Store',
            ]);
            send_store_email($email, $rendered['subject'], $rendered['text'], $rendered['html']);
        }
        $_SESSION['recovery_email'] = $email;
        $notice = 'If an active account matches that email ID, a 6-digit Email OTP was dispatched.';
        $mode = 'recovery_otp';
    } elseif ($action === 'recovery_verify_otp') {
        $otp = trim((string)($_POST['otp'] ?? ''));
        $recEmail = strtolower(trim((string)($_POST['email'] ?? ($_SESSION['recovery_email'] ?? ''))));
        $stmt = $pdo->prepare("SELECT otp_hash FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'totp_recovery' AND expires_at > NOW() ORDER BY id DESC LIMIT 1");
        $stmt->execute([$recEmail]);
        $row = $stmt->fetch();
        if (!$row || !hash_equals($row['otp_hash'], hash('sha256', $otp))) {
            $error = 'Invalid or expired Email OTP.';
            $mode = 'recovery_otp';
        } else {
            $newSecret = generate_base32_secret();
            $pdo->prepare("UPDATE customers SET totp_enabled = 0, totp_secret = NULL WHERE email = ?")->execute([$recEmail]);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'totp_recovery'")->execute([$recEmail]);
            $_SESSION['recovery_verified_email'] = $recEmail;
            $_SESSION['recovery_pending_secret'] = $newSecret;
            $notice = 'Email verified & old lost authenticator removed. Add this setup key to your new Authenticator App.';
            $mode = 'recovery_new_totp';
        }
    } elseif ($action === 'recovery_complete') {
        $recEmail = (string)($_SESSION['recovery_verified_email'] ?? '');
        $secret = (string)($_SESSION['recovery_pending_secret'] ?? '');
        $code = trim((string)($_POST['new_totp_code'] ?? ''));
        $skip = !empty($_POST['skip_new_setup']);
        if ($recEmail === '') {
            $error = 'Recovery session expired.';
            $mode = 'login';
        } elseif (!$skip && !verify_totp_code($secret, $code)) {
            $error = 'Enter the valid 6-digit code from your new Authenticator App.';
            $mode = 'recovery_new_totp';
        } else {
            if (!$skip) {
                $pdo->prepare("UPDATE customers SET totp_secret = ?, totp_enabled = 1 WHERE email = ?")->execute([$secret, $recEmail]);
            }
            unset($_SESSION['recovery_verified_email'], $_SESSION['recovery_pending_secret'], $_SESSION['recovery_email'], $_SESSION['pending_2fa_cust_id']);
            $stmt = $pdo->prepare("SELECT * FROM customers WHERE email = ?");
            $stmt->execute([$recEmail]);
            $cust = $stmt->fetch();
            if ($cust && empty($cust['account_disabled'])) {
                $_SESSION['customer_id'] = (int)$cust['id'];
                $_SESSION['customer_name'] = $cust['name'];
                $_SESSION['customer_email'] = $cust['email'];
            }
            header('Location: account.php');
            exit;
        }
    } elseif ($action === 'forgot') {
        $stmt = $pdo->prepare("SELECT id, name FROM customers WHERE email = ?");
        $stmt->execute([$email]);
        $cust = $stmt->fetch();
        if ($cust) {
            $otp = (string)random_int(100000, 999999);
            $otpHash = hash('sha256', $otp);
            $expires = date('Y-m-d H:i:s', time() + 900);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'password_reset'")->execute([$email]);
            $pdo->prepare("INSERT INTO password_resets (email, role, purpose, otp_hash, expires_at) VALUES (?, 'customer', 'password_reset', ?, ?)")
                ->execute([$email, $otpHash, $expires]);
            $rendered = render_otp_email($authCfg['otpTemplate'], [
                'name' => (string)$cust['name'],
                'otp' => $otp,
                'purpose' => 'Password Reset Verification',
                'storeName' => 'Advitya Sanatani Store',
            ]);
            send_store_email($email, $rendered['subject'], $rendered['text'], $rendered['html']);
        }
        $notice = 'If an account exists for that email ID, a 6-digit reset code has been dispatched via email.';
        $mode = 'reset';
    } elseif ($action === 'reset') {
        $otp = trim((string)($_POST['otp'] ?? ''));
        $newPass = (string)($_POST['new_password'] ?? '');
        $stmt = $pdo->prepare("SELECT otp_hash FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'password_reset' AND expires_at > NOW() ORDER BY id DESC LIMIT 1");
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if (!$row || !hash_equals($row['otp_hash'], hash('sha256', $otp)) || strlen($newPass) < 6) {
            $error = 'Invalid/expired reset code or password shorter than 6 characters.';
            $mode = 'reset';
        } else {
            $hash = password_hash($newPass, PASSWORD_DEFAULT);
            $pdo->prepare("UPDATE customers SET password_hash = ? WHERE email = ?")->execute([$hash, $email]);
            $pdo->prepare("DELETE FROM password_resets WHERE email = ? AND role = 'customer' AND purpose = 'password_reset'")->execute([$email]);
            $notice = 'Password updated successfully. Please sign in.';
            $mode = 'login';
        }
    } elseif ($action === 'enable_totp_start' && !empty($_SESSION['customer_id'])) {
        $_SESSION['cust_pending_totp'] = generate_base32_secret();
    } elseif ($action === 'enable_totp_confirm' && !empty($_SESSION['customer_id'])) {
        $sec = (string)($_SESSION['cust_pending_totp'] ?? '');
        $code = trim((string)($_POST['code'] ?? ''));
        if ($sec !== '' && verify_totp_code($sec, $code)) {
            $pdo->prepare("UPDATE customers SET totp_secret = ?, totp_enabled = 1 WHERE id = ?")->execute([$sec, (int)$_SESSION['customer_id']]);
            unset($_SESSION['cust_pending_totp']);
            $notice = 'Authenticator App 2FA activated.';
        } else {
            $error = 'Authenticator code did not match.';
        }
    } elseif ($action === 'disable_totp' && !empty($_SESSION['customer_id'])) {
        $pdo->prepare("UPDATE customers SET totp_enabled = 0, totp_secret = NULL WHERE id = ?")->execute([(int)$_SESSION['customer_id']]);
        unset($_SESSION['cust_pending_totp']);
        $notice = 'Authenticator App 2FA disabled.';
    }
}

$isSignedIn = !empty($_SESSION['customer_id']);
$currentCustomer = null;
$myOrders = [];
if ($isSignedIn) {
    $stmt = $pdo->prepare("SELECT * FROM customers WHERE id = ?");
    $stmt->execute([(int)$_SESSION['customer_id']]);
    $currentCustomer = $stmt->fetch();
    if (!$currentCustomer || !empty($currentCustomer['account_disabled'])) {
        unset($_SESSION['customer_id'], $_SESSION['customer_name'], $_SESSION['customer_email']);
        $isSignedIn = false;
        $error = 'Your account session ended or access was disabled.';
    } elseif (!empty($currentCustomer['email'])) {
        $stmt2 = $pdo->prepare("SELECT * FROM orders WHERE email = ? ORDER BY id DESC");
        $stmt2->execute([$currentCustomer['email']]);
        $myOrders = $stmt2->fetchAll();
    }
}
$cartCount = array_sum($_SESSION['cart'] ?? []);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Customer Account — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <header class="navbar">
    <div class="container navbar-inner">
      <a class="brand" href="index.php">Advitya Sanatani</a>
      <nav class="nav-links">
        <a href="index.php">Collection</a>
        <a href="track.php">Track Order</a>
        <a href="about.php">About</a>
        <a href="contact.php">Contact</a>
        <a href="admin.php">Admin</a>
      </nav>
      <a class="btn-primary" href="cart.php">Bag (<?= (int)$cartCount ?>)</a>
    </div>
  </header>

  <main class="container" style="padding: 40px 24px;">
    <?php if ($isSignedIn && $currentCustomer): ?>
      <div class="box" style="margin-bottom: 24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size: 32px; margin-bottom: 4px;">Namaste, <?= e((string)$currentCustomer['name']) ?></h1>
          <p style="font-size: 13px; color: var(--ink-muted);">
            <?= e((string)$currentCustomer['email']) ?> · Provider: <?= e(strtoupper((string)($currentCustomer['auth_provider'] ?? 'email'))) ?>
          </p>
        </div>
        <a class="btn-secondary" href="account.php?logout=1">Sign Out</a>
      </div>

      <?php if ($notice): ?><div class="prepaid-box" style="margin-bottom:18px;"><?= e($notice) ?></div><?php endif; ?>
      <?php if ($error): ?><p style="color: var(--accent-crimson); font-size: 13px; margin-bottom:14px;"><?= e($error) ?></p><?php endif; ?>

      <div class="box" style="margin-bottom: 24px;">
        <h2 style="font-size: 22px; margin-bottom: 8px;">Authenticator App Security (2FA)</h2>
        <?php if (!empty($currentCustomer['totp_enabled'])): ?>
          <p style="font-size:13px; color:#2E6F40; margin-bottom:12px;">Active — 6-digit Authenticator code required on sign-in.</p>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="disable_totp" />
            <button class="btn-secondary" type="submit">Disable Authenticator</button>
          </form>
        <?php elseif (!empty($_SESSION['cust_pending_totp'])): ?>
          <p style="font-size:13px; margin-bottom:10px;">
            Enter this Base32 key into Google Authenticator / Microsoft Authenticator:<br />
            <code style="font-size:15px; font-weight:bold;"><?= e((string)$_SESSION['cust_pending_totp']) ?></code>
          </p>
          <form method="post" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="enable_totp_confirm" />
            <input required maxlength="6" name="code" placeholder="6-digit code" style="max-width:160px;" />
            <button class="btn-primary" type="submit">Verify &amp; Activate</button>
          </form>
        <?php else: ?>
          <p style="font-size:13px; color:var(--ink-muted); margin-bottom:12px;">Link Google Authenticator, Microsoft Authenticator, or Authy for extra protection.</p>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="enable_totp_start" />
            <button class="btn-primary" type="submit">Register Authenticator App</button>
          </form>
        <?php endif; ?>
      </div>

      <div class="box">
        <h2 style="font-size: 24px; margin-bottom: 12px;">Your Orders (<?= count($myOrders) ?>)</h2>
        <?php if (empty($myOrders)): ?>
          <p style="font-size: 14px; color: var(--ink-muted);">No orders found for this email yet.</p>
        <?php else: ?>
          <table>
            <thead><tr><th>Order ID</th><th>Status</th><th>Gateway</th><th>Total</th><th>AWB</th></tr></thead>
            <tbody>
              <?php foreach ($myOrders as $o): ?>
                <tr>
                  <td><?= e($o['order_number']) ?></td>
                  <td><?= e($o['status']) ?></td>
                  <td><?= e($o['payment_gateway']) ?></td>
                  <td><?= format_price((float)$o['total_amount']) ?></td>
                  <td><?= e((string)($o['shiprocket_awb'] ?: 'Pending dispatch')) ?></td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        <?php endif; ?>
      </div>
    <?php else: ?>
      <div class="box" style="max-width: 480px; margin: 20px auto;">
        <div style="display:flex; gap:8px; margin-bottom:18px;">
          <a class="<?= $mode === 'login' ? 'btn-primary' : 'btn-secondary' ?>" href="account.php?mode=login">Sign In</a>
          <a class="<?= $mode === 'register' ? 'btn-primary' : 'btn-secondary' ?>" href="account.php?mode=register">Create Account</a>
        </div>
        <?php if ($notice): ?><div class="prepaid-box"><?= e($notice) ?></div><?php endif; ?>
        <?php if ($error): ?><p style="color: var(--accent-crimson); font-size: 13px;"><?= e($error) ?></p><?php endif; ?>

        <?php if (in_array($mode, ['login', 'register'], true) && (!empty($authCfg['googleLoginEnabled']) || !empty($authCfg['microsoftLoginEnabled']))): ?>
          <div style="display:grid; gap:8px; margin-bottom:16px;">
            <?php if (!empty($authCfg['googleLoginEnabled'])): ?>
              <a class="btn-secondary" style="text-align:center;" href="account.php?oauth=google">Continue with Google</a>
            <?php endif; ?>
            <?php if (!empty($authCfg['microsoftLoginEnabled'])): ?>
              <a class="btn-secondary" style="text-align:center;" href="account.php?oauth=microsoft">Continue with Microsoft</a>
            <?php endif; ?>
          </div>
        <?php endif; ?>

        <?php if ($mode === 'register'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="register" />
            <label>Full Name *</label><input required name="name" />
            <label>Email ID *</label><input required type="email" name="email" />
            <label>Phone Number</label><input type="tel" name="phone" />
            <label>Create Password (6+ chars) *</label><input required type="password" minlength="6" name="password" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Create Account</button>
          </form>
        <?php elseif ($mode === 'totp_challenge'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="totp_verify" />
            <label>6-Digit Authenticator App Code *</label><input required maxlength="6" name="totp_code" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Verify &amp; Sign In</button>
          </form>
          <p style="margin-top:12px; font-size:13px;"><a href="account.php?mode=recovery_email">Mobile lost? Verify via Email OTP &amp; register new authenticator</a></p>
        <?php elseif ($mode === 'recovery_email'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="recovery_send_otp" />
            <label>Registered Email ID *</label><input required type="email" name="email" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Send Online Email OTP</button>
          </form>
        <?php elseif ($mode === 'recovery_otp'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="recovery_verify_otp" />
            <label>Email ID *</label><input required type="email" name="email" value="<?= e((string)($_SESSION['recovery_email'] ?? '')) ?>" />
            <label>6-Digit Email OTP *</label><input required maxlength="6" name="otp" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Verify OTP &amp; Setup New Authenticator</button>
          </form>
        <?php elseif ($mode === 'recovery_new_totp'): ?>
          <p style="font-size:13px; margin-bottom:10px;">
            New Authenticator Base32 Key:<br />
            <code style="font-size:15px; font-weight:bold;"><?= e((string)($_SESSION['recovery_pending_secret'] ?? '')) ?></code>
          </p>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="recovery_complete" />
            <label>Enter 6-Digit Code from New Authenticator *</label><input required maxlength="6" name="new_totp_code" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Activate New Authenticator &amp; Sign In</button>
          </form>
        <?php elseif ($mode === 'forgot'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="forgot" />
            <label>Registered Email ID *</label><input required type="email" name="email" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Send Reset Code via Email</button>
          </form>
        <?php elseif ($mode === 'reset'): ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="reset" />
            <label>Email ID *</label><input required type="email" name="email" />
            <label>6-Digit Verification Code *</label><input required maxlength="6" name="otp" />
            <label>New Password (6+ chars) *</label><input required type="password" minlength="6" name="new_password" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Update Password</button>
          </form>
        <?php else: ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="login" />
            <label>Email ID *</label><input required type="email" name="email" />
            <label>Password *</label><input required type="password" name="password" />
            <button class="btn-primary" type="submit" style="width:100%; margin-top:16px;">Sign In</button>
          </form>
          <p style="margin-top:12px; font-size:13px;"><a href="account.php?mode=forgot">Forgot Password?</a> · <a href="account.php?mode=recovery_email">Lost Mobile / Authenticator Recovery</a></p>
        <?php endif; ?>
      </div>
    <?php endif; ?>
  </main>
</body>
</html>
