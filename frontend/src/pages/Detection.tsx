import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDownToLine, Check, ChevronRight, CircleHelp, FileImage, ImagePlus, LoaderCircle, RefreshCw, ScanLine, Sparkles, Trash2, Upload, X } from "lucide-react";
import { motion } from "framer-motion";
import { detectImage, getErrorMessage, imageUrl } from "../services/api";
import type { DetectionRecord } from "../types";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export function Detection({ defaultConfidence, onConfidenceChange }: { defaultConfidence: number; onConfidenceChange: (confidence: number) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [confidence, setConfidence] = useState(defaultConfidence);
  const [result, setResult] = useState<DetectionRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseFile = (selected?: File) => {
    if (!selected) return;
    setError("");
    setResult(null);
    const extensionOkay = /\.(jpe?g|png|webp)$/i.test(selected.name);
    if (!ALLOWED.includes(selected.type) && !extensionOkay) {
      setError("That file type isn’t supported. Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setError("This image is larger than 15 MB. Choose a smaller file.");
      return;
    }
    setFile(selected);
  };
  const onInput = (event: ChangeEvent<HTMLInputElement>) => chooseFile(event.target.files?.[0]);
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };
  const clear = () => {
    setFile(null);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };
  const runDetection = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      setResult(await detectImage(file, confidence));
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  const updateConfidence = (value: number) => {
    setConfidence(value);
    onConfidenceChange(value);
  };

  return (
    <div className="page-stack">
      <div className="page-intro-row">
        <div><div className="eyebrow"><span className="eyebrow-line" /> COMPUTER VISION WORKSPACE</div><h1>Ship detection</h1><p>Bring an image into focus. Let the model take it from here.</p></div>
        <div className="workspace-badge"><span className="connection-dot online" /> YOLO INFERENCE</div>
      </div>

      <div className="detection-layout">
        <section className="panel upload-panel">
          <div className="panel-heading"><div><div className="panel-kicker">01 / INPUT</div><h2>Image source</h2></div>{file && <button className="text-button" onClick={clear}><Trash2 size={14} /> Clear</button>}</div>
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" hidden onChange={onInput} />
          {!file ? (
            <div className={`drop-zone ${dragging ? "dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") inputRef.current?.click(); }}>
              <div className="drop-icon"><Upload size={23} /></div><strong>Drop an image to begin</strong><span>or browse from your device</span>
              <button className="button button-secondary" type="button" onClick={(event) => { event.stopPropagation(); inputRef.current?.click(); }}><ImagePlus size={16} /> Browse images</button>
              <small>JPG · JPEG · PNG · WEBP <i /> UP TO 15 MB</small>
            </div>
          ) : (
            <div className="source-preview">
              <img src={preview} alt="Selected image preview" />
              <button className="preview-remove" onClick={clear} aria-label="Remove image"><X size={15} /></button>
              <div className="file-detail"><span className="file-icon"><FileImage size={17} /></span><div><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(2)} MB · Ready for analysis</small></div><button className="replace-button" onClick={() => inputRef.current?.click()}>Replace</button></div>
            </div>
          )}
          <div className="control-panel">
            <div className="control-heading"><div><div className="panel-kicker">02 / PARAMETERS</div><h3>Detection confidence</h3></div><strong className="threshold-value">{confidence.toFixed(2)}</strong></div>
            <input className="confidence-slider" type="range" min="0.1" max="0.9" step="0.01" value={confidence} style={{ "--range-progress": `${((confidence - 0.1) / 0.8) * 100}%` } as React.CSSProperties} onChange={(event) => updateConfidence(Number(event.target.value))} aria-label="Detection confidence threshold" />
            <div className="range-labels"><span>0.10 · More detections</span><span>0.90 · Higher certainty</span></div>
            <p className="control-hint"><CircleHelp size={13} /> Predictions below this threshold are filtered out.</p>
          </div>
          {error && <div className="alert alert-error"><AlertCircle size={16} /><span>{error}</span></div>}
          <button className="button button-primary detect-button" onClick={runDetection} disabled={!file || busy}>
            {busy ? <><LoaderCircle size={18} className="spin" /> Analyzing image…</> : <><ScanLine size={17} /> Detect ships <ChevronRight size={17} /></>}
          </button>
          {busy && <div className="processing-note"><span className="processing-pulse" /> Running inference on the selected image. This can take a moment on the first request.</div>}
        </section>

        <section className="panel results-panel">
          <div className="panel-heading"><div><div className="panel-kicker">03 / OUTPUT</div><h2>Detection results</h2></div>{result && <span className="result-ready"><Check size={13} /> COMPLETE</span>}</div>
          {result ? (
            <motion.div className="results-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="image-comparison">
                <figure><div className="result-image-wrap"><img src={imageUrl(result.original_image_url)} alt="Original uploaded image" /></div><figcaption>ORIGINAL <span>{result.filename}</span></figcaption></figure>
                <figure><div className="result-image-wrap"><img src={imageUrl(result.annotated_image_url)} alt="Model annotated image with detected ships" /></div><figcaption>ANNOTATED <a href={imageUrl(result.annotated_image_url)} download={`shipvision-${result.id}.jpg`}><ArrowDownToLine size={13} /> DOWNLOAD</a></figcaption></figure>
              </div>
              <div className="result-summary">
                <div className="result-metric"><span>Ships detected</span><b>{result.detection_count}</b></div>
                <div className="result-metric"><span>Inference time</span><b>{result.inference_time_ms.toFixed(1)}<small> ms</small></b></div>
                <div className="result-metric"><span>Mean confidence</span><b>{(result.average_confidence * 100).toFixed(1)}<small>%</small></b></div>
              </div>
              {result.detections.length ? <div className="detection-list">
                <div className="list-heading"><strong>Detected objects</strong><span>{result.detections.length} {result.detections.length === 1 ? "object" : "objects"}</span></div>
                {result.detections.map((detection, index) => <div className="detection-row" key={`${detection.class_id}-${index}`}><span className="detection-index">{String(index + 1).padStart(2, "0")}</span><span className="detection-class"><i /><strong>{detection.class_name}</strong></span><div className="detection-confidence"><span style={{ width: `${detection.confidence * 100}%` }} /></div><b>{(detection.confidence * 100).toFixed(1)}%</b></div>)}
              </div> : <div className="no-detections"><span><Sparkles size={17} /></span><div><strong>No ships detected in this image</strong><p>Try lowering the confidence threshold or selecting a clearer image.</p></div></div>}
              <button className="button button-quiet rerun-button" onClick={() => setResult(null)}><RefreshCw size={15} /> Analyze another image</button>
            </motion.div>
          ) : (
            <div className="results-empty">
              <div className="empty-scan"><div className="scan-line" /><ScanLine size={38} strokeWidth={1.2} /></div>
              <strong>Your results will appear here</strong>
              <p>Upload an image and run detection to see model predictions, bounding boxes, and confidence scores.</p>
              <div className="result-steps"><span><i>1</i> Choose image</span><ChevronRight size={14} /><span><i>2</i> Set threshold</span><ChevronRight size={14} /><span><i>3</i> Run model</span></div>
            </div>
          )}
        </section>
      </div>
      <div className="detection-footnote"><Sparkles size={14} /><span>Model outputs are experimental. Bounding boxes should not be treated as verified real-world ship localization.</span></div>
    </div>
  );
}
