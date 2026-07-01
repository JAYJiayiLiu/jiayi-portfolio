import { useEffect, useRef, useState } from "react";

interface PdfDocumentPreviewProps {
  title: string;
  fileUrl: string;
}

type LoadState = "loading" | "ready" | "error";

export function PdfDocumentPreview({
  title,
  fileUrl,
}: PdfDocumentPreviewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }

    const updateWidth = () => {
      setContainerWidth(Math.max(320, Math.floor(host.clientWidth)));
    };

    updateWidth();

    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(host);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !containerWidth) {
      return undefined;
    }

    let disposed = false;
    let documentProxy: any = null;
    const activeTasks: any[] = [];

    const renderDocument = async () => {
      setLoadState("loading");
      setPageCount(0);
      host.innerHTML = "";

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

        setPageCount(documentProxy.numPages);

        for (let pageNumber = 1; pageNumber <= documentProxy.numPages; pageNumber += 1) {
          const page = await documentProxy.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const cssScale = containerWidth / baseViewport.width;
          const deviceScale = window.devicePixelRatio || 1;
          const renderScale = cssScale * Math.min(deviceScale, 2);
          const viewport = page.getViewport({ scale: renderScale });

          const pageFrame = document.createElement("div");
          pageFrame.style.width = "100%";
          pageFrame.style.marginBottom = "24px";
          pageFrame.style.borderRadius = "16px";
          pageFrame.style.overflow = "hidden";
          pageFrame.style.background = "#ffffff";
          pageFrame.style.boxShadow = "0 14px 40px rgba(42, 39, 33, 0.08)";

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

          pageFrame.appendChild(canvas);
          host.appendChild(pageFrame);

          const renderTask = page.render({
            canvasContext: context,
            viewport,
          });

          activeTasks.push(renderTask);
          await renderTask.promise;

          page.cleanup();

          if (disposed) {
            return;
          }
        }

        if (!disposed) {
          setLoadState("ready");
        }
      } catch (error) {
        if (!disposed) {
          host.innerHTML = "";
          setLoadState("error");
        }
      }
    };

    renderDocument();

    return () => {
      disposed = true;
      activeTasks.forEach((task) => task.cancel());
      void documentProxy?.destroy();
    };
  }, [containerWidth, fileUrl]);

  return (
    <section className="rounded-[28px] border border-[rgba(42,39,33,0.08)] bg-[#f3efe9] p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4
            style={{
              fontFamily: "Impact, sans-serif",
              fontWeight: 250,
              fontSize: 18,
              letterSpacing: "0.08em",
              color: "#2a2721",
            }}
          >
            {title.toUpperCase()}
          </h4>
          <p
            style={{
              fontFamily: "Impact, sans-serif",
              fontWeight: 250,
              fontSize: 9,
              letterSpacing: "0.18em",
              color: "#8a8680",
              marginTop: 6,
            }}
          >
            {loadState === "ready" ? `${pageCount} PAGES` : "PDF PREVIEW"}
          </p>
        </div>
        <a
          href={fileUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-full border border-[rgba(42,39,33,0.14)] px-4 py-2 text-[11px]"
          style={{
            fontFamily: "Impact, sans-serif",
            fontWeight: 250,
            letterSpacing: "0.16em",
            color: "#2a2721",
          }}
        >
          OPEN PDF
        </a>
      </div>

      {loadState === "error" && (
        <div
          className="flex min-h-[280px] flex-col items-center justify-center rounded-[20px] bg-white/70 px-6 text-center"
          style={{
            fontFamily: "Impact, sans-serif",
            fontWeight: 250,
            color: "#2a2721",
          }}
        >
          <p style={{ fontSize: 12, letterSpacing: "0.14em" }}>
            PREVIEW FAILED TO LOAD
          </p>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center rounded-full border border-[rgba(42,39,33,0.14)] px-4 py-2 text-[10px]"
            style={{ letterSpacing: "0.16em" }}
          >
            OPEN IN NEW TAB
          </a>
        </div>
      )}

      <div
        ref={hostRef}
        style={{ display: loadState === "error" ? "none" : "block" }}
      />
    </section>
  );
}
