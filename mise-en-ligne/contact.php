<?php
/* SunStair : reçoit le formulaire « Être rappelé » et l'envoie par e-mail.
   À modifier : les deux adresses ci-dessous. */
$DEST = 'contact@sunstair.fr';     // où vous recevez les demandes
$FROM = 'site@sunstair.fr';        // adresse d'envoi (créée chez l'hébergeur)

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{"ok":false}'); }

$d = json_decode(file_get_contents('php://input'), true);
if (!is_array($d)) { http_response_code(400); exit('{"ok":false}'); }

// piège à robots : ce champ caché doit rester vide
if (!empty($d['site'])) { exit('{"ok":true}'); }

$type = in_array($d['type'] ?? '', ['restaurant', 'magasin'], true) ? $d['type'] : 'autre';
$nom  = trim(preg_replace('/[\r\n\t]+/', ' ', (string)($d['commerce'] ?? '')));
$tel  = trim((string)($d['telephone'] ?? ''));
$nom  = mb_substr(strip_tags($nom), 0, 60);
$chif = preg_replace('/\D/', '', $tel);
if (mb_strlen($nom) < 2 || !preg_match('/^\+?[0-9 .\-()]{9,22}$/', $tel) || strlen($chif) < 9 || strlen($chif) > 15) {
  http_response_code(422); exit('{"ok":false}');
}

// limite : 5 envois par heure et par adresse IP
$dir = dirname(__DIR__) . '/sunstair-demandes';
if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
$ipf = $dir . '/ip-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '') . '.txt';
$t = array_filter(@file($ipf, FILE_IGNORE_NEW_LINES) ?: [], fn($x) => time() - (int)$x < 3600);
if (count($t) >= 5) { http_response_code(429); exit('{"ok":false}'); }
$t[] = time(); @file_put_contents($ipf, implode("\n", $t));

// copie de secours hors du dossier public
// une cellule qui commence par = + - @ (ou tabulation) deviendrait une formule dans un tableur
$neutre = fn(string $v): string => preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;
$ligne = [date('c'), $type, $neutre($nom), $neutre($tel)];
$f = fopen($dir . '/demandes.csv', 'a'); if ($f) { fputcsv($f, $ligne, ';'); fclose($f); }

$sujet = '=?UTF-8?B?' . base64_encode('Nouvelle demande SunStair : ' . $nom) . '?=';
$corps = "Type : $type\nCommerce : $nom\nTéléphone : $tel\nDate : " . date('d/m/Y H:i') . "\n";
$ok = mail($DEST, $sujet, $corps, "From: SunStair <$FROM>\r\nContent-Type: text/plain; charset=UTF-8");
echo json_encode(['ok' => (bool)$ok]);
