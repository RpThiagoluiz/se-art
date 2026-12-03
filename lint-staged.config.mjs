/**
 * Runs on staged files only, so commits stay fast.
 * Type checking and tests need the whole project; they run in `npm run validate` and CI.
 * @type {import("lint-staged").Configuration}
 */
const config = {
  "*.{js,mjs,cjs,ts,tsx}": [
    "eslint --fix --max-warnings=0",
    "prettier --write",
  ],
  "*.{json,md,css,yml,yaml}": "prettier --write",
};

export default config;
