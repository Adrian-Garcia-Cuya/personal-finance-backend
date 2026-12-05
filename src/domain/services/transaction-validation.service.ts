import type { AccountEntity } from "../entities/account/account.entity";
import type { CategoryEntity } from "../entities/category/category.entity";
import type { TransactionEntity } from "../entities/transaction/transaction.entity";

export class TransactionValidationService {
  validate(
    transaction: TransactionEntity,
    accounts: readonly AccountEntity[],
    categories: readonly CategoryEntity[],
  ): void {
    const { userId, accountId, toAccountId, categoryId, type } = transaction;

    this.assertValidAccount(
      accounts.find((account) => account.id === accountId),
      userId,
      "Source",
    );
    if (toAccountId) {
      this.assertValidAccount(
        accounts.find((account) => account.id === toAccountId),
        userId,
        "Destination",
      );
    }

    if (!categoryId) return;

    const category = categories.find((category) => category.id === categoryId);
    if (
      !category?.status ||
      (category.userId != null && category.userId !== userId)
    ) {
      throw new Error("Category is not available");
    }
    if (category.type !== type) {
      throw new Error("Category must match the transaction type");
    }
  }

  private assertValidAccount(
    account: AccountEntity | undefined,
    userId: string,
    role: "Source" | "Destination",
  ): void {
    if (!account?.status || account.userId !== userId) {
      throw new Error(`${role} account is not available`);
    }
  }
}
