
const js = require("@eslint/js");
const globals = require("globals");



module.exports = [
    {
        ignores: [
            "node_modules/**",
            "dist/**",
            "coverage/**",
            "prisma/generated/**"
        ]
    },
    js.configs.recommended,
    {
        files: ["**/*.js", "**/*.jsx"],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            parserOptions: {
                ecmaFeatures: {
                    jsx: true
                }
            },
            globals: {
                ...globals.browser,
                ...globals.node
            }
        },
        rules: {
            "no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_"
                }
            ],
            "no-undef": "error",
            "no-unreachable": "error",
            "eqeqeq": ["error", "always"],
            "curly": ["error", "all"]
        }
    },
    {
        files: ["tests/**/*.js"],
        languageOptions: {
            globals: { ...globals.jest }
        }
    }
];
