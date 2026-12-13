/**
 * Reproduce Artico's original body-action SVGs without shipping React.
 * Usage: node scripts/build_artico_body_motion.mjs
 * The checked-in source files must match the recorded upstream Git blobs.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destination = path.join(root, 'assets/artico-body-motion');
const sourceCommit = '0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36';
const sourceFiles = {
    'VocabularyBodyMotion.jsx': '6922a1908654290182e2f0a35de710e7e35d1791',
    'vocabulary-body-motion.css': 'c2269736fdc2a5aaa002d7fe0a17193f9c1c6164'
};

function readVerifiedSource(name) {
    const bytes = fs.readFileSync(path.join(destination, 'source', name));
    const hash = crypto.createHash('sha1')
        .update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (hash !== sourceFiles[name]) throw new Error(`Upstream source changed: ${name}`);
    return bytes.toString('utf8');
}

const jsx = readVerifiedSource('VocabularyBodyMotion.jsx');
readVerifiedSource('vocabulary-body-motion.css');
const Fragment = Symbol('fragment');
const h = (type, props, ...children) => ({ type, props: props || {}, children });
const unusedHook = () => { throw new Error('The SVG-only build must not call React hooks.'); };
const module = { exports: {} };
const sandbox = {
    module,
    exports: module.exports,
    h,
    Fragment,
    require(name) {
        if (name === 'react') return { useEffect: unusedHook, useRef: unusedHook, useState: unusedHook };
        if (name === './vocabulary-body-motion.css') return {};
        throw new Error(`Unexpected upstream import: ${name}`);
    }
};
const compiled = ts.transpileModule(jsx + '\nexport { Stage as RenderStage };\n', {
    fileName: 'VocabularyBodyMotion.jsx',
    compilerOptions: {
        jsx: ts.JsxEmit.React,
        jsxFactory: 'h',
        jsxFragmentFactory: 'Fragment',
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020
    },
    reportDiagnostics: true
});
const errors = (compiled.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
    getCanonicalFileName: file => file,
    getCurrentDirectory: () => root,
    getNewLine: () => '\n'
}));
vm.runInNewContext(compiled.outputText, sandbox, { timeout: 1000 });
const { RenderStage, bodyMotionTerms } = module.exports;

const permittedElements = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'text']);
const caseSensitiveAttributes = new Set(['viewBox', 'preserveAspectRatio']);
const escapeXml = value => String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function serialize(node) {
    if (node == null || node === false || node === true) return '';
    if (Array.isArray(node)) return node.map(serialize).join('');
    if (typeof node === 'string' || typeof node === 'number') return escapeXml(node);
    if (typeof node.type === 'function') {
        return serialize(node.type({ ...node.props, children: node.children }));
    }
    if (node.type === Fragment) return serialize(node.children);
    if (!permittedElements.has(node.type)) throw new Error(`Unexpected SVG element: ${node.type}`);
    const attributes = Object.entries(node.props).flatMap(([key, value]) => {
        if (key === 'children' || key === 'key' || key === 'ref' || /^on[A-Z]/.test(key)) return [];
        if (value == null || value === false) return [];
        if (typeof value === 'object' || typeof value === 'function') {
            throw new Error(`Unsupported SVG attribute: ${key}`);
        }
        const name = key === 'className' ? 'class' : caseSensitiveAttributes.has(key) ? key
            : key.replace(/[A-Z]/g, character => '-' + character.toLowerCase());
        if (/href$/i.test(name)) throw new Error('External SVG references are not permitted.');
        return [` ${name}="${escapeXml(value)}"`];
    }).join('');
    const namespace = node.type === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : '';
    return `<${node.type}${namespace}${attributes}>${serialize(node.children)}</${node.type}>`;
}

const vocabularyContext = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/vocabulary-data.js'), 'utf8')
    + ';this.data = VOCABULARY_DATA;', vocabularyContext, { timeout: 1000 });
const lesson = vocabularyContext.data.lessons.find(item => item.number === 14);
if (!lesson || lesson.entries.length !== 64) throw new Error('Review the lesson 14 adapter after curriculum changes.');

const known = new Set(bodyMotionTerms);
const aliases = { sweat: 'sweat / perspire (formal verb)', perspire: 'sweat / perspire (formal verb)' };
const entries = {};
for (const entry of lesson.entries) {
    const english = entry.englishHeadword.toLowerCase().trim();
    const term = aliases[english] || english;
    if (known.has(term)) entries[entry.id] = { english: entry.englishHeadword, term };
}
if (bodyMotionTerms.length !== 22 || Object.keys(entries).length !== 23) {
    throw new Error('Expected 22 original scenes mapped to 23 existing Nepali entries.');
}
if (new Set(Object.values(entries).map(entry => entry.term)).size !== 22) {
    throw new Error('At least one original action has no verified Nepali entry.');
}

const scenes = {};
const files = {};
for (const term of bodyMotionTerms) {
    const svg = serialize(RenderStage({ term, playing: false, onDone() {} }));
    const filename = term.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.svg';
    fs.writeFileSync(path.join(destination, filename), svg + '\n');
    scenes[term] = svg;
    files[term] = filename;
}
const bundle = {
    version: 1,
    source: {
        repository: 'https://github.com/thisizkavi-lab/artico-web',
        commit: sourceCommit,
        directory: 'src/web',
        gitBlobs: sourceFiles
    },
    entries,
    files,
    scenes
};
fs.writeFileSync(path.join(destination, 'body-motion.json'), JSON.stringify(bundle, null, 2) + '\n');
console.log(`Built ${bodyMotionTerms.length} original Artico SVG scenes for ${Object.keys(entries).length} existing Nepali entries.`);
