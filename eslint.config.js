// Finds real mistakes only. There are no style rules, because the game's code is written tightly on purpose.
// Undefined and doubly declared names are caught by tests/types.js, which sees all the game's files as one program, the way the page does.
const rules=['constructor-super','for-direction','getter-return','no-async-promise-executor','no-class-assign','no-compare-neg-zero','no-const-assign','no-constant-binary-expression',
 'no-dupe-args','no-dupe-class-members','no-dupe-else-if','no-dupe-keys','no-duplicate-case','no-empty-pattern','no-ex-assign','no-func-assign','no-import-assign','no-invalid-regexp',
 'no-irregular-whitespace','no-loss-of-precision','no-new-native-nonconstructor','no-obj-calls','no-self-assign','no-setter-return','no-sparse-arrays','no-this-before-super',
 'no-unreachable','no-unsafe-finally','no-unsafe-negation','no-unsafe-optional-chaining','use-isnan','valid-typeof'];
module.exports=[
 {files:['**/*.js'],languageOptions:{ecmaVersion:2023,sourceType:'commonjs'},rules:Object.fromEntries(rules.map(r=>[r,'error']))},
 {files:['js/*.js'],languageOptions:{sourceType:'script'}},
 {ignores:['js/art.js','js/intro-data.js','node_modules/']}];
