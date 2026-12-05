import z from "zod";
import type { ToolHandler } from "@/application/ports/tool-handler";
import type { CreateTransactionUseCase } from "@/application/useCases/transaction/create-transaction.use-case";
import type { GetRegistrationFormUseCase } from "@/application/useCases/transaction/get-registration-form.use-case";
import { TransactionType } from "@/domain/entities/transaction/types";

const argsSchema = z.strictObject({
  type: z.enum(TransactionType).describe("Tipo de movimiento."),
  amount: z.number().describe("Importe del movimiento como número positivo."),
  transactionDate: z.iso.date().describe("Fecha del movimiento en formato AAAA-MM-DD."),
  accountName: z.string().trim().min(1).describe("Nombre de la cuenta de origen."),
  categoryName: z.string().trim().min(1).optional().describe("Nombre de la categoría, obligatorio para gastos e ingresos."),
  toAccountName: z.string().trim().min(1).optional().describe("Nombre de la cuenta de destino, obligatorio solo para transferencias."),
  description: z.string().trim().optional().describe("Descripción del movimiento, si el usuario la indicó."),
});

const definition: ToolHandler["definition"] = {
  name: "createTransactionTool",
  description: "Registra un gasto, ingreso o transferencia solicitado por el usuario. No inventes datos que falten.",
  parameters: z.toJSONSchema(argsSchema, { io: "input" }),
};

export const createTransactionTool = ({
  userId,
  getRegistrationFormUseCase,
  createTransactionUseCase,
}: {
  userId: string;
  getRegistrationFormUseCase: GetRegistrationFormUseCase;
  createTransactionUseCase: CreateTransactionUseCase;
}): ToolHandler => ({
  definition,
  async execute(args) {
    const parsed = argsSchema.safeParse(args);
    if (!parsed.success) {
      const details = parsed.error.issues
        .map(({ path, message }) => path.length ? `${path.join(".")}: ${message}` : message)
        .join("; ");
      return needsClarification(`Faltan datos o hay datos inválidos: ${details}`);
    }

    const { type, amount, transactionDate, accountName, categoryName, toAccountName, description } = parsed.data;
    if (type === TransactionType.TRANSFER && !toAccountName) {
      return needsClarification("Indica la cuenta de destino de la transferencia.");
    }
    if (type !== TransactionType.TRANSFER && !categoryName) {
      return needsClarification("Indica la categoría del movimiento.");
    }

    const { accounts, categories } = await getRegistrationFormUseCase.execute(userId);
    const account = resolveName(accounts, accountName, "cuenta de origen");
    if (!account.success) return account;

    const category = categoryName ? resolveName(categories, categoryName, "categoría") : undefined;
    if (category && !category.success) return category;

    const destination = toAccountName ? resolveName(accounts, toAccountName, "cuenta de destino") : undefined;
    if (destination && !destination.success) return destination;

    return createTransactionUseCase.execute({
      userId,
      type,
      amount,
      transactionDate: new Date(transactionDate),
      accountId: account.id,
      categoryId: category?.id,
      toAccountId: destination?.id,
      description,
    });
  },
});

function resolveName(items: readonly { id: string; name: string }[], name: string, field: string) {
  const normalizedName = name.toLowerCase();
  const matches = items.filter((item) => item.name.trim().toLowerCase() === normalizedName);
  if (matches.length > 1) {
    return needsClarification(`Hay más de una coincidencia para ${field}: «${name}». Indica cuál usar.`);
  }
  const [match] = matches;
  if (!match) {
    return needsClarification(`No se encontró una coincidencia para ${field}: «${name}». Verifica el nombre.`);
  }
  return { success: true, id: match.id } as const;
}

function needsClarification(message: string) {
  return { success: false, needsClarification: true, message } as const;
}
