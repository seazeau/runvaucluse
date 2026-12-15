<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
    exit;
}

// Honeypot anti-spam
if (!empty($data['_honey'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$courseNom = trim((string)($data['courseNom'] ?? ''));
$dateCourse = trim((string)($data['dateCourse'] ?? 'Non précisée'));
$pack = trim((string)($data['packLabel'] ?? $data['pack'] ?? ''));
$organisateurNom = trim((string)($data['organisateurNom'] ?? ''));
$email = trim((string)($data['email'] ?? ''));
$telephone = trim((string)($data['telephone'] ?? 'Non renseigné'));
$message = trim((string)($data['message'] ?? ''));

if ($courseNom === '' || $organisateurNom === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Champs requis invalides']);
    exit;
}

// Prevent header injection
$safeEmail = str_replace(["\r", "\n"], '', $email);
$safeCourse = str_replace(["\r", "\n"], ' ', $courseNom);
$safePack = str_replace(["\r", "\n"], ' ', $pack);

$to = 'contact@runvaucluse.fr';
$subject = "=?UTF-8?B?" . base64_encode("[Espace Organisateur] {$safeCourse} - {$safePack}") . "?=";

$body = "NOUVELLE DEMANDE ESPACE ORGANISATEUR - RUNVAUCLUSE.FR\n"
      . "====================================================\n\n"
      . "Course / Entreprise : {$courseNom}\n"
      . "Date prévue         : {$dateCourse}\n"
      . "Formule souhaitée   : {$pack}\n"
      . "Contact             : {$organisateurNom}\n"
      . "Email               : {$safeEmail}\n"
      . "Téléphone           : {$telephone}\n\n"
      . "Message :\n{$message}\n";

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: RunVaucluse <contact@runvaucluse.fr>',
    "Reply-To: {$safeEmail}",
    'X-Mailer: RunVaucluse-B2B'
];

$sent = @mail($to, $subject, $body, implode("\r\n", $headers));

if ($sent) {
    echo json_encode(['ok' => true]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Mail send failed']);
}
