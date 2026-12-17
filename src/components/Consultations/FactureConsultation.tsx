import { useEffect, useRef, useState } from "react";
import { FiPrinter, FiX } from "react-icons/fi";
import { money } from "../../service/hospital/format";
import type { ArticleType } from "../../service/hospital/contracts";
import msbc from "../../assets/images/msbc.jpg";
import PhotoLink from "../../service/Setups/photoSetup";

export type LigneFacture = {
    id: string;
    type: ArticleType;
    libelle: string;
    dci?: string | null;
    presentation?: string | null;
    unite: string;
    quantite: number;
    prixUnitaire: number;
    montant?: number;
};

export type DonneesFacture = {
    reference?: string;
    etablissement: string;
    logoMsbc?: string;
    logoEtablissement?: string;
    patient: string;
    identifiant: string;
    date: string;
    lignes: LigneFacture[];
    montant?: number;
};

const groupes = [
    { type: "soin", titre: "Soins et actes médicaux" },
    { type: "medicament", titre: "Médicaments" },
] as const;

const montant = (ligne: LigneFacture) => ligne.montant ?? ligne.quantite * ligne.prixUnitaire;

// Réutilisable dans le formulaire et dans le détail d'une consultation enregistrée.
export function DetailArticlesFacture({ lignes }: { lignes: LigneFacture[] }) {
    return (
        <div className="receipt-articles">
            {groupes.map(({ type, titre }) => {
                const articles = lignes.filter((ligne) => ligne.type === type);
                if (!articles.length) return null;
                return (
                    <section className="receipt-group" key={type}>
                        <h3>{titre}</h3>
                        <table className="receipt-table">
                            <thead>
                                <tr>
                                    <th scope="col">Désignation</th>
                                    <th scope="col">Montant</th>
                                </tr>
                            </thead>
                            <tbody>
                                {articles.map((ligne) => (
                                    <tr key={ligne.id}>
                                        <td>
                                            <strong>{ligne.libelle}</strong>
                                            {ligne.type === "medicament" && ligne.dci && (
                                                <small className="receipt-dci">DCI : {ligne.dci}</small>
                                            )}
                                            {ligne.type === "medicament" && ligne.presentation && (
                                                <small>{ligne.presentation}</small>
                                            )}
                                            <small>
                                                {ligne.unite} | {ligne.quantite} ×{" "}
                                                {money(ligne.prixUnitaire)}
                                            </small>
                                        </td>
                                        <td>{money(montant(ligne))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="receipt-subtotal">
                            <span>Sous-total</span>
                            <strong>
                                {money(
                                    articles.reduce(
                                        (sum, ligne) => sum + montant(ligne),
                                        0,
                                    ),
                                )}
                            </strong>
                        </div>
                    </section>
                );
            })}
        </div>
    );
}

// Un logo absent ou inaccessible ne doit jamais casser la mise en page.
function LogoFacture({
    src,
    alt,
    fallback,
}: {
    src?: string | undefined;
    alt: string;
    fallback: string;
}) {
    return (
        <div className="receipt-logo">
            {src && (
                <img
                    key={src}
                    src={src}
                    alt={alt}
                    loading="eager"
                    onError={(event) => {
                        event.currentTarget.hidden = true;
                    }}
                />
            )}
            <span className="receipt-logo-fallback" aria-hidden="true">
                {fallback}
            </span>
        </div>
    );
}

// Attendre les logos et le filigrane dans la fenêtre d’impression.
async function attendreLogos(doc: Document) {
    await Promise.all(
        Array.from(doc.images, async (img) => {
            if (img.hidden) return;
            let timer: ReturnType<typeof setTimeout> | undefined;
            try {
                await Promise.race([
                    img.decode(),
                    new Promise<never>((_, reject) => {
                        timer = setTimeout(
                            () => reject(new Error("Logo indisponible")),
                            5000,
                        );
                    }),
                ]);
            } catch {
                img.hidden = true;
            } finally {
                if (timer !== undefined) clearTimeout(timer);
            }
        }),
    );
}

const styles = `
.receipt-dialog { box-sizing:border-box; color:#17212a; background:#f4f7f6; border:0; border-radius:16px; padding:0; width:min(95vw, 460px); max-height:90dvh; overflow:auto; margin:auto; }
.receipt-dialog::backdrop { background:rgba(15,23,42,.60); }
.receipt-toolbar { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px; border-bottom:1px solid #dce5e1; background:white; }
.receipt-toolbar h2 { margin:0; font-size:16px; font-weight:700; }
.receipt-close { display:grid; place-items:center; border:0; background:#edf2f0; border-radius:8px; width:32px; height:32px; cursor:pointer; }
.receipt-controls { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding:14px 16px; }
.receipt-controls label { display:flex; gap:8px; align-items:center; font-size:13px; }
.receipt-controls select { background:white; border:1px solid #cbd5e1; padding:6px; border-radius:6px; }
.receipt-controls button { display:flex; align-items:center; gap:6px; padding:9px 14px; border:0; border-radius:8px; background:#047857; color:white; font-weight:600; cursor:pointer; }
.receipt-controls button:disabled { opacity:.5; cursor:not-allowed; }
.receipt-scroll { overflow-x:auto; padding:4px 12px 20px; }
.receipt-paper { box-sizing:border-box; width:100%; background:white; color:#000; padding:4mm; margin:0 auto; font:11px/1.4 Arial,sans-serif; overflow-wrap:anywhere; box-shadow:0 2px 12px #0002; position:relative; isolation:isolate; }
.receipt-watermark {
    position:absolute;
    top:50%;
    left:50%;
    transform:translate(-50%, -50%);
    width:48mm;
    max-width:75%;
    max-height:70%;
    height:auto;
    object-fit:contain;
    opacity:0.035;
    filter:grayscale(100%);
    pointer-events:none;
    user-select:none;
    z-index:0;
    print-color-adjust:exact;
    -webkit-print-color-adjust:exact;
}
.receipt-watermark[hidden] { display:none; }
.receipt-paper > :not(.receipt-watermark) { position:relative; z-index:1; }
.receipt-paper *, .receipt-articles * { box-sizing:border-box; }
.receipt-paper h1, .receipt-paper h2, .receipt-paper p { margin:0; }
.receipt-head { text-align:center; padding-bottom:3mm; border-bottom:1px dashed #000; }
.receipt-branding { display:grid; grid-template-columns:11mm minmax(0,1fr) 11mm; gap:1.5mm; align-items:start; }
.receipt-branding-center { min-width:0; text-align:center; }
.receipt-logo { width:11mm; height:11mm; display:grid; place-items:center; }
.receipt-logo img { width:100%; height:100%; object-fit:contain; }
.receipt-logo img[hidden] { display:none; }
.receipt-logo img:not([hidden]) + .receipt-logo-fallback { display:none; }
.receipt-logo-fallback { display:grid; place-items:center; width:100%; height:100%; padding:1mm; border:1px solid #777; font-size:7px; font-weight:700; line-height:1.1; text-align:center; overflow-wrap:anywhere; }
.receipt-head h1 { font-size:16px; font-weight:800; letter-spacing:.08em; }
.receipt-head p { font-size:11px; font-weight:700; }
.receipt-head h2 { font-size:12px; margin-top:2mm; font-weight:800; }
.receipt-meta { display:grid; gap:3px; padding:3mm 0; margin:0; border-bottom:1px dashed #000; }
.receipt-meta div { display:flex; justify-content:space-between; align-items:baseline; gap:8px; }
.receipt-meta dt { flex-shrink:0; }
.receipt-meta dd { margin:0; text-align:right; font-weight:600; min-width:0; }
.receipt-articles { min-width:0; }
.receipt-group { margin:10px 0; }
.receipt-group h3 { font-size:12px; font-weight:700; margin:0 0 5px; }
.receipt-table { width:100%; border-collapse:collapse; table-layout:fixed; font-variant-numeric:tabular-nums; }
.receipt-table th, .receipt-table td { text-align:left; padding:5px 0; vertical-align:top; overflow-wrap:anywhere; }
.receipt-table th { font-weight:600; font-size:10px; border-bottom:1px solid currentColor; }
.receipt-table th:last-child, .receipt-table td:last-child { width:38%; text-align:right; padding-left:6px; }
.receipt-table td { border-bottom:1px dotted #a1a1aa; }
.receipt-table td strong, .receipt-table td small { display:block; }
.receipt-table td small { font-size:10px; }
.receipt-subtotal { display:flex; justify-content:space-between; gap:8px; font-size:11px; padding-top:5px; }
.receipt-total { display:flex; justify-content:space-between; align-items:baseline; gap:8px; font-size:15px; font-weight:800; border-top:2px solid #000; border-bottom:2px solid #000; padding:3mm 0; }
.receipt-total strong { text-align:right; }
.receipt-foot { text-align:center; padding-top:3mm; font-size:10px; }
.receipt-paper tr, .receipt-subtotal, .receipt-total, .receipt-head, .receipt-meta { break-inside:avoid; }
.receipt-paper h3 { break-after:avoid; }
`;

export default function FactureConsultation({
    facture,
    onClose,
}: {
    facture: DonneesFacture;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const papier = useRef<HTMLElement>(null);
    const [largeur, setLargeur] = useState<75 | 80>(80);
    const [erreur, setErreur] = useState("");
    const totalCalcule = facture.lignes.reduce(
        (sum, ligne) => sum + montant(ligne),
        0,
    );
    const total = facture.montant ?? totalCalcule;
    const montantCoherent = Number.isFinite(total) && Number.isFinite(totalCalcule) &&
        Math.abs(total - totalCalcule) < 0.005;

    useEffect(() => {
        const element = dialog.current;
        if (element && !element.open) element.showModal();
        return () => {
            if (element?.open) element.close();
        };
    }, []);

    async function imprimer() {
        if (!papier.current || !facture.reference || !montantCoherent) return;
        setErreur("");
        const fenetre = window.open("", "_blank", "popup,width=440,height=700");
        if (!fenetre) {
            setErreur(
                "Autorisez les fenêtres contextuelles pour imprimer la facture.",
            );
            return;
        }
        try {
            fenetre.opener = null;
            const doc = fenetre.document;
            doc.title = `Facture de consultation ${facture.reference}`;
            doc.documentElement.lang = "fr";
            const style = doc.createElement("style");
            style.textContent = `${styles}
        @page { size:auto; margin:0; }
        html, body { margin:0; padding:0; width:${largeur}mm; background:white; }
        .receipt-paper { width:${largeur}mm; max-width:100%; box-shadow:none; margin:0; }
      `;
            doc.head.appendChild(style);
            const copie = doc.importNode(papier.current, true);
            // Les URL relatives doivent rester valides dans la fenêtre d'impression.
            const originaux = papier.current.querySelectorAll("img");
            copie.querySelectorAll("img").forEach((img, index) => {
                const original = originaux[index];
                if (original) img.src = original.currentSrc || original.src;
            });
            doc.body.replaceChildren(copie);
            await attendreLogos(doc);
            if (fenetre.closed) return;
            fenetre.focus();
            fenetre.print();
        } catch {
            fenetre.close();
            setErreur("Impossible d’ouvrir la facture pour impression.");
        }
    }

    const date = facture.date.split("-").reverse().join("/");

    return (
        <dialog
            ref={dialog}
            className="receipt-dialog"
            aria-label="Facture de consultation"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <style>{styles}</style>
            <header className="receipt-toolbar">
                <h2>
                    {facture.reference
                        ? "Facture enregistrée"
                        : "Aperçu de la facture"}
                </h2>
                <button
                    type="button"
                    className="receipt-close p-0!"
                    aria-label="Fermer"
                    onClick={onClose}
                >
                    <FiX size={12} className="text-slate-900 font-black" />
                </button>
            </header>
            <div className="receipt-controls">
                <label>
                    Largeur du papier
                    <select
                        value={largeur}
                        onChange={(event) =>
                            setLargeur(event.target.value === "75" ? 75 : 80)
                        }
                    >
                        <option value={75}>75 mm</option>
                        <option value={80}>80 mm</option>
                    </select>
                </label>
                <button
                    type="button"
                    onClick={imprimer}
                    disabled={!facture.reference || !montantCoherent}
                >
                    <FiPrinter /> Imprimer
                </button>
            </div>
            {erreur && (
                <p className="h-error mx-4" role="alert">
                    {erreur}
                </p>
            )}
            {!montantCoherent && (
                <p className="h-error mx-4" role="alert">
                    Le total enregistré ne correspond pas à la somme des lignes. Vérifiez la consultation avant impression.
                </p>
            )}
            {!facture.reference && (
                <p className="mx-4 mb-3 text-xs">
                    Enregistrez la consultation pour imprimer la facture
                    définitive.
                </p>
            )}
            <div className="receipt-scroll">
                <article
                    ref={papier}
                    className="receipt-paper"
                    style={{ width: `${largeur}mm` }}
                >
                    {/* Filigrane MSBC : visible dans l’aperçu et à l’impression. */}
                    <img
                        className="receipt-watermark"
                        src={facture.logoMsbc || msbc}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        draggable={false}
                        onError={(event) => {
                            event.currentTarget.hidden = true;
                        }}
                    />
                    <header className="receipt-head">
                        <div className="receipt-branding">
                            <LogoFacture
                                src={facture.logoMsbc || msbc}
                                alt="MSBC"
                                fallback="MSBC"
                            />
                            <div className="receipt-branding-center">
                                <h1>MSBC</h1>
                                <p>{facture.etablissement}</p>
                            </div>
                            <LogoFacture
                                src={facture.logoEtablissement ? PhotoLink("hospital", facture.logoEtablissement) ?? undefined : undefined}
                                alt="Logo de l’établissement"
                                fallback="ÉTAB."
                            />
                        </div>
                        <h2>FACTURE DE CONSULTATION</h2>
                        {!facture.reference && <p>BROUILLON</p>}
                    </header>
                    <dl className="receipt-meta">
                        <div>
                            <dt>Réf. consultation</dt>
                            <dd>{facture.reference || "Non enregistrée"}</dd>
                        </div>
                        <div>
                            <dt>Date</dt>
                            <dd>{date || "—"}</dd>
                        </div>
                        <div>
                            <dt>Patient</dt>
                            <dd>{facture.patient}</dd>
                        </div>
                        <div>
                            <dt>Identifiant</dt>
                            <dd>{facture.identifiant}</dd>
                        </div>
                    </dl>
                    <DetailArticlesFacture lignes={facture.lignes} />
                    <div className="receipt-total">
                        <span>TOTAL</span>
                        <strong>{money(total)}</strong>
                    </div>
                    <footer className="receipt-foot">
                        <p>Mutuelle de Santé à Base Communautaire</p>
                        <p>Conservez ce document.</p>
                    </footer>
                </article>
            </div>
        </dialog>
    );
}

// Styles du récapitulatif, également disponibles lorsque le modal est fermé.
export function StylesFacture() {
    return <style>{styles}</style>;
}
