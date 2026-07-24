import Tesseract from "tesseract.js";

export async function bacaGambar(image: File | Blob) {
  const result = await Tesseract.recognize(
    image,
    "eng",
    {
      logger: (m) => console.log(m),

      tessedit_pageseg_mode: "6",
    }
  );

  return result.data.text;
}