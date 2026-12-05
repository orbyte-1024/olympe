# Repli audio de la bienvenue

Déposer ici `welcome.mp3` (voix française, ~35 s, mono, 96–128 kb/s) : c'est le deuxième
niveau de la chaîne de lecture, entre `/api/tts` et `speechSynthesis`.

Sans ce fichier, la page reste complète : `/api/tts` répond 503 s'il n'y a pas de clé,
la requête `welcome.mp3` échoue proprement (404) et la synthèse vocale du navigateur prend
le relais. Les sous-titres restent affichés dans tous les cas.
