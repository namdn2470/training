import { useEffect, useRef, useState } from "react";
import { PenTool, Eraser, RotateCcw, Upload, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

interface SignaturePadProps {
  onSignatureChange: (dataUrl: string | undefined) => void;
  signerName?: string;
  className?: string;
}

export function SignaturePad({ onSignatureChange, signerName, className = "" }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [penColor, setPenColor] = useState<string>("#1d4ed8"); // Mực xanh dương ký tên chuẩn
  const [lineWidth, setLineWidth] = useState<number>(2.5);
  const [tab, setTab] = useState<string>("draw");
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high DPI displays
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.strokeStyle = penColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [tab]);

  // Update stroke style when color or width changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = lineWidth;
  }, [penColor, lineWidth]);

  function getCoordinates(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    e.preventDefault();
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Export transparent PNG
    const dataUrl = canvas.toDataURL("image/png");
    onSignatureChange(dataUrl);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onSignatureChange(undefined);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn tệp hình ảnh (PNG, JPG, JPEG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setUploadedPreview(dataUrl);
      onSignatureChange(dataUrl);
      toast.success("Đã tải ảnh chữ ký thành công!");
    };
    reader.readAsDataURL(file);
  }

  function removeUploaded() {
    setUploadedPreview(null);
    onSignatureChange(undefined);
  }

  return (
    <div className={`rounded-xl border bg-card p-4 shadow-sm space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PenTool className="w-5 h-5 text-primary" />
          <Label className="text-sm font-semibold text-foreground">
            Chữ ký điện tử của Học viên (Bên B)
          </Label>
        </div>
        {signerName && (
          <span className="text-xs font-medium text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-md">
            Người ký: <strong className="text-foreground">{signerName}</strong>
          </span>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-xs h-9">
          <TabsTrigger value="draw" className="text-xs">
            <PenTool className="w-3.5 h-3.5 mr-1.5" /> Vẽ chữ ký tay
          </TabsTrigger>
          <TabsTrigger value="upload" className="text-xs">
            <Upload className="w-3.5 h-3.5 mr-1.5" /> Tải ảnh chữ ký
          </TabsTrigger>
        </TabsList>

        <TabsContent value="draw" className="space-y-3 mt-3">
          {/* Controls */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-medium">Màu mực:</span>
              <button
                type="button"
                onClick={() => setPenColor("#1d4ed8")}
                className={`w-6 h-6 rounded-full bg-blue-700 border-2 transition-all ${
                  penColor === "#1d4ed8" ? "ring-2 ring-primary scale-110 border-white" : "border-transparent"
                }`}
                title="Mực xanh (Chuẩn ký tên)"
              />
              <button
                type="button"
                onClick={() => setPenColor("#0f172a")}
                className={`w-6 h-6 rounded-full bg-slate-900 border-2 transition-all ${
                  penColor === "#0f172a" ? "ring-2 ring-primary scale-110 border-white" : "border-transparent"
                }`}
                title="Mực đen"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearCanvas}
              disabled={!hasSignature}
              className="h-7 text-xs text-muted-foreground hover:text-destructive"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Ký lại
            </Button>
          </div>

          {/* Canvas Pad */}
          <div className="relative border-2 border-dashed border-muted-foreground/30 rounded-lg bg-background overflow-hidden cursor-crosshair">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="w-full h-44 touch-none block"
            />
            {!hasSignature && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-muted-foreground/50 gap-1.5 select-none">
                <PenTool className="w-6 h-6" />
                <p className="text-xs font-medium">Dùng chuột hoặc ngón tay để vẽ chữ ký của bạn tại đây</p>
                <p className="text-[11px] opacity-75">(Ký tên rõ ràng và liền mạch)</p>
              </div>
            )}
            <div className="absolute bottom-2 right-2 pointer-events-none text-[10px] text-muted-foreground/40 font-mono">
              Bản quyền chữ ký điện tử BVĐK TW Cần Thơ
            </div>
          </div>
        </TabsContent>

        <TabsContent value="upload" className="space-y-3 mt-3">
          {uploadedPreview ? (
            <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-muted/20 gap-3">
              <div className="p-3 bg-white rounded border max-h-36 flex items-center justify-center">
                <img
                  src={uploadedPreview}
                  alt="Chữ ký đã tải lên"
                  className="max-h-28 object-contain"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={removeUploaded}
                  className="h-8 text-xs text-destructive hover:bg-destructive/10"
                >
                  <Eraser className="w-3.5 h-3.5 mr-1" /> Xóa ảnh chữ ký
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/30 rounded-lg p-6 bg-background hover:bg-muted/10 transition-colors">
              <Upload className="w-8 h-8 text-muted-foreground/60 mb-2" />
              <p className="text-xs font-semibold text-foreground mb-1">
                Tải ảnh chữ ký tay của bạn (PNG, JPG)
              </p>
              <p className="text-[11px] text-muted-foreground text-center max-w-sm mb-3">
                Khuyến khích chụp chữ ký trên nền giấy trắng sáng và cắt gọn để hiển thị đẹp nhất trên hợp đồng.
              </p>
              <label className="cursor-pointer">
                <Button type="button" size="sm" className="h-8 text-xs pointer-events-none">
                  Chọn tệp ảnh
                </Button>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
