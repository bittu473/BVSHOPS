import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crop,
  RefreshCw,
  RotateCw,
  SwitchCamera,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface CameraCropModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  aspectRatio?: '1:1' | '16:10' | '3:4';
  initialFacing?: 'user' | 'environment';
  onClose: () => void;
  onCapture: (dataUrl: string, fileName: string) => void;
}

export function CameraCropModal({
  open,
  title,
  subtitle = 'Live camera capture with interactive drag & zoom crop',
  aspectRatio = '1:1',
  initialFacing = 'user',
  onClose,
  onCapture,
}: CameraCropModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; offX: number; offY: number } | null>(null);

  const [mode, setMode] = useState<'camera' | 'crop'>('camera');
  const [facing, setFacing] = useState<'user' | 'environment'>(initialFacing);
  const [cameraError, setCameraError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [sourceName, setSourceName] = useState('camera-capture.jpg');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });

  const cropRatio = aspectRatio === '1:1' ? 1 : aspectRatio === '3:4' ? 3 / 4 : 16 / 10;
  const frameWidth = aspectRatio === '16:10' ? 360 : aspectRatio === '3:4' ? 255 : 290;
  const frameHeight = Math.round(frameWidth / cropRatio);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera is not supported in this browser. Please upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera permission blocked or no camera detected. You can allow camera access or upload a photo directly.'
      );
    }
  }, [facing, stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setSourceUrl('');
      setMode('camera');
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      return;
    }
    if (mode === 'camera') {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open, mode, startCamera, stopCamera]);

  if (!open) return null;

  const loadForCrop = (dataUrl: string, fileName: string) => {
    const img = new Image();
    img.onload = () => {
      setImgSize({ w: img.width, h: img.height });
      setSourceUrl(dataUrl);
      setSourceName(fileName);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setMode('crop');
    };
    img.src = dataUrl;
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    loadForCrop(dataUrl, `bv-live-${Date.now()}.jpg`);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      loadForCrop(String(reader.result || ''), file.name);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY, offX: offset.x, offY: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({ x: dragStartRef.current.offX + dx, y: dragStartRef.current.offY + dy });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleConfirmCrop = () => {
    if (!sourceUrl || !imgSize.w || !imgSize.h) return;
    const img = new Image();
    img.onload = () => {
      const outW = aspectRatio === '16:10' ? 880 : 540;
      const outH = Math.round(outW / cropRatio);
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);

      const scaleRatio = outW / frameWidth;
      const baseScale = Math.max(frameWidth / img.width, frameHeight / img.height);
      const effectiveScale = baseScale * zoom * scaleRatio;

      ctx.translate(outW / 2 + offset.x * scaleRatio, outH / 2 + offset.y * scaleRatio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(
        img,
        (-img.width * effectiveScale) / 2,
        (-img.height * effectiveScale) / 2,
        img.width * effectiveScale,
        img.height * effectiveScale
      );

      const finalDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      onCapture(finalDataUrl, sourceName);
      onClose();
    };
    img.src = sourceUrl;
  };

  const baseCoverScale =
    imgSize.w && imgSize.h ? Math.max(frameWidth / imgSize.w, frameHeight / imgSize.h) : 1;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#FF5C9E] px-5 py-4 text-white">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              {mode === 'camera' ? <Camera className="h-4 w-4" /> : <Crop className="h-4 w-4" />}
              {title}
            </h3>
            <p className="text-[11px] text-white/90">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-white/20 p-1.5 hover:bg-white/30"
            aria-label="Close camera modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {mode === 'camera' ? (
            <div className="space-y-4">
              <div
                className="relative mx-auto overflow-hidden rounded-2xl bg-[#1A1325] shadow-inner"
                style={{ width: '100%', maxWidth: 420, height: 300 }}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
                />
                {aspectRatio === '1:1' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-52 w-52 rounded-full border-2 border-dashed border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
                  </div>
                )}
                {aspectRatio === '3:4' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-56 w-44 rounded-2xl border-2 border-dashed border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
                  </div>
                )}
                {aspectRatio === '16:10' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                    <div className="h-full w-full rounded-xl border-2 border-dashed border-white/85" />
                  </div>
                )}

                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1A1325]/92 px-6 text-center text-white">
                    <Camera className="h-10 w-10 text-[#FF7EB3]" />
                    <p className="mt-3 text-xs leading-relaxed text-white/85">
                      {cameraError || 'Starting live camera feed...'}
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#7C3AED]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Photo to Crop
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#5A4B51] hover:bg-[#FFF0F6]"
                >
                  <SwitchCamera className="h-4 w-4" />
                  Flip Camera
                </button>

                <button
                  type="button"
                  onClick={captureFromVideo}
                  disabled={!cameraActive}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF5C9E] px-6 py-2.5 text-sm font-bold text-white shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" />
                  Capture Photo
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-[#F5F0FF]"
                >
                  <Upload className="h-4 w-4" />
                  Choose File
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture={facing}
                onChange={handleFilePick}
                className="hidden"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col items-center">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ width: frameWidth, height: frameHeight }}
                  className="relative cursor-move touch-none overflow-hidden rounded-2xl border-2 border-[#E91E63] bg-[#1A1325] shadow-md select-none"
                >
                  {sourceUrl && (
                    <img
                      src={sourceUrl}
                      alt="Crop preview"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: imgSize.w * baseCoverScale,
                        height: imgSize.h * baseCoverScale,
                        maxWidth: 'none',
                        transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                      }}
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="border border-white/60" />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-medium text-[#66585E]">
                  Drag image to position · Use zoom & rotate to frame perfectly
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-[#FFF5F9] p-3">
                <ZoomOut className="h-4 w-4 text-[#66585E]" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="h-1.5 w-36 accent-[#E91E63]"
                  aria-label="Zoom"
                />
                <ZoomIn className="h-4 w-4 text-[#66585E]" />
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="ml-2 inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#2B2B2B] ring-1 ring-[#F2DCE6]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Rotate
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#5A4B51] hover:bg-[#FFF0F6]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retake
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCrop}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#E91E63] px-6 py-2.5 text-sm font-bold text-white shadow-md"
                >
                  <Check className="h-4 w-4" />
                  Save Cropped Photo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
