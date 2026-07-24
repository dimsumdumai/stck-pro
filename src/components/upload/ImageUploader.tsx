import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { bacaGambar } from "../../services/ocrService";
import {
  cropNoDanJenisKendaraan,
} from "../../services/imageProcessor";

import { parseJenisKendaraan } from "../../services/parser";

import { useOCRStore } from "../../store/ocrStore";

import CropTuner from "./CropTuner";

import { useUploadStore } from "../../store/uploadStore";

import UploadPanel from "./UploadPanel";
import CropPreview from "./CropPreview";


type ParserResult = {
C1: number;
DP: number;
F: number;
EP: number;
};

type ImageUploaderProps = {
onResult: (result: ParserResult) => void;
};

function ImageUploader({
onResult,
}: ImageUploaderProps) {

const navigate = useNavigate();

const setOCRResult = useOCRStore(
(state) => state.setResult
);

/* ===========================
* STATE
* =========================== */

const [image, setImage] = useState("");

const [cropPreview, setCropPreview] =
useState("");

const [selectedFile, setSelectedFile] =
useState<File | null>(null);

const [ocrText, setOcrText] =
useState("");

const [loading, setLoading] =
useState(false);

const [cropSetting, setCropSetting] = useState({
  x: 0.265,
  y: 0.236,
  width: 0.335,
  height: 0.53,
  scale: 4,
});

const [hasilParser, setHasilParser] =
useState<ParserResult>({
C1: 0,
DP: 0,
F: 0,
EP: 0,
});

const resetResult: ParserResult = {
C1: 0,
DP: 0,
F: 0,
EP: 0,
};

/* ===========================
* CLEANUP OBJECT URL
* =========================== */

useEffect(() => {
return () => {
if (cropPreview) {
URL.revokeObjectURL(cropPreview);
}
};
}, [cropPreview]);

/* ===========================
* RESET OCR
* =========================== */

const resetOCR = () => {
setOcrText("");
setHasilParser(resetResult);
onResult(resetResult);
};

/* ===========================
* PILIH GAMBAR
* =========================== */

const handleImageChange = (
e: React.ChangeEvent<HTMLInputElement>
) => {

const file = e.target.files?.[0];

if (!file) return;

if (cropPreview) {
URL.revokeObjectURL(cropPreview);
setCropPreview("");
}

setSelectedFile(file);

const reader = new FileReader();

reader.onload = () => {

const url = reader.result as string;

setImage(url);

console.log(
"IMAGE BASE64:",
url.substring(0, 50)
);

};

reader.readAsDataURL(file);

resetOCR();



};

/* ===========================
* OCR
* =========================== */

const prosesOCR = async () => {

if (!selectedFile) return;

setLoading(true);

try {

console.log("===== MULAI OCR =====");

/* ===========================
* CROP AREA JENIS KENDARAAN
* =========================== */

const croppedImage =
await cropNoDanJenisKendaraan(
  selectedFile,
  cropSetting
);

// hapus preview lama
if (cropPreview) {
URL.revokeObjectURL(cropPreview);
}

// preview hasil crop
const previewUrl =
URL.createObjectURL(croppedImage);

setCropPreview(previewUrl);
console.log("===== DEBUG CROP =====");
console.log(previewUrl);

console.log("===== CROP SELESAI =====");

/* ===========================
* OCR
* =========================== */

const hasilOCR =
await bacaGambar(croppedImage);

console.log("===== OCR RAW =====");

console.log(hasilOCR);

setOcrText(hasilOCR);

/* ===========================
* PARSER
* =========================== */

const hasil =
parseJenisKendaraan(hasilOCR);

console.log("===== HASIL PARSER =====");

console.table(hasil);

setHasilParser(hasil);

onResult(hasil);

/* ===========================
* SIMPAN KE STORE
* =========================== */

setOCRResult({

fileName: selectedFile.name,

imageUrl: image,

confidence: 100,

C1: hasil.C1,

DP: hasil.DP,

F: hasil.F,

EP: hasil.EP,

});

console.log("===== STORE BERHASIL =====");

navigate("/ocr-review");

}

catch (error) {

console.error(error);

resetOCR();

setOcrText("❌ Gagal membaca gambar.");

}

finally {

setLoading(false);

}

};

return (
<div className="bg-white rounded-xl shadow-md p-6 mt-8">

<h2 className="text-2xl font-bold mb-6">
Upload Foto STCK
</h2>

{/* ===========================
UPLOAD
=========================== */}

<label
className="
flex
flex-col
items-center
justify-center
border-2
border-dashed
border-gray-300
rounded-xl
p-8
cursor-pointer
hover:border-blue-500
transition
"
>

<span className="text-lg text-gray-600">

Klik atau Drag Gambar STCK

</span>

<input
hidden
type="file"
accept="image/*"
onChange={handleImageChange}
/>

</label>

{/* ===========================
PREVIEW
=========================== */}

{image && (

<>

<div className="mt-8">

<h3 className="text-xl font-bold mb-3">

Preview Gambar

</h3>

<img
src={image}
alt="Preview"
className="
rounded-lg
border
shadow
max-h-[500px]
"
/>

</div>

{/* ===========================
PREVIEW CROP
=========================== */}

{cropPreview && (

<div className="mt-8">

<div className="bg-gray-100 rounded-xl p-5 mb-5">

<h3 className="font-bold text-lg mb-4">

Crop Tuner

</h3>

<label>X : {cropSetting.x.toFixed(3)}</label>

<input
type="range"
min="0"
max="1"
step="0.005"
value={cropSetting.x}
onChange={(e)=>
setCropSetting({
...cropSetting,
x:Number(e.target.value),
})
}
className="w-full"
/>

<label>Y : {cropSetting.y.toFixed(3)}</label>

<input
type="range"
min="0"
max="1"
step="0.005"
value={cropSetting.y}
onChange={(e)=>
setCropSetting({
...cropSetting,
y:Number(e.target.value),
})
}
className="w-full"
/>

<label>Width : {cropSetting.width.toFixed(3)}</label>

<input
type="range"
min="0"
max="1"
step="0.005"
value={cropSetting.width}
onChange={(e)=>
setCropSetting({
...cropSetting,
width:Number(e.target.value),
})
}
className="w-full"
/>

<label>Height : {cropSetting.height.toFixed(3)}</label>

<input
type="range"
min="0"
max="1"
step="0.005"
value={cropSetting.height}
onChange={(e)=>
setCropSetting({
...cropSetting,
height:Number(e.target.value),
})
}
className="w-full"
/>

<label>Scale : {cropSetting.scale}</label>

<input
type="range"
min="2"
max="8"
step="1"
value={cropSetting.scale}
onChange={(e)=>
setCropSetting({
...cropSetting,
scale:Number(e.target.value),
})
}
className="w-full"
/>

</div>

<h3 className="text-xl font-bold mb-3">

Preview Area OCR

</h3>

<img
  src={cropPreview}
  alt="Crop Preview"
  className="
    rounded-lg
    border-4
    border-red-600
    shadow-lg
    w-full
  "
/>

</div>

)}

{/* ===========================
BUTTON OCR
=========================== */}

<button
onClick={prosesOCR}
disabled={loading || !selectedFile}
className="
mt-8
bg-blue-600
hover:bg-blue-700
disabled:bg-gray-400
disabled:cursor-not-allowed
text-white
px-6
py-3
rounded-lg
transition
"
>

{loading
? "Membaca Gambar..."
: "Baca Gambar"}

</button>

{/* ===========================
LOADING
=========================== */}

{loading && (

<div className="mt-5">

<div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">

<div
className="
h-full
bg-blue-600
animate-pulse
"
style={{
width: "100%",
}}
/>

</div>

<p className="mt-3 text-sm text-gray-500">

Sedang menjalankan OCR...

</p>

</div>

)}

{/* ===========================
OCR RESULT
=========================== */}

<div className="mt-8">

<h3 className="text-xl font-bold mb-3">

Hasil OCR

</h3>

<div
className="
bg-gray-100
rounded-lg
border
p-4
min-h-[220px]
whitespace-pre-wrap
overflow-auto
"
>

{loading
? "Sedang membaca gambar..."
: ocrText || "Belum ada hasil OCR."}

</div>

</div>

{/* ===========================
HASIL PARSER
=========================== */}

<div
className="
mt-8
bg-green-50
border
border-green-300
rounded-lg
p-6
"
>

<h3 className="text-xl font-bold mb-4">

Hasil Deteksi Kendaraan

</h3>

<div className="grid grid-cols-2 gap-4">

<div>🛵 C1</div>
<div className="font-bold">
{hasilParser.C1} Unit
</div>

<div>🚗 DP</div>
<div className="font-bold">
{hasilParser.DP} Unit
</div>

<div>🚚 F</div>
<div className="font-bold">
{hasilParser.F} Unit
</div>

<div>🚌 EP</div>
<div className="font-bold">
{hasilParser.EP} Unit
</div>

</div>

</div>

</>

)}

</div>
);

}

export default ImageUploader;