import { useEffect, useRef, useState } from "react";

interface PdfThumbnailProps {
  fileUrl: string;
  title: string;
}

export function PdfThumbnail({ fileUrl, title }: PdfThumbnailProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) {
      return undefined;
    }

    const updateWidth = () => {
      setFrameWidth(Math.max(260, Math.floor(frame.clientWidth)));
    };

    updateWidth();

    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(frame);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !frameWidth) {
      return undefined;
    }

    let disposed = false;
    let documentProxy: any = null;
    let renderTask: any = null;

    const renderThumbnail = async () => {
      frame.innerHTML = "";
      setHasError(false);

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();

        const loadingTask = pdfjs.getDocument(fileUrl);
        documentProxy = await loadingTask.promise;

        if (disposed) {
          await documentProxy.destroy();
          return;
        }

        const page = await documentProxy.getPage(1);
        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = frameWidth / baseViewport.width;
        const deviceScale = window.devicePixelRatio || 1;
        const renderScale = cssScale * Math.min(deviceScale, 2);
        const viewport = page.getViewport({ scale: renderScale });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Canvas context unavailable.");
        }

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.display = "block";
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;
        canvas.style.filter = "grayscale(82%) contrast(1.06) brightness(1.04) sepia(5%)";

        frame.appendChild(canvas);

        renderTask = page.render({
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        page.cleanup();
      } catch (error) {
        if (!disposed) {
          frame.innerHTML = "";
          setHasError(true);
        }
      }
    };

    renderThumbnail();

    return () => {
      disposed = true;
      renderTask?.cancel();
      void documentProxy?.destroy();
    };
  }, [fileUrl, frameWidth]);

  return (
    <div
      ref={frameRef}
      className="relative h-full w-full overflow-hidden"
      style={{ background: "#e8e5e0" }}
    >
      {hasError && (
        <div
          className="absolute inset-0 flex items-center justify-center px-6 text-center"
          style={{
            fontFamily: "Impact, sans-serif",
            fontWeight: 250,
            fontSize: 10,
            letterSpacing: "0.16em",
            color: "#8a8680",
          }}
        >
          {title.toUpperCase()}
        </div>
      )}
    </div>
  );
}
