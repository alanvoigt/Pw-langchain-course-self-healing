import { test as base } from "@playwright/test";
import {
  onTestFailure,
  getTestDisplayName,
} from "../src/selfHealing/onFailure";

const outputDir = process.env.SELF_HEALING_REPORT_DIR || process.cwd();

export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await use(page);
    if (testInfo.status !== "passed" && testInfo.error) {
      await onTestFailure(
        page,
        getTestDisplayName(testInfo.titlePath),
        testInfo.error,
        outputDir
      );
    }
  },
});

export { expect } from "@playwright/test";
