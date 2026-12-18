<?php
/* Outils partagés de l'espace « Modifier le site ». Rien à changer ici. */
declare(strict_types=1);

const RACINE = __DIR__ . '/..';                       // dossier du site (public_html)
define('F_DATA', (function () {
  $hors = dirname(__DIR__, 2) . '/sunstair-admin';      // hors du site si l'hébergeur le permet
  if (is_dir($hors) || @mkdir($hors, 0700, true)) return $hors;
  $ici = __DIR__ . '/donnees';                          // sinon ici, protégé par .htaccess
  if (!is_dir($ici)) @mkdir($ici, 0700, true);
  return $ici;
})());
define('F_MDP', F_DATA . '/mot-de-passe.php');
/* Code d'installation : fichier déposé par FTP, jamais en ligne publique. Supprimé après création du mot de passe. */
define('F_CODE', F_DATA . '/code-installation.txt');
define('F_BR', F_DATA . '/brouillon.json');
define('F_PUB', F_DATA . '/publie.json');
define('F_VERS', F_DATA . '/versions');
define('F_ECH', F_DATA . '/essais.json');
const D_IMG = RACINE . '/images/site';
const U_IMG = '/images/site/';

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('sunstair_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function h(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function csrf(): string { return '<input type="hidden" name="c" value="' . h($_SESSION['csrf']) . '">'; }
function verif_csrf(): void {
  if (!hash_equals($_SESSION['csrf'], (string)($_POST['c'] ?? ''))) { http_response_code(400); exit('Session expirée. Rechargez la page.'); }
}
function verif_csrf_get(): void {
  if (!hash_equals($_SESSION['csrf'], (string)($_GET['c'] ?? ''))) { http_response_code(400); exit('Lien expiré.'); }
}
function aller(string $vue, string $flash = ''): never {
  if ($flash !== '') $_SESSION['flash'] = $flash;
  header('Location: ./' . ($vue === 'accueil' ? '' : '?v=' . rawurlencode($vue))); exit;
}
function ecrire(string $f, string $txt): void {
  $tmp = $f . '.tmp' . bin2hex(random_bytes(4));
  if (file_put_contents($tmp, $txt, LOCK_EX) === false || !rename($tmp, $f)) {
    @unlink($tmp); http_response_code(500); exit('Écriture impossible : vérifiez les droits du dossier ' . h(basename(dirname($f))) . '.');
  }
}
function propre(string $s): string {
  $s = str_replace(["\r\n", "\r"], "\n", $s);
  $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s) ?? '';
  return trim(preg_replace('/\s+/u', ' ', $s) ?? '');
}

/* Limite des essais de mot de passe : 5 essais, puis 15 minutes d'attente */
function ip_cle(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|sunstair'); }
function essais(): array { return is_file(F_ECH) ? (json_decode((string)file_get_contents(F_ECH), true) ?: []) : []; }
function attente(): int {
  $e = essais()[ip_cle()] ?? null;
  if (!$e || $e['n'] < 5) return 0;
  $r = $e['t'] + 900 - time();
  return max(0, $r);
}
function echec(): void {
  $a = essais(); $k = ip_cle();
  $e = $a[$k] ?? ['n' => 0, 't' => time()];
  if (time() - $e['t'] > 900) $e = ['n' => 0, 't' => time()];
  $e['n']++; $e['t'] = time(); $a[$k] = $e;
  foreach ($a as $kk => $v) if (time() - $v['t'] > 86400) unset($a[$kk]);
  ecrire(F_ECH, json_encode($a));
}
function echecs_reset(): void { $a = essais(); unset($a[ip_cle()]); ecrire(F_ECH, json_encode($a)); }

/* Données */
function champs(): array { return json_decode((string)file_get_contents(__DIR__ . '/champs.json'), true); }
function vide(): array { return ['pages' => ['index.html' => ['textes' => [], 'photos' => [], 'faq' => []], 'drive.html' => ['textes' => [], 'photos' => []]], 'coord' => []]; }
function lire_json(string $f): array {
  $d = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : [];
  return array_replace_recursive(vide(), $d);
}
function publie(): array { return lire_json(F_PUB); }
function brouillon(): array { return is_file(F_BR) ? lire_json(F_BR) : publie(); }
function sauver_brouillon(array $b): void { ecrire(F_BR, json_encode($b, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)); }
function norme($x) {
  if (!is_array($x)) return $x;
  $o = [];
  foreach ($x as $k => $v) { $v = norme($v); if ($v === [] || $v === '' || $v === null) continue; $o[$k] = $v; }
  if (array_keys($o) !== range(0, count($o) - 1)) ksort($o);
  return $o;
}
function count_modifs(array $c): int {
  $c = array_replace_recursive(vide(), $c); $n = 0;
  foreach ($c['pages'] as $p) $n += count($p['textes'] ?? []) + count($p['photos'] ?? []) + (empty($p['faq']) ? 0 : 1);
  return $n + count(array_filter($c['coord'] ?? []));
}
function publier(array $c): void {
  if (!is_dir(F_VERS)) mkdir(F_VERS, 0700, true);
  $avant = publie();
  $nom = F_VERS . '/v-' . (new DateTime('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d-His') . '.json';
  if (file_exists($nom)) $nom = substr($nom, 0, -5) . '-' . bin2hex(random_bytes(2)) . '.json';
  ecrire($nom, json_encode($avant, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
  $c = norme($c);
  ecrire(F_PUB, json_encode($c, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
  sauver_brouillon(array_replace_recursive(vide(), $c));
  $js = "/* Généré par l'espace « Modifier le site ». Ne pas modifier à la main. */\nwindow.CONTENU = "
      . json_encode($c ?: new stdClass(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . ";\n";
  ecrire(RACINE . '/contenu.js', $js);
}
function faq_origine(array $ch): array { foreach ($ch['pages'] as $p) if (!empty($p['faq'])) return $p['faq']; return []; }
function section_nom(array $ch, string $pg, string $id): string {
  foreach ($ch['pages'] as $p) if ($p['page'] === $pg) foreach ($p['sections'] as $s) if ($s['id'] === $id) return $s['nom'];
  return '';
}
function url_site(string $src): string { return $src !== '' && $src[0] === '/' ? '..' . $src : '../' . $src; }

/* Envoi de photo : vérifie le vrai format, renomme, refuse le reste */
function televerser(array $f): string {
  if (($f['error'] ?? 1) !== UPLOAD_ERR_OK) return 'ERREUR:L\'envoi de la photo a échoué. Réessayez.';
  if ($f['size'] > 4 * 1024 * 1024) return 'ERREUR:Photo trop lourde (4 Mo maximum).';
  $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
  $info = @getimagesize($f['tmp_name']);
  if (!isset($types[$mime]) || !$info || $info[0] < 200 || $info[1] < 150) return 'ERREUR:Format refusé : JPG, PNG ou WebP, au moins 200 × 150 pixels.';
  if (!is_dir(D_IMG)) mkdir(D_IMG, 0755, true);
  $nom = date('Ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $types[$mime];
  if (!move_uploaded_file($f['tmp_name'], D_IMG . '/' . $nom)) return 'ERREUR:Impossible d\'enregistrer la photo sur le serveur.';
  @chmod(D_IMG . '/' . $nom, 0644);
  return U_IMG . $nom;
}

function faq_bloc($k, string $q, string $r): void {
  echo '<div class="fq"><label>Question<textarea name="fq[' . h((string)$k) . ']" rows="2">' . h($q) . '</textarea></label><label>Réponse<textarea name="fr[' . h((string)$k) . ']" rows="4">' . h($r) . '</textarea></label><button type="button" class="lien" onclick="this.closest(\'.fq\').remove()">Supprimer cette question</button></div>';
}

function entete(string $titre, bool $retour = false, string $flash = ''): void {
  echo '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' . h($titre) . ' · SunStair</title><link rel="stylesheet" href="admin.css"></head><body><header><span class="logo"><img src="../logo.svg" alt="SunStair"></span>' . ($retour ? '<a class="ret" href="./">‹ Retour</a>' : '') . '</header><main><h1>' . h($titre) . '</h1>';
  if ($flash !== '') echo '<p class="flash" role="status">' . h($flash) . '</p>';
}
function pied(): void {
  echo '</main><script>
document.querySelectorAll("textarea").forEach(function(t){function a(){t.style.height="auto";t.style.height=(t.scrollHeight+2)+"px"}t.addEventListener("input",function(){a();var c=t.closest(".ch");if(c)c.classList.toggle("mod",t.value.trim()!==t.dataset.o)});a();document.querySelectorAll("details").forEach(function(d){d.addEventListener("toggle",function(){d.querySelectorAll("textarea").forEach(function(x){x.style.height="auto";x.style.height=(x.scrollHeight+2)+"px"})})})});
var nf=0;function ajoutFaq(){var m=document.getElementById("faq-modele").innerHTML.replace(/__K__/g,"n"+(nf++));var d=document.createElement("div");d.innerHTML=m;document.getElementById("faq").appendChild(d.firstElementChild)}
var sale=false;document.querySelectorAll("form.ed").forEach(function(f){f.addEventListener("input",function(){sale=true});f.addEventListener("submit",function(){sale=false})});window.addEventListener("beforeunload",function(e){if(sale){e.preventDefault();e.returnValue=""}});
</script></body></html>';
}
