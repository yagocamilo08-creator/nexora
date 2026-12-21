import { create } from "zustand";

// Nome e foto exibidos na saudação e no avatar. Ficam só neste dispositivo, como o resto dos dados.
const NAME_KEY = "nexora.name";
const PHOTO_KEY = "nexora.photo";
const PHOTO_SIZE = 256; // px; foto recortada em quadrado e comprimida para caber no localStorage

type Profile = {
  name: string;
  photo: string; // data URL (JPEG) ou "" sem foto
  setName: (name: string) => void;
  setPhoto: (file: File) => Promise<void>;
  removePhoto: () => void;
};

/** Recorta o centro da imagem em quadrado, reduz para PHOTO_SIZE e devolve um data URL JPEG. */
async function toAvatarDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Não foi possível abrir essa imagem.");
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: PHOTO_SIZE, height: PHOTO_SIZE });
  canvas.getContext("2d")!.drawImage(
    bitmap,
    (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
    0, 0, PHOTO_SIZE, PHOTO_SIZE,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const useProfile = create<Profile>((set) => ({
  name: localStorage.getItem(NAME_KEY) ?? "",
  photo: localStorage.getItem(PHOTO_KEY) ?? "",
  setName: (name) => {
    const clean = name.slice(0, 40);
    localStorage.setItem(NAME_KEY, clean);
    set({ name: clean });
  },
  setPhoto: async (file) => {
    const photo = await toAvatarDataUrl(file);
    try {
      localStorage.setItem(PHOTO_KEY, photo);
    } catch {
      throw new Error("Sem espaço para salvar a foto neste navegador.");
    }
    set({ photo });
  },
  removePhoto: () => {
    localStorage.removeItem(PHOTO_KEY);
    set({ photo: "" });
  },
}));
