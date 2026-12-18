export function formaterNumeroRecu(annee: number, sequence: number): string {
  if (
    !Number.isInteger(annee) ||
    annee < 2000 ||
    !Number.isInteger(sequence) ||
    sequence < 1
  ) {
    throw new Error("Numéro de reçu invalide.");
  }

  return `${annee.toString()}-${sequence.toString().padStart(4, "0")}`;
}
