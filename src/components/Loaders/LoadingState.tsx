import { motion, useReducedMotion } from "framer-motion";
import "../../assets/css/loading.css";

export default function LoadingState({
  label = "Chargement des données…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <div
      className={`msbc-loading ${compact ? "msbc-loading-compact" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <motion.div
        className="msbc-loading-symbol"
        aria-hidden="true"
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{ duration: 1.1, ease: "linear", repeat: Infinity }}
      >
        <span />
        <span />
        <span />
      </motion.div>
      <p>{label}</p>
    </div>
  );
}
