import {
  useEffect,
  useMemo,
  useRef,
} from "react";

import type {
  CropHandle,
  NaturalImageDimensions,
  NormalizedCrop,
} from "../../types/imageWorkspace";
import {
  createNormalizedCrop,
  minimumNormalizedCrop,
  moveNormalizedCrop,
  renderedPointToNormalized,
  resizeNormalizedCrop,
} from "../../utils/cropGeometry";

type ManualCropEditorProps = {
  previewUrl: string;
  crop: NormalizedCrop;
  dimensions: NaturalImageDimensions;
  disabled: boolean;
  onChange: (crop: NormalizedCrop) => void;
  onImageLoad: (
    event: React.SyntheticEvent<HTMLImageElement>,
  ) => void;
  onImageError: () => void;
};

type NormalizedPoint = {
  x: number;
  y: number;
};

type ActivePointer =
  | {
      pointerId: number;
      action: "draw";
      start: NormalizedPoint;
    }
  | {
      pointerId: number;
      action: CropHandle;
      last: NormalizedPoint;
    };

const HANDLES: Array<{
  handle: Exclude<CropHandle, "move">;
  position: string;
  cursor: string;
}> = [
  {
    handle: "north-west",
    position: "-left-2 -top-2",
    cursor: "cursor-nwse-resize",
  },
  {
    handle: "north",
    position: "left-1/2 -top-2 -translate-x-1/2",
    cursor: "cursor-ns-resize",
  },
  {
    handle: "north-east",
    position: "-right-2 -top-2",
    cursor: "cursor-nesw-resize",
  },
  {
    handle: "east",
    position: "-right-2 top-1/2 -translate-y-1/2",
    cursor: "cursor-ew-resize",
  },
  {
    handle: "south-east",
    position: "-bottom-2 -right-2",
    cursor: "cursor-nwse-resize",
  },
  {
    handle: "south",
    position:
      "-bottom-2 left-1/2 -translate-x-1/2",
    cursor: "cursor-ns-resize",
  },
  {
    handle: "south-west",
    position: "-bottom-2 -left-2",
    cursor: "cursor-nesw-resize",
  },
  {
    handle: "west",
    position: "-left-2 top-1/2 -translate-y-1/2",
    cursor: "cursor-ew-resize",
  },
];

function ManualCropEditor({
  previewUrl,
  crop,
  dimensions,
  disabled,
  onChange,
  onImageLoad,
  onImageError,
}: ManualCropEditorProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const cropRef = useRef(crop);
  const activePointerRef =
    useRef<ActivePointer | null>(null);
  const minimum = useMemo(
    () => minimumNormalizedCrop(dimensions),
    [dimensions],
  );

  useEffect(() => {
    cropRef.current = crop;
  }, [crop]);

  const commitCrop = (nextCrop: NormalizedCrop) => {
    cropRef.current = nextCrop;
    onChange(nextCrop);
  };

  const eventPoint = (
    event: React.PointerEvent,
  ): NormalizedPoint => {
    const bounds =
      overlayRef.current?.getBoundingClientRect();

    if (!bounds) return { x: 0, y: 0 };

    return renderedPointToNormalized(
      {
        x: event.clientX,
        y: event.clientY,
      },
      bounds,
    );
  };

  const capturePointer = (
    pointerId: number,
    activePointer: ActivePointer,
  ) => {
    activePointerRef.current = activePointer;
    overlayRef.current?.setPointerCapture(pointerId);
  };

  const handleDrawStart = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (disabled || event.button !== 0) return;

    event.preventDefault();
    const start = eventPoint(event);
    capturePointer(event.pointerId, {
      pointerId: event.pointerId,
      action: "draw",
      start,
    });
    commitCrop({
      x: start.x,
      y: start.y,
      width: 0,
      height: 0,
    });
  };

  const handleActionStart = (
    event: React.PointerEvent,
    action: CropHandle,
  ) => {
    if (disabled || event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();
    capturePointer(event.pointerId, {
      pointerId: event.pointerId,
      action,
      last: eventPoint(event),
    });
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const active = activePointerRef.current;

    if (
      disabled ||
      !active ||
      active.pointerId !== event.pointerId
    ) {
      return;
    }

    event.preventDefault();
    const point = eventPoint(event);

    if (active.action === "draw") {
      commitCrop(
        createNormalizedCrop(active.start, point),
      );
      return;
    }

    const delta = {
      x: point.x - active.last.x,
      y: point.y - active.last.y,
    };

    activePointerRef.current = {
      ...active,
      last: point,
    };

    const currentCrop = cropRef.current;
    commitCrop(
      active.action === "move"
        ? moveNormalizedCrop(currentCrop, delta)
        : resizeNormalizedCrop(
            currentCrop,
            active.action,
            delta,
            minimum,
          ),
    );
  };

  const releasePointer = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (
      activePointerRef.current?.pointerId !==
      event.pointerId
    ) {
      return;
    }

    activePointerRef.current = null;

    if (
      overlayRef.current?.hasPointerCapture(
        event.pointerId,
      )
    ) {
      overlayRef.current.releasePointerCapture(
        event.pointerId,
      );
    }
  };

  const handleKeyboard = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (
      disabled ||
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(event.key)
    ) {
      return;
    }

    event.preventDefault();
    const step = event.altKey ? 0.001 : 0.01;
    const delta = {
      x:
        event.key === "ArrowLeft"
          ? -step
          : event.key === "ArrowRight"
            ? step
            : 0,
      y:
        event.key === "ArrowUp"
          ? -step
          : event.key === "ArrowDown"
            ? step
            : 0,
    };

    if (!event.shiftKey) {
      commitCrop(
        moveNormalizedCrop(cropRef.current, delta),
      );
      return;
    }

    const resizeHandle =
      delta.x !== 0 ? "east" : "south";
    commitCrop(
      resizeNormalizedCrop(
        cropRef.current,
        resizeHandle,
        delta,
        minimum,
      ),
    );
  };

  return (
    <div className="overflow-auto rounded-xl border border-slate-300 bg-slate-100 p-3">
      <div className="relative inline-block max-w-full overflow-hidden align-top">
        <img
          src={previewUrl}
          alt="Preview area crop STCK"
          draggable={false}
          onLoad={onImageLoad}
          onError={onImageError}
          className="block max-h-[500px] max-w-full select-none"
        />

        <div
          ref={overlayRef}
          aria-label="Kanvas pemilihan area crop"
          onPointerDown={handleDrawStart}
          onPointerMove={handlePointerMove}
          onPointerUp={releasePointer}
          onPointerCancel={releasePointer}
          className={`absolute inset-0 touch-none ${
            disabled
              ? "cursor-not-allowed"
              : "cursor-crosshair"
          }`}
        >
          <div
            role="group"
            tabIndex={disabled ? -1 : 0}
            aria-label="Area crop. Gunakan tombol panah untuk memindahkan, Shift dan tombol panah untuk mengubah ukuran."
            onKeyDown={handleKeyboard}
            onPointerDown={(event) =>
              handleActionStart(event, "move")
            }
            style={{
              left: `${crop.x * 100}%`,
              top: `${crop.y * 100}%`,
              width: `${crop.width * 100}%`,
              height: `${crop.height * 100}%`,
            }}
            className="absolute cursor-move border-2 border-blue-500 bg-blue-400/10 shadow-[0_0_0_9999px_rgba(15,23,42,0.48)] outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600"
          >
            {HANDLES.map(
              ({ handle, position, cursor }) => (
                <span
                  key={handle}
                  aria-hidden="true"
                  onPointerDown={(event) =>
                    handleActionStart(event, handle)
                  }
                  className={`absolute h-4 w-4 rounded-sm border-2 border-white bg-blue-600 shadow ${position} ${cursor}`}
                />
              ),
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-600">
        Tarik pada gambar untuk membuat area baru. Area dapat
        digeser dan diubah dari delapan handle. Keyboard:
        panah untuk menggeser, Shift + panah untuk mengubah
        ukuran.
      </p>
    </div>
  );
}

export default ManualCropEditor;
