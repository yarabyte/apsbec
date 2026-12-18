import type { FieldValues, Resolver } from "react-hook-form";

/**
 * Charge Zod et le schéma au moment de la validation, pas au chargement de la page.
 * Le schéma reste celui du serveur.
 */
export function resolverZod<T extends FieldValues>(
  chargerSchema: () => Promise<unknown>,
): Resolver<T> {
  return async (values, context, options) => {
    const [{ zodResolver }, schema] = await Promise.all([
      import("@hookform/resolvers/zod"),
      chargerSchema(),
    ]);
    const resolver = zodResolver(schema as never) as unknown as Resolver<T>;
    return resolver(values, context, options);
  };
}
