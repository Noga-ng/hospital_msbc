import Swal, { type SweetAlertResult } from "sweetalert2";
import ResizeImg, { PhotoUrl } from "../ResizeImg";
import type { ChangeEvent } from "react";

export default function formatMoney(
  montant: number,
  locales?: Intl.LocalesArgument,
  currency?: string,
): string {
  return new Intl.NumberFormat(locales ?? "fr-FR", {
    style: "currency",
    currency: currency ?? "MGA",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(montant);
}

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("fr-FR").format(value);
};

export async function notify(
  icon: "success" | "error" | "info",
  title: string,
  text?: string,
  textConfirm?: string,
  outClick?: boolean,
): Promise<SweetAlertResult<unknown>> {
  return await Swal.fire({
    icon,
    title,
    text,
    confirmButtonColor: "#147d68",
    confirmButtonText: textConfirm ?? "Compris",
    customClass: { popup: "ms-account-alert" },
    allowOutsideClick: outClick ?? true,
  });
}

export async function uploadPhoto(
  event: ChangeEvent<HTMLInputElement>,
): Promise<
  | {
      photo: File;
      preview: string | null;
    }
  | undefined
> {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const photo = await ResizeImg(file);
  const photoPreview = await PhotoUrl(photo);
  if (photo === null) return;

  return {
    photo: photo,
    preview: photoPreview,
  };
}

export async function exportExcel<T extends object>(
  data: T[],
  filename = "membres_msbc",
  sheetName = "Données",
  message:string|null = null
) {
  const confirm = await Swal.fire({
    icon: "question",
    title: "Téléchargement",
    text: message ? message :`Voulez-vous télécharger la liste complète des ${sheetName} ?`,
    showCancelButton: true,
    cancelButtonText: "Annuler",
    confirmButtonText: "Télécharger",
  });

  if (!confirm.isConfirmed) return;
  try {

    const XLSX = await import("xlsx");
    const worksheet = XLSX.utils.json_to_sheet(data);

    worksheet["!cols"] = Object.keys(data[0] ?? {}).map((key) => {
      const maxLength = Math.max(
        key.length,
        ...data.map((row) => String(row[key] ?? "").length),
      );

      return {
        wch: Math.min(Math.max(maxLength + 3, 12), 35),
      };
    });

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    XLSX.writeFile(workbook, `${filename}.xlsx`);

  } catch (e) {

    throw new Error("erreur de téléchargement", { cause: e });
  }
}

