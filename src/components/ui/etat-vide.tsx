export function EtatVide({ children }: { children: string }) {
  return (
    <div className="surface flex min-h-28 items-center justify-center px-4 py-8 text-center">
      <p className="text-base font-medium">{children}</p>
    </div>
  );
}
