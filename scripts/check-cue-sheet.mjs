#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import linematch from '../index.js';
import cueGap from '../test/fixtures/cue-gap.json' with {type: 'json'};

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const htmlPath = join(root, 'index.html');
const reportPath = join(root, 'cue-gap-report.json');

let passes = 0;
let failures = 0;

function check(name, condition, detail = '') {
    if (condition) {
        passes += 1;
        console.log(`  PASS  ${name}`);
    } else {
        failures += 1;
        console.error(`  FAIL  ${name}${detail ? `  -> ${detail}` : ''}`);
    }
}

function sameJson(actual, expected) {
    return JSON.stringify(actual) === JSON.stringify(expected);
}

function flattenCoordinates(lines) {
    const values = [];
    for (const line of lines) {
        for (const point of line) {
            for (const value of point) values.push(String(value));
        }
    }
    return values;
}

console.log('\n== 1. 用仓库 index.js 复算灯位单五档 ==');
const actual = {
    forward01: linematch(cueGap.stageLines, cueGap.referenceLines, 0.1),
    forward014: linematch(cueGap.stageLines, cueGap.referenceLines, 0.14),
    forward015: linematch(cueGap.stageLines, cueGap.referenceLines, 0.15),
    forward0151: linematch(cueGap.stageLines, cueGap.referenceLines, 0.151),
    reverse01: linematch(cueGap.referenceLines, cueGap.stageLines, 0.1),
    reverse015: linematch(cueGap.referenceLines, cueGap.stageLines, 0.15),
    selfMain: linematch([cueGap.stageLines[0]], [cueGap.stageLines[0]], 0.1),
    referenceMainAgainstMain: linematch([cueGap.referenceLines[0]], [cueGap.stageLines[0]], 0.1)
};

check('正向 0.1 等于三截指定顺序', sameJson(actual.forward01, cueGap.forward['0.1']),
    JSON.stringify(actual.forward01));
check('正向 0.14 等于末端尾巴三截', sameJson(actual.forward014, cueGap.forward['0.14']),
    JSON.stringify(actual.forward014));
check('正向 0.15 等于主线两截', sameJson(actual.forward015, cueGap.forward['0.15']),
    JSON.stringify(actual.forward015));
check('正向 0.151 仍是主线两截', sameJson(actual.forward0151, cueGap.forward['0.151']),
    JSON.stringify(actual.forward0151));
check('反向 0.1 只留整条对照支线', sameJson(actual.reverse01, cueGap.reverse['0.1']),
    JSON.stringify(actual.reverse01));
check('反向 0.15 只留对照支线开头短截', sameJson(actual.reverse015, cueGap.reverse['0.15']),
    JSON.stringify(actual.reverse015));
check('主线自比为空', sameJson(actual.selfMain, []), JSON.stringify(actual.selfMain));
check('对照主线对主线为空', sameJson(actual.referenceMainAgainstMain, []),
    JSON.stringify(actual.referenceMainAgainstMain));

console.log('\n== 2. 浮点记账字符串 ==');
const ledgerStrings = {
    headX: String(cueGap.ledger.headXFromStart + cueGap.ledger.headXIncrement),
    tailXGap: String(9.6 - 7.248),
    tailYGap: String(7.8 - 6.568),
    stageTailDx: String(12.2 - 12.125239616613419),
    stageTailDy: String(5.4 - 5.469009584664537),
    reverseHeadDx: String(9.674760383386582 - 9.6),
    reverseHeadDy: String(7.95 - 7.8809904153354635),
    xDifference: String(
        (9.674760383386582 - 9.6) - (12.2 - 12.125239616613419)
    ),
    yAbsoluteDifference: String(
        Math.abs(
            Math.abs(5.4 - 5.469009584664537) -
            Math.abs(7.95 - 7.8809904153354635)
        )
    ),
    referenceStartOffset: String(7.95 - 7.8),
    referenceEndOffset: String(5.55 - 5.4)
};

const expectedLedgerStrings = {
    headX: cueGap.ledger.headXString,
    tailXGap: String(cueGap.ledger.tailXGap),
    tailYGap: String(cueGap.ledger.tailYGap),
    stageTailDx: String(cueGap.ledger.stageTailDx),
    stageTailDy: String(cueGap.ledger.stageTailDy),
    reverseHeadDx: String(cueGap.ledger.reverseHeadDx),
    reverseHeadDy: String(cueGap.ledger.reverseHeadDy),
    xDifference: String(cueGap.ledger.xFloatDifference),
    yAbsoluteDifference: '0',
    referenceStartOffset: String(cueGap.ledger.referenceStartVerticalOffset),
    referenceEndOffset: String(cueGap.ledger.referenceEndVerticalOffset)
};

for (const [key, expected] of Object.entries(expectedLedgerStrings)) {
    check(`账本 ${key} = ${expected}`, ledgerStrings[key] === expected,
        `actual=${ledgerStrings[key]}`);
}

console.log('\n== 3. 检查 index.html 灯位单内容与结构 ==');
const html = readFileSync(htmlPath, 'utf8');

const numericTokens = new Set([
    '0.1', '0.14', '0.15', '0.151',
    ...flattenCoordinates(cueGap.stageLines),
    ...flattenCoordinates(cueGap.referenceLines),
    ...Object.values(cueGap.forward).flatMap(pieces => flattenCoordinates(pieces)),
    ...Object.values(cueGap.reverse).flatMap(pieces => flattenCoordinates(pieces)),
    ...Object.values(cueGap.ledger)
        .filter(value => typeof value === 'number')
        .map(value => String(value))
]);

for (const token of numericTokens) {
    check(`页面含精确数值 ${token}`, html.includes(token));
}

const structuralTokens = [
    '<title>灯位单 · 主线 / 支线阈值缺口',
    'id="cue-sheet"',
    'id="required-note"',
    'data-case="forward" data-threshold="0.1" data-piece="1"',
    'data-case="forward" data-threshold="0.1" data-piece="2"',
    'data-case="forward" data-threshold="0.1" data-piece="3"',
    'data-case="forward" data-threshold="0.14" data-piece="1"',
    'data-case="forward" data-threshold="0.14" data-piece="2"',
    'data-case="forward" data-threshold="0.14" data-piece="3"',
    'data-case="forward" data-threshold="0.15" data-piece="1"',
    'data-case="forward" data-threshold="0.15" data-piece="2"',
    'data-case="reverse" data-threshold="0.1" data-piece="1"',
    'data-case="reverse" data-threshold="0.15" data-piece="1"',
    'data-stage="forward-0.1"',
    'data-stage="forward-0.15"',
    'id="reverse"',
    'id="ledger"',
    'id="sources"',
    '灯位单已写下阈值 <b>0.1、0.14、0.15</b> 三档，以及反过来比的 <b>0.1</b> 和 <b>0.15</b>。',
    '主线开头切在横 <code>3.7199999999999998</code>、竖 <code>4.72</code>；这里不写成 <code>3.72</code>。',
    '<script type="importmap">',
    'import(\'./index.js\')',
    'test/fixtures/cue-gap.json'
];

for (const token of structuralTokens) {
    check(`页面结构含 ${token.length > 72 ? `${token.slice(0, 72)  }…` : token}`, html.includes(token));
}

check('0.1 舞台卡片包含三条留存线',
    (html.match(/data-stage="forward-0\.1"[\s\S]*?<\/article>/)?.[0].match(/<line class="seg /g) || []).length === 3);
check('0.15 舞台卡片包含两条留存线',
    (html.match(/data-stage="forward-0\.15"[\s\S]*?<\/article>/)?.[0].match(/<line class="seg /g) || []).length === 2);
check('页面没有外部 HTTP 资源（SVG 命名空间除外）',
    !/https?:\/\/(?!www\.w3\.org\/2000\/svg)[^\s"']+/.test(html));

const report = {
    title: 'cue-gap-lab 灯位单复算报告',
    generatedBy: 'scripts/check-cue-sheet.mjs',
    node: process.version,
    results: actual,
    ledgerStrings,
    htmlTokenCount: numericTokens.size + structuralTokens.length,
    passes,
    failures
};

writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`\n已写出 ${reportPath}`);

console.log('\n========================================');
console.log(`通过 ${passes} 项，失败 ${failures} 项。`);
if (failures > 0) {
    console.log('结果：CUE-GAP CHECK FAILED');
    process.exitCode = 1;
} else {
    console.log('结果：ALL CUE-GAP CHECKS PASSED');
}
