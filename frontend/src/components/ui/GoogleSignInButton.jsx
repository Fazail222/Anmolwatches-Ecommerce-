import { useEffect, useRef, useState } from "react";
import { api } from "../../services/api.js";

let gsiScriptPromise = null;

const loadGoogleGsiScript = () => {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
};

const GoogleGlyph = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const GoogleSignInButton = ({
  onCredential,
  onError,
  disabled = false,
  label = "Continue with Google",
}) => {
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
  const [clientId, setClientId] = useState(envClientId);
  const [ready, setReady] = useState(false);
  const [setupHint, setSetupHint] = useState(false);

  const btnContainerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (envClientId) return undefined;
    let active = true;
    api
      .getGoogleAuthConfig()
      .then((res) => {
        if (active && res.data?.clientId) {
          setClientId(res.data.clientId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [envClientId]);

  useEffect(() => {
    if (!clientId) return undefined;
    let active = true;

    loadGoogleGsiScript()
      .then(() => {
        if (!active || !window.google?.accounts?.id || !btnContainerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current?.(response.credential);
            } else {
              onErrorRef.current?.("Google Sign-In did not return a credential");
            }
          },
        });

        btnContainerRef.current.innerHTML = "";
        const width = Math.min(360, Math.max(240, btnContainerRef.current.offsetWidth || 340));
        window.google.accounts.id.renderButton(btnContainerRef.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "continue_with",
          width,
        });
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(false);
      });

    return () => {
      active = false;
    };
  }, [clientId]);

  return (
    <div className="space-y-2">
      {clientId ? (
        <div
          className={`flex min-h-[44px] w-full items-center justify-center transition ${
            disabled ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <div ref={btnContainerRef} className="flex w-full justify-center" />
          {!ready && (
            <div className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] text-xs font-semibold text-ivory">
              <GoogleGlyph />
              <span>Loading Google Sign-In...</span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setSetupHint(true)}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-5 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:border-white/35 hover:bg-white/[0.08] disabled:opacity-60"
        >
          <GoogleGlyph />
          <span>{label}</span>
        </button>
      )}

      {setupHint && !clientId && (
        <p className="rounded-xl border border-white/12 bg-black/60 px-3.5 py-2 text-center text-[11px] leading-relaxed text-mist">
          Google Sign-In requires <code className="font-mono text-ivory">GOOGLE_CLIENT_ID</code> in{" "}
          <code className="font-mono text-ivory">backend/.env</code> (or{" "}
          <code className="font-mono text-ivory">VITE_GOOGLE_CLIENT_ID</code> in frontend).
        </p>
      )}
    </div>
  );
};
