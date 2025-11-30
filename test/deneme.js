import * as lunort from "../build/index.js";

const source = `
local sup = "Hello, world!";
print(sup);
`
const parser = new lunort.Parser(source);

const ast = parser.parse();

console.log(ast);