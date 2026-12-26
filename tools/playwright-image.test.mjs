import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { playwrightImage } from "../scripts/playwright-image.mjs";

const directory = resolve(import.meta.dirname, "..", ".github", "workflows");
const workflows = readdirSync(directory)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => ({
    name,
    text: readFileSync(join(directory, name), "utf8").replaceAll("\r\n", "\n"),
  }));
const ci = workflows.find(({ name }) => name === "ci.yml").text;
const job = (name) => {
  const start = ci.indexOf(`\n  ${name}:\n`);
  assert.ok(start >= 0, `ci.yml has a ${name} job`);
  const next = ci.slice(start + 1).search(/\n  [\w-]+:\n/);
  return next < 0 ? ci.slice(start) : ci.slice(start, start + 1 + next);
};

/** The CI jobs that start Chromium, and the first step of each that does. */
const browserJobs = [
  ["accessibility", "run: npm run test:a11y"],
  ["internationalization", "run: npm run test:pseudo-locale"],
  ["storybook", "run: npm run test:storybook"],
];

test("every Playwright image in the workflows is the lockfile's version", () => {
  const references = workflows.flatMap(({ name, text }) =>
    [...text.matchAll(/mcr\.microsoft\.com\/playwright:\S+/g)].map(
      ([image]) => ({
        name,
        image,
      }),
    ),
  );
  assert.ok(
    references.length > 0,
    "a workflow runs browsers in the Playwright image",
  );
  for (const { name, image } of references) {
    assert.equal(
      image,
      playwrightImage(),
      `${name} uses ${image}; update it with the lockfile`,
    );
  }
});

test("no workflow installs browsers or system libraries", () => {
  const installing = workflows
    .filter(({ text }) =>
      /playwright install|install-deps|apt-get|apt install/.test(text),
    )
    .map(({ name }) => name);
  assert.deepEqual(installing, []);
});

for (const [name, browserStep] of browserJobs) {
  test(`the ${name} job runs Chromium from the Playwright image, with a time limit`, () => {
    const steps = job(name);
    assert.match(steps, /\n {4}timeout-minutes: \d+\n/);
    assert.ok(
      steps.includes(
        `\n    container:\n      image: ${playwrightImage()}\n      options: --user 1001 --ipc=host\n`,
      ),
      "the job's container is the lockfile's Playwright image, run as the runner's user",
    );
    const check = steps.indexOf("run: node scripts/playwright-image.mjs");
    const browser = steps.indexOf(browserStep);
    assert.ok(browser >= 0, `the job runs ${browserStep}`);
    assert.ok(
      check >= 0 && check < browser,
      "the job checks the image before starting a browser",
    );
  });
}
