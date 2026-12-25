import { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, Undo2, Upload } from 'lucide-react';
import { compressImageFileToDataUrl } from './sellerKycStorage';

interface SignaturePadProps {
  value?: string;
  method?: 'drawn' | 'uploaded';
  fileName?: string;
  onSave: (dataUrl: string, method: 'drawn' | 'uploaded', fileName?: string) => void;
  onClear: () => void;
}

export function SignaturePad({ value, method = 'drawn', fileName, onSave, onClear }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<string[]>([]);

  const [tab, setTab] = useState<'draw' | 'upload'>(method === 'uploaded' ? 'upload' : 'draw');
  const [inkColor, setInkColor] = useState('#141932');
  const [lineWidth, setLineWidth] = useState(2.6);
  const [hasStroke, setHasStroke] = useState(Boolean(value && method === 'drawn'));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || tab !== 'draw') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (value && method === 'drawn') {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setHasStroke(true);
      };
      img.src = value;
    }
  }, [tab]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    historyRef.current.push(canvas.toDataURL('image/png'));
    if (historyRef.current.length > 12) historyRef.current.shift();

    const { x, y } = getCoords(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleEnd = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL('image/png'), 'drawn', 'drawn-signature.png');
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prev = historyRef.current.pop();
    if (!prev) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setHasStroke(false);
      onClear();
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      onSave(prev, 'drawn', 'drawn-signature.png');
    };
    img.src = prev;
  };

  const handleReset = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      historyRef.current = [];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    setHasStroke(false);
    onClear();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFileToDataUrl(file, 640, 0.85);
    onSave(dataUrl, 'uploaded', file.name);
    e.target.value = '';
  };

  return (
    <div className="rounded-2xl border border-[#F2DCE6] bg-[#FFFBFD] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-full bg-[#F7E8EF] p-1">
          <button
            type="button"
            onClick={() => setTab('draw')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'draw' ? 'bg-white text-[#D41B5B] shadow-xs' : 'text-[#66585E]'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Draw Signature
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'upload' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#66585E]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Document
          </button>
        </div>

        {value && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
            <Check className="h-3 w-3" />
            Signature Ready ({method === 'drawn' ? 'Drawn' : 'Uploaded'})
          </span>
        )}
      </div>

      {tab === 'draw' ? (
        <div className="mt-3 space-y-2.5">
          <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-[#D9B8C7] bg-white">
            <canvas
              ref={canvasRef}
              width={560}
              height={160}
              onPointerDown={handleStart}
              onPointerMove={handleMove}
              onPointerUp={handleEnd}
              onPointerCancel={handleEnd}
              className="h-36 w-full cursor-crosshair touch-none"
            />
            {!hasStroke && (
              <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-[#A896A0]">
                Sign here using mouse or finger
              </p>
            )}
            <div className="pointer-events-none absolute inset-x-8 bottom-6 border-b border-[#E5D4DD]" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {['#141932', '#1E3A8A', '#000000'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setInkColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-5 w-5 cursor-pointer rounded-full ${
                    inkColor === c ? 'ring-2 ring-[#E91E63] ring-offset-1' : ''
                  }`}
                  aria-label="Pen color"
                />
              ))}
              <select
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
                className="ml-1 rounded-lg border border-[#E7CED9] bg-white px-2 py-1 text-[11px]"
              >
                <option value={2}>Fine</option>
                <option value={2.6}>Medium</option>
                <option value={4}>Bold</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7CED9] bg-white px-3 py-1 text-xs font-semibold text-[#5A4B51] hover:bg-[#FFF0F6]"
              >
                <Undo2 className="h-3 w-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7CED9] bg-white px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Eraser className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {value && method === 'uploaded' ? (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E7CED9] bg-white p-3">
              <img src={value} alt="Uploaded signature" className="h-16 max-w-[200px] rounded object-contain" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#2B2B2B]">{fileName || 'signature.jpg'}</p>
                <p className="text-[11px] text-emerald-700">Signature document attached</p>
              </div>
              <button
                type="button"
                onClick={onClear}
                className="cursor-pointer rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#C7B3E8] bg-white px-4 py-6 text-center hover:bg-[#F8F5FF]"
            >
              <Upload className="h-7 w-7 text-[#7C3AED]" />
              <p className="mt-2 text-xs font-bold text-[#2B2B2B]">Upload Scanned Signature Photo</p>
              <p className="mt-0.5 text-[11px] text-[#66585E]">Sign on white paper & upload JPG or PNG</p>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </div>
      )}
    </div>
  );
}
