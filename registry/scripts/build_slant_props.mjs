// Writes the Slant docs' props tables from the components' own TypeScript, so
// a table cannot drift from the code: for every export in
// shared/slant-components.mjs, the props it declares itself (inherited HTML
// attributes and React's `ref`/`key` are left out), each with its type as
// written, whether it is required, its default (an `@default` tag, or the
// default in the component's destructured parameters), and its description
// (the JSDoc comment, or the `//` comment lines just above the prop).
//
//   npm run build:props     writes src/lab/docs/props.generated.json
//   npm run check:props     fails when the file is out of date (CI)
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { slantComponents } from '../shared/slant-components.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const packageDir = resolve(root, 'react');
const sourceDir = resolve(packageDir, 'src') + sep;
const outFile = resolve(root, 'docs/props.generated.json');
const write = process.argv.includes('--write');

const configPath = resolve(packageDir, 'tsconfig.json');
const config = ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, dirname(configPath));
const program = ts.createProgram({ rootNames: [resolve(sourceDir, 'index.ts')], options: config.options });
const checker = program.getTypeChecker();
const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(resolve(sourceDir, 'index.ts')));
const exported = new Map(checker.getExportsOfModule(moduleSymbol).map(symbol => [symbol.name, symbol]));

const squash = text => text.replace(/\s+/g, ' ').trim();
// The package's declarations of a prop. A prop a component redeclares
// (ToggleButton's variant over Button's) has two, and TypeScript merges their
// comments and tags; the one in the component's own file wins instead.
const ownDeclarations = symbol => (symbol.getDeclarations() ?? []).filter(declaration => declaration.getSourceFile().fileName.startsWith(sourceDir));
const ownDeclaration = (symbol, file) => {
  const own = ownDeclarations(symbol);
  return own.find(declaration => declaration.getSourceFile() === file) ?? own[0];
};
const redeclared = symbol => ownDeclarations(symbol).length > 1;
const jsDocText = declaration => squash(ts.getJSDocCommentsAndTags(declaration).filter(ts.isJSDoc).map(doc => ts.getTextOfJSDocComment(doc.comment) ?? '').join(' '));
const jsDocDefault = declaration => {
  const tag = ts.getJSDocTags(declaration).find(item => item.tagName.text === 'default');
  return tag ? squash(ts.getTextOfJSDocComment(tag.comment) ?? '') : undefined;
};

// The JSDoc comment (a redeclared prop's own), else the run of `//` lines
// directly above the declaration.
function description(symbol, declaration) {
  const doc = (redeclared(symbol) && jsDocText(declaration)) || ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim();
  if (doc) return squash(doc);
  const text = declaration.getSourceFile().getFullText();
  const ranges = ts.getLeadingCommentRanges(text, declaration.getFullStart()) ?? [];
  return squash(ranges.filter(range => range.kind === ts.SyntaxKind.SingleLineCommentTrivia)
    .map(range => text.slice(range.pos + 2, range.end)).join(' '));
}

// Defaults written in the component's destructured props: ({ size = 'md' }).
function destructuredDefaults(declaration) {
  let fn = declaration;
  if (ts.isVariableDeclaration(declaration) && declaration.initializer) {
    fn = declaration.initializer;
    while (ts.isCallExpression(fn) || ts.isAsExpression(fn) || ts.isParenthesizedExpression(fn)) fn = ts.isCallExpression(fn) ? fn.arguments[0] : fn.expression;
  }
  const defaults = new Map();
  const pattern = fn && (ts.isFunctionLike(fn)) ? fn.parameters?.[0]?.name : undefined;
  if (!pattern || !ts.isObjectBindingPattern(pattern)) return defaults;
  for (const element of pattern.elements) {
    if (!element.initializer || element.dotDotDotToken) continue;
    defaults.set((element.propertyName ?? element.name).getText(), squash(element.initializer.getText()));
  }
  return defaults;
}

function propsOf(exportName) {
  let symbol = exported.get(exportName);
  if (!symbol) throw new Error(`${exportName} is in shared/slant-components.mjs but @tutn/slant does not export it`);
  if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
  // Hooks are documented in prose; only components get a table.
  if (/^use[A-Z]/.test(exportName)) return undefined;
  const signature = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()[0];
  const parameter = signature?.getParameters()[0];
  if (!parameter) return [];
  const propsType = checker.getTypeOfSymbolAtLocation(parameter, declaration);
  const defaults = destructuredDefaults(declaration);
  return checker.getPropertiesOfType(propsType)
    .map(prop => ({ prop, declaration: ownDeclaration(prop, declaration.getSourceFile()) }))
    .filter(({ declaration: own }) => own)
    .sort((a, b) => a.declaration.getSourceFile().fileName.localeCompare(b.declaration.getSourceFile().fileName) || a.declaration.pos - b.declaration.pos)
    .map(({ prop, declaration: own }) => {
      const typeNode = ts.isPropertySignature(own) ? own.type : undefined;
      const tag = prop.getJsDocTags(checker).find(item => item.name === 'default');
      const fallback = (redeclared(prop) ? jsDocDefault(own) : undefined) ?? (tag ? squash(ts.displayPartsToString(tag.text)) : defaults.get(prop.name));
      return {
        name: prop.name,
        type: squash(typeNode ? typeNode.getText() : checker.typeToString(checker.getTypeOfSymbolAtLocation(prop, own))),
        ...(prop.flags & ts.SymbolFlags.Optional ? {} : { required: true }),
        ...(fallback ? { default: fallback } : {}),
        description: description(prop, own),
      };
    });
}

const tables = {};
for (const component of slantComponents) {
  for (const name of component.exports) {
    const props = propsOf(name);
    if (props) tables[name] = props;
  }
}
const output = `${JSON.stringify(tables, null, 2)}\n`;

if (write) {
  await writeFile(outFile, output);
  console.log(`Wrote props for ${Object.keys(tables).length} components to src/lab/docs/props.generated.json.`);
} else {
  const current = await readFile(outFile, 'utf8').catch(() => '');
  if (current !== output) {
    console.error('✖ src/lab/docs/props.generated.json is out of date; run npm run build:props.');
    process.exit(1);
  }
  console.log(`Props tables match the source for ${Object.keys(tables).length} components.`);
}
