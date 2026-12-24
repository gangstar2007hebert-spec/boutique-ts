import type { LignePanier, Produit, Resume } from "./types.ts";

// Ces fonctions ne modifient jamais le tableau reçu : elles en renvoient un nouveau.
export const CODE_PROMO = "TERANGA10";
export const SEUIL_LIVRAISON = 30000;
export const FRAIS_LIVRAISON = 2000;
export function ajouterAuPanier(
  panier: LignePanier[],
  produit: Produit
): LignePanier[] {
  const quantite = quantiteDans(panier, produit.id);

  if (quantite >= produit.stock) {
    return panier;
  }

  const existe = panier.find(
    (ligne) => ligne.produit.id === produit.id
  );

  if (existe) {
    return panier.map((ligne) =>
      ligne.produit.id === produit.id
        ? { ...ligne, quantite: ligne.quantite + 1 }
        : ligne
    );
  }

  return [...panier, { produit, quantite: 1 }];
}
export function changerQuantite(
  panier: LignePanier[],
  idProduit: number,
  ecart: number
): LignePanier[] {
  return panier
    .map((ligne) => {
      if (ligne.produit.id !== idProduit) {
        return ligne;
      }

      const nouvelleQuantite = Math.min(
        ligne.quantite + ecart,
        ligne.produit.stock
      );

      return {
        ...ligne,
        quantite: nouvelleQuantite
      };
    })
    .filter((ligne) => ligne.quantite > 0);
}

export function retirerDuPanier(panier: LignePanier[], idProduit: number): LignePanier[] {
  return panier.filter((ligne) => ligne.produit.id !== idProduit);
}

export function nombreArticles(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.quantite, 0);
}

export function totalPanier(panier: LignePanier[]): number {
  return panier.reduce((total, ligne) => total + ligne.produit.prix * ligne.quantite, 0);
}
export function quantiteDans(
  panier: LignePanier[],
  idProduit: number
): number {
  const ligne = panier.find(
    (l) => l.produit.id === idProduit
  );

  return ligne ? ligne.quantite : 0;
}
export function codeValide(code: string): boolean {
  return code.trim().toUpperCase() === CODE_PROMO;
}
export function resumeCommande(
  panier: LignePanier[],
  code: string
): Resume {
  const sousTotal = totalPanier(panier);

  const remise = codeValide(code)
    ? Math.round(sousTotal * 0.10)
    : 0;

  const montantApresRemise = sousTotal - remise;

  const livraison =
    sousTotal === 0
      ? 0
      : montantApresRemise >= SEUIL_LIVRAISON
        ? 0
        : FRAIS_LIVRAISON;

  return {
    sousTotal,
    remise,
    livraison,
    total: montantApresRemise + livraison
  };
}

