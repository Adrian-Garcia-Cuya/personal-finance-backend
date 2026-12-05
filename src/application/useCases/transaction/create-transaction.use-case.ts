import { TransactionEntity } from "@/domain/entities";
import { TagId } from "@/domain/entities/transaction/valueObjects/tagId.value-object";
import type { CreateTransactionDTO } from "@/application/dtos/transaction/create-transaction.dto";
import type { IdGenerator } from "@/application/ports/idGenerator";
import type { TransactionRepository } from "@/domain/repositories/transaction.repository";

import type { TransactionValidationService } from "@/domain/services/transaction-validation.service";
import type {
  AccountRepository,
  CategoryRepository,
  TagRepository,
} from "@/domain/repositories";

export class CreateTransactionUseCase {
  constructor(
    private readonly idGenerator: IdGenerator,
    private readonly transactionRepository: TransactionRepository,
    private readonly tagRepository: TagRepository,
    private readonly accountRepository: AccountRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly transactionValidationService: TransactionValidationService,
  ) {}

  async execute(data: CreateTransactionDTO) {
    const rawTagIds = data.tagIds ?? [];
    const transaction = TransactionEntity.create({
      ...data,
      id: this.idGenerator.generate(),
      tagIds: rawTagIds.map(TagId.create),
    });

    const [accounts, categories] = await Promise.all([
      this.accountRepository.findAll(transaction.userId),
      transaction.categoryId
        ? this.categoryRepository.findAll(transaction.userId)
        : [],
    ]);
    this.transactionValidationService.validate(
      transaction,
      accounts,
      categories,
    );

    if (rawTagIds.length) {
      const found = await this.tagRepository.findByIds(
        rawTagIds,
        transaction.userId,
      );
      if (found.length !== new Set(rawTagIds).size) {
        throw new Error("Se encontraron tags no existentes");
      }
    }

    const created = await this.transactionRepository.create(transaction);
    return {
      success: true,
      message: "Transaction created successfully",
      transactionId: created.id,
    };
  }
}
