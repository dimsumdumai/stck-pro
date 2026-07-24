import { create } from "zustand";

export interface CropSetting {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

const DEFAULT_CROP: CropSetting = {
  x: 0.265,
  y: 0.236,
  width: 0.335,
  height: 0.53,
  scale: 4,
};

interface UploadStore {
  selectedFile: File | null;

  imageUrl: string;

  cropUrl: string;

  cropSetting: CropSetting;

  setSelectedFile: (file: File | null) => void;

  setImageUrl: (url: string) => void;

  setCropUrl: (url: string) => void;

  setCropSetting: (
    setting: Partial<CropSetting>
  ) => void;

  resetCropSetting: () => void;

  clear: () => void;
}

export const useUploadStore = create<UploadStore>((set) => ({
  selectedFile: null,

  imageUrl: "",

  cropUrl: "",

  cropSetting: { ...DEFAULT_CROP },

  setSelectedFile: (file) =>
    set({
      selectedFile: file,
    }),

  setImageUrl: (url) =>
    set({
      imageUrl: url,
    }),

  setCropUrl: (url) =>
    set({
      cropUrl: url,
    }),

  setCropSetting: (setting) =>
    set((state) => ({
      cropSetting: {
        ...state.cropSetting,
        ...setting,
      },
    })),

  resetCropSetting: () =>
    set({
      cropSetting: { ...DEFAULT_CROP },
    }),

  clear: () =>
    set({
      selectedFile: null,
      imageUrl: "",
      cropUrl: "",
      cropSetting: { ...DEFAULT_CROP },
    }),
}));