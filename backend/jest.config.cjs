/** @type {import("jest").Config} */

module.exports = {
  preset: "ts-jest/presets/default-esm",

  testEnvironment: "node",

  roots: ["<rootDir>/test"],

  extensionsToTreatAsEsm: [".ts"],

  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: "<rootDir>/tsconfig.json",
      },
    ],
  },

  moduleNameMapper: {
    // Imports relativos com .js:
    // ../arquivo.js -> ../arquivo
    "^(\\.{1,2}/.*)\\.js$": "$1",

    // Aliases do projeto
    "^@/(.*)\\.js$": "<rootDir>/src/$1",
    "^@config/(.*)\\.js$": "<rootDir>/src/config/$1",
    "^@constants/(.*)\\.js$": "<rootDir>/src/constants/$1",
    "^@controllers/(.*)\\.js$": "<rootDir>/src/controllers/$1",
    "^@errors/(.*)\\.js$": "<rootDir>/src/errors/$1",
    "^@middlewares/(.*)\\.js$": "<rootDir>/src/middlewares/$1",
    "^@repositories/(.*)\\.js$": "<rootDir>/src/repositories/$1",
    "^@routes/(.*)\\.js$": "<rootDir>/src/routes/$1",
    "^@services/(.*)\\.js$": "<rootDir>/src/services/$1",
    "^@types/(.*)\\.js$": "<rootDir>/src/types/$1",
    "^@utils/(.*)\\.js$": "<rootDir>/src/utils/$1",
    "^@validations/(.*)\\.js$": "<rootDir>/src/validations/$1",
    "^@schemas/(.*)\\.js$": "<rootDir>/src/schemas/$1",
    "^@docs/(.*)\\.js$": "<rootDir>/docs/$1",
  },

  setupFiles: ["<rootDir>/test/setup.cjs"],

  globalSetup: "<rootDir>/test/globalSetup.cjs",

  testRegex: ".*\\.e2e-spec\\.ts$",

};
