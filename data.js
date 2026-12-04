// Valeurs par défaut du jeu, telles que décidées dans les règles officielles.
// Tout ce qui est ici est modifiable depuis l'écran Réglages de l'appli.

const DEFAULTS_VERSION = 2;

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
};

const CATEGORIES = [
  'Vols de véhicules', 'Conduite', 'Vélo et trottinette', 'À pied', 'Dans l\'eau',
  'Boutiques et garage', 'Discrétion et action', 'Spécial', 'Selon l\'endroit',
];

// time  = temps limite en secondes (concerné par la contrainte Temps ÷2)
// hold  = durée à tenir en secondes
// watch = chronomètre libre (Pari chrono)
// draws = petites roues tirées avec le défi
// penalty = bouton de pénalité propre au défi
const DEFAULT_DEFIS = [
  // Vols de véhicules
  { id: 'vol', cat: 0, name: 'Vol de véhicule', text: 'Voler un véhicule du type tiré, de la façon tirée.', draws: ['vehicule', 'vol'], cons: ['etoile', 'arme', 'main', 'camera'] },
  { id: 'ce-vehicule', cat: 0, name: 'Ce véhicule-là', text: 'Voler le véhicule que le spectateur montre à l\'écran.', time: 60, cons: ['temps', 'etoile', 'arme', 'main', 'camera'] },
  { id: 'couleur', cat: 0, name: 'Couleur imposée', text: 'Voler une voiture de la couleur tirée.', time: 60, draws: ['couleur'], cons: ['temps', 'etoile', 'arme', 'main', 'camera'] },
  { id: 'changement-marche', cat: 0, name: 'Changement en marche', text: 'Sauter d\'un véhicule qui roule et en voler un autre.', time: 20, cons: ['temps', 'etoile', 'main', 'camera'] },

  // Conduite
  { id: 'tonnelier', cat: 1, name: 'Tonnelier', text: 'Faire un tonneau complet et retomber sur les quatre roues.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'saut-propre', cat: 1, name: 'Saut propre', text: 'Faire un gros saut en voiture ou à moto et atterrir sans exploser.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'monture', cat: 1, name: 'Changement de monture', text: 'Prendre 3 véhicules de catégories différentes.', time: 180, cons: ['temps', 'etoile', 'main', 'camera'] },
  { id: 'marche-arriere', cat: 1, name: 'Marche arrière', text: 'Faire une longue ligne droite en marche arrière sans rien toucher.', cons: ['vehicule', 'main', 'camera'] },
  { id: 'deux-roues', cat: 1, name: 'Deux-roues', text: 'Tenir une roue arrière ou une roue avant à moto.', hold: 5, cons: ['vehicule', 'main', 'camera'] },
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
  { id: 'bunny-hop', cat: 2, name: 'Bunny hop', text: 'Faire 3 sauts d\'affilée avec l\'engin tiré.', draws: ['engin'], cons: ['main', 'camera'] },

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
  { id: 'restaurant', cat: 5, name: 'Restaurant', text: 'Acheter ce que la roue a tiré.', time: 90, draws: ['restaurant'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'armurerie', cat: 5, name: 'Armurerie', text: 'Acheter le type d\'arme tiré.', time: 90, draws: ['arme'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'vetements', cat: 5, name: 'Vêtements', text: 'Acheter la pièce tirée, dans le style tiré.', time: 90, draws: ['piece', 'style'], cons: ['carte', 'temps', 'vehicule', 'main', 'camera'] },
  { id: 'garagiste', cat: 5, name: 'Garagiste', text: 'Faire repeindre un véhicule du type tiré, dans la couleur et la finition tirées, dans un atelier qui l\'accepte.', draws: ['vehicule', 'couleur', 'finition'], cons: ['carte', 'etoile', 'main', 'camera'] },

  // Discrétion et action
  { id: 'crime-parfait', cat: 6, name: 'Crime parfait', text: 'Réussir un braquage ou un vol sans prendre d\'étoile blanche.', cons: ['arme', 'main', 'camera'] },
  { id: 'territoire', cat: 6, name: 'Territoire de gang', text: 'Traverser une zone de gang (marquage jaune) de bout en bout. Une mort dans la zone ne coûte que 1 gorgée.', cons: ['carte', 'arme', 'main', 'camera'] },
  { id: 'bagarre', cat: 6, name: 'Bagarre', text: 'Mettre K.O. à mains nues 2 PNJ, dont le premier est désigné par le spectateur.', cons: ['etoile', 'main', 'camera'] },
  { id: 'nettoyage', cat: 6, name: 'Nettoyage de zone', text: 'Éliminer le nombre d\'ennemis tiré, puis quitter le secteur. Validé aussi si toute la zone est éliminée avant.', draws: ['ennemis'], cons: ['main', 'camera'] },
  { id: 'sniper', cat: 6, name: 'Sniper', text: 'Réussir un tir propre à distance.', cons: ['etoile', 'main', 'camera'] },

  // Spécial
  { id: 'circulation', cat: 7, name: 'Circulation normale', text: 'Respecter le code de la route. 2 gorgées à chaque échec.', hold: 60, penalty: { label: 'Échec', sips: 2 }, cons: ['vehicule', 'main', 'camera'] },

  // Selon l'endroit
  { id: 'rencontre', cat: 8, name: 'Rencontre sauvage', text: 'Trouver l\'espèce tirée et la valider avec l\'action Étudier.', draws: ['espece'], cons: ['carte', 'main', 'camera'] },
  { id: 'caresse', cat: 8, name: 'Caresse', text: 'Caresser l\'animal tiré.', draws: ['animal'], cons: [] },
  { id: 'naturaliste', cat: 8, name: 'Naturaliste', text: 'Étudier le nombre d\'espèces différentes tiré.', draws: ['especes'], cons: ['carte', 'main', 'camera'] },
];

// Rareté des cases : poids utilisés pour le tirage.
const RARITY = {
  normal: { label: 'Commune', weight: 6 },
  peu:    { label: 'Peu commune', weight: 3 },
  rare:   { label: 'Rare', weight: 2 },
};

// Une case écrite « !Nom » est rare.
const DEFAULT_WHEELS = {
  direction:  { label: 'Direction', items: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] },
  vehicule:   { label: 'Type de véhicule', items: ['Berline', 'SUV', 'Sportive', 'Moto', 'Bateau', 'Utilitaire'] },
  vol:        { label: 'Façon de voler', items: ['Garé', 'En circulation', 'Arrêté au feu'] },
  couleur:    { label: 'Couleur', items: ['Rouge', 'Bleu', 'Noir', 'Blanc', 'Gris', 'Jaune', 'Vert', 'Orange'] },
  finition:   { label: 'Finition', items: ['Mat', 'Satin', 'Chrome'] },
  espece:     { label: 'Espèce sauvage', hint: 'Des animaux sauvages, à valider avec l\'action Étudier.', items: ['Alligator', 'Iguane', 'Raton laveur', 'Cerf', 'Sanglier', 'Tatou', 'Renard', 'Crapaud', '!Ours', '!Panthère', '!Requin', '!Dauphin'] },
  animal:     { label: 'Animal à caresser', hint: 'Uniquement des animaux qu\'on peut caresser.', items: ['Chien', 'Chat'] },
  engin:      { label: 'Engin qui saute', hint: 'Uniquement des engins avec lesquels on peut sauter.', items: ['Vélo', 'Trottinette'] },
  restaurant: { label: 'Restaurant', items: ['Boisson', 'Plat'] },
  arme:       { label: 'Arme', items: ['Arme de poing', 'Fusil à pompe', 'Fusil', 'Arme de mêlée'] },
  piece:      { label: 'Pièce de vêtement', items: ['Haut', 'Bas', 'Chaussures', 'Couvre-chef', 'Lunettes'] },
  style:      { label: 'Style de vêtement', items: ['Décontracté', 'Chic', 'Sport', 'Plage'] },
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
  drunkBonus1: 1,
  drunkBonus2: 2,
  eventSips: 1,
  sound: true,
  vibrate: false,
  wakeLock: true,
};
