import { expect, test } from "vitest";
import {
  checkCatalogs,
  readSourceFiles,
} from "../../../../../tools/i18n/catalog-check";
import { resources } from "./config";

// Fails on a key the code uses that English lacks, and on any shipped language
// whose keys, plural forms or {{variables}} don't match English. The app and
// the libraries it shows read the same catalogs, so their code is checked too.
test("every key the code uses is in English, and every language matches it", async () => {
  const roots = [
    "packages/applications/go-by-transit/src",
    "packages/presentation/ui/src",
    "packages/geography/maps/src",
  ];
  const files = (
    await Promise.all(roots.map((root) => readSourceFiles(root)))
  ).flat();
  expect(
    checkCatalogs({
      resources,
      files,
      ignoreLanguages: ["en-XA", "en-Arab"],
    }),
  ).toEqual([]);
});
