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

// Règles explicites documentées scientifiquement (pH, oxydation, tolérance barrière)
const EXPLICIT_RULES = new Map([
  // --- À ÉVITER ENSEMBLE ---
  [
    key('retinol', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Risque fort d’irritation et d’oxydation mutuelle',
      reason:
        'Le peroxyde de benzoyle est un agent oxydant qui peut dégrader le rétinol classique lorsqu’ils sont appliqués en même temps, tout en multipliant sécheresse, rougeurs et desquamation.',
      routineAdvice: 'Utilisez le peroxyde de benzoyle en soin localisé le matin ou un autre soir, et le rétinol uniquement les soirs sans peroxyde.',
      phNote: 'Oxydation directe + cumul irritant élevé.',
    },
  ],
  [
    key('retinal', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Association trop irritante pour la barrière cutanée',
      reason:
        'Bien que le rétinal encapsulé soit plus stable que le rétinol nu, cumuler un rétinoïde puissant et du peroxyde de benzoyle le même soir expose à un fort inconfort cutané.',
      routineAdvice: 'Alternez strictement un soir sur deux, avec un soir de pause hydratante (céramides, centella) entre les deux.',
      phNote: 'Risque élevé d’altération du film hydrolipidique.',
    },
  ],
  [
    key('retinol', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'Double action kératolytique trop agressive',
      reason:
        'L’acide glycolique (AHA) affine rapidement la couche cornée pendant que le rétinol accélère le renouvellement cellulaire. Superposés le même soir, ils provoquent très souvent rougeurs, picotements et sensibilisation.',
      routineAdvice: 'Pratiquez le « skin cycling » : 1 soir acide glycolique, 1 à 2 soirs rétinol, et 1 à 2 soirs récupération (céramides/ectoïne).',
      phNote: 'pH acide (AHA ~3,5) + fort potentiel irritant cumulé.',
    },
  ],
  [
    key('retinal', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'Risque élevé de sensibilisation et de brûlures légères',
      reason:
        'Le rétinal agit encore plus vite que le rétinol. L’associer immédiatement à l’acide glycolique (AHA le plus pénétrant) fragilise vite la barrière cutanée.',
      routineAdvice: 'Séparez-les sur des soirs différents et appliquez un SPF 50+ chaque matin.',
      phNote: 'Cumul d’actifs photosensibilisants et décapants.',
    },
  ],
  [
    key('retinol', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Cumul asséchant : mieux vaut alterner les soirs',
      reason:
        'Le BHA dissout le sébum dans les pores tandis que le rétinol peut assécher la surface. Ensemble le même soir, ils augmentent fortement le risque de peau qui pèle ou tiraille.',
      routineAdvice: 'BHA 2 soirs par semaine, rétinol les autres soirs ciblés, ou BHA ponctuellement le matin uniquement si votre peau le tolère très bien.',
      phNote: 'Risque de sécheresse de rebond et de micro-irritations.',
    },
  ],
  [
    key('retinal', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Association trop intense sur une même session',
      reason:
        'Rétinal et acide salicylique sont tous deux efficaces contre les imperfections, mais les superposer fragilise la barrière cutanée et peut aggraver les rougeurs.',
      routineAdvice: 'Alternez les soirs et ajoutez un soin barrière (céramides, centella ou ectoïne).',
      phNote: 'Inconfort cutané fréquent en superposition directe.',
    },
  ],
  [
    key('acide-glycolique', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Sur-exfoliation : ne cumulez pas deux acides séparés',
      reason:
        'En dehors d’un produit déjà formulé et dosé par un laboratoire (ex. peeling hebdomadaire), superposer un sérum BHA et un tonique AHA entraîne une sur-exfoliation qui fragilise la peau.',
      routineAdvice: 'Choisissez un seul acide par soirée (AHA pour l’éclat/texture, BHA pour les pores/points noirs) ou alternez selon la semaine.',
      phNote: 'Cumul de pH acides (~3,2–3,8).',
    },
  ],
  [
    key('acide-glycolique', 'acide-lactique'),
    {
      status: 'eviter',
      headline: 'Doublon inutile d’acides AHA',
      reason:
        'L’acide glycolique et l’acide lactique appartiennent à la même famille des AHA. Les superposer n’apporte pas plus de bénéfice mais double le risque de picotements.',
      routineAdvice: 'Choisissez l’acide lactique si votre peau est sensible/sèche, ou le glycolique (1–2×/sem.) si votre peau est résistante.',
      phNote: 'Redondance d’exfoliation chimique.',
    },
  ],
  [
    key('acide-glycolique', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Irritation sévère très probable',
      reason:
        'Mélanger un acide exfoliant puissant et un actif anti-acné oxydant peut entraîner tiraillements intenses, rougeurs diffuses et altération de la barrière cutanée.',
      routineAdvice: 'Séparez strictement leur utilisation sur des jours distincts et privilégiez un nettoyant apaisant.',
      phNote: 'Cumul irritant maximal.',
    },
  ],
  [
    key('acide-salicylique', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Double traitement asséchant à séparer',
      reason:
        'Les deux agissent sur les imperfections mais assèchent fortement l’épiderme lorsqu’ils sont appliqués l’un sur l’autre.',
      routineAdvice: 'Gardez le peroxyde de benzoyle en touche ultra-localisée ou demandez conseil à un pharmacien/dermatologue.',
      phNote: 'Risque de desquamation et de rougeurs.',
    },
  ],
  [
    key('vitamine-c', 'peptides-de-cuivre'),
    {
      status: 'eviter',
      headline: 'Incompatibilité chimique en superposition directe',
      reason:
        'Les ions cuivre (GHK-Cu) peuvent catalyser l’oxydation de la vitamine C pure (acide L-ascorbique), ce qui réduit l’efficacité des deux actifs et peut provoquer une irritation.',
      routineAdvice: 'Vitamine C le matin (avec SPF) et peptides de cuivre le soir — ils s’entendent parfaitement à 12 heures d’intervalle.',
      phNote: 'Réaction rédox entre ions cuivre et acide ascorbique.',
    },
  ],
  [
    key('vitamine-c', 'peroxyde-de-benzoyle'),
    {
      status: 'eviter',
      headline: 'Oxydation immédiate de la vitamine C',
      reason:
        'Le peroxyde de benzoyle oxyde la vitamine C presque instantanément au contact sur la peau, annulant son effet antioxydant et éclat.',
      routineAdvice: 'Vitamine C le matin, peroxyde de benzoyle le soir (ou en soin court à rincer).',
      phNote: 'Oxydation directe d’un antioxydant par un oxydant.',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-glycolique'),
    {
      status: 'eviter',
      headline: 'Le pH acide déstabilise les peptides de cuivre',
      reason:
        'Un acide exfoliant à bas pH peut dénaturer le complexe cuivre-peptide (GHK-Cu) et diminuer sensiblement son intérêt cosmétique.',
      routineAdvice: 'Alternez les soirs ou réservez les peptides de cuivre au matin (si vous n’utilisez pas de vitamine C pure).',
      phNote: 'Sensibilité du GHK-Cu aux milieux très acides (pH < 4).',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'À ne pas superposer à la même étape',
      reason:
        'Le pH acide d’un exfoliant BHA risque de fragiliser la liaison du cuivre dans le peptide GHK-Cu.',
      routineAdvice: 'Espacez sur deux moments distincts de la journée ou alternez les soirs.',
      phNote: 'Conflit de pH entre BHA et GHK-Cu.',
    },
  ],
  [
    key('acide-lactique', 'acide-salicylique'),
    {
      status: 'eviter',
      headline: 'Double exfoliation déconseillée en superposition',
      reason:
        'Empiler deux sérums acides différents augmente inutilement le risque d’irritation et de rougeurs.',
      routineAdvice: 'Utilisez le BHA sur la zone T uniquement ou alternez BHA et acide lactique d’une soirée sur l’autre.',
      phNote: 'Cumul d’acides à bas pH.',
    },
  ],

  // --- À ESPACER (MATIN / SOIR OU JOURS ALTERNÉS) ---
  [
    key('retinol', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Le duo star… à condition de les séparer Matin / Soir',
      reason:
        'La vitamine C pure agit idéalement à pH acide le matin pour protéger des UV et de la pollution, tandis que le rétinol agit à pH proche de la neutralité le soir pour le renouvellement cellulaire.',
      routineAdvice: 'Vitamine C le matin sous votre SPF 50+, rétinol le soir avec une crème aux céramides.',
      phNote: 'Complémentaires en 24h, irritants en superposition immédiate.',
    },
  ],
  [
    key('retinal', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Complémentaires, mais séparez matin et soir',
      reason:
        'En utilisant la vitamine C le matin et le rétinal le soir, vous maximisez l’éclat et la longévité cutanée sans risquer de sur-stimuler la peau.',
      routineAdvice: 'Matin : Vitamine C + Crème + SPF. Soir : Rétinal + Crème apaisante.',
      phNote: 'Optimisation pH + tolérance cutanée.',
    },
  ],
  [
    key('retinol', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'À alterner sur des soirs différents',
      reason:
        'L’acide lactique est plus doux que le glycolique, mais le cumuler directement avec le rétinol le même soir reste déconseillé pour préserver la barrière cutanée.',
      routineAdvice: '1 à 2 soirs acide lactique, 2 à 3 soirs rétinol, 2 soirs récupération.',
      phNote: 'Prévention des tiraillements.',
    },
  ],
  [
    key('retinal', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Mieux toléré en alternance d’un soir sur l’autre',
      reason:
        'Même encapsulé, le rétinal mérite une routine sobre le soir où vous l’appliquez afin d’éviter toute réactivité.',
      routineAdvice: 'Gardez une soirée dédiée à chaque actif.',
      phNote: 'Respect du film hydrolipidique.',
    },
  ],
  [
    key('vitamine-c', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Deux acides puissants : préférez les séparer',
      reason:
        'La vitamine C pure et l’acide glycolique ont tous deux un pH acide et peuvent provoquer picotements et rougeurs lorsqu’ils sont appliqués coup sur coup.',
      routineAdvice: 'Vitamine C le matin (antioxydant) + Acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Cumul acide à éviter en couche successive.',
    },
  ],
  [
    key('vitamine-c', 'acide-salicylique'),
    {
      status: 'espacer',
      headline: 'Séparez matin et soir pour plus de confort',
      reason:
        'Sur peau résistante cela peut parfois passer, mais les utiliser séparément évite les picotements et préserve un pH optimal pour chacun.',
      routineAdvice: 'Vitamine C le matin, BHA 2 à 3 soirs par semaine.',
      phNote: 'Confort cutané et efficacité optimale.',
    },
  ],
  [
    key('vitamine-c', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Espacez matin et soir pour ménager la peau',
      reason:
        'L’association directe n’est pas dangereuse mais peut entraîner des rougeurs sur les peaux fines ou réactives.',
      routineAdvice: 'Vitamine C le matin sous SPF, acide lactique le soir.',
      phNote: 'Séparation recommandée pour peaux sensibles.',
    },
  ],
  [
    key('niacinamide', 'vitamine-c'),
    {
      status: 'espacer',
      headline: 'Compatible dans les formules modernes, à espacer si peau sensible',
      reason:
        'Le vieux mythe affirmant que niacinamide et vitamine C s’annulent est largement nuancé aujourd’hui : dans un même produit stabilisé, ils fonctionnent très bien. En superposition de deux sérums concentrés (ex. vitamine C pure acide + niacinamide 10 %), de légères rougeurs temporaires restent possibles.',
      routineAdvice: 'Si vous utilisez deux sérums purs, appliquez la vitamine C le matin et la niacinamide le soir — ou attendez 10–15 minutes entre les deux.',
      phNote: 'Conversion partielle en niacine rare mais possible à très bas pH.',
    },
  ],
  [
    key('niacinamide', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Préférez les séparer si votre niacinamide est à 10 %',
      reason:
        'Un fort décalage de pH entre l’acide glycolique (~3,5) et un sérum concentré en niacinamide peut occasionner des rougeurs passagères (flush) sur peau réactive.',
      routineAdvice: 'Niacinamide le matin (ou après 20 min de pause), acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Écart de pH possible si sérums superposés immédiatement.',
    },
  ],
  [
    key('peptides-de-cuivre', 'retinol'),
    {
      status: 'espacer',
      headline: 'Séparez pour profiter de deux actifs haut de gamme',
      reason:
        'Les fabricants recommandent en général d’alterner rétinol et peptides de cuivre pour limiter le risque de déstabilisation et éviter toute irritation inutile.',
      routineAdvice: 'Peptides de cuivre le matin (sans vitamine C pure) ou en alternance un soir sur deux avec le rétinol.',
      phNote: 'Précaution de stabilité formulatoire.',
    },
  ],
  [
    key('peptides-de-cuivre', 'retinal'),
    {
      status: 'espacer',
      headline: 'Alternez les soirs pour préserver les deux formules',
      reason:
        'Séparer le rétinal et le GHK-Cu évite les interactions indésirables et permet de garder une routine simple et lisible.',
      routineAdvice: 'Un soir rétinal, un soir peptides de cuivre + crème céramides.',
      phNote: 'Bonne pratique formulatoire.',
    },
  ],
  [
    key('peptides', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Évitez de superposer juste après un acide fort',
      reason:
        'Les peptides classiques sont sensibles à un pH très acide prolongé. Leur efficacité cosmétique est optimale quand ils ne sont pas noyés sous un peeling AHA.',
      routineAdvice: 'Peptides le matin ou les soirs de récupération ; acide glycolique 1 à 2 soirs par semaine.',
      phNote: 'Stabilité optimale des peptides à pH neutre (5–7).',
    },
  ],
  [
    key('exosomes', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Gardez les exosomes sur une routine calme',
      reason:
        'Les vésicules cosmétiques (exosomes) sont fragiles face aux acides forts à bas pH. Les appliquer séparément maximise leur intérêt apaisant et éclat.',
      routineAdvice: 'Acide glycolique 1 soir dédié, exosomes les autres jours et soirs.',
      phNote: 'Préservation des actifs biotech 2027.',
    },
  ],
  [
    key('peptides-de-cuivre', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Espacez pour préserver la stabilité du cuivre',
      reason:
        'Même avec un AHA plus doux comme l’acide lactique, il vaut mieux appliquer les peptides de cuivre à un autre moment de la journée.',
      routineAdvice: 'Peptides de cuivre le matin, acide lactique le soir.',
      phNote: 'Sensibilité pH du GHK-Cu.',
    },
  ],
  [
    key('peptides-de-cuivre', 'peroxyde-de-benzoyle'),
    {
      status: 'espacer',
      headline: 'À séparer matin et soir',
      reason:
        'Le peroxyde de benzoyle étant très oxydant, il risque de nuire à la stabilité des peptides de cuivre.',
      routineAdvice: 'Peptides de cuivre le matin, traitement localisé le soir.',
      phNote: 'Oxydation potentielle du complexe peptidique.',
    },
  ],
  [
    key('peroxyde-de-benzoyle', 'acide-lactique'),
    {
      status: 'espacer',
      headline: 'Trop de tension sur la barrière en même temps',
      reason:
        'Ces deux actifs peuvent être utiles sur des problématiques distinctes mais ne doivent pas être posés au même moment sur la même zone.',
      routineAdvice: 'Alternez les jours et renforcez la crème aux céramides.',
      phNote: 'Prévention des irritations.',
    },
  ],
  [
    key('acide-azelaique', 'acide-glycolique'),
    {
      status: 'espacer',
      headline: 'Possible sur peau habituée, mieux vaut espacer',
      reason:
        'Les deux ont un pH légèrement acide et une action sur le renouvellement : ensemble ils peuvent picoter les peaux sensibles.',
      routineAdvice: 'Acide azélaïque le matin (apaisant rougeurs), glycolique 1–2 soirs/semaine.',
      phNote: 'Meilleure tolérance en les espaçant.',
    },
  ],

  // --- SYNERGIES IDÉALES ---
  [
    key('retinol', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'L’une des meilleures alliances skincare',
      reason:
        'La niacinamide renforce la synthèse de céramides et apaise les rougeurs, ce qui réduit nettement la sécheresse et les picotements liés au rétinol tout en ciblant pores et marques.',
      routineAdvice: 'Appliquez la niacinamide juste avant le rétinol (ou le matin et le soir en complément).',
      phNote: 'pH compatibles (5–6), tolérance prouvée.',
    },
  ],
  [
    key('retinal', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'Duo haute performance et bonne tolérance',
      reason:
        'La niacinamide prépare et calme la barrière cutanée pour mieux accueillir la rapidité d’action du rétinaldéhyde.',
      routineAdvice: 'Niacinamide en sérum fluide, laissez pénétrer 2 minutes, puis rétinal et crème.',
      phNote: 'Synergie parfaite éclat / pores / grain de peau.',
    },
  ],
  [
    key('retinol', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Le bouclier indispensable du soir',
      reason:
        'Les céramides compensent immédiatement la perte en lipides provoquée par les rétinoïdes et limitent l’effet peau qui pèle.',
      routineAdvice: 'Utilisez la méthode sandwich : fine couche de crème aux céramides → rétinol → seconde couche de crème.',
      phNote: 'Neutre et réparateur, 100 % compatible.',
    },
  ],
  [
    key('retinal', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Confort maximal sous rétinal',
      reason:
        'L’association rétinal + céramides offre le meilleur équilibre efficacité / préservation de la barrière cutanée.',
      routineAdvice: 'Appliquez votre crème aux céramides juste après le sérum au rétinal.',
      phNote: 'Barrière cutanée préservée.',
    },
  ],
  [
    key('retinol', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Le combo tendance 2027 pour éviter les brûlures',
      reason:
        'L’ectoïne forme un film hydratant protecteur qui amortit remarquablement l’inconfort des rétinoïdes sur les peaux sensibles ou déshydratées.',
      routineAdvice: 'Sérum à l’ectoïne → attendez peau sèche → rétinol → crème.',
      phNote: 'Protection extrêmolyte sans bloquer l’actif.',
    },
  ],
  [
    key('retinal', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Alliance skin longevity ultra-apaisante',
      reason:
        'Réunit la puissance rénovatrice du rétinal et la résistance hydratante de l’ectoïne.',
      routineAdvice: 'Superposez simplement dans votre routine du soir.',
      phNote: 'Parfait pour peaux réactives en hiver.',
    },
  ],
  [
    key('vitamine-c', 'spf'),
    {
      status: 'synergie',
      headline: 'Le bouclier ultime du matin',
      reason:
        'La vitamine C complète l’action des filtres UV en neutralisant les radicaux libres qui échappent à la crème solaire, tout en optimisant la prévention des taches.',
      routineAdvice: 'Vitamine C → crème hydratante → SPF 50+ généreux (deux doigts).',
      phNote: 'Synergie photoprotectrice de référence.',
    },
  ],
  [
    key('niacinamide', 'acide-tranexamique'),
    {
      status: 'synergie',
      headline: 'Le duo K-Beauty n°1 contre les marques post-acné',
      reason:
        'Tous deux ciblent l’uniformité du teint par des mécanismes complémentaires et à pH très proche, sans sensibiliser la peau.',
      routineAdvice: 'Peut s’appliquer matin et soir avant votre crème (toujours avec SPF le matin).',
      phNote: 'pH neutres parfaitement alignés.',
    },
  ],
  [
    key('niacinamide', 'acide-azelaique'),
    {
      status: 'synergie',
      headline: 'Excellent duo rougeurs, pores et imperfections',
      reason:
        'L’acide azélaïque calme l’inflammation visible et les taches pendant que la niacinamide régule le sébum et consolide la barrière.',
      routineAdvice: 'Niacinamide en premier (texture fluide), puis acide azélaïque en crème-gel.',
      phNote: 'Tolérance élevée même sur peaux réactives.',
    },
  ],
  [
    key('pdrn', 'peptides'),
    {
      status: 'synergie',
      headline: 'Le cœur de la tendance biotech 2027',
      reason:
        'Présent dans les sérums coréens stars, ce duo mise sur le rebond, l’éclat sain (cloudglow) et la résilience cutanée sans aucun effet irritant.',
      routineAdvice: 'Idéal matin et soir sur peau propre et légèrement humide, scellé par une crème légère.',
      phNote: 'pH doux et neutres, zéro friction chimique.',
    },
  ],
  [
    key('pdrn', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Routine « derm recovery » apaisante complète',
      reason:
        'Le PDRN soutient la sensation de récupération et d’éclat tandis que les céramides scellent les lipides de la barrière cutanée.',
      routineAdvice: 'Sérum PDRN suivi d’une crème riche en céramides, parfait après un hiver froid.',
      phNote: 'Complémentarité eau + lipides.',
    },
  ],
  [
    key('centella-asiatica', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Combo SOS barrière cutanée fragilisée',
      reason:
        'Deux références absolues de l’apaisement : la centella calme les rougeurs visibles et l’ectoïne retient durablement l’hydratation.',
      routineAdvice: 'Utilisez matin et soir lors d’une pause d’exfoliants ou en période de froid.',
      phNote: 'Zéro potentiel irritant.',
    },
  ],
  [
    key('nad-plus', 'postbiotiques'),
    {
      status: 'synergie',
      headline: 'Routine « peau reposée » venue de Corée',
      reason:
        'Les ferments postbiotiques équilibrent le microbiome et l’hydratation de surface tandis que le NAD+ cible l’aspect terne et fatigué.',
      routineAdvice: 'Essence fermentée → sérum ou brume NAD+ → crème légère → SPF.',
      phNote: 'Synergie K-Beauty 2027 sans irritation.',
    },
  ],
  [
    key('acide-hyaluronique', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Hydratation + scellage parfait',
      reason:
        'L’acide hyaluronique attire l’eau dans la couche superficielle ; les céramides l’empêchent de s’évaporer pour un confort durable.',
      routineAdvice: 'Acide hyaluronique sur peau légèrement humide, puis crème aux céramides aussitôt.',
      phNote: 'La base universelle de toute routine.',
    },
  ],
  [
    key('acide-hyaluronique', 'ectoine'),
    {
      status: 'synergie',
      headline: 'Double bouclier anti-déshydratation',
      reason:
        'Association ultra-douce qui repulpe immédiatement tout en renforçant la rétention d’eau face à la climatisation ou au froid.',
      routineAdvice: 'Convient à 100 % des types de peau matin et soir.',
      phNote: 'Tolérance irréprochable.',
    },
  ],
  [
    key('acide-salicylique', 'niacinamide'),
    {
      status: 'synergie',
      headline: 'Duo de référence contre points noirs et sébum',
      reason:
        'Le BHA libère les pores en profondeur pendant que la niacinamide régule le sébum et limite les rougeurs post-imperfection.',
      routineAdvice: 'BHA en tonique ou sérum en premier, puis niacinamide (ou BHA le soir et niacinamide matin & soir).',
      phNote: 'Complémentaire sur peaux mixtes à grasses.',
    },
  ],
  [
    key('bakuchiol', 'vitamine-c'),
    {
      status: 'synergie',
      headline: 'L’alternative douce au duo rétinol + vitamine C',
      reason:
        'Contrairement au rétinol, le bakuchiol est non irritant et photostable : il se marie avec la vitamine C pour travailler éclat et grain de peau tout en douceur.',
      routineAdvice: 'Idéal pour les peaux sensibles qui veulent des résultats progressifs sans rougeurs.',
      phNote: 'Bonne tolérance cutanée.',
    },
  ],
  [
    key('postbiotiques', 'ceramides'),
    {
      status: 'synergie',
      headline: 'Soutien complet du microbiome et des lipides',
      reason:
        'Associe équilibre microbien de surface et réparation lipidique profonde — un pilier des routines minimalistes 2027.',
      routineAdvice: 'Essence fermentée puis crème céramides matin et soir.',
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
        headline: 'Indispensable le matin pour protéger votre peau',
        reason: `${other.name} rend la peau plus sensible aux UV : associer un SPF 30–50+ chaque matin est essentiel pour éviter rougeurs et nouvelles taches.`,
        routineAdvice: `Appliquez ${other.name} le soir, et le SPF en dernière étape du matin.`,
        phNote: 'Complémentarité indispensable.',
        meta: STATUS_META.synergie,
      };
    }
    return {
      status: 'compatible',
      headline: 'Totalement compatible : le SPF termine toujours la routine',
      reason: `Vous pouvez appliquer ${other.name} avant votre protection solaire sans aucune interaction négative.`,
      routineAdvice: `Laissez absorber ${other.name} 1 minute puis appliquez deux doigts de SPF en dernière étape du matin.`,
      phNote: 'Aucune incompatibilité de pH.',
      meta: STATUS_META.compatible,
    };
  }

  if ((aSoother && maxIrr >= 2) || (bSoother && maxIrr >= 2)) {
    const calm = aSoother ? activeA : activeB;
    const potent = aSoother ? activeB : activeA;
    return {
      status: 'synergie',
      headline: `${calm.name} amortit parfaitement ${potent.name}`,
      reason: `Aucun conflit chimique : ${calm.name} apporte confort et soutien à la barrière cutanée pendant que ${potent.name} travaille de façon ciblée.`,
      routineAdvice: `Placez ${calm.name} dans la même routine que ${potent.name} pour limiter sécheresse et tiraillements.`,
      phNote: 'Alliance tolérance + efficacité.',
      meta: STATUS_META.synergie,
    };
  }

  if (sumIrr >= 5 || (RETINOIDS.has(activeA.slug) && RETINOIDS.has(activeB.slug))) {
    return {
      status: 'eviter',
      headline: 'Redondance ou risque d’irritation trop élevé',
      reason: `Associer ${activeA.name} et ${activeB.name} dans la même session sollicite excessivement la barrière cutanée sans bénéfice supplémentaire prouvé.`,
      routineAdvice: `Choisissez un seul de ces deux actifs par routine, ou alternez-les sur des jours distincts.`,
      phNote: 'Prévention de la sur-sollicitation.',
      meta: STATUS_META.eviter,
    };
  }

  if (sumIrr >= 3) {
    return {
      status: 'espacer',
      headline: 'Possible en alternance pour ménager votre peau',
      reason: `Ces deux actifs ne se neutralisent pas directement mais cumulent un certain potentiel stimulant (${activeA.name} + ${activeB.name}).`,
      routineAdvice: `Séparez-les matin et soir ou sur deux soirs distincts, surtout si votre peau est sensible.`,
      phNote: 'Précaution de tolérance cutanée.',
      meta: STATUS_META.espacer,
    };
  }

  return {
    status: 'compatible',
    headline: 'Association douce et sans conflit connu',
    reason: `${activeA.name} et ${activeB.name} fonctionnent à des niveaux compatibles et peuvent cohabiter dans la même routine sans se neutraliser.`,
    routineAdvice: 'Appliquez toujours la texture la plus fluide (toner/sérum aqueux) avant la plus riche (crème/huile).',
    phNote: 'Aucune interaction négative documentée.',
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

  let barrierLabel = 'Barrière sereine';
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
      // S'il y a conflit entre deux actifs du soir, mettre le second en alternance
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
      // matin_soir : on répartit intelligemment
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
    alerts.push('Votre sélection contient un actif photosensibilisant : ajoutez un SPF 30 à 50+ chaque matin.');
  }
  if (strongExfoliantCount >= 2) {
    alerts.push('Vous cumulez plusieurs exfoliants ou actifs forts : espacez-les sur des soirs distincts.');
  }
  if (totalIrritation >= 6 && sootherBonus === 0) {
    alerts.push('Pensez à ajouter un actif apaisant (céramides, centella ou ectoïne) pour protéger votre barrière cutanée.');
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
