/** @type {import("prettier").Config} */
const config = {
  // Matches .editorconfig and .gitattributes, so Windows and CI produce the same files.
  endOfLine: "lf",
  // Sorts Tailwind classes in the order Tailwind applies them. Must be the last plugin.
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./src/app/globals.css",
  tailwindFunctions: ["cn", "clsx"],
};

export default config;
