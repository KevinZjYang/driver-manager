import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const excelPath = path.join(__dirname, '..', '结构常用表1.xlsx');
const workbook = XLSX.readFile(excelPath);

// 解析估算板厚度
const slabData = [
  ["支撑情况", "", "连续", "简支"],
  ["单向板", "", "1/40", "1/35"],
  ["双向板", "", "1/45 1/35 1/38", "1/40"],
  ["悬臂板", "", "1/12", ""],
  ["梯板", "", "1/30", ""],
  ["无梁楼盖", "有柱帽", "1/35", ""],
  ["", "无柱帽", "1/30", ""]
];

// 解析估算梁高度
const beamData = [
  ["支撑情况", "", "连续", "简支", "悬臂"],
  ["整体肋型梁", "主梁", "1/15", "1/12", "1/6"],
  ["", "次梁", "1/25", "1/20", "1/8"],
  ["独立梁", "", "1/15", "1/12", "1/6"]
];

console.log('=== 估算板厚度 ===');
console.log('headers:', JSON.stringify(slabData[0]));
console.log('data:');
slabData.slice(1).forEach((row, i) => {
  console.log(`  { type: '${row[0]}', continuous: '${row[1]}', simply: '${row[2]}', cantilever: '${row[3] || ''}' },`);
});

console.log('\n=== 估算梁高度 ===');
console.log('headers:', JSON.stringify(beamData[0]));
console.log('data:');
beamData.slice(1).forEach((row, i) => {
  console.log(`  { type: '${row[0]}', main: '${row[1]}', first: '${row[2]}', second: '${row[3]}', third: '${row[4]}' },`);
});
