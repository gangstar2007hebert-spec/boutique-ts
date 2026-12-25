import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, trierProduits, estTri } from "./outils.ts";
import {
  ajouterAuPanier,
  nombreArticles,
  retirerDuPanier,
  totalPanier,
  quantiteDans,
  changerQuantite,
  resumeCommande,
  codeValide,
  panierVersTexte,
  texteVersPanier
} from "./panier.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";

// 1. Récupérer les éléments de la page. querySelector peut renvoyer null : on vérifie une fois pour toutes.
function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const choixTri = trouver<HTMLSelectElement>("#tri");
const messagePanierVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider-panier");
const formulairePromo = trouver<HTMLFormElement>("#form-promo");
const champPromo = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");

const sousTotal = trouver<HTMLSpanElement>("#sous-total");
const remise = trouver<HTMLSpanElement>("#remise");
const livraison = trouver<HTMLSpanElement>("#livraison");
const totalCommande = trouver<HTMLElement>("#total-commande");

// 2. L'état de l'application : le contenu du panier
const CLE_PANIER = "boutique-panier";

let panier: LignePanier[] = texteVersPanier(
  localStorage.getItem(CLE_PANIER),
  catalogue
);
let tri: Tri = "aucun";
let codeApplique = "";

// 3. Le catalogue
function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const bouton = document.createElement("button");
bouton.type = "button";

const quantite = quantiteDans(panier, produit.id);
const reste = produit.stock - quantite;

const stock = document.createElement("p");

if (produit.stock === 0) {
  stock.textContent = "Rupture de stock";
  bouton.textContent = "Épuisé";
  bouton.disabled = true;
} else if (reste === 0) {
  stock.textContent = "Tout le stock est dans votre panier";
  bouton.textContent = "Stock atteint";
  bouton.disabled = true;
} else {
  stock.textContent = reste <= 3
    ? `Plus que ${reste} disponible(s)`
    : `En stock : ${reste}`;

  bouton.textContent = "Ajouter au panier";

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
    afficherCatalogue();
  });
}

carte.append(titre, prix, stock, bouton);

  carte.append(titre, prix, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;

  const produits = catalogue.filter((p) => {
    const bonneCategorie =
      categorie === "toutes" || p.categorie === categorie;

    const bonNom = p.nom.toLowerCase().includes(texte);

    return bonneCategorie && bonNom;
  });

  return trierProduits(produits, tri);
}

function afficherCatalogue(): void {
  const produits = produitsAffiches();
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

// 4. Le panier
function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");

  const moins = document.createElement("button");
  moins.type = "button";
  moins.textContent = "-";

  moins.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, -1);
    afficherPanier();
    afficherCatalogue();
  });

  const quantite = document.createElement("span");
  quantite.textContent = ` ${ligne.quantite} `;

  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.disabled = ligne.quantite >= ligne.produit.stock;

  plus.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, 1);
    afficherPanier();
    afficherCatalogue();
  });

  const nom = document.createElement("span");
  nom.textContent = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.textContent = "Retirer";

  retirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    afficherPanier();
    afficherCatalogue();
  });

  li.append(moins, quantite, plus, nom, retirer);

  return li;
}
function afficherResume(): void {
  const resume = resumeCommande(panier, codeApplique);

  sousTotal.textContent = formatPrix(resume.sousTotal);
  remise.textContent = formatPrix(resume.remise);

  livraison.textContent =
    resume.livraison === 0
      ? "Offerte"
      : formatPrix(resume.livraison);

  totalCommande.textContent = formatPrix(resume.total);
}

function  afficherPanier(): void {
  sauvegarderPanier();
  listePanier.replaceChildren(...panier.map(creerLignePanier));

  zoneTotal.textContent = formatPrix(totalPanier(panier));
  compteur.textContent = String(nombreArticles(panier));

  const panierEstVide = panier.length === 0;

  messagePanierVide.hidden = !panierEstVide;
  boutonVider.disabled = panierEstVide;
  afficherResume();
}
function sauvegarderPanier(): void {
  localStorage.setItem(CLE_PANIER, panierVersTexte(panier));
}

// 5. Les filtres : on réaffiche le catalogue à chaque saisie ou changement de catégorie
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

boutonVider.addEventListener("click", () => {
  if (confirm("Voulez-vous vraiment vider votre panier ?")) {
    panier = [];
    afficherPanier();
    afficherCatalogue();
  }
});
choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});
formulairePromo.addEventListener("submit", (event) => {
  event.preventDefault();

  const code = champPromo.value;

  if (codeValide(code)) {
    codeApplique = code;
    messagePromo.textContent =
      "Code TERANGA10 appliqué : 10 % de remise.";
  } else {
    codeApplique = "";
    messagePromo.textContent = "Code inconnu.";
  }

  afficherPanier();
});

afficherCatalogue();
afficherPanier();
