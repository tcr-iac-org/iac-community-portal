/**
 * Style-guide enforcement. Raw colours, fonts and font sizes are only allowed
 * in src/styles/tokens.css; everywhere else must use the design tokens.
 * @type {import("stylelint").Config}
 */
const config = {
  extends: ["stylelint-config-standard", "stylelint-config-css-modules"],
  plugins: ["stylelint-declaration-strict-value"],
  rules: {
    "import-notation": "string",
    // Ordering heuristic that misfires on small, scoped CSS Modules.
    "no-descending-specificity": null,
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": [
      "rgb",
      "rgba",
      "hsl",
      "hsla",
      "hwb",
      "lab",
      "lch",
      "oklab",
      "oklch",
    ],
    "scale-unlimited/declaration-strict-value": [
      ["/color$/", "fill", "stroke", "font-family", "font-size"],
      {
        ignoreValues: ["inherit", "initial", "unset", "currentcolor", "transparent", "none"],
        message: 'Use a design token from src/styles/tokens.css (var(--…)) for "${property}".',
      },
    ],
    // CSS Modules class names are used as camelCase JS identifiers.
    "selector-class-pattern": [
      // camelCase, plus Leaflet's own classes targeted through :global().
      "^([a-z][a-zA-Z0-9]*|leaflet-[a-z-]+)$",
      { message: "Use camelCase class names in CSS Modules (e.g. .cardTitle)." },
    ],
  },
  overrides: [
    {
      files: ["src/styles/tokens.css"],
      rules: {
        "color-no-hex": null,
        "color-named": null,
        "function-disallowed-list": null,
        "scale-unlimited/declaration-strict-value": null,
      },
    },
  ],
};

export default config;
