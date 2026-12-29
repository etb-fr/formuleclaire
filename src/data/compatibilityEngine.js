// Moteur de compatibilité skincare, score barrière cutanée, ordre d'application
// et catalogue de 32 produits viraux pour recherche par nom de flacon.

export const VIRAL_PRODUCTS = [
  { id: 'anua-heartleaf-toner', brand: 'Anua', name: 'Heartleaf 77% Soothing Toner', activeSlugs: ['centella-asiatica'] },
  { id: 'anua-niacinamide-txa', brand: 'Anua', name: 'Niacinamide 10% + TXA 4% Dark Spot Serum', activeSlugs: ['niacinamide', 'acide-tranexamique'] },
  { id: 'the-ordinary-niacinamide', brand: 'The Ordinary', name: 'Niacinamide 10% + Zinc 1%', activeSlugs: ['niacinamide'] },
  { id: 'the-ordinary-glycolic', brand: 'The Ordinary', name: 'Glycolic Acid 7% Exfoliating Toner', activeSlugs: ['acide-glycolique'] },
  { id: 'the-ordinary-retinol', brand: 'The Ordinary', name: 'Retinol 0,2% ou 0,5% in Squalane', activeSlugs: ['retinol', 'squalane'] },
  { id: 'the-ordinary-ha', brand: 'The Ordinary', name: 'Hyaluronic Acid 2% + B5', activeSlugs: ['acide-hyaluronique'] },
  { id: 'the-ordinary-lactic', brand: 'The Ordinary', name: 'Lactic Acid 5% + HA', activeSlugs: ['acide-lactique', 'acide-hyaluronique'] },
  { id: 'the-ordinary-azelaic', brand: 'The Ordinary', name: 'Azelaic Acid Suspension 10%', activeSlugs: ['acide-azelaique'] },
  { id: 'the-ordinary-copper', brand: 'The Ordinary', name: 'Multi-Peptide + Copper Peptides 1%', activeSlugs: ['peptides', 'peptides-de-cuivre'] },
  { id: 'the-ordinary-peptides', brand: 'The Ordinary', name: 'Multi-Peptide + HA Serum', activeSlugs: ['peptides', 'acide-hyaluronique'] },
  { id: 'the-ordinary-salicylic', brand: 'The Ordinary', name: 'Salicylic Acid 2% Solution', activeSlugs: ['acide-salicylique'] },
  { id: 'aroma-zone-niacinamide', brand: 'Aroma-Zone', name: 'Sérum Niacinamide 10% + Zinc', activeSlugs: ['niacinamide'] },
  { id: 'aroma-zone-ha', brand: 'Aroma-Zone', name: 'Sérum Acide Hyaluronique 3,5%', activeSlugs: ['acide-hyaluronique'] },
  { id: 'aroma-zone-bakuchiol', brand: 'Aroma-Zone', name: 'Sérum Bakuchiol 1%', activeSlugs: ['bakuchiol'] },
  { id: 'aroma-zone-azelaic', brand: 'Aroma-Zone', name: 'Sérum Acide Azélaïque 10%', activeSlugs: ['acide-azelaique'] },
  { id: 'aroma-zone-retinal', brand: 'Aroma-Zone', name: 'Sérum Rétinal 0,1%', activeSlugs: ['retinal'] },
  { id: 'typology-niacinamide', brand: 'Typology', name: 'Sérum Imperfections 12% Niacinamide', activeSlugs: ['niacinamide'] },
  { id: 'typology-vitc', brand: 'Typology', name: 'Sérum Éclat 11% Vitamine C', activeSlugs: ['vitamine-c'] },
  { id: 'paulas-choice-bha', brand: "Paula's Choice", name: '2% BHA Liquid Exfoliant', activeSlugs: ['acide-salicylique'] },
  { id: 'cerave-lotion', brand: 'CeraVe', name: 'Lotion Hydratante Céramides', activeSlugs: ['ceramides', 'acide-hyaluronique'] },
  { id: 'cerave-bha-cleanser', brand: 'CeraVe', name: 'Gel Nettoyant Anti-Imperfections BHA', activeSlugs: ['acide-salicylique', 'niacinamide', 'ceramides'] },
  { id: 'lrp-hyalu-b5', brand: 'La Roche-Posay', name: 'Hyalu B5 Sérum', activeSlugs: ['acide-hyaluronique'] },
  { id: 'lrp-effaclar-duo', brand: 'La Roche-Posay', name: 'Effaclar Duo+M', activeSlugs: ['niacinamide', 'acide-salicylique'] },
  { id: 'medicube-pdrn', brand: 'Medicube', name: 'PDRN Pink Peptide Serum', activeSlugs: ['pdrn', 'peptides', 'niacinamide'] },
  { id: 'cosrx-pdrn-b5', brand: 'COSRX', name: '5 PDRN B5 Vital Soothing Toner', activeSlugs: ['pdrn'] },
  { id: 'cosrx-bha', brand: 'COSRX', name: 'BHA Blackhead Power Liquid', activeSlugs: ['acide-salicylique'] },
  { id: 'boj-spf', brand: 'Beauty of Joseon', name: 'Relief Sun Rice + Probiotics SPF 50+', activeSlugs: ['spf', 'postbiotiques'] },
  { id: 'skin1004-centella', brand: 'SKIN1004', name: 'Madagascar Centella Ampoule', activeSlugs: ['centella-asiatica'] },
  { id: 'byoma-milky-toner', brand: 'Byoma', name: 'Hydrating Milky Toner', activeSlugs: ['ceramides'] },
  { id: 'byoma-barrier', brand: 'Byoma', name: 'Barrier+ Repair Treatment', activeSlugs: ['ceramides', 'ectoine'] },
  { id: 'geek-gorgeous-cglow', brand: 'Geek & Gorgeous', name: 'C-Glow 15% Vitamine C', activeSlugs: ['vitamine-c'] },
  { id: 'geek-gorgeous-agame', brand: 'Geek & Gorgeous', name: 'A-Game 5 Rétinal 0,05%', activeSlugs: ['retinal'] },
  { id: 'biodance-pdrn-mist', brand: 'Biodance', name: 'Caviar PDRN Jelly Serum Mist', activeSlugs: ['pdrn', 'acide-hyaluronique'] },
  { id: 'rhode-glazing-milk', brand: 'Rhode', name: 'Glazing Milk', activeSlugs: ['ceramides'] },
  { id: 'haruharu-nad', brand: 'Haruharu Wonder', name: 'Black Rice Probiotics & NAD+ Mist', activeSlugs: ['nad-plus', 'postbiotiques'] },
  { id: 'cutacnyl-bpo', brand: 'Soin ciblé pharmacie', name: 'Peroxyde de benzoyle 2,5%–5%', activeSlugs: ['peroxyde-de-benzoyle'] },
];

export const STATUS_META = {
  synergie: {
    code: 'synergie',
    label: 'Synergie idéale',
    shortLabel: 'Synergie',
    badgeClass: 'status-synergie',
    icon: '✦',
    rank: 1,
  },
  compatible: {
    code: 'compatible',
    label: 'Compatible',
    shortLabel: 'Compatible',
    badgeClass: 'status-compatible',
    icon: '✓',
    rank: 2,
  },
  espacer: {
    code: 'espacer',
    label: 'À espacer (Matin / Soir)',
    shortLabel: 'À espacer',
    badgeClass: 'status-espacer',
    icon: '◐',
    rank: 3,
  },
  eviter: {
    code: 'eviter',
    label: 'À éviter ensemble',
    shortLabel: 'À éviter',
    badgeClass: 'status-eviter',
    icon: '✕',
    rank: 4,
  },
};

export function makePairSlug(slugA, slugB) {
  const [first, second] = [slugA, slugB].sort((a, b) => a.localeCompare(b));
  return `${first}-et-${second}`;
}

export function parsePairSlug(pairSlug, validSlugsSet) {
  const parts = String(pairSlug || '').split('-et-');
  if (parts.length !== 2) return null;
  const [a, b] = parts;
  if (!validSlugsSet.has(a) || !validSlugsSet.has(b) || a === b) return null;
  return { a, b, canonical: makePairSlug(a, b) };
}

function key(a, b) {
  return [a, b].sort((x, y) => x.localeCompare(y)).join('::');
}

// Règles explicites vérifiées scientifiquement (tolérance, oxydation, moment optimal)
const EXPLICIT_RULES = new Map([
  // --- À ÉVITER ENSEMBLE ---
  [
    key('retinol', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Gros risque d’irritation et d’oxydation',
      reason:
        'Le peroxyde de benzoyle peut abîmer le rétinol classique quand ils sont posés ensemble, et cumuler rougeurs, sécheresse et peau qui pèle.',
      routineAdvice: 'Mets le peroxyde de benzoyle en touche localisée le matin ou un autre soir, et le rétinol uniquement les soirs sans peroxyde.',
      phNote: 'Oxydation directe + double effet asséchant.',
    },
  ],
  [
    key('retinal', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Association trop irritante pour la peau',
      reason:
        'Même encapsulé, le rétinal reste puissant. Le cumuler avec du peroxyde de benzoyle le même soir irrite facilement la peau.',
      routineAdvice: 'Alterne un soir sur deux, avec un soir de pause hydratante (céramides, centella) entre les deux.',
      phNote: 'Risque élevé d’irritation de la barrière protectrice.',
    },
  ],
  [
    key('retinol', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'Double effet décapant trop agressif',
      reason:
        'L’acide glycolique affine la surface de la peau pendant que le rétinol accélère son renouvellement. Posés le même soir, ils causent souvent rougeurs, picotements et sensibilisation.',
      routineAdvice: 'Fais du « skin cycling » : 1 soir acide glycolique, 1 à 2 soirs rétinol, et 2 soirs pause hydratation (céramides/ectoïne).',
      phNote: 'Double stimulation acide + rétinoïde trop forte le même soir.',
    },
  ],
  [
    key('retinal', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'Risque fort de rougeurs et de tiraillements',
      reason:
        'Le rétinal agit encore plus vite que le rétinol. L’associer tout de suite à l’acide glycolique fragilise vite ta peau.',
      routineAdvice: 'Sépare-les sur des soirs différents et mets un SPF 50+ chaque matin.',
      phNote: 'Cumul d’actifs qui sensibilisent au soleil et irritent.',
    },
  ],
  [
    key('retinol', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Cumul asséchant : mieux vaut alterner les soirs',
      reason:
        'Le BHA nettoie l’intérieur des pores tandis que le rétinol assèche la surface. Ensemble le même soir, ils font vite peler ou tirailler la peau.',
      routineAdvice: 'Utilise le BHA 2 soirs par semaine et le rétinol les autres soirs ciblés.',
      phNote: 'Risque de sécheresse et de petites irritations.',
    },
  ],
  [
    key('retinal', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Association trop intense sur la même soirée',
      reason:
        'Rétinal et acide salicylique sont efficaces contre les imperfections, mais posés ensemble ils fragilisent ta peau.',
      routineAdvice: 'Alterne les soirs et ajoute un soin apaisant (céramides, centella ou ectoïne).',
      phNote: 'Inconfort fréquent en superposition directe.',
    },
  ],
  [
    key('acide-glycolique', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Sur-exfoliation : ne cumule pas deux acides séparés',
      reason:
        'En dehors d’un peeling déjà dosé par un labo, empiler un sérum BHA et un tonique AHA irrite trop la peau.',
      routineAdvice: 'Choisis un seul acide par soir (AHA pour l’éclat, BHA pour les points noirs) ou alterne d’un soir à l’autre.',
      phNote: 'Cumul de deux acides exfoliants à bas pH.',
    },
  ],
  [
    key('acide-glycolique', 'acide-lactique'),
    {
      status: 'eviter',
      headline: 'Doublon inutile d’acides AHA',
      reason:
        'Ils font partie de la même famille (AHA). Les empiler n’apporte pas plus d’efficacité mais double le risque de picotements.',
      routineAdvice: 'Garde l’acide lactique si ta peau est sensible ou sèche, ou le glycolique (1–2×/sem.) si elle le supporte bien.',
      phNote: 'Double exfoliation inutile.',
    },
  ],
  [
    key('acide-glycolique', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Irritation très probable',
      reason:
        'Mélanger un acide exfoliant fort et un soin anti-boutons oxydant peut vite causer tiraillements intenses et rougeurs.',
      routineAdvice: 'Sépare-les sur des jours différents et utilise un nettoyant tout doux.',
      phNote: 'Cumul irritant maximal.',
    },
  ],
  [
    key('acide-salicylique', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Double soin asséchant à séparer',
      reason:
        'Les deux agissent sur les boutons mais assèchent très vite la peau quand on les pose l’un sur l’autre.',
      routineAdvice: 'Garde le peroxyde de benzoyle en touche toute localisée ou demande conseil en pharmacie.',
      phNote: 'Risque de peau qui pèle et rougit.',
    },
  ],
  [
    key('vitamine-c', 'peptides-de-cuivre'),
    {
      status: 'eviter',
      headline: 'Mieux vaut les séparer Matin / Soir',
      reason:
        'Le cuivre peut oxyder la vitamine C pure (acide L-ascorbique), ce qui diminue l’intérêt des deux soins et peut picoter.',
      routineAdvice: 'Vitamine C le matin (sous SPF) et peptides de cuivre le soir : parfaits à 12 heures d’écart.',
      phNote: 'Oxydation possible entre le cuivre et la vitamine C pure.',
    },
  ],
  [
    key('vitamine-c', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Le peroxyde annule la vitamine C',
      reason:
        'Au contact direct sur la peau, le peroxyde de benzoyle oxyde la vitamine C presque tout de suite et coupe son effet éclat.',
      routineAdvice: 'Vitamine C le matin, peroxyde de benzoyle le soir (ou en soin court à rincer).',
      phNote: 'Oxydation directe sur la peau.',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'L’acide fort fragilise les peptides de cuivre',
      reason:
        'Un acide très acide peut déstabiliser le peptide de cuivre (GHK-Cu) et réduire son intérêt sur ta peau.',
      routineAdvice: 'Alterne les soirs ou mets les peptides de cuivre le matin (sans vitamine C pure).',
      phNote: 'Peptides de cuivre sensibles aux acides forts (pH < 4).',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'À ne pas poser à la même étape',
      reason:
        'Le pH acide d’un exfoliant BHA risque de fragiliser le cuivre contenu dans le peptide GHK-Cu.',
      routineAdvice: 'Utilise-les à deux moments différents de la journée ou un soir sur deux.',
      phNote: 'Conflit d’acidité entre BHA et GHK-Cu.',
    },
  ],
  [
    key('acide-lactique', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Double exfoliation déconseillée ensemble',
      reason:
        'Empiler deux sérums acides différents augmente le risque de rougeurs et de tiraillements sans réel bonus.',
      routineAdvice: 'Pose le BHA uniquement sur la zone T, ou alterne BHA et acide lactique d’un soir sur l’autre.',
      phNote: 'Cumul de deux acides exfoliants.',
    },
  ],

  // --- À ESPACER (MATIN / SOIR OU JOURS ALTERNÉS) ---
  [
    key('retinol', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Le duo star : Vitamine C le matin, rétinol le soir',
      reason:
        'La vitamine C est géniale le matin pour protéger des UV et de la pollution, tandis que le rétinol agit mieux le soir (il est sensible à la lumière). Les séparer évite aussi les irritations.',
      routineAdvice: 'Vitamine C le matin sous ton SPF 50+, rétinol le soir avec une crème aux céramides.',
      phNote: 'Parfaits sur 24h, trop stimulants posés l’un sur l’autre.',
    },
  ],
  [
    key('retinal', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Complémentaires : Vitamine C matin, rétinal soir',
      reason:
        'En mettant la vitamine C le matin et le rétinal le soir, tu profites de leurs deux effets sans agresser ta peau.',
      routineAdvice: 'Matin : Vitamine C + crème + SPF 50+. Soir : Rétinal + crème apaisante.',
      phNote: 'Meilleur moment pour chaque actif + tolérance préservée.',
    },
  ],
  [
    key('retinol', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'À alterner sur des soirs différents',
      reason:
        'L’acide lactique est plus doux que le glycolique, mais le superposer directement au rétinol le même soir reste trop stimulant.',
      routineAdvice: '1 à 2 soirs acide lactique, 2 à 3 soirs rétinol, 2 soirs pause hydratation.',
      phNote: 'Évite les tiraillements et la peau qui pèle.',
    },
  ],
  [
    key('retinal', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Mieux toléré un soir sur deux',
      reason:
        'Même encapsulé, le rétinal aime une routine calme le soir où tu le poses pour éviter les rougeurs.',
      routineAdvice: 'Garde une soirée séparée pour chacun des deux soins.',
      phNote: 'Protège le film protecteur naturel de la peau.',
    },
  ],
  [
    key('vitamine-c', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Deux actifs acides : mieux vaut les séparer',
      reason:
        'Vitamine C pure et acide glycolique sont acides tous les deux : posés coup sur coup, ils peuvent vite piquer ou faire rougir.',
      routineAdvice: 'Vitamine C le matin (effet antioxydant) + acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Évite les picotements liés au cumul acide.',
    },
  ],
  [
    key('vitamine-c', 'acide-salicylique'),
    {
      status: 'espacer',
      headline: 'Sépare matin et soir pour plus de confort',
      reason:
        'Sur une peau très habituée ça peut passer, mais les séparer limite nettement les picotements.',
      routineAdvice: 'Vitamine C le matin sous SPF, BHA 2 à 3 soirs par semaine.',
      phNote: 'Confort et efficacité optimisés.',
    },
  ],
  [
    key('vitamine-c', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Espace matin et soir si ta peau est sensible',
      reason:
        'Rien de dangereux ensemble, mais la superposition directe peut donner quelques rougeurs sur peau fine ou réactive.',
      routineAdvice: 'Vitamine C le matin sous SPF, acide lactique le soir.',
      phNote: 'Plus doux quand ils sont espacés.',
    },
  ],
  [
    key('niacinamide', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Compatibles ensemble : espace juste si tu es sensible',
      reason:
        'Le vieux mythe comme quoi vitamine C et niacinamide s’annulent est faux dans une routine normale (cette réaction n’arrive qu’à forte chaleur en labo). Le seul vrai souci : si tu empiles deux sérums très dosés, ta peau sensible peut rougir un peu.',
      routineAdvice: 'Dans un même soin, aucun souci. Avec deux sérums purs très concentrés, mets la vitamine C le matin et la niacinamide le soir (ou attends quelques minutes).',
      phNote: 'Aucun conflit chimique réel à température ambiante.',
    },
  ],
  [
    key('niacinamide', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Sépare-les si ton sérum niacinamide est à 10 %',
      reason:
        'Sur peau réactive, poser un sérum concentré en niacinamide juste après un tonique acide peut provoquer une petite rougeur passagère.',
      routineAdvice: 'Niacinamide le matin (ou après 15 min de pause), acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Confort renforcé en les espaçant.',
    },
  ],
  [
    key('peptides-de-cuivre', 'retinol'),
    {
      status: 'espacer',
      headline: 'Alterne pour garder deux routines bien efficaces',
      reason:
        'Les marques recommandent souvent d’alterner rétinol et peptides de cuivre pour limiter le risque d’irritation et préserver la formule.',
      routineAdvice: 'Peptides de cuivre le matin (sans vitamine C pure) ou en alternance un soir sur deux avec le rétinol.',
      phNote: 'Précaution simple pour protéger les deux formules.',
    },
  ],
  [
    key('peptides-de-cuivre', 'retinal'),
    {
      status: 'espacer',
      headline: 'Alterne les soirs pour plus de douceur',
      reason:
        'Séparer le rétinal et le GHK-Cu garde une routine lisible et évite de surcharger ta peau.',
      routineAdvice: 'Un soir rétinal, un soir peptides de cuivre + crème aux céramides.',
      phNote: 'Bonne pratique de formulation.',
    },
  ],
  [
    key('peptides', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Évite de poser les peptides juste après un acide fort',
      reason:
        'Les peptides préfèrent un environnement doux et neutre. Évite de les noyer directement sous un tonique acide fort.',
      routineAdvice: 'Peptides le matin ou les soirs de pause ; acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Stabilité idéale des peptides à pH doux.',
    },
  ],
  [
    key('exosomes', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Garde les exosomes sur une routine calme',
      reason:
        'Les exosomes cosmétiques sont délicats face aux acides forts. Les poser un autre soir te laisse profiter pleinement de leur effet apaisant.',
      routineAdvice: 'Acide glycolique 1 soir dédié, exosomes les autres jours et soirs.',
      phNote: 'Préserve la douceur du soin.',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Espace pour préserver les peptides de cuivre',
      reason:
        'Même avec un AHA plus doux comme l’acide lactique, mieux vaut appliquer les peptides de cuivre à un autre moment.',
      routineAdvice: 'Peptides de cuivre le matin, acide lactique le soir.',
      phNote: 'Le GHK-Cu n’aime pas les milieux acides.',
    },
  ],
  [
    key('peptides-de-cuivre', 'peroxyde-de-benzoyle'),
    {
      status: 'espacer',
      headline: 'À séparer matin et soir',
      reason:
        'Le peroxyde de benzoyle est très oxydant et peut fragiliser les peptides de cuivre.',
      routineAdvice: 'Peptides de cuivre le matin, soin localisé le soir.',
      phNote: 'Oxydation possible des peptides.',
    },
  ],
  [
    key('peroxyde-de-benzoyle', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Trop intense sur la peau en même temps',
      reason:
        'Ces deux soins peuvent être utiles séparément, mais pas posés l’un sur l’autre sur la même zone.',
      routineAdvice: 'Alterne les jours et mise bien sur ta crème aux céramides.',
      phNote: 'Évite les rougeurs et tiraillements.',
    },
  ],
  [
    key('acide-azelaique', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Mieux vaut espacer si ta peau est sensible',
      reason:
        'Les deux agissent sur le renouvellement de la peau et peuvent picoter lorsqu’ils sont posés ensemble.',
      routineAdvice: 'Acide azélaïque le matin (apaisant rougeurs), glycolique 1 à 2 soirs par semaine.',
      phNote: 'Bien plus confortable en séparant.',
    },
  ],

  // --- SYNERGIES IDÉALES ---
  [
    key('retinol', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'L’une des meilleures alliances skincare',
      reason:
        'La niacinamide aide ta peau à fabriquer ses lipides protecteurs et calme les rougeurs. Elle limite beaucoup la sécheresse liée au rétinol tout en aidant sur les pores et les marques.',
      routineAdvice: 'Pose la niacinamide juste avant le rétinol (ou le matin et le soir en complément).',
      phNote: 'Parfaitement compatibles, super tolérance.',
    },
  ],
  [
    key('retinal', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'Duo efficace et bien toléré',
      reason:
        'La niacinamide apaise et prépare la peau pour mieux supporter la rapidité du rétinal.',
      routineAdvice: 'Sérum niacinamide d’abord, attends 2 minutes, puis rétinal et crème.',
      phNote: 'Top pour l’éclat, les pores et le grain de peau.',
    },
  ],
  [
    key('retinol', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Le bouclier indispensable du soir',
      reason:
        'Les céramides compensent la perte d’hydratation causée par le rétinol et évitent l’effet peau qui pèle.',
      routineAdvice: 'Teste la méthode sandwich : fine couche de crème aux céramides → rétinol → seconde couche de crème.',
      phNote: 'Neutre, apaisant et 100 % compatible.',
    },
  ],
  [
    key('retinal', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Confort maximal sous rétinal',
      reason:
        'Rétinal + céramides, c’est le meilleur équilibre entre résultats visibles et peau apaisée.',
      routineAdvice: 'Pose ta crème aux céramides juste après le sérum au rétinal.',
      phNote: 'Protège durablement ta barrière cutanée.',
    },
  ],
  [
    key('retinol', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Le combo tendance pour éviter les tiraillements',
      reason:
        'L’ectoïne garde l’eau en surface et amortit très bien l’inconfort du rétinol sur les peaux sensibles ou déshydratées.',
      routineAdvice: 'Sérum à l’ectoïne → attends peau bien sèche → rétinol → crème.',
      phNote: 'Bouclier hydratant sans bloquer le rétinol.',
    },
  ],
  [
    key('retinal', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Alliance ultra-apaisante pour le soir',
      reason:
        'Réunit l’action lissante du rétinal et la protection hydratante de l’ectoïne.',
      routineAdvice: 'Superpose-les simplement dans ta routine du soir.',
      phNote: 'Parfait pour les peaux réactives en hiver.',
    },
  ],
  [
    key('vitamine-c', 'spf'),
    {
      status: 'synergie',
      headline: 'Le bouclier idéal du matin',
      reason:
        'La vitamine C complète la crème solaire en neutralisant une partie des radicaux libres créés par les UV et la pollution. Un combo au top contre les taches.',
      routineAdvice: 'Vitamine C → crème hydratante → SPF 50+ généreux (deux doigts).',
      phNote: 'Le duo protection de référence le matin.',
    },
  ],
  [
    key('niacinamide', 'acide-tranexamique'),
    {
      status: 'synergie',
      headline: 'Le duo K-Beauty star contre les marques post-acné',
      reason:
        'Ils unifient le teint chacun à leur manière, avec une douceur totale et zéro conflit.',
      routineAdvice: 'Utilise-les matin et soir avant ta crème (toujours avec SPF le matin).',
      phNote: 'Parfaitement compatibles et très doux.',
    },
  ],
  [
    key('niacinamide', 'acide-azelaique'),
    {
      status: 'synergie',
      headline: 'Super duo rougeurs, pores et imperfections',
      reason:
        'L’acide azélaïque calme les rougeurs et les taches pendant que la niacinamide limite la brillance et renforce la peau.',
      routineAdvice: 'Niacinamide en premier (plus fluide), puis acide azélaïque.',
      phNote: 'Bien toléré même sur peau réactive.',
    },
  ],
  [
    key('pdrn', 'peptides'),
    {
      status: 'synergie',
      headline: 'Le duo star de la K-Beauty 2027',
      reason:
        'Présent dans plein de sérums coréens viraux, ce duo mise sur le rebond et l’éclat (effet peau lumineuse) sans aucune irritation.',
      routineAdvice: 'Idéal matin et soir sur peau propre et un peu humide, suivi d’une crème légère.',
      phNote: 'Doux, neutres et zéro friction.',
    },
  ],
  [
    key('pdrn', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Routine apaisante complète',
      reason:
        'Le PDRN donne de l’éclat et du rebond pendant que les céramides gardent l’hydratation bien enfermée.',
      routineAdvice: 'Sérum ou toner PDRN suivi d’une crème aux céramides.',
      phNote: 'Hydratation en eau + lipides protecteurs.',
    },
  ],
  [
    key('centella-asiatica', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Combo SOS peau sensibilisée',
      reason:
        'Deux champions de l’apaisement : la centella calme les rougeurs et l’ectoïne retient l’eau longtemps.',
      routineAdvice: 'À utiliser matin et soir pendant une pause d’exfoliants ou quand il fait froid.',
      phNote: 'Zéro potentiel irritant.',
    },
  ],
  [
    key('nad-plus', 'postbiotiques'),
    {
      status: 'synergie',
      headline: 'Routine « peau reposée » venue de Corée',
      reason:
        'Les ferments apaisent et hydratent la surface de la peau pendant que le NAD+ réveille le teint terne.',
      routineAdvice: 'Essence fermentée → sérum ou brume NAD+ → crème légère → SPF.',
      phNote: 'Synergie douce sans irritation.',
    },
  ],
  [
    key('acide-hyaluronique', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Hydratation + scellage parfait',
      reason:
        'L’acide hyaluronique attire l’eau ; les céramides l’empêchent de s’évaporer pour une peau douce toute la journée.',
      routineAdvice: 'Acide hyaluronique sur peau un peu humide, puis crème aux céramides tout de suite.',
      phNote: 'La base simple de toute bonne routine.',
    },
  ],
  [
    key('acide-hyaluronique', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Double bouclier anti-déshydratation',
      reason:
        'Ultra doux : repulpe vite la peau tout en l’aidant à garder son eau face au froid ou au chauffage.',
      routineAdvice: 'Parfait pour tous les types de peau matin et soir.',
      phNote: 'Tolérance irréprochable.',
    },
  ],
  [
    key('acide-salicylique', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'Duo top contre points noirs et brillance',
      reason:
        'Le BHA nettoie les pores pendant que la niacinamide calme les rougeurs et l’excès de sébum.',
      routineAdvice: 'BHA en tonique ou sérum d’abord, puis niacinamide (ou BHA le soir et niacinamide matin & soir).',
      phNote: 'Complémentaires sur peaux mixtes à grasses.',
    },
  ],
  [
    key('bakuchiol', 'vitamine-c'),
    {
      status: 'synergie',
      headline: 'L’alternative douce au duo rétinol + vitamine C',
      reason:
        'Le bakuchiol n’irrite pas et ne craint pas la lumière : il s’allie à la vitamine C pour l’éclat et le grain de peau sans rougeurs.',
      routineAdvice: 'Idéal si ta peau sensible ne supporte pas encore le rétinol.',
      phNote: 'Bonne tolérance cutanée.',
    },
  ],
  [
    key('postbiotiques', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Soutien complet de la barrière protectrice',
      reason:
        'Associe des ferments apaisants et des lipides réparateurs — parfait pour une routine simple et douce.',
      routineAdvice: 'Essence fermentée puis crème aux céramides matin et soir.',
      phNote: 'Neutre et apaisant.',
    },
  ],
]);

const BARRIER_SOOTHERS = new Set([
  'ceramides',
  'centella-asiatica',
  'ectoine',
  'squalane',
  'postbiotiques',
  'acide-hyaluronique',
  'pdrn',
  'bakuchiol',
]);

const STRONG_EXFOLIANTS = new Set([
  'acide-glycolique',
  'acide-salicylique',
  'acide-lactique',
  'peroxyde-de-benzoyle',
]);

const RETINOIDS = new Set(['retinol', 'retinal']);

export function getPairCompatibility(activeA, activeB) {
  const k = key(activeA.slug, activeB.slug);
  const explicit = EXPLICIT_RULES.get(k);
  if (explicit) {
    return {
      ...explicit,
      meta: STATUS_META[explicit.status],
    };
  }

  // Règles par défaut intelligentes basées sur les propriétés chimiques
  const aSoother = BARRIER_SOOTHERS.has(activeA.slug);
  const bSoother = BARRIER_SOOTHERS.has(activeB.slug);
  const maxIrr = Math.max(activeA.irritationWeight || 0, activeB.irritationWeight || 0);
  const sumIrr = (activeA.irritationWeight || 0) + (activeB.irritationWeight || 0);

  if (activeA.slug === 'spf' || activeB.slug === 'spf') {
    const other = activeA.slug === 'spf' ? activeB : activeA;
    if (other.photosensitizing) {
      return {
        status: 'synergie',
        headline: 'Indispensable le matin pour protéger ta peau',
        reason: `${other.name} rend la peau plus sensible aux UV : un SPF 30 à 50+ chaque matin évite rougeurs et nouvelles taches.`,
        routineAdvice: `Mets ${other.name} le soir, et le SPF en dernière étape du matin.`,
        phNote: 'Complémentarité indispensable.',
        meta: STATUS_META.synergie,
      };
    }
    return {
      status: 'compatible',
      headline: 'Totalement compatible : le SPF termine toujours la routine',
      reason: `Tu peux poser ${other.name} avant ta crème solaire sans aucun problème.`,
      routineAdvice: `Laisse absorber ${other.name} 1 minute puis applique deux doigts de SPF en dernière étape du matin.`,
      phNote: 'Aucune incompatibilité.',
      meta: STATUS_META.compatible,
    };
  }

  if ((aSoother && maxIrr >= 2) || (bSoother && maxIrr >= 2)) {
    const calm = aSoother ? activeA : activeB;
    const potent = aSoother ? activeB : activeA;
    return {
      status: 'synergie',
      headline: `${calm.name} adoucit très bien ${potent.name}`,
      reason: `Aucun conflit : ${calm.name} apporte du confort pendant que ${potent.name} agit de façon ciblée.`,
      routineAdvice: `Garde ${calm.name} dans la même routine que ${potent.name} pour limiter sécheresse et tiraillements.`,
      phNote: 'Duo douceur + efficacité.',
      meta: STATUS_META.synergie,
    };
  }

  if (sumIrr >= 5 || (RETINOIDS.has(activeA.slug) && RETINOIDS.has(activeB.slug))) {
    return {
      status: 'eviter',
      headline: 'Doublon ou risque d’irritation trop élevé',
      reason: `Associer ${activeA.name} et ${activeB.name} le même soir sollicite trop ta peau sans vrai bénéfice en plus.`,
      routineAdvice: 'Choisis un seul de ces deux actifs par routine, ou alterne-les un soir sur deux.',
      phNote: 'Évite d’en faire trop d’un coup.',
      meta: STATUS_META.eviter,
    };
  }

  if (sumIrr >= 3) {
    return {
      status: 'espacer',
      headline: 'Possible en alternance pour ménager ta peau',
      reason: `Ils ne s’annulent pas directement, mais cumulent un peu trop de puissance ensemble (${activeA.name} + ${activeB.name}).`,
      routineAdvice: 'Sépare-les matin et soir ou sur deux soirs distincts, surtout si ta peau est sensible.',
      phNote: 'Précaution de confort.',
      meta: STATUS_META.espacer,
    };
  }

  return {
    status: 'compatible',
    headline: 'Association douce et sans conflit connu',
    reason: `${activeA.name} et ${activeB.name} s’entendent très bien dans la même routine sans se gêner.`,
    routineAdvice: 'Pose toujours la texture la plus liquide (toner, sérum fluide) avant la plus riche (crème, huile).',
    phNote: 'Aucune interaction négative connue.',
    meta: STATUS_META.compatible,
  };
}

export function evaluateRoutine(selectedSlugs, activesBySlug) {
  const uniqueSlugs = [...new Set(selectedSlugs)].filter((s) => activesBySlug.has(s));
  const selectedActives = uniqueSlugs.map((s) => activesBySlug.get(s));

  const pairs = [];
  let avoidCount = 0;
  let spaceCount = 0;
  let synergyCount = 0;

  for (let i = 0; i < selectedActives.length; i += 1) {
    for (let j = i + 1; j < selectedActives.length; j += 1) {
      const a = selectedActives[i];
      const b = selectedActives[j];
      const result = getPairCompatibility(a, b);
      if (result.status === 'eviter') avoidCount += 1;
      else if (result.status === 'espacer') spaceCount += 1;
      else if (result.status === 'synergie') synergyCount += 1;

      pairs.push({
        aSlug: a.slug,
        bSlug: b.slug,
        aName: a.name,
        bName: b.name,
        pairSlug: makePairSlug(a.slug, b.slug),
        ...result,
      });
    }
  }

  // Trier par gravité pour afficher les alertes en premier
  pairs.sort((p1, p2) => p2.meta.rank - p1.meta.rank);

  // Score Barrière Cutanée (0–100)
  let totalIrritation = 0;
  let sootherBonus = 0;
  let strongExfoliantCount = 0;
  let hasSpf = false;
  let needsSpf = false;

  for (const act of selectedActives) {
    totalIrritation += act.irritationWeight || 0;
    if (BARRIER_SOOTHERS.has(act.slug)) sootherBonus += 6;
    if (STRONG_EXFOLIANTS.has(act.slug)) strongExfoliantCount += 1;
    if (act.slug === 'spf') hasSpf = true;
    if (act.photosensitizing) needsSpf = true;
  }

  let barrierScore = 100 - totalIrritation * 7 - avoidCount * 16 - spaceCount * 5 + Math.min(sootherBonus, 18);
  if (strongExfoliantCount >= 2) barrierScore -= 12;
  if (needsSpf && !hasSpf) barrierScore -= 8;
  barrierScore = Math.max(15, Math.min(100, Math.round(barrierScore)));

  let barrierLabel = 'Peau tranquille';
  let barrierTone = 'ok';
  if (barrierScore < 55) {
    barrierLabel = 'Surcharge active — risque d’irritation';
    barrierTone = 'danger';
  } else if (barrierScore < 78) {
    barrierLabel = 'Routine stimulante — à alterner';
    barrierTone = 'warn';
  }

  // Construction de l'ordre d'application Matin & Soir
  const morning = [];
  const evening = [];
  const eveningAlt = [];

  for (const act of [...selectedActives].sort((x, y) => x.layerOrder - y.layerOrder)) {
    if (act.slug === 'spf') {
      morning.push(act);
    } else if (act.timing === 'matin') {
      morning.push(act);
    } else if (act.timing === 'soir') {
      const conflictsWithExisting = evening.some((ex) => {
        const res = getPairCompatibility(ex, act);
        return res.status === 'eviter' || res.status === 'espacer';
      });
      if (conflictsWithExisting) {
        eveningAlt.push(act);
      } else {
        evening.push(act);
      }
    } else {
      const conflictMorning = morning.some((ex) => {
        const res = getPairCompatibility(ex, act);
        return res.status === 'eviter' || res.status === 'espacer';
      });
      const conflictEvening = evening.some((ex) => {
        const res = getPairCompatibility(ex, act);
        return res.status === 'eviter' || res.status === 'espacer';
      });

      if (!conflictMorning) morning.push(act);
      if (!conflictEvening) evening.push(act);
      else if (conflictMorning) eveningAlt.push(act);
    }
  }

  let overallStatus = 'compatible';
  if (avoidCount > 0) overallStatus = 'eviter';
  else if (spaceCount > 0) overallStatus = 'espacer';
  else if (synergyCount > 0) overallStatus = 'synergie';

  const alerts = [];
  if (needsSpf && !hasSpf) {
    alerts.push('Ta sélection contient un actif sensible au soleil : ajoute un SPF 30 à 50+ chaque matin.');
  }
  if (strongExfoliantCount >= 2) {
    alerts.push('Tu cumules plusieurs exfoliants ou actifs forts : espace-les sur des soirs différents.');
  }
  if (totalIrritation >= 6 && sootherBonus === 0) {
    alerts.push('Pense à ajouter un soin apaisant (céramides, centella ou ectoïne) pour protéger ta peau.');
  }

  return {
    selectedActives,
    pairs,
    counts: { avoidCount, spaceCount, synergyCount },
    overallStatus,
    overallMeta: STATUS_META[overallStatus],
    barrierScore,
    barrierLabel,
    barrierTone,
    morning,
    evening,
    eveningAlt,
    alerts,
    needsSpf,
    hasSpf,
  };
}
