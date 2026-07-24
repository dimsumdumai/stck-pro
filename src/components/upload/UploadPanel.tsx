import { useEffect } from "react";
import type { ChangeEvent } from "react";

import { useUploadStore } from "../../store/uploadStore";

type UploadPanelProps = {
  onNewFile?: () => void;
};

export default function UploadPanel({
  onNewFile,
}: UploadPanelProps) {
  const imageUrl = useUploadStore((state) => state.imageUrl);

  const setSelectedFile = useUploadStore(
    (state) => state.setSelectedFile
  );

  const setImageUrl = useUploadStore(
    (state) => state.setImageUrl
  );

  const setCropUrl = useUploadStore(
    (state) => state.setCropUrl
  );

  const resetCropSetting = useUploadStore(
    (state) => state.resetCropSetting
  );

  useEffect(() => {
    return () => {
      if (imageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  const handleFileChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    // bersihkan blob lama
    if (imageUrl.startsWith("blob:")) {
      URL.revokeObjectURL(imageUrl);
    }

    const url = URL.createObjectURL(file);

    setSelectedFile(file);

    setImageUrl(url);

    // reset hasil crop
    setCropUrl("");

    // reset posisi crop
    resetCropSetting();

    // beri tahu parent bahwa ada file baru
    onNewFile?.();
  };

  return (
    <div className="space-y-6">
      <div>
        <label
          className="
            flex
            flex-col
            items-center
            justify-center
            rounded-xl
            border-2
            border-dashed
            border-gray-300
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
            onChange={handleFileChange}
          />
        </label>
      </div>

      {imageUrl && (
        <div>
          <h3 className="text-xl font-bold mb-3">
            Preview Gambar
          </h3>

          <img
            src={imageUrl}
            alt="Preview"
            className="
              rounded-lg
              border
              shadow
              max-h-[500px]
              w-full
              object-contain
            "
          />
        </div>
      )}
    </div>
  );
}