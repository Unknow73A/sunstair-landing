<?php
/* Sert le brouillon à l'aperçu, seulement à la personne connectée. */
declare(strict_types=1);
require __DIR__ . '/commun.php';
header('Content-Type: application/javascript; charset=utf-8');
if (empty($_SESSION['ok'])) { echo "window.CONTENU_BROUILLON = null;\n"; exit; }
$b = norme(brouillon());
echo "window.CONTENU_BROUILLON = " . json_encode($b ?: new stdClass(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . ";\n";
echo "(function(){var d=document.createElement('div');d.textContent='Aperçu · pas encore publié';d.setAttribute('style','position:fixed;left:8px;bottom:8px;z-index:99999;background:#101010;color:#FFB020;font:700 13px/1.2 system-ui,sans-serif;padding:7px 12px;border-radius:999px;box-shadow:0 3px 10px rgba(0,0,0,.35);pointer-events:none');document.addEventListener('DOMContentLoaded',function(){document.body.appendChild(d)})})();\n";
