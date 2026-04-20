/**
 * Sanitiza un nombre para uso en filenames: remueve diacríticos, espacios y
 * todo carácter fuera de [A-Za-z0-9]. Devuelve "Jugador" si queda vacío.
 */
export function sanitizeFilename(name: string): string {
  const clean = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .replace(/[^A-Za-z0-9]/g, "");
  return clean || "Jugador";
}

/**
 * Dispara una descarga del JSON serializado en el navegador.
 */
export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

type ShareOpts = { title?: string; text?: string };

type NavigatorWithShare = Navigator & {
  canShare?: (data: ShareData) => boolean;
  share?: (data: ShareData) => Promise<void>;
};

/**
 * Intenta compartir el JSON usando la Web Share API nativa (WhatsApp, Mail, etc).
 * Si el navegador no soporta share de archivos o el usuario cancela, cae en
 * descarga tradicional. Devuelve qué ruta se ejecutó.
 */
export async function shareOrDownloadJson(
  data: unknown,
  filename: string,
  opts: ShareOpts = {},
): Promise<"shared" | "downloaded"> {
  const json = JSON.stringify(data, null, 2);
  try {
    const file = new File([json], filename, { type: "application/json" });
    const nav = navigator as NavigatorWithShare;
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      await nav.share({ files: [file], title: opts.title, text: opts.text });
      return "shared";
    }
  } catch {
    // usuario canceló o error inesperado → fallback a descarga
  }
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return "downloaded";
}
