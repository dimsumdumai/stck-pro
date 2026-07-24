import { useUploadStore } from "../../store/uploadStore";

export default function CropTuner() {
  const cropSetting = useUploadStore(
    (state) => state.cropSetting
  );

  const setCropSetting = useUploadStore(
    (state) => state.setCropSetting
  );

  return (
    <div className="bg-gray-100 rounded-xl p-5 mb-5">
      <h3 className="font-bold text-lg mb-4">
        Crop Tuner
      </h3>

      <label>
        X : {cropSetting.x.toFixed(3)}
      </label>

      <input
        type="range"
        min="0"
        max="1"
        step="0.005"
        value={cropSetting.x}
        onChange={(e) =>
          setCropSetting({
            x: Number(e.target.value),
          })
        }
        className="w-full"
      />

      <label>
        Y : {cropSetting.y.toFixed(3)}
      </label>

      <input
        type="range"
        min="0"
        max="1"
        step="0.005"
        value={cropSetting.y}
        onChange={(e) =>
          setCropSetting({
            y: Number(e.target.value),
          })
        }
        className="w-full"
      />

      <label>
        Width : {cropSetting.width.toFixed(3)}
      </label>

      <input
        type="range"
        min="0"
        max="1"
        step="0.005"
        value={cropSetting.width}
        onChange={(e) =>
          setCropSetting({
            width: Number(e.target.value),
          })
        }
        className="w-full"
      />

      <label>
        Height : {cropSetting.height.toFixed(3)}
      </label>

      <input
        type="range"
        min="0"
        max="1"
        step="0.005"
        value={cropSetting.height}
        onChange={(e) =>
          setCropSetting({
            height: Number(e.target.value),
          })
        }
        className="w-full"
      />

      <label>
        Scale : {cropSetting.scale}
      </label>

      <input
        type="range"
        min="2"
        max="8"
        step="1"
        value={cropSetting.scale}
        onChange={(e) =>
          setCropSetting({
            scale: Number(e.target.value),
          })
        }
        className="w-full"
      />
    </div>
  );
}