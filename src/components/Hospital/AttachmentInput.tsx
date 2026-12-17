import { useEffect, useRef, useState } from "react";
import { validateAttachment } from "../../service/hospital/validation";
export default function AttachmentInput({
  name,
  label,
}: {
  name: string;
  label: string;
}) {
  const [url, setUrl] = useState("");
  const currentUrl = useRef("");
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
    },
    [],
  );
  return (
    <label className="h-upload">
      {label}
      <input
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const next = event.target.files?.[0] || null;
          const message = next ? validateAttachment(next) : null;
          event.target.setCustomValidity(message || "");
          setError(message || "");
          if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
          currentUrl.current =
            next && !message ? URL.createObjectURL(next) : "";
          setUrl(currentUrl.current);
        }}
      />
      <small>JPG, PNG ou WebP · 3 Mo maximum · facultatif</small>
      {error && <span role="alert">{error}</span>}
      {url && <img src={url} alt={`Aperçu : ${label}`} />}
    </label>
  );
}
