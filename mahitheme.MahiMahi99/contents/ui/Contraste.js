// Contraste : couleurs de texte lisibles sur leur fond, quelle que soit la palette.
// Ce fichier est identique dans toutes les plasmoids, voir CLAUDE.md à la racine des plasmoids.
.pragma library

// Seuils WCAG AA : 4,5 pour un texte, 3 pour une icône
const TEXTE = 4.5
const ICONE = 3

// weathermahi garde ses couleurs en string (injectées dans des SVG)
function versCouleur(c) {
    return typeof c === "string" ? Qt.color(c) : c
}

function luminance(c) {
    const canal = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    return 0.2126 * canal(c.r) + 0.7152 * canal(c.g) + 0.0722 * canal(c.b)
}

function rapport(a, b) {
    const la = luminance(versCouleur(a))
    const lb = luminance(versCouleur(b))
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// La couleur telle quelle si elle est lisible, sinon éclaircie ou assombrie juste ce qu'il faut
function lisible(couleur, fond, minimum = TEXTE) {
    const c = versCouleur(couleur)
    if (rapport(c, fond) >= minimum)
        return c

    const cible = rapport("#ffffff", fond) >= rapport("#000000", fond) ? 1 : 0
    const melange = t => Qt.rgba(c.r + (cible - c.r) * t, c.g + (cible - c.g) * t,
                                 c.b + (cible - c.b) * t, 1)
    // Pas de dichotomie : le contraste baisse d'abord si la couleur doit traverser celle du fond
    for (let t = 0.05; t < 1; t += 0.05) {
        if (rapport(melange(t), fond) >= minimum)
            return melange(t)
    }
    return melange(1)
}

// Texte posé sur un aplat (bouton, badge) : les couleurs de secours de la palette passent avant
// une couleur corrigée, qui donnerait souvent un gris terne sur un aplat vif
function surAplat(couleur, fond, secours, minimum = TEXTE) {
    for (const candidate of [couleur].concat(secours)) {
        if (rapport(candidate, fond) >= minimum)
            return versCouleur(candidate)
    }
    return lisible(couleur, fond, minimum)
}

// Fond de survol qui s'éloigne de la couleur du texte, pour ne jamais perdre en contraste
function survol(fond, texte, facteur) {
    return luminance(versCouleur(texte)) > luminance(versCouleur(fond))
        ? Qt.darker(fond, facteur) : Qt.lighter(fond, facteur)
}

function melanger(a, b, t) {
    const x = versCouleur(a)
    const y = versCouleur(b)
    return Qt.rgba(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t, 1)
}

// Piste d'une jauge ou d'une barre, fondue dans le fond jusqu'à ce que le remplissage s'en détache.
// Le remplissage doit déjà être lisible sur le fond : c'est ce qui garantit un résultat.
function piste(couleur, fond, remplissage) {
    for (let t = 0; t < 1; t += 0.05) {
        const c = melanger(couleur, fond, t)
        if (rapport(remplissage, c) >= ICONE)
            return c
    }
    return versCouleur(fond)
}
