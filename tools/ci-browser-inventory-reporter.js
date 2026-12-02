// Copyright © 2026 Christopher Snow
// Playwright's native discovery and executed suite expose the same identities.
// Never filter or synthesize tests: include both projects and repeat indices.
import {writeFileSync} from "node:fs";
import {relative} from "node:path";
export default class BrowserInventory {
  onBegin(config, suite) {
    this.tests = suite.allTests().map(test => ({
      project: test.parent.project().name,
      file: relative(process.cwd(), test.location.file).replaceAll("\\", "/"),
      title: test.titlePath(),
      repeat: test.repeatEachIndex,
      test
    }));
  }
  onEnd(result) {
    const output = process.env.CI_BROWSER_INVENTORY;
    if (!output) throw Error("CI_BROWSER_INVENTORY is required");
    const executed = process.env.CI_BROWSER_MODE === "executed";
    const tests = this.tests.map(({test, ...identity}) => ({
      ...identity, ...(executed ? {outcome: test.outcome(), attempts: test.results.length} : {})
    }));
    writeFileSync(output, JSON.stringify({
      sha: process.env.CI_EXACT_SHA,
      shard: Number(process.env.CI_BROWSER_SHARD || 0),
      mode: executed ? "executed" : "listed",
      status: result.status, tests
    }));
  }
}
