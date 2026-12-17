import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Html5QrcodeShim } from "html5-qrcode/esm/code-decoder";
import {
  BaseLoggger,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode/esm/core";
import { FiCamera, FiImage, FiX } from "react-icons/fi";
import { memberIdFromQr } from "../../service/hospital/validation";

type ReaderProps = { onResult: (id: string) => void };

function createQrDecoder() {
  return new Html5QrcodeShim(
    [Html5QrcodeSupportedFormats.QR_CODE],
    true,
    false,
    new BaseLoggger(false),
  );
}

function CameraReader({ onResult }: ReaderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let closed = false;
    let stream: MediaStream | undefined;
    const reader = createQrDecoder();
    let timer: number;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    async function lireImage() {
      if (closed || !video || !context) return;
      if (
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth &&
        video.videoHeight
      ) {
        const side = Math.floor(
          Math.min(video.videoWidth, video.videoHeight) * 0.8,
        );
        canvas.width = canvas.height = Math.min(side, 720);
        context.drawImage(
          video,
          (video.videoWidth - side) / 2,
          (video.videoHeight - side) / 2,
          side,
          side,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        try {
          const result = await reader.decodeRobustlyAsync(canvas);
          if (!closed) onResult(result.text);
        } catch {
          /* La plupart des images vidéo ne contiennent pas encore de code lisible. */
        }
      }
      if (!closed) timer = window.setTimeout(lireImage, 250);
    }

    async function demarrer() {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !context)
          throw new Error("indisponible");
        const capture = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        if (closed || !video) {
          capture.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = capture;
        video.srcObject = stream;
        await video.play();
        if (!closed) void lireImage();
      } catch (cause) {
        stream?.getTracks().forEach((track) => track.stop());
        if (!closed)
          setError(
            cause instanceof DOMException && cause.name === "NotAllowedError"
              ? "Accès à la caméra refusé. Autorisez la caméra dans le navigateur ou choisissez une image."
              : "Caméra indisponible. Vous pouvez scanner une image de la carte.",
          );
      }
    }
    timer = window.setTimeout(demarrer, 0);
    return () => {
      closed = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      video.pause();
      video.srcObject = null;
    };
  }, [onResult]);

  return (
    <>
      <div className="qr-camera">
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Aperçu de la caméra"
        />
        {!error && <span className="qr-cadre" aria-hidden="true" />}
      </div>
      {error ? (
        <p role="alert" className="qr-message">
          {error}
        </p>
      ) : (
        <p className="qr-help">Placez le QR code de la carte dans le cadre.</p>
      )}
    </>
  );
}

function ImageReader({ onResult }: ReaderProps) {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function read(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || busy) return;
    setBusy(true);
    setError("");
    const url = URL.createObjectURL(file);
    try {
      const picture = new Image();
      picture.src = url;
      await picture.decode();
      if (!active.current) return;
      const scale = Math.min(
        1,
        2400 / Math.max(picture.naturalWidth, picture.naturalHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Lecture de l’image indisponible.");
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const result = await createQrDecoder().decodeRobustlyAsync(canvas);
      if (active.current) onResult(result.text);
    } catch {
      if (active.current)
        setError(
          "Aucun QR code lisible. Choisissez une image nette de la carte.",
        );
    } finally {
      URL.revokeObjectURL(url);
      if (active.current) setBusy(false);
    }
  }
  return (
    <>
      <label className="qr-file">
        <FiImage aria-hidden="true" /> Image de la carte
        <input type="file" accept="image/*" onChange={read} disabled={busy} />
      </label>
      {busy && <p role="status">Lecture de l’image…</p>}
      {error && (
        <p role="alert" className="qr-message">
          {error}
        </p>
      )}
    </>
  );
}

export default function QrScanner({
  onResult,
  onClose,
}: {
  onResult: (id: string, signal: AbortSignal) => Promise<void>;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<"camera" | "image">("camera");
  const pending = useRef<AbortController | null>(null);
  const last = useRef("");
  const [lookupError, setLookupError] = useState("");
  const [looking, setLooking] = useState(false);
  // Ce rappel reste stable pendant le scan, même si la liste finit de charger.
  const latest = useRef(onResult);
  useEffect(() => {
    latest.current = onResult;
  }, [onResult]);
  const [receive] = useState(() => (raw: string) => {
    const id = memberIdFromQr(raw);
    if (pending.current || !id || last.current === id) return;
    last.current = id;
    if (id.length > 128) {
      setLookupError(
        "Ce QR code ne contient pas d’identifiant de carte valide.",
      );
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setLooking(true);
    setLookupError("");
    void latest
      .current(id, controller.signal)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setLookupError(
            cause instanceof Error ? cause.message : "Dossier introuvable.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pending.current = null;
          setLooking(false);
        }
      });
  });
  useEffect(() => {
    const trigger = document.activeElement;
    closeButton.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      pending.current?.abort();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      document.body.style.overflow = overflow;
    };
  }, []);
  return createPortal(
    <div
      className="fixed inset-0 grid place-items-center"
      style={{ zIndex: "var(--qr-scanner-z-index, 60)", background: "#102e28a6" }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-qr-title"
        className="member-qr-dialog"
        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        onKeyDown={(event) => {
          if (event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }
          if (event.key === "Tab") {
            const controls = event.currentTarget.querySelectorAll<HTMLElement>(
              "button:enabled, input:enabled",
            );
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && event.target === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && event.target === last) {
              event.preventDefault();
              first?.focus();
            }
          }
        }}
      >
        <div className="qr-heading">
          <h2 id="member-qr-title">Scanner la carte du membre</h2>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Fermer le scanner">
            <FiX />
          </button>
        </div>
        <div className="qr-modes" role="group" aria-label="Source du QR code">
          <button
            type="button"
            aria-pressed={mode === "camera"}
            onClick={() => setMode("camera")}
          >
            <FiCamera /> Caméra
          </button>
          <button
            type="button"
            aria-pressed={mode === "image"}
            onClick={() => setMode("image")}
          >
            <FiImage /> Image
          </button>
        </div>
        {looking && (
          <p role="status" className="qr-help">
            Recherche du dossier…
          </p>
        )}
        {lookupError && (
          <div className="qr-message" role="alert">
            {lookupError}{" "}
            <button
              type="button"
              onClick={() => {
                last.current = "";
                setLookupError("");
              }}
            >
              Réessayer
            </button>
          </div>
        )}
        {mode === "camera" ? (
          <CameraReader onResult={receive} />
        ) : (
          <ImageReader onResult={receive} />
        )}
      </motion.div>
    </div>,
    document.body,
  );
}
