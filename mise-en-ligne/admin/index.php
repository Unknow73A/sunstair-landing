<?php
/* SunStair · espace « Modifier le site »
   Modifier les textes, photos et coordonnées de sunstair.fr sans toucher au code.
   Brouillon → Aperçu → Publier. Chaque publication garde l'ancienne version (retour en 1 clic). */
declare(strict_types=1);
require __DIR__ . '/commun.php';

$vue = $_GET['v'] ?? 'accueil';
$msg = '';

/* ---------- Création du mot de passe (première visite) ---------- */
if (!file_exists(F_MDP)) {
  /* Sans code d'installation déposé par FTP, personne ne peut créer le mot de passe. */
  $code = is_file(F_CODE) ? trim((string)file_get_contents(F_CODE)) : '';
  if (strlen($code) < 16) {
    entete('Installation verrouillée');
    echo '<div class="carte"><p>Pour créer le mot de passe, déposez d’abord par FTP un fichier <b>code-installation.txt</b> dans le dossier privé <b>sunstair-admin</b> (à côté de public_html). Écrivez dedans un code d’au moins 16 caractères, puis rechargez cette page.</p></div>';
    pied(); exit;
  }
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && attente()) { $msg = 'Trop d’essais. Réessayez dans quelques minutes.'; }
  elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verif_csrf();
    $a = (string)($_POST['mdp'] ?? ''); $b = (string)($_POST['mdp2'] ?? '');
    if (!hash_equals($code, trim((string)($_POST['code'] ?? '')))) { echec(); $msg = 'Code d’installation incorrect.'; }
    elseif (mb_strlen($a) < 10) $msg = 'Le mot de passe doit faire au moins 10 caractères.';
    elseif ($a !== $b) $msg = 'Les deux mots de passe ne sont pas identiques.';
    else {
      ecrire(F_MDP, "<?php return " . var_export(password_hash($a, PASSWORD_DEFAULT), true) . ";\n");
      @unlink(F_CODE);
      session_regenerate_id(true); $_SESSION['ok'] = true;
      aller('accueil', 'Mot de passe créé. Bienvenue.');
    }
  }
  entete('Créer votre mot de passe');
  echo '<div class="carte"><p>Première visite : choisissez le mot de passe de votre espace. Faites-le tout de suite après la mise en ligne.</p>';
  if ($msg) echo '<p class="err">' . h($msg) . '</p>';
  echo '<form method="post">' . csrf() . '<label>Code d’installation (celui du fichier déposé par FTP)<input type="password" name="code" autocomplete="off" required></label><label>Mot de passe (10 caractères minimum)<input type="password" name="mdp" autocomplete="new-password" required minlength="10"></label>
  <label>Le même, une deuxième fois<input type="password" name="mdp2" autocomplete="new-password" required minlength="10"></label>
  <button class="b1">Créer le mot de passe</button></form></div>';
  pied(); exit;
}

/* ---------- Connexion ---------- */
if ($vue === 'sortir') { verif_csrf_get(); $_SESSION = []; session_destroy(); header('Location: ./'); exit; }
if (empty($_SESSION['ok'])) {
  $att = attente();
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$att) {
    verif_csrf();
    $hash = require F_MDP;
    if (password_verify((string)($_POST['mdp'] ?? ''), $hash)) {
      echecs_reset(); session_regenerate_id(true); $_SESSION['ok'] = true; aller('accueil');
    }
    echec(); $att = attente();
    $msg = 'Mot de passe incorrect.';
  }
  entete('Connexion');
  echo '<div class="carte">';
  if ($att) echo '<p class="err">Trop d\'essais. Réessayez dans ' . (int)ceil($att / 60) . ' min.</p>';
  elseif ($msg) echo '<p class="err">' . h($msg) . '</p>';
  echo '<form method="post">' . csrf() . '<label>Mot de passe<input type="password" name="mdp" autocomplete="current-password" required autofocus></label><button class="b1">Entrer</button></form></div>';
  pied(); exit;
}

/* ---------- Espace connecté ---------- */
$champs = champs();
$br = brouillon();
$pages = ['index.html', 'drive.html'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  verif_csrf();
  $act = $_POST['act'] ?? '';
  if ($act === 'textes') {
    $pg = in_array($_POST['page'] ?? '', $pages, true) ? $_POST['page'] : 'index.html';
    $orig = [];
    foreach ($champs['pages'] as $p) if ($p['page'] === $pg) foreach ($p['sections'] as $s) foreach ($s['textes'] as $t) $orig[] = $t;
    $tx = [];
    foreach ((array)($_POST['t'] ?? []) as $i => $v) {
      $i = (int)$i; if (!isset($orig[$i])) continue;
      $v = propre((string)$v);
      if ($v !== '' && $v !== $orig[$i]) $tx[$orig[$i]] = $v;
    }
    $br['pages'][$pg]['textes'] = $tx;
    if ($pg === 'index.html' && isset($_POST['fq'])) {
      $faq = [];
      foreach ((array)$_POST['fq'] as $k => $q) {
        $q = propre((string)$q); $r = propre((string)($_POST['fr'][$k] ?? ''));
        if ($q !== '' && $r !== '') $faq[] = ['q' => $q, 'r' => $r];
      }
      $br['pages'][$pg]['faq'] = ($faq === faq_origine($champs)) ? [] : $faq;
    }
    sauver_brouillon($br);
    aller($pg === 'drive.html' ? 'drive' : 'restaurants', 'Brouillon enregistré. Regardez l\'aperçu, puis publiez.');
  }
  if ($act === 'coord') {
    $br['coord'] = [
      'tel' => mb_substr(propre((string)($_POST['tel'] ?? '')), 0, 30),
      'email' => mb_substr(propre((string)($_POST['email'] ?? '')), 0, 80),
      'siret' => mb_substr(propre((string)($_POST['siret'] ?? '')), 0, 20),
    ];
    $br['coord'] = array_filter($br['coord'], fn($x) => $x !== '');
    sauver_brouillon($br);
    aller('coord', 'Coordonnées enregistrées dans le brouillon.');
  }
  if ($act === 'photo') {
    $pg = in_array($_POST['page'] ?? '', $pages, true) ? $_POST['page'] : 'index.html';
    $src = (string)($_POST['src'] ?? '');
    $ok = false;
    foreach ($champs['pages'] as $p) if ($p['page'] === $pg) foreach ($p['photos'] as $ph) if ($ph['src'] === $src) $ok = true;
    if (!$ok) aller('photos', 'Photo introuvable.');
    if (!empty($_POST['origine'])) {
      unset($br['pages'][$pg]['photos'][$src]);
    } else {
      $cur = $br['pages'][$pg]['photos'][$src] ?? [];
      if (!empty($_FILES['f']['name'])) {
        $r = televerser($_FILES['f']);
        if (is_string($r) && str_starts_with($r, 'ERREUR:')) aller('photos', substr($r, 7));
        $cur['src'] = $r;
      }
      $alt = propre((string)($_POST['alt'] ?? ''));
      if ($alt !== '') $cur['alt'] = mb_substr($alt, 0, 160);
      if (!empty($cur['src'])) $br['pages'][$pg]['photos'][$src] = $cur;
    }
    sauver_brouillon($br);
    aller('photos', 'Photo enregistrée dans le brouillon.');
  }
  if ($act === 'publier') { publier($br); aller('accueil', 'Publié. Le site est à jour.'); }
  if ($act === 'abandon') { sauver_brouillon(publie()); aller('accueil', 'Brouillon effacé : retour à la version en ligne.'); }
  if ($act === 'restaurer') {
    $f = basename((string)($_POST['f'] ?? ''));
    $c = F_VERS . '/' . $f;
    if (!preg_match('/^v-[0-9-]+\.json$/', $f) || !is_file($c)) aller('historique', 'Version introuvable.');
    $old = json_decode((string)file_get_contents($c), true) ?: [];
    publier($old);
    aller('accueil', 'Ancienne version remise en ligne. La précédente est gardée dans l\'historique.');
  }
}

$flash = $_SESSION['flash'] ?? ''; unset($_SESSION['flash']);
$diff = json_encode(norme($br)) !== json_encode(norme(publie()));

function barre_actions(bool $diff, string $form = ''): void {
  echo '<div class="actions">';
  if ($form) echo '<button class="b1 large" form="' . $form . '">Enregistrer le brouillon</button>';
  echo '<a class="b2" href="../index.html?apercu=1" target="_blank" rel="noopener">Aperçu restaurants</a>';
  echo '<a class="b2" href="../drive.html?apercu=1" target="_blank" rel="noopener">Aperçu magasins</a>';
  if ($diff && !$form) echo '<form method="post" class="large" onsubmit="return confirm(\'Publier ces modifications sur le site ?\')">' . csrf() . '<input type="hidden" name="act" value="publier"><button class="b1">Publier</button></form>';
  echo '</div>';
}

if ($vue === 'restaurants' || $vue === 'drive') {
  $pg = $vue === 'drive' ? 'drive.html' : 'index.html';
  $P = null; foreach ($champs['pages'] as $p) if ($p['page'] === $pg) $P = $p;
  $tx = $br['pages'][$pg]['textes'] ?? [];
  entete($P['titre'], true, $flash);
  echo '<p class="aide">Touchez une partie pour l\'ouvrir. Changez le texte, puis « Enregistrer le brouillon ». Un texte vidé reprend sa version d\'origine.</p>';
  echo '<form method="post" class="ed" id="ed">' . csrf() . '<input type="hidden" name="act" value="textes"><input type="hidden" name="page" value="' . h($pg) . '">';
  $i = 0;
  foreach ($P['sections'] as $s) {
    $nb = 0; foreach ($s['textes'] as $t) if (isset($tx[$t])) $nb++;
    echo '<details><summary>' . h($s['nom']) . ($nb ? ' <span class="pas">' . $nb . ' modifié' . ($nb > 1 ? 's' : '') . '</span>' : '') . '</summary>';
    foreach ($s['textes'] as $t) {
      $v = $tx[$t] ?? $t; $mod = isset($tx[$t]);
      $rows = max(1, min(8, (int)ceil(mb_strlen($v) / 34)));
      echo '<div class="ch' . ($mod ? ' mod' : '') . '"><textarea name="t[' . $i . ']" rows="' . $rows . '" data-o="' . h($t) . '">' . h($v) . '</textarea>';
      if ($mod) echo '<div class="orig">Origine : ' . h($t) . ' <button type="button" class="lien" onclick="var a=this.closest(\'.ch\').querySelector(\'textarea\');a.value=a.dataset.o">Remettre</button></div>';
      echo '</div>';
      $i++;
    }
    echo '</details>';
  }
  if ($pg === 'index.html') {
    $faq = $br['pages'][$pg]['faq'] ?? [];
    if (!$faq) $faq = faq_origine($champs);
    echo '<details><summary>Questions fréquentes</summary><div id="faq">';
    foreach ($faq as $k => $q) faq_bloc($k, $q['q'], $q['r']);
    echo '</div><button type="button" class="b2" onclick="ajoutFaq()">+ Ajouter une question</button><template id="faq-modele">';
    faq_bloc('__K__', '', '');
    echo '</template></details>';
  }
  echo '</form>';
  barre_actions($diff, 'ed');
  pied(); exit;
}

if ($vue === 'photos') {
  entete('Photos', true, $flash);
  echo '<p class="aide">Utilisez vos propres photos ou des dessins libres de droits. Pas de photo de personne réelle ni de logo de marque. JPG, PNG ou WebP, 4 Mo maximum.</p>';
  foreach ($champs['pages'] as $p) foreach ($p['photos'] as $ph) {
    $cur = $br['pages'][$p['page']]['photos'][$ph['src']] ?? null;
    $src = $cur['src'] ?? $ph['src'];
    echo '<form method="post" enctype="multipart/form-data" class="carte ph">' . csrf() . '<input type="hidden" name="act" value="photo"><input type="hidden" name="page" value="' . h($p['page']) . '"><input type="hidden" name="src" value="' . h($ph['src']) . '">';
    echo '<img src="' . h(url_site($src)) . '" alt=""><p class="mut">' . h($p['titre']) . ' · ' . h(section_nom($champs, $p['page'], $ph['sec'])) . ($cur ? ' · <b>modifiée</b>' : '') . '</p>';
    echo '<label>Nouvelle photo<input type="file" name="f" accept="image/jpeg,image/png,image/webp"></label>';
    echo '<label>Description (pour les malvoyants et Google)<input name="alt" value="' . h($cur['alt'] ?? $ph['alt']) . '" maxlength="160"></label>';
    echo '<div class="row"><button class="b1">Enregistrer</button>' . ($cur ? '<button class="b2" name="origine" value="1">Remettre l\'origine</button>' : '') . '</div></form>';
  }
  barre_actions($diff);
  pied(); exit;
}

if ($vue === 'coord') {
  $c = $br['coord'] ?? [];
  entete('Coordonnées', true, $flash);
  echo '<p class="aide">Elles remplacent les cases à compléter sur les deux pages (bandeau d\'inscription et pied de page).</p>';
  echo '<form method="post" class="carte ed" id="co">' . csrf() . '<input type="hidden" name="act" value="coord">
  <label>Téléphone professionnel<input name="tel" inputmode="tel" value="' . h($c['tel'] ?? '') . '" placeholder="06 00 00 00 00"></label>
  <label>E-mail professionnel<input name="email" type="email" value="' . h($c['email'] ?? '') . '" placeholder="contact@sunstair.fr"></label>
  <label>SIRET<input name="siret" inputmode="numeric" value="' . h($c['siret'] ?? '') . '"></label>
  </form>';
  barre_actions($diff, 'co');
  pied(); exit;
}

if ($vue === 'historique') {
  entete('Historique', true, $flash);
  echo '<p class="aide">Chaque publication garde la version d\'avant. Touchez « Remettre » pour la republier : la version actuelle reste gardée ici.</p>';
  $l = glob(F_VERS . '/v-*.json') ?: []; rsort($l);
  if (!$l) echo '<div class="carte"><p>Aucune ancienne version pour l\'instant.</p></div>';
  foreach (array_slice($l, 0, 60) as $f) {
    $b = basename($f);
    $d = DateTime::createFromFormat('Y-m-d-His', substr($b, 2, 17), new DateTimeZone('Europe/Paris'));
    $n = count_modifs(json_decode((string)file_get_contents($f), true) ?: []);
    echo '<form method="post" class="carte vers" onsubmit="return confirm(\'Remettre cette version en ligne ?\')">' . csrf() . '<input type="hidden" name="act" value="restaurer"><input type="hidden" name="f" value="' . h($b) . '"><div><b>' . h($d ? $d->format('d/m/Y à H\hi') : $b) . '</b><span class="mut">' . ($n ? $n . ' modification' . ($n > 1 ? 's' : '') : 'Site d\'origine') . '</span></div><button class="b2">Remettre</button></form>';
  }
  pied(); exit;
}

/* Accueil */
entete('Modifier le site', false, $flash);
$nr = count($br['pages']['index.html']['textes'] ?? []) + (empty($br['pages']['index.html']['faq']) ? 0 : 1);
$nd = count($br['pages']['drive.html']['textes'] ?? []);
$np = count($br['pages']['index.html']['photos'] ?? []) + count($br['pages']['drive.html']['photos'] ?? []);
echo '<div class="etat ' . ($diff ? 'brouillon' : 'ok') . '">' . ($diff ? 'Brouillon en cours, pas encore publié.' : 'Le site en ligne est à jour.') . '</div>';
echo '<nav class="menu">
<a href="?v=restaurants"><b>Page restaurants</b><span>Textes et questions fréquentes' . ($nr ? ' · ' . $nr . ' modifié' . ($nr > 1 ? 's' : '') : '') . '</span></a>
<a href="?v=drive"><b>Page magasins</b><span>Textes de la page drive' . ($nd ? ' · ' . $nd . ' modifié' . ($nd > 1 ? 's' : '') : '') . '</span></a>
<a href="?v=photos"><b>Photos</b><span>Remplacer les photos' . ($np ? ' · ' . $np . ' modifiée' . ($np > 1 ? 's' : '') : '') . '</span></a>
<a href="?v=coord"><b>Coordonnées</b><span>Téléphone, e-mail, SIRET</span></a>
<a href="?v=historique"><b>Historique</b><span>Revenir à une version précédente</span></a>
</nav>';
barre_actions($diff);
if ($diff) echo '<form method="post" class="abandon" onsubmit="return confirm(\'Effacer le brouillon et garder le site actuel ?\')">' . csrf() . '<input type="hidden" name="act" value="abandon"><button class="lien">Effacer le brouillon</button></form>';
echo '<p class="sortie"><a href="?v=sortir&amp;c=' . h($_SESSION['csrf']) . '">Se déconnecter</a></p>';
pied();
