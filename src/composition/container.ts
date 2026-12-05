import { UuidGenerator } from "../infrastructure/adapters/uuidGenerator";
import { buildAccountComposition } from "./modules/account.composition";
import { buildAuthComposition } from "./modules/auth.composition";
import { buildCategoryComposition } from "./modules/category.composition";
import { buildTagComposition } from "./modules/tag.composition";
import { buildTransactionComposition } from "./modules/transaction.composition";
import { buildAgentComposition } from "./modules/agent.composition";

export const buildContainer = () => {
  const uuidGenerator = new UuidGenerator();
  const { transactionController, createTransactionToolRegistry } =
    buildTransactionComposition({ uuidGenerator });

  return {
    authController: buildAuthComposition({ uuidGenerator }),
    accountController: buildAccountComposition({ uuidGenerator }),
    categoryController: buildCategoryComposition({ uuidGenerator }),
    tagController: buildTagComposition({ uuidGenerator }),
    transactionController,
    agentController: buildAgentComposition({ createTransactionToolRegistry }),
  };
};

export type Container = ReturnType<typeof buildContainer>;
