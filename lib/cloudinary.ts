const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dehv2hd06";
const UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "Inventaire_Retrogaming";

/** Envoie une image sur Cloudinary et renvoie son URL https. */
export async function uploadToCloudinary(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: "POST", body }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.secure_url) {
    throw new Error(json?.error?.message ?? "Échec de l'envoi de la photo");
  }
  return json.secure_url as string;
}

/**
 * URL d'affichage : applique la rotation côté Cloudinary (a_90, a_180, a_270)
 * pour que la photo soit identique partout (liste, fiche, miniatures).
 */
export function photoUrl(
  url: string | null | undefined,
  rotation: number | null | undefined = 0,
  width?: number
): string {
  if (!url) return "/placeholder.svg";
  if (!url.includes("/upload/")) return url;
  const parts: string[] = [];
  if (rotation) parts.push(`a_${rotation}`);
  if (width) parts.push(`w_${width}`, "c_limit", "q_auto", "f_auto");
  return parts.length ? url.replace("/upload/", `/upload/${parts.join(",")}/`) : url;
}
