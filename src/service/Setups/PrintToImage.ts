import { toPng, toJpeg } from "html-to-image";
import Swal from "sweetalert2";

type ExportOptions = {
    filename?: string;
    quality?: number;
};

const getElement = (element: HTMLElement | null) => {
    if (!element) {
        throw new Error("Élément HTML introuvable");
    }

    return element;
};

// Télécharger en PNG
export async function exportPNG(
    element: HTMLElement | null,
    options: ExportOptions = {},
) {
    const node = getElement(element);

    const image = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
    });

    const link = document.createElement("a");
    link.download = `${options.filename ?? "document"}.png`;
    link.href = image;
    link.click();
}

// Télécharger en JPEG
export async function exportJPEG(
    element: HTMLElement | null,
    options: ExportOptions = {},
    name?: string,
) {
    const confirm = await Swal.fire({
        icon: "question",
        title: "Téléchargement",
        text: `Voulez-vous télécharger cette ${name ?? "facture"} en format JPEG ?`,
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Télécharger",
    });

    if(!confirm.isConfirmed) return;

    const node = getElement(element);

    const image = await toJpeg(node, {
        cacheBust: true,
        pixelRatio: 2,
        quality: options.quality ?? 0.95,
        backgroundColor: "#ffffff",
    });

    const link = document.createElement("a");
    link.download = `${options.filename ?? "document"}.jpg`;
    link.href = image;
    link.click();
}

// Télécharger en PDF A4
export async function exportPDF(
    element: HTMLElement | null,
    options: ExportOptions = {},
) {
    const node = getElement(element);

    const image = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
    });

    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
    });

    const pageWidth = 210;
    const pageHeight = 297;

    const imageRatio = node.scrollWidth / node.scrollHeight;
    const imageWidth = pageWidth;
    const imageHeight = imageWidth / imageRatio;

    // Découpage automatique sur plusieurs pages A4
    let remainingHeight = imageHeight;
    let position = 0;

    while (remainingHeight > 0) {
        if (position > 0) {
            pdf.addPage();
        }

        pdf.addImage(image, "PNG", 0, -position, pageWidth, imageHeight);

        remainingHeight -= pageHeight;
        position += pageHeight;
    }

    pdf.save(`${options.filename ?? "document"}.pdf`);
}
