import { ArrowUpRight, Box, Cpu, Crosshair, Gauge, Layers3, ScanLine, ShieldAlert, Sparkles } from "lucide-react";
import type { Health } from "../types";

export function AboutModel({ health }: { health: Health | null }) {
  return (
    <div className="page-stack">
      <div className="page-intro-row"><div><div className="eyebrow"><span className="eyebrow-line" /> MODEL / TECHNICAL BRIEF</div><h1>About the model</h1><p>A closer look at the vision system behind ShipVision.</p></div><span className={`model-status ${health?.model_loaded ? "ready" : "not-ready"}`}><i /> {health?.model_loaded ? "MODEL LOADED" : "MODEL NOT CONNECTED"}</span></div>
      <section className="model-hero">
        <div className="model-hero-art"><div className="model-orbit orbit-1" /><div className="model-orbit orbit-2" /><div className="model-core"><Crosshair size={33} /></div><div className="model-chip chip-a">YOLO</div><div className="model-chip chip-b">10 CLASSES</div><div className="model-chip chip-c">REAL-TIME</div></div>
        <div className="model-hero-copy"><span className="model-pill"><Sparkles size={13} /> COMPUTER VISION</span><h2>YOLOv8<br /><span>Nano</span></h2><p>A single-pass object detection model, fine-tuned to recognize ship classes in maritime imagery.</p><div className="model-hero-meta"><span><b>01</b> EXISTING TRAINED WEIGHTS</span><span><b>02</b> DETECTION + CLASSIFICATION</span></div></div>
      </section>
      <div className="model-spec-grid">
        <div className="panel spec-card"><span className="spec-icon blue"><Cpu size={18} /></span><small>FRAMEWORK</small><strong>Ultralytics YOLO</strong><span>Inference through the official Python API</span></div>
        <div className="panel spec-card"><span className="spec-icon teal"><Layers3 size={18} /></span><small>CLASS COUNT</small><strong>{health?.classes.length ?? "—"} classes</strong><span>Names sourced from the loaded model</span></div>
        <div className="panel spec-card"><span className="spec-icon violet"><Gauge size={18} /></span><small>INFERENCE DEVICE</small><strong>{health?.device?.toUpperCase() ?? "—"}</strong><span>{health?.model_loaded ? "Selected automatically at startup" : "Waiting for backend model status"}</span></div>
      </div>
      <section className="panel classes-panel">
        <div className="panel-heading"><div><div className="panel-kicker">MODEL VOCABULARY</div><h2>Recognized ship classes</h2></div><span className="class-source">{health?.classes.length ?? 0} classes from model metadata</span></div>
        {health?.classes.length ? <div className="class-grid">{health.classes.map((name, index) => <div className="class-item" key={`${index}-${name}`}><span>{String(index + 1).padStart(2, "0")}</span><strong>{name}</strong><ArrowUpRight size={14} /></div>)}</div> : <div className="class-empty"><ShieldAlert size={18} /><span>{health?.error ?? "Connect the backend to read class names directly from model metadata."}</span></div>}
      </section>
      <section className="panel concepts-panel">
        <div className="panel-heading"><div><div className="panel-kicker">THE BASICS</div><h2>How to read a prediction</h2></div></div>
        <div className="concept-grid">
          <article><span className="concept-icon"><ScanLine size={18} /></span><h3>Object detection</h3><p>The model evaluates an image in a single forward pass and proposes regions that may contain one of its learned ship categories.</p></article>
          <article><span className="concept-icon"><Box size={18} /></span><h3>Bounding boxes</h3><p>Each prediction includes image-relative pixel coordinates for a rectangular region. These are model outputs, not verified vessel boundaries.</p></article>
          <article><span className="concept-icon"><Gauge size={18} /></span><h3>Confidence scores</h3><p>A score represents the model’s confidence for that prediction. The threshold control filters detections below your chosen score.</p></article>
          <article><span className="concept-icon"><Layers3 size={18} /></span><h3>YOLOv8, briefly</h3><p>YOLO (“You Only Look Once”) combines localization and class prediction in one network pass. This app loads your existing weights; it does not retrain them.</p></article>
        </div>
      </section>
      <div className="model-caveat"><ShieldAlert size={18} /><div><strong>Experimental results — not guaranteed localization</strong><p>The training dataset includes many full-image bounding boxes. Predictions and box placement should therefore be treated as experimental model outputs, not verified real-world ship-localization accuracy. No accuracy, precision, recall, or mAP claims are made here.</p></div></div>
    </div>
  );
}
