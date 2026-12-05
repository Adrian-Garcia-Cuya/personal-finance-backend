import type { IdGenerator } from "@/application/ports/idGenerator";
import { CreateTransactionUseCase } from "@/application/useCases/transaction/create-transaction.use-case";
import { GetAllTransactionsUseCase } from "@/application/useCases/transaction/get-all-transactions.use-case";
import { GetTransactionSummaryUseCase } from "@/application/useCases/transaction/get-transaction-summary.use-case";
import { GetMonthlyIncomeExpenseUseCase } from "@/application/useCases/transaction/get-monthly-income-expense.use-case";
import { GetExpensesByCategoryUseCase } from "@/application/useCases/transaction/get-expenses-by-category.use-case";
import { TransactionDatasourceImpl } from "@/infrastructure/datasources/transaction.datasource.impl";
import { TransactionRepositoryImpl } from "@/infrastructure/repositories/transaction.repository.impl";
import { PrismaTransactionQuery } from "@/infrastructure/queries/prisma-transaction.query";
import { GetRegistrationFormUseCase } from "@/application/useCases/transaction/get-registration-form.use-case";
import { AccountDatasourceImpl } from "@/infrastructure/datasources/account.datasource.impl";
import { CategoryDatasourceImpl } from "@/infrastructure/datasources/category.datasource.impl";
import { TagDatasourceImpl } from "@/infrastructure/datasources/tag.datasource.impl";
import { TransactionController } from "@/infrastructure/http/modules/transaction/transaction.controller";
import { AccountRepositoryImpl } from "@/infrastructure/repositories/account.repository.impl";
import { CategoryRepositoryImpl } from "@/infrastructure/repositories/category.repository.impl";
import { TagRepositoryImpl } from "@/infrastructure/repositories/tag.repository.impl";
import { TransactionValidationService } from "@/domain/services/transaction-validation.service";
import { createTransactionTool } from "@/infrastructure/tools/create-transaction.tool";
import { InMemoryToolRegistry } from "@/infrastructure/tools/tool-registry";

export const buildTransactionComposition = (deps: {
  uuidGenerator: IdGenerator;
}) => {
  const categoryDatasource = new CategoryDatasourceImpl();
  const accountDatasource = new AccountDatasourceImpl();
  const tagDatasource = new TagDatasourceImpl();
  const categoryRepository = new CategoryRepositoryImpl(categoryDatasource);
  const accountRepository = new AccountRepositoryImpl(accountDatasource);
  const tagRepository = new TagRepositoryImpl(tagDatasource);

  const getRegistrationFormUseCase = new GetRegistrationFormUseCase(
    categoryRepository,
    accountRepository,
    tagRepository,
  );

  const transactionDatasource = new TransactionDatasourceImpl();
  const transactionRepository = new TransactionRepositoryImpl(
    transactionDatasource,
  );
  const transactionQuery = new PrismaTransactionQuery();
  const transactionValidationService = new TransactionValidationService();
  const getAllTransactionsUseCase = new GetAllTransactionsUseCase(
    transactionQuery,
  );
  const getTransactionSummaryUseCase = new GetTransactionSummaryUseCase(
    transactionQuery,
  );
  const getMonthlyIncomeExpenseUseCase = new GetMonthlyIncomeExpenseUseCase(
    transactionQuery,
  );
  const getExpensesByCategoryUseCase = new GetExpensesByCategoryUseCase(
    transactionQuery,
  );
  const createTransactionUseCase = new CreateTransactionUseCase(
    deps.uuidGenerator,
    transactionRepository,
    tagRepository,
    accountRepository,
    categoryRepository,
    transactionValidationService,
  );

  return {
    transactionController: new TransactionController(
      getRegistrationFormUseCase,
      createTransactionUseCase,
      getAllTransactionsUseCase,
      getTransactionSummaryUseCase,
      getMonthlyIncomeExpenseUseCase,
      getExpensesByCategoryUseCase,
    ),
    createTransactionToolRegistry: (userId: string) =>
      new InMemoryToolRegistry([
        createTransactionTool({
          userId,
          getRegistrationFormUseCase,
          createTransactionUseCase,
        }),
      ]),
  };
};
