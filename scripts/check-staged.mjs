import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();

function run(command, args, cwd, output = "pipe") {
  const result = spawnSync(command, args, {
    cwd,
    stdio: ["ignore", output, "inherit"],
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${path.basename(command)} failed (${result.signal ?? result.status})`,
    );
  }
  return result.stdout;
}

function checkStagedFiles() {
  const files = run(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    root,
  )
    .toString("utf8")
    .split("\0")
    .filter((file) => /\.tsx?$/i.test(file));
  if (files.length === 0) return;

  const snapshot = mkdtempSync(path.join(tmpdir(), "overworld-staged-"));
  const modules = path.join(snapshot, "node_modules");
  try {
    for (const config of [".oxfmtrc.json", ".oxlintrc.json", ".gitignore"]) {
      copyFileSync(path.join(root, config), path.join(snapshot, config));
    }
    for (const config of [
      ".oxlintrc.jsdoc.json",
      ".oxlintrc.a11y.json",
      ".oxlintrc.i18n.json",
      "tools/jsdoc-scope-plugin.mjs",
      "tools/i18n-plugin.mjs",
    ]) {
      if (!existsSync(path.join(root, config))) continue;
      mkdirSync(path.dirname(path.join(snapshot, config)), { recursive: true });
      copyFileSync(path.join(root, config), path.join(snapshot, config));
    }
    // Oxlint resolves JS plugin specifiers from the config's directory.
    symlinkSync(path.join(root, "node_modules"), modules, "junction");
    for (const file of files) {
      const target = path.join(snapshot, file);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, run("git", ["cat-file", "blob", `:${file}`], root));
    }
    // Files named on the command line bypass the formatter's ignore list, such as files copied
    // unchanged from corpo, so leave those out here.
    // .oxfmtrc.json allows comments, which JSON.parse doesn't; they sit on their own lines.
    const config = readFileSync(
      path.join(root, ".oxfmtrc.json"),
      "utf8",
    ).replace(/^\s*\/\/.*$/gm, "");
    const { ignorePatterns = [] } = JSON.parse(config);
    const formatted = files.filter(
      (file) =>
        !ignorePatterns.some((pattern) =>
          path.posix.matchesGlob(file, pattern),
        ),
    );
    for (const [tool, options, targets] of [
      ["oxfmt", ["--check"], formatted],
      ["oxlint", [], files],
    ]) {
      const directory = path.join(root, "node_modules", tool);
      const pkg = JSON.parse(
        readFileSync(path.join(directory, "package.json"), "utf8"),
      );
      const executable = path.join(directory, pkg.bin[tool]);
      // Keep command lines below Windows' argument-length limit.
      for (let offset = 0; offset < targets.length; offset += 100) {
        run(
          process.execPath,
          [
            executable,
            ...options,
            "--",
            ...targets.slice(offset, offset + 100),
          ],
          snapshot,
          "inherit",
        );
      }
    }
  } finally {
    // Remove the link itself first so cleanup never descends into the real node_modules.
    rmSync(modules, { force: true });
    rmSync(snapshot, { recursive: true, force: true });
  }
}

try {
  checkStagedFiles();
} catch (error) {
  console.error("Staged-file checks failed:", error.message);
  process.exitCode = 1;
}
