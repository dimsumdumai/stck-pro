import { create } from "zustand";
import type { OCRResult } from "../types/ocr";

interface OCRStore {

    result: OCRResult | null;

    setResult:(result:OCRResult)=>void;

    clear:()=>void;
}

export const useOCRStore=create<OCRStore>((set)=>({

    result:null,

    setResult:(result)=>set({result}),

    clear:()=>set({result:null})

}));