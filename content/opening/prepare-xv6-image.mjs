// Copyright © 2026 Christopher Snow
import { readFile, writeFile } from "node:fs/promises";
import { replaceGuestFile } from "./filesystem.mjs";

const [guest, executable, output] = process.argv.slice(2);
if (!guest || !executable || !output || process.argv.length !== 5)
  throw new Error("Usage: node prepare-xv6-image.mjs fs.img sum.elf sum-fs.img");
const image = replaceGuestFile(await readFile(guest), "workbench", await readFile(executable));
// A fresh output path is required; the original guest image stays intact.
await writeFile(output, image, { flag: "wx" });
