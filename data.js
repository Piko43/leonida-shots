// Valeurs par défaut du jeu, telles que décidées dans les règles officielles.
// Les roues (cases et raretés) se modifient depuis l'écran Réglages de l'appli.

const DEFAULTS_VERSION = 3;

// Rareté des cases : poids utilisés pour le tirage.
const RARITY = {
  normal: { label: 'Commune', weight: 6 },
  peu:    { label: 'Peu commune', weight: 3 },
  rare:   { label: 'Rare', weight: 2 },
};

// Raccourcis pour écrire les cases : _c commune, _p peu commune, _r rare.
// Le « tag » (facultatif) sert aux tirages liés : par exemple, un bar n'accepte que « À boire ».
const _c = (value, tag) => ({ value, rarity: 'normal', ...(tag ? { tag } : {}) });
const _p = (value, tag) => ({ value, rarity: 'peu', ...(tag ? { tag } : {}) });
const _r = (value, tag) => ({ value, rarity: 'rare', ...(tag ? { tag } : {}) });

// Mises : avant un défi, le joueur peut miser sur une contrainte tirée au sort.
// « wheel » : la contrainte tire une case de cette roue (ex. une couleur).
// « when » : la mise n'est proposée que si un tirage du défi porte ce tag.
const CONSTRAINTS = {
  carte:    { label: 'Mini-carte',       desc: 'Mini-carte coupée pendant le défi' },
  frein:    { label: 'Frein à main',     desc: 'Interdit d\'utiliser le frein à main (Croix sur PS5)' },
  temps:    { label: 'Temps ÷2',         desc: 'Le temps du défi est divisé par 2' },
  vehicule: { label: 'Véhicule imposé',  desc: 'Le spectateur choisit le véhicule' },
  camera:   { label: 'Caméra',           desc: 'Vue caméra imposée', variants: ['la plus proche', 'la plus éloignée'] },
  marche:   { label: 'Sans courir',      desc: 'À pied, marche uniquement' },
  arme:     { label: 'Sans arme',        desc: 'Aucune arme sortie' },
  main:     { label: 'Une main',         desc: 'Une seule main sur la manette' },
  etoile:   { label: 'Sans étoile',      desc: 'Le défi échoue à la première étoile blanche' },
  'couleur-mise':   { label: 'Couleur imposée', desc: 'L\'article doit être de la couleur tirée', wheel: 'couleur-mise', only: 'Vêtements' },
  'style-tatouage': { label: 'Style imposé',    desc: 'Tatouage fait dans la boutique du style tiré', wheel: 'tatouage-style', when: 'tatouage', only: 'Relooking, si le service tiré est un tatouage' },
};

const CATEGORIES = [
  'Vols de véhicules', 'Conduite', 'Vélo et trottinette', 'À pied', 'Dans l\'eau',
  'Boutiques et garage', 'Discrétion et action', 'Spécial', 'Selon l\'endroit',
];

// time  = temps limite en secondes (concerné par la contrainte Temps ÷2)
// hold  = durée à tenir en secondes
// watch = chronomètre libre (Pari chrono)
// draws = tirages faits avec le défi (roues, dés ou tirages liés)
// penalty = bouton de pénalité propre au défi
const DEFAULT_DEFIS = [
  // Vols de véhicules
  { id: 'vol', cat: 0, name: 'Vol de véhicule', text: 'Voler un véhicule du type tiré, de la façon tirée.', draws: ['vehicule'], cons: ['etoile', 'arme', 'main', 'camera'] },
  { id: 'ce-vehicule', cat: 0, name: 'Ce véhicule-là', text: 'Voler le véhicule que le spectateur montre à l\'écran.', time: 60, cons: ['temps', 'etoile', 'arme', 'main', 'camera'] },
  { id: 'couleur', cat: 0, name: 'Couleur imposée', text: 'Voler une voiture de la couleur tirée.', time: 60, draws: ['couleur-vol'], cons: ['temps', 'etoile', 'arme', 'main', 'camera'] },
  { id: 'changement-marche', cat: 0, name: 'Changement en marche', text: 'Sauter d\'un véhicule qui roule et en voler un autre.', time: 20, cons: ['temps', 'etoile', 'main', 'camera'] },

  // Conduite
  { id: 'tonnelier', cat: 1, name: 'Tonnelier', text: 'Faire un tonneau complet et retomber sur les quatre roues.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'saut-propre', cat: 1, name: 'Saut propre', text: 'Faire un gros saut en voiture ou à moto et atterrir sans exploser.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'monture', cat: 1, name: 'Changement de monture', text: 'Prendre 3 véhicules de catégories différentes du jeu (voiture, service, cycle, nautique, aérien), au choix.', time: 180, cons: ['temps', 'etoile', 'main', 'camera'] },
  { id: 'marche-arriere', cat: 1, name: 'Marche arrière', text: 'Faire une longue ligne droite en marche arrière sans rien toucher.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'deux-roues', cat: 1, name: 'Deux-roues', text: 'Tenir à moto la figure tirée.', hold: 5, draws: ['figure'], cons: ['vehicule', 'main', 'camera'] },
  { id: 'sortie-route', cat: 1, name: 'Sortie de route', text: 'Rouler hors de l\'asphalte (boue, herbe, sable).', hold: 60, cons: ['vehicule', 'main', 'camera'] },
  { id: 'gps', cat: 1, name: 'GPS imposé', text: 'Rejoindre un repère posé à {distance} dans la direction tirée.', distance: '1,5 km', time: 120, draws: ['direction'], cons: ['carte', 'frein', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'livraison', cat: 1, name: 'Livraison intacte', text: 'Rejoindre un repère à {distance} dans la direction tirée, sans un seul gros choc.', distance: '1 km', draws: ['direction'], cons: ['carte', 'frein', 'vehicule', 'main', 'camera'] },
  { id: 'aller-retour', cat: 1, name: 'Aller-retour', text: 'Aller à un repère à {distance} dans la direction tirée, puis revenir au point de départ.', distance: '800 m', time: 180, draws: ['direction'], cons: ['carte', 'frein', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'pari-chrono', cat: 1, name: 'Pari chrono', text: 'Annoncer son temps, puis rejoindre un repère à {distance} dans la direction tirée, à 5 s près.', distance: '1 km', watch: true, draws: ['direction'], cons: ['carte', 'frein', 'vehicule', 'main', 'camera'] },
  { id: 'ligne-mire', cat: 1, name: 'Ligne de mire', text: 'Atteindre un bâtiment ou un repère visible que le spectateur montre à l\'écran.', cons: ['carte', 'frein', 'vehicule', 'main', 'camera'] },
  { id: 'creneau', cat: 1, name: 'Créneau', text: 'Se garer proprement sur une place choisie par le spectateur.', cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'faufilage', cat: 1, name: 'Faufilage', text: 'Dépasser dans la circulation, sans les toucher, le nombre de voitures tiré.', draws: ['voitures'], cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'demi-tour', cat: 1, name: 'Demi-tour propre', text: 'Faire un 180° au frein à main sans rien toucher.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'poids-lourd', cat: 1, name: 'Poids lourd', text: 'Amener un camion ou un bus jusqu\'à un repère à {distance} dans la direction tirée.', distance: '1 km', draws: ['direction'], cons: ['carte', 'frein', 'main', 'camera'] },
  { id: 'grand-plongeon', cat: 1, name: 'Grand plongeon', text: 'Tomber dans l\'eau avec une voiture, en sortir et nager jusqu\'au bord.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'feux-rouges', cat: 1, name: 'Feux rouges', text: 'S\'arrêter à 3 feux rouges d\'affilée. 1 gorgée par feu grillé.', penalty: { label: 'Feu grillé', sips: 1 }, cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'filature', cat: 1, name: 'Filature', text: 'Suivre un véhicule choisi par le spectateur, sans le percuter ni le perdre de vue.', hold: 60, cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'contresens', cat: 1, name: 'Contresens', text: 'Rouler à contresens sans rien toucher.', hold: 30, cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'plancher', cat: 1, name: 'Pied au plancher', text: 'Rouler sans lâcher l\'accélérateur et sans gros choc.', hold: 60, cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'manege', cat: 1, name: 'Manège', text: 'Faire 3 tours d\'un rond-point ou d\'un pâté de maisons sans contact.', cons: ['frein', 'vehicule', 'main', 'camera'] },
  { id: 'bulldozer', cat: 1, name: 'Bulldozer', text: 'Pousser une voiture garée sur {distance} : poser un repère droit devant, puis pousser jusqu\'à ce que la distance affichée ait baissé d\'autant.', distance: '100 m', cons: ['vehicule', 'main', 'camera'] },

  // Vélo et trottinette
  { id: 'petite-reine', cat: 2, name: 'Petite reine', text: 'Rejoindre à vélo un repère à {distance} dans la direction tirée.', distance: '600 m', time: 120, draws: ['direction'], cons: ['carte', 'temps', 'main', 'camera'] },
  { id: 'bunny-hop', cat: 2, name: 'Bunny hop', text: 'Faire 3 sauts d\'affilée avec un vélo ou une trottinette.', cons: ['main', 'camera'] },

  // À pied
  { id: 'sprint', cat: 3, name: 'Sprint', text: 'Rejoindre à pied un repère à {distance} dans la direction tirée.', distance: '300 m', time: 60, draws: ['direction'], cons: ['carte', 'temps', 'main', 'camera'] },
  { id: 'traversee', cat: 3, name: 'Traversée', text: 'Traverser à pied une grande route chargée sans se faire renverser.', cons: ['marche', 'main', 'camera'] },
  { id: 'grimpeur', cat: 3, name: 'Grimpeur', text: 'Monter sur un toit sans aucun véhicule.', cons: ['marche', 'main', 'camera'] },
  { id: 'parkour', cat: 3, name: 'Parkour', text: 'Passer d\'un toit à un autre sans tomber.', cons: ['main', 'camera'] },
  { id: 'plongeon', cat: 3, name: 'Plongeon', text: 'Sauter d\'un pont ou d\'un toit dans l\'eau et survivre.', cons: ['main', 'camera'] },

  // Dans l'eau
  { id: 'balade-nautique', cat: 4, name: 'Balade nautique', text: 'Faire une sortie en bateau ou en jet-ski.', hold: 60, cons: ['vehicule', 'main', 'camera'] },
  { id: 'accostage', cat: 4, name: 'Accostage', text: 'Rejoindre en bateau un repère à {distance} dans la direction tirée.', distance: '1 km', draws: ['direction'], cons: ['carte', 'vehicule', 'main', 'camera'] },
  { id: 'saut-nautique', cat: 4, name: 'Saut nautique', text: 'Sauter avec un bateau ou un jet-ski et retomber sans chavirer.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'nage', cat: 4, name: 'Traversée à la nage', text: 'Traverser un canal ou un plan d\'eau à la nage, en surface.', cons: ['main', 'camera'] },
  { id: 'apnee', cat: 4, name: 'Apnée', text: 'Rester sous l\'eau sans remonter (un aliment peut donner un bonus d\'endurance).', hold: 60, cons: ['main', 'camera'] },
  { id: 'peche', cat: 4, name: 'Prise du jour', text: 'Trouver un bateau équipé d\'une canne à pêche et attraper un poisson.', cons: ['main', 'camera'] },

  // Boutiques et garage
  { id: 'restaurant', cat: 5, name: 'Restaurant', text: 'Dans le type de lieu tiré, consommer sur place ce qui est tiré. Boisson sans alcool uniquement.', time: 90, draws: ['resto'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'armurerie', cat: 5, name: 'Armurerie', text: 'Dans le type de magasin tiré, acheter une arme du type tiré.', time: 90, draws: ['arme'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'vetements', cat: 5, name: 'Vêtements', text: 'Avec le personnage tiré, acheter dans le style de boutique tiré une pièce de la partie tirée. Le spectateur choisit l\'article, à porter au moins jusqu\'à la fin du tour.', time: 90, draws: ['vetements'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera', 'couleur-mise'] },
  { id: 'relooking', cat: 5, name: 'Relooking', text: 'Avec le personnage tiré, passer au salon tiré pour le service tiré. Le spectateur choisit le modèle précis.', draws: ['relooking'], cons: ['carte', 'vehicule', 'main', 'camera', 'style-tatouage'] },
  { id: 'garagiste', cat: 5, name: 'Garagiste', text: 'Faire repeindre, dans l\'atelier de la spécialité tirée, un véhicule qu\'il accepte, dans la couleur tirée.', draws: ['atelier', 'couleur-garage'], cons: ['carte', 'etoile', 'main', 'camera'] },

  // Discrétion et action
  { id: 'crime-parfait', cat: 6, name: 'Crime parfait', text: 'Réussir un braquage ou un vol sans prendre d\'étoile blanche.', cons: ['arme', 'main', 'camera'] },
  { id: 'territoire', cat: 6, name: 'Territoire de gang', text: 'Traverser une zone de gang (marquage jaune) de bout en bout, dans son sens le plus long. Une mort dans la zone ne coûte que 1 gorgée.', cons: ['carte', 'arme', 'main', 'camera'] },
  { id: 'bagarre', cat: 6, name: 'Bagarre', text: 'Mettre K.O. à mains nues 2 PNJ, dont le premier est désigné par le spectateur.', cons: ['etoile', 'main', 'camera'] },
  { id: 'nettoyage', cat: 6, name: 'Nettoyage de zone', text: 'Éliminer le nombre d\'ennemis tiré, puis quitter le secteur. Validé aussi si toute la zone est éliminée avant.', draws: ['ennemis'], cons: ['main', 'camera'] },

  // Spécial
  { id: 'circulation', cat: 7, name: 'Circulation normale', text: 'Respecter le code de la route. 2 gorgées à chaque échec.', hold: 60, penalty: { label: 'Échec', sips: 2 }, cons: ['vehicule', 'main', 'camera'] },

  // Selon l'endroit
  { id: 'rencontre', cat: 8, name: 'Rencontre sauvage', text: 'Trouver un animal du groupe tiré et le valider avec l\'action Étudier.', draws: ['animaux'], cons: ['carte', 'main', 'camera'] },
  { id: 'chasse', cat: 8, name: 'Chasse', text: 'Abattre un animal du groupe tiré. Seuls les animaux de l\'onglet Chasse du jeu comptent.', draws: ['chasse'], cons: ['etoile', 'main', 'camera'] },
  { id: 'caresse', cat: 8, name: 'Caresse', text: 'Caresser l\'animal tiré.', draws: ['animal'], cons: [] },
  { id: 'naturaliste', cat: 8, name: 'Naturaliste', text: 'Étudier le nombre d\'espèces différentes tiré.', draws: ['especes'], cons: ['carte', 'main', 'camera'] },
];

const COULEURS = ['Noir', 'Gris', 'Blanc', 'Rouge', 'Bleu', 'Vert', 'Rose', 'Violet', 'Orange', 'Jaune', 'Marron', 'Beige'];

// Roues modifiables dans les Réglages (texte et rareté de chaque case).
const DEFAULT_WHEELS = {
  direction: { label: 'Direction', items: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'].map((v) => _c(v)) },

  'veh-terrestre': { label: 'Véhicule terrestre', hint: 'Tiré 70 % du temps pour Vol de véhicule. Exclus : militaires, secours, remarquables et aériens.', items: [
    _c('Coupé'), _c('Pick-up'), _c('Berline'), _c('SUV'), _c('Camionnette'),
    _p('Muscle car'), _p('Tout-terrain'), _p('Sportive'), _r('Supersportive'),
    _p('Véhicule utilitaire'), _p('Véhicule de transport'), _r('Camion'), _r('Véhicule industriel'),
  ] },
  'veh-moto': { label: 'Moto', hint: 'Tiré 20 % du temps pour Vol de véhicule. Les vélos sont réservés à Bunny hop.', items: [
    _c('Moto sportive'), _c('Chopper'), _c('Scooter (pas de trottinette)'), _p('Motocross'), _r('Superbike'), _r('Quad'),
  ] },
  'veh-bateau': { label: 'Bateau', hint: 'Tiré 10 % du temps pour Vol de véhicule.', items: [
    _c('Bateau à moteur'), _c('Hors-bord'), _c('Véhicule nautique personnel'), _p('Bateau fluvial'), _p('Bateau utilitaire'), _r('Yacht'),
  ] },
  vol: { label: 'Façon de voler', hint: '« Arrêté au feu » n\'est jamais tiré pour un bateau.', items: [
    _c('Garé'), _c('En circulation'), _c('Arrêté au feu', 'terre'),
  ] },
  'couleur-vol': { label: 'Couleur (Couleur imposée)', hint: 'Selon ce qu\'on voit dans la circulation.', items: [
    _c('Blanc'), _c('Noir'), _c('Gris'), _c('Bleu'), _c('Rouge'),
    _p('Beige'), _p('Vert'), _p('Marron'), _p('Jaune'),
    _r('Orange'), _r('Violet'), _r('Rose'),
  ] },

  atelier: { label: 'Atelier (Garagiste)', hint: 'Un atelier par spécialité. Course, vinyle et rétro sont retirés : aucun véhicule ne leur est rattaché.', items: [
    _c('Tuning'), _c('Tout-terrain'), _c('Luxe'), _c('Muscle car'),
    _p('Lowrider'), _p('Motocross'), _p('Moto sportive'),
    _r('Hot rod'), _r('Chopper'),
  ] },
  'couleur-garage': { label: 'Couleur (Garagiste)', hint: 'N\'importe quelle nuance de la famille de couleur.', items: COULEURS.map((v) => _c(v)) },

  figure: { label: 'Figure (Deux-roues)', items: [_c('Roue arrière'), _r('Roue avant')] },

  'resto-lieu': { label: 'Lieu (Restaurant)', hint: 'Débit de boissons, bar et club : à boire d\'office. Lieu insolite : tout endroit sans icône sur la carte, à manger ou à boire au choix.', items: [
    _c('Supérette'), _c('Fast-food'), _c('Restauration à emporter'), _c('Débit de boissons', 'boire'), _c('Bar', 'boire'), _c('Street food'),
    _p('Club', 'boire'), _r('Planque (n\'importe laquelle)'), _r('Lieu insolite (sans icône sur la carte)', 'libre'),
  ] },
  'resto-conso': { label: 'À manger ou à boire (Restaurant)', items: [_c('À manger'), _c('À boire (sans alcool)', 'boire')] },

  'arme-magasin': { label: 'Magasin (Armurerie)', items: [
    _c('Classique', 'classique'), _p('Premium', 'premium'), _p('Prêteur sur gage', 'preteur'), _r('Chasse', 'chasse'),
  ] },
  'arme-type': { label: 'Type d\'arme (Armurerie)', hint: 'Seuls les types vendus par le magasin tiré peuvent sortir.', items: [
    _c('Pistolet'), _c('Revolver'), _c('Mitraillette', 'sauf-chasse'), _c('Fusil de chasse'), _c('Fusil d\'assaut'),
    _c('Fusil de petit gibier', 'chasse'), _c('Fusil tactique'), _c('Fusil de précision'),
    _c('Mitrailleuse', 'premium'), _c('Lanceur', 'premium'), _c('Arme de corps à corps'), _c('Explosif'),
  ] },

  'vet-boutique': { label: 'Boutique (Vêtements)', hint: 'Chaussures : chaussures d\'office. Électronique : accessoire d\'office. Autre boutique : partie du corps au choix.', items: [
    _c('Souvenirs et maillots de bain'), _c('Chaussures', 'chaussures'), _c('Décontracté et urbain'), _c('Sport'),
    _p('Chic'), _p('Friperie'), _p('Matériel électronique', 'electronique'), _r('Autre boutique (ex. Ammu-Nation)', 'libre'),
  ] },
  'vet-partie': { label: 'Partie du corps (Vêtements)', hint: '« Une pièce » n\'est tirée que pour Lucia.', items: [
    _c('Haut'), _c('Bas'), _c('Chaussures'), _c('Accessoire'), _p('Une pièce', 'lucia'), _r('Tenue complète'),
  ] },
  'couleur-mise': { label: 'Couleur (mise Vêtements)', items: COULEURS.map((v) => _c(v)) },

  'relook-service': { label: 'Service (Relooking)', hint: 'Coiffeur : coiffure, barbe (Jason), maquillage et manucure (Lucia). Tatoueur : tatouage, piercing, grillz.', items: [
    _c('Coiffure', 'coiffeur coupe'), _c('Barbe', 'coiffeur jason'), _c('Maquillage', 'coiffeur lucia'), _r('Manucure', 'coiffeur lucia'),
    _c('Tatouage', 'tatoueur tatouage'), _c('Piercing', 'tatoueur piercing'), _c('Grillz', 'tatoueur'),
  ] },
  coupe: { label: 'Type de coupe (Relooking)', hint: 'Coupes signature et classiques confondues.', items: [
    _c('Rasé', 'jason'), _c('Court'), _c('Mi-long'), _c('Long'), _c('Attaché', 'lucia'),
  ] },
  'tatouage-zone': { label: 'Zone de tatouage (Relooking)', hint: 'Gauche, droite, avant et arrière comptent tous.', items: [
    _c('Tête et cou'), _c('Torse'), _c('Dos'), _c('Bras'), _c('Jambes'),
  ] },
  'piercing-zone': { label: 'Zone de piercing (Relooking)', items: [
    _c('Sourcil'), _c('Nez'), _c('Boucle d\'oreille'), _c('Haut de l\'oreille'), _c('Lèvre', 'lucia'),
  ] },
  'tatouage-style': { label: 'Style de tatouage (mise Relooking)', items: [
    'Néo-traditionnel', 'New school', 'Old school', 'Illustration', 'Anime', 'Géométrique et blackwork',
    'Lettrage', 'Noir et gris', 'Stick and poke', 'Traditionnel américain',
  ].map((v) => _c(v)) },

  animaux: { label: 'Groupe d\'animaux (Rencontre sauvage)', hint: 'La liste des espèces de chaque groupe reste cachée en partie, derrière un bouton.', items: [] },
  chasse: { label: 'Groupe d\'animaux (Chasse)', hint: 'Seuls les animaux de l\'onglet Chasse du jeu comptent.', items: [] },
};

// Groupes d'animaux. Espèces : « (pc) » peu commune, « (r) » rare, « * » hors de l'onglet Chasse.
// rarete : pour Rencontre sauvage ; chasse : nom et rareté pour le défi Chasse (absent = non chassable).
const ANIMALS = [
  { id: 'renards', nom: 'Renards et coyotes', rarete: 'normal', zone: 'Forêts, campagne, abords des villes', chasse: ['Renards et coyotes', 'normal'],
    especes: ['coyote', 'renard roux (pc)', 'renard gris (pc)', 'renard noir (r)', 'renard doré (r)', 'coyote noir (r)', 'coyote argenté (r)'] },
  { id: 'felins', nom: 'Félins', rarete: 'peu', zone: 'Forêts denses, marais', chasse: ['Félins', 'peu'],
    especes: ['lynx roux de Leonida (pc)', 'lynx roux noir de Leonida (r)', 'panthère de Leonida (r)', 'panthère noire de Leonida (r)', 'tigre du Bengale (r)*'] },
  { id: 'cerfs', nom: 'Cerfs', rarete: 'normal', zone: 'Forêts, prairies', chasse: ['Cerfs', 'normal'],
    especes: ['cerf de Virginie', 'cerf de Virginie pie (r)'] },
  { id: 'sangliers', nom: 'Sangliers', rarete: 'normal', zone: 'Forêts, zones humides', chasse: ['Sangliers', 'normal'],
    especes: ['sanglier', 'sanglier tacheté (r)'] },
  { id: 'ours', nom: 'Ours', rarete: 'peu', zone: 'Forêts', chasse: ['Ours', 'peu'],
    especes: ['ours noir (pc)'] },
  { id: 'lapins', nom: 'Lapins', rarete: 'normal', zone: 'Prairies, forêts, marais', chasse: ['Lapins', 'normal'],
    especes: ['lapin à queue blanche', 'lapin des marais (pc)', 'lapin à queue blanche tacheté (r)'] },
  { id: 'rongeurs', nom: 'Rongeurs', rarete: 'normal', zone: 'Villes, parcs, berges', chasse: ['Rongeurs', 'normal'],
    especes: ['écureuil gris', 'ragondin', 'rat musqué à queue ronde (pc)', 'rat brun*', 'souris grise*'] },
  { id: 'ratons', nom: 'Ratons laveurs', rarete: 'normal', zone: 'Villes, forêts', chasse: ['Ratons laveurs', 'normal'],
    especes: ['raton laveur', 'raton laveur albinos (r)'] },
  { id: 'opossum', nom: 'Opossum', rarete: 'normal', zone: 'Lisières, littoral', chasse: ['Opossum', 'normal'],
    especes: ['opossum de Gloriana'] },
  { id: 'tatou', nom: 'Tatou', rarete: 'normal', zone: 'Broussailles, forêts claires', chasse: ['Tatou', 'normal'],
    especes: ['tatou à neuf bandes'] },
  { id: 'moufette', nom: 'Moufette', rarete: 'peu', zone: 'Forêts', chasse: ['Moufette', 'peu'],
    especes: ['moufette tachetée (pc)'] },
  { id: 'loutres', nom: 'Loutres', rarete: 'peu', zone: 'Rivières, marais', chasse: ['Loutres', 'peu'],
    especes: ['loutre de rivière (pc)', 'loutre de rivière blanche (r)'] },
  { id: 'chauve-souris', nom: 'Chauve-souris', rarete: 'peu', zone: 'La nuit, villes et forêts',
    especes: ['sérotine brune (pc)'] },
  { id: 'ferme', nom: 'Animaux de ferme', rarete: 'peu', zone: 'Fermes, ranchs',
    especes: ['cheval quarter horse (pc)', 'vache Holstein (pc)', 'chèvre alpine (pc)', 'mouton de la côte du Golfe (pc)', 'cochon Yorkshire (pc)'] },
  { id: 'mammiferes-marins', nom: 'Mammifères marins', rarete: 'peu', zone: 'Au large, eaux côtières',
    especes: ['grand dauphin', 'dauphin commun (pc)', 'lamantin de Leonida (pc)', 'orque (r)', 'baleine à bosse (r)', 'cachalot (r)'] },
  { id: 'singes', nom: 'Singes', rarete: 'rare', zone: 'Surtout en captivité',
    especes: ['chimpanzé (r)', 'macaque rhésus (r)', 'capucin à tête blanche (r)'] },
  { id: 'canards', nom: 'Canards, oies et cygnes', rarete: 'normal', zone: 'Étangs, lacs, marais', chasse: ['Canards et oies', 'normal'],
    especes: ['bernache du Canada', 'canard brun', 'canard brun mosaïque (r)', 'canard de Pékin (pc)*', 'cygne trompette (pc)*'] },
  { id: 'herons', nom: 'Hérons et aigrettes', rarete: 'normal', zone: 'Marais, berges',
    especes: ['grand héron', 'grande aigrette', 'aigrette tricolore (pc)'] },
  { id: 'ibis', nom: 'Ibis, cigognes et spatules', rarete: 'normal', zone: 'Marais, littoral',
    especes: ['ibis blanc', 'ibis falcinelle (pc)', 'tantale d\'Amérique (pc)', 'spatule rosée (pc)'] },
  { id: 'pelicans', nom: 'Pélicans', rarete: 'peu', zone: 'Littoral',
    especes: ['pélican d\'Amérique (pc)', 'pélican brun (pc)'] },
  { id: 'cormorans', nom: 'Cormorans et anhingas', rarete: 'normal', zone: 'Littoral, rivières',
    especes: ['cormoran à aigrettes', 'anhinga d\'Amérique (pc)'] },
  { id: 'goelands', nom: 'Goélands, mouettes et sternes', rarete: 'normal', zone: 'Plages, ports',
    especes: ['goéland argenté', 'mouette atricille', 'sterne caspienne (pc)'] },
  { id: 'rivage', nom: 'Oiseaux de rivage', rarete: 'normal', zone: 'Plages, vasières',
    especes: ['bécasseau sanderling', 'pluvier kildir', 'chevalier grivelé (pc)'] },
  { id: 'rapaces', nom: 'Rapaces', rarete: 'normal', zone: 'Ciel, forêts, littoral',
    especes: ['buse à queue rousse', 'buse à épaulettes (pc)', 'pygargue à tête blanche (pc)', 'balbuzard pêcheur (pc)', 'caracara huppé (pc)', 'aigle royal (r)', 'faucon pèlerin (r)'] },
  { id: 'chouettes', nom: 'Chouettes et hiboux', rarete: 'peu', zone: 'La nuit, forêts, granges',
    especes: ['grand-duc d\'Amérique (pc)', 'effraie des clochers (pc)'] },
  { id: 'vautours', nom: 'Vautours', rarete: 'normal', zone: 'Ciel',
    especes: ['urubu noir', 'urubu à tête rouge'] },
  { id: 'poules', nom: 'Poules, dindons et paons', rarete: 'normal', zone: 'Fermes, forêts', chasse: ['Dindons', 'peu'],
    especes: ['poule Leghorn*', 'poule Cubalaya (pc)*', 'paon bleu (r)*', 'dindon sauvage de Leonida (pc)', 'dindon sauvage blanc de Leonida (r)'] },
  { id: 'pigeons', nom: 'Pigeons', rarete: 'normal', zone: 'Villes',
    especes: ['pigeon biset'] },
  { id: 'passereaux', nom: 'Corbeaux et passereaux', rarete: 'normal', zone: 'Villes, jardins, forêts',
    especes: ['corneille d\'Amérique', 'geai bleu', 'cardinal rouge', 'moqueur polyglotte', 'moineau domestique', 'roselin familier', 'chardonneret jaune', 'mésange à tête noire', 'merle d\'Amérique', 'geai buissonnier (pc)'] },
  { id: 'orioles', nom: 'Orioles', rarete: 'peu', zone: 'Forêts, jardins',
    especes: ['oriole d\'Amérique (pc)', 'oriole des vergers (pc)', 'oriole maculé (pc)'] },
  { id: 'pics', nom: 'Pics', rarete: 'normal', zone: 'Forêts',
    especes: ['pic à ventre roux', 'pic à face blanche (pc)'] },
  { id: 'perroquets', nom: 'Perroquets', rarete: 'peu', zone: 'Villes (oiseaux échappés)',
    especes: ['conure veuve (pc)', 'ara bleu et jaune (r)', 'ara rouge (r)', 'amazone à joues vertes (r)', 'cacatoès soufré (r)'] },
  { id: 'flamant', nom: 'Flamant et oiseaux d\'eau discrets', rarete: 'peu', zone: 'Lagunes, marais, lacs',
    especes: ['talève violacée (pc)', 'plongeon huard (pc)', 'flamant des Caraïbes (r)', 'grue blanche (r)'] },
  { id: 'large', nom: 'Oiseaux du large', rarete: 'peu', zone: 'Ciel côtier, falaises',
    especes: ['frégate superbe (pc)', 'fou de Bassan (pc)'] },
  { id: 'alligators', nom: 'Alligators et crocodiles', rarete: 'normal', zone: 'Marais, littoral', chasse: ['Alligators et crocodiles', 'normal'],
    especes: ['alligator d\'Amérique', 'caïman à lunettes (pc)', 'crocodile américain (pc)', 'alligator albinos (r)', 'caïman à lunettes albinos (r)'] },
  { id: 'iguanes', nom: 'Iguanes et varans', rarete: 'normal', zone: 'Littoral, villes', chasse: ['Iguanes et varans', 'normal'],
    especes: ['iguane vert', 'iguane bleu axanthique (r)', 'iguane super rouge (r)', 'varan du Nil (r)'] },
  { id: 'tortues', nom: 'Tortues', rarete: 'normal', zone: 'Marais, étangs, plages, mer', chasse: ['Tortues', 'normal'],
    especes: ['tortue-boîte', 'tortue serpentine (pc)', 'tortue à carapace molle (pc)', 'tortue-boîte de la côte du Golfe (r)', 'tortue gaufrée (pc)*', 'tortue verte (pc)*'] },
  { id: 'serpents', nom: 'Serpents', rarete: 'peu', zone: 'Forêts, littoral', chasse: ['Serpents', 'peu'],
    especes: ['serpent des blés (pc)', 'crotale diamantin (pc)', 'mocassin d\'eau de Leonida (pc)', 'serpent-roi de Leonida (pc)', 'serpent corail (r)'] },
  { id: 'grenouilles', nom: 'Grenouilles et crapauds', rarete: 'normal', zone: 'Marais, berges', chasse: ['Crapauds', 'normal'],
    especes: ['crapaud buffle', 'ouaouaron*', 'grenouille léopard du Sud*', 'crapaud du Sud*', 'rainette verte (pc)*'] },
  { id: 'requins', nom: 'Requins', rarete: 'peu', zone: 'Océan, littoral',
    especes: ['requin bordé', 'requin-bouledogue', 'requin-nourrice', 'grand requin-marteau (pc)', 'requin-tigre (pc)'] },
  { id: 'raies', nom: 'Raies', rarete: 'peu', zone: 'Fonds sableux',
    especes: ['pastenague', 'raie léopard (pc)', 'raie manta géante (r)'] },
  { id: 'meduses', nom: 'Méduses', rarete: 'peu', zone: 'Mer, plages',
    especes: ['méduse lune (pc)', 'physalie (pc)'] },
  { id: 'crabes', nom: 'Crabes', rarete: 'normal', zone: 'Plages, mangroves',
    especes: ['crabe terrestre bleu', 'crabe de roche de Leonida (pc)'] },
  { id: 'poissons', nom: 'Poissons (hors pêche)', rarete: 'peu', zone: 'Pleine mer, récifs, bassins',
    especes: ['demoiselle à queue jaune', 'thon rouge (pc)', 'mérou géant (pc)', 'voilier (r)', 'espadon (r)', 'carpe koï (r)'] },
];
DEFAULT_WHEELS.animaux.items = ANIMALS.map((a) => ({ value: a.nom, rarity: a.rarete, id: a.id }));
DEFAULT_WHEELS.chasse.items = ANIMALS.filter((a) => a.chasse).map((a) => ({ value: a.chasse[0], rarity: a.chasse[1], id: a.id }));

// Tirages à répartition fixe, faits par l'appli (non modifiables).
const FIXED = {
  classe: { label: 'Catégorie de véhicule', items: [['Véhicule terrestre', 70], ['Moto', 20], ['Bateau', 10]] },
  perso:  { label: 'Personnage', items: [['Jason', 1], ['Lucia', 1]] },
  salon:  { label: 'Salon', items: [['Coiffeur', 1], ['Tatoueur', 1]] },
  animal: { label: 'Animal', items: [['Chien', 1], ['Chat', 1]] },
};

// Tirages de nombres, faits par l'appli.
const DICE = {
  voitures: { label: 'Voitures à dépasser', roll: () => 3 * (1 + Math.floor(Math.random() * 6)) },
  especes:  { label: 'Espèces à étudier', roll: () => 1 + Math.floor(Math.random() * 6) },
  ennemis:  { label: 'Ennemis', roll: () => 1 + Math.floor(Math.random() * 10) },
};

const DEFAULT_SIPS = [
  { id: 'etoile',     label: 'Étoile blanche',            value: 1 },
  { id: 'accident',   label: 'Accident (PNJ éjecté)',     value: 1 },
  { id: 'animal',     label: 'Animal domestique tué',     value: 1 },
  { id: 'explosion',  label: 'Véhicule explosé ou en feu', value: 2 },
  { id: 'arrestation', label: 'Arrestation',              value: 3 },
  { id: 'mort',       label: 'Mort',                      value: 5 },
  { id: 'mort-gang',  label: 'Mort en territoire de gang', value: 1 },
];

const DEFAULT_GAME = {
  turnMinutes: 10,
  defisPerTurn: 6,
  freeRerolls: 1,
  paidRerollSips: 1,
  constraintBonus: 1,
  miseSips: 1,
  drunkBonus1: 1,
  drunkBonus2: 2,
  eventSips: 1,
  randomStart: true,
  sound: true,
  vibrate: false,
  wakeLock: true,
};
