import { TransactionType } from "./types";
import type { TagId } from "./valueObjects/tagId.value-object";

interface TransactionProps {
  id: string;
  userId: string;
  accountId: string;
  amount: number;
  type: TransactionType;
  transactionDate: Date;
  tagIds?: TagId[];
  categoryId?: string | null;
  toAccountId?: string | null;
  description?: string | null;
}

export class TransactionEntity {
  private constructor(
    readonly id: string,
    readonly userId: string,
    readonly accountId: string,
    readonly amount: number,
    readonly type: TransactionType,
    readonly transactionDate: Date,
    private readonly tagIds: TagId[],
    readonly categoryId?: string | null,
    readonly toAccountId?: string | null,
    readonly description?: string | null,
  ) {}

  static create(props: TransactionProps) {
    assertValidAmount(props.amount);
    assertValidTransactionDate(props.transactionDate);
    assertValidTransactionTypeFields(props);

    return new TransactionEntity(
      props.id,
      props.userId,
      props.accountId,
      props.amount,
      props.type,
      props.transactionDate,
      props.tagIds ?? [],
      props.categoryId ?? null,
      props.toAccountId ?? null,
      props.description ?? null,
    );
  }

  getTagIds(): TagId[] {
    return [...this.tagIds];
  }
}

function assertValidAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Amount must be greater than zero and finite");
  }
}

function assertValidTransactionDate(date: Date): void {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new Error("Transaction date is invalid");
  }
}

function assertValidTransactionTypeFields({
  type,
  accountId,
  categoryId,
  toAccountId,
}: TransactionProps): void {
  if (type === TransactionType.TRANSFER) {
    if (!toAccountId) {
      throw new Error("Destination account is required for transfers");
    }
    if (toAccountId === accountId) {
      throw new Error("Destination account must differ from source account");
    }
    if (categoryId != null) {
      throw new Error("Category is not allowed for transfers");
    }
    return;
  }

  if (!categoryId) {
    throw new Error("Category is required for income and expenses");
  }
  if (toAccountId != null) {
    throw new Error("Destination account is only allowed for transfers");
  }
}
