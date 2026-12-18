"use client";

export default function ErreurGlobale({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "1rem",
          padding: "1.5rem",
          background: "#F4F6F5",
          color: "#231111",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>Une erreur est survenue</h1>
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          L&apos;application n&apos;a pas pu s&apos;afficher. Réessayez.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            minHeight: "3.5rem",
            border: 0,
            borderRadius: "0.75rem",
            background: "#005523",
            color: "#ffffff",
            font: "inherit",
            fontWeight: 650,
          }}
        >
          Réessayer
        </button>
      </body>
    </html>
  );
}
