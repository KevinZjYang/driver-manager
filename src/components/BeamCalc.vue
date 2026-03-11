<template>
  <div class="calc-container" id="beam-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于单筋/双筋矩形梁配筋率验证，依据《混凝土结构设计标准》GB/T 50010-2024 第8.5.1条"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>梁配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="120px" ref="formRef">
        <!-- 基本参数 -->
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="截面宽度 b">
              <el-input-number v-model="form.b" :min="100" :max="2000" :step="50" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="截面高度 h">
              <el-input-number v-model="form.h" :min="100" :max="2000" :step="50" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="保护层厚度">
              <el-input-number v-model="form.cover" :min="15" :max="50" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="箍筋直径">
              <el-input-number v-model="form.stirrupDiameter" :min="6" :max="14" :step="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="混凝土等级">
              <el-select v-model="form.concrete" style="width: 100%">
                <el-option v-for="(val, key) in concreteGrades" :key="key" :label="key" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋级别">
              <el-select v-model="form.rebar" style="width: 100%">
                <el-option v-for="(val, key) in rebarGrades" :key="key" :label="key" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 下部钢筋（受拉钢筋） -->
        <el-divider content-position="left">下部钢筋（受拉钢筋）</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="排数">
              <el-select v-model="form.bottomRowCount" @change="handleBottomRowChange" style="width: 100%">
                <el-option v-for="n in 3" :key="n" :label="n + ' 排'" :value="n" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <div v-for="i in form.bottomRowCount" :key="'bottom' + i" :gutter="20" class="rebar-row">
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item :label="'第' + i + '排根数'">
                <el-input-number
                  v-model="form.bottomRows[i-1].count"
                  :min="1"
                  :max="getMaxRebars(form.bottomRows[i-1].diameter)"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="'第' + i + '排直径'">
                <el-select v-model="form.bottomRows[i-1].diameter" style="width: 100%">
                <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
              </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <div class="rebar-info">
                <div>最大{{ getMaxRebars(form.bottomRows[i-1].diameter) }}根</div>
                <div>A={{ getRebarArea(form.bottomRows[i-1]) }}mm²</div>
              </div>
            </el-col>
          </el-row>
        </div>

        <!-- 上部钢筋（受压钢筋） -->
        <el-divider content-position="left">上部钢筋（受压钢筋）</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="排数">
              <el-select v-model="form.topRowCount" @change="handleTopRowChange" style="width: 100%">
                <el-option v-for="n in 3" :key="n-1" :label="(n-1) + ' 排'" :value="n-1" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <div v-for="i in form.topRowCount" :key="'top' + i" class="rebar-row">
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item :label="'第' + i + '排根数'">
                <el-input-number
                  v-model="form.topRows[i-1].count"
                  :min="1"
                  :max="getMaxRebars(form.topRows[i-1].diameter)"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item :label="'第' + i + '排直径'">
                <el-select v-model="form.topRows[i-1].diameter" style="width: 100%">
                <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
              </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <div class="rebar-info">
                <div>最大{{ getMaxRebars(form.topRows[i-1].diameter) }}根</div>
                <div>A={{ getRebarArea(form.topRows[i-1]) }}mm²</div>
              </div>
            </el-col>
          </el-row>
        </div>

        <el-form-item style="margin-top: 20px;">
          <el-button type="primary" @click="calculate">计算配筋率</el-button>
          <el-button @click="reset">重置</el-button>
          <el-button type="info" @click="showCalcDetails" v-if="result">查看计算书</el-button>
          <el-button type="success" @click="exportWord" v-if="result">导出Word</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="result-card" v-if="result">
      <template #header>
        <div class="card-header">
          <span>计算结果</span>
        </div>
      </template>

      <div class="result-content">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="有效高度 h0">{{ result.h0 }} mm</el-descriptions-item>
          <el-descriptions-item label="受拉钢筋面积">{{ result.AsBottom }} mm²</el-descriptions-item>
          <el-descriptions-item label="受压钢筋面积">{{ result.AsTop }} mm²</el-descriptions-item>
          <el-descriptions-item label="总钢筋面积 As">{{ result.As.toFixed(2) }} mm²</el-descriptions-item>
          <el-descriptions-item label="受拉钢筋配筋率">{{ result.rhoBottom }} %</el-descriptions-item>
          <el-descriptions-item label="受压钢筋配筋率">{{ result.rhoTop }} %</el-descriptions-item>
          <el-descriptions-item label="总配筋率 ρ" class-name="highlight">{{ result.rho }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMin }} %</el-descriptions-item>
        </el-descriptions>

        <div class="result-status" :class="result.isValid ? 'valid' : 'invalid'">
          <el-icon :size="24">
            <CircleCheck v-if="result.isValid" />
            <CircleClose v-else />
          </el-icon>
          <span>{{ result.isValid ? '满足规范要求 (GB/T 50010-2024 第8.5.1条)' : '不满足最小配筋率要求' }}</span>
        </div>
      </div>
    </el-card>

    <!-- 计算书详情对话框 -->
    <el-dialog v-model="dialogVisible" title="梁配筋率计算书" width="700px">
      <div class="calc-details" v-html="calcDetailsHtml"></div>
      <template #footer>
        <el-button type="primary" @click="exportWord">导出Word</el-button>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { CircleCheck, CircleClose } from '@element-plus/icons-vue'
import { calcBeamRebarRatio, concreteGrades, rebarGrades } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const formRef = ref(null)

// 钢筋直径选项（标准直径：6~32）
const rebarDiameters = [6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32]

// 创建空行数据
const createRow = () => ({ count: 2, diameter: 16 })

const form = reactive({
  b: 200,
  h: 500,
  concrete: 'C30',
  rebar: 'HRB400',
  cover: 25,
  stirrupDiameter: 10,
  bottomRowCount: 1,
  topRowCount: 0,
  bottomRows: [createRow()],
  topRows: []
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

// 计算每排最大钢筋根数
const getMaxRebars = (diameter) => {
  const usableWidth = form.b - 2 * form.cover - 2 * form.stirrupDiameter
  if (diameter <= 0 || usableWidth <= 0) return 1
  const spacing = Math.max(diameter, 25)  // 净间距应≥钢筋直径且≥25mm
  return Math.floor(usableWidth / spacing) + 1
}

// 获取单排钢筋面积
const getRebarArea = (row) => {
  if (!row) return 0
  const r = row.diameter / 2
  return Math.PI * r * r * row.count
}

// 下部钢筋排数变化
const handleBottomRowChange = () => {
  while (form.bottomRows.length < form.bottomRowCount) {
    form.bottomRows.push(createRow())
  }
  while (form.bottomRows.length > form.bottomRowCount) {
    form.bottomRows.pop()
  }
}

// 上部钢筋排数变化
const handleTopRowChange = () => {
  while (form.topRows.length < form.topRowCount) {
    form.topRows.push(createRow())
  }
  while (form.topRows.length > form.topRowCount) {
    form.topRows.pop()
  }
}

const calculate = () => {
  result.value = calcBeamRebarRatio({
    b: form.b,
    h: form.h,
    concrete: form.concrete,
    rebar: form.rebar,
    cover: form.cover,
    bottomRows: form.bottomRows,
    topRows: form.topRows
  })
}

const reset = () => {
  form.b = 200
  form.h = 500
  form.concrete = 'C30'
  form.rebar = 'HRB400'
  form.cover = 25
  form.stirrupDiameter = 10
  form.bottomRowCount = 1
  form.topRowCount = 0
  form.bottomRows = [createRow()]
  form.topRows = []
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  const ft = concreteGrades[form.concrete]?.ft || 1.61
  const fy = rebarGrades[form.rebar]?.fy || 360

  // 构建钢筋详情
  let bottomDetails = ''
  form.bottomRows.forEach((row, i) => {
    const area = Math.PI * Math.pow(row.diameter / 2, 2) * row.count
    bottomDetails += `<tr><td style="border: 1px solid #000; padding: 6px;">第${i + 1}排</td><td style="border: 1px solid #000; padding: 6px;">${row.count} 根 × φ${row.diameter}</td><td style="border: 1px solid #000; padding: 6px;">${area.toFixed(2)} mm²</td></tr>`
  })

  let topDetails = ''
  form.topRows.forEach((row, i) => {
    const area = Math.PI * Math.pow(row.diameter / 2, 2) * row.count
    topDetails += `<tr><td style="border: 1px solid #000; padding: 6px;">第${i + 1}排</td><td style="border: 1px solid #000; padding: 6px;">${row.count} 根 × φ${row.diameter}</td><td style="border: 1px solid #000; padding: 6px;">${area.toFixed(2)} mm²</td></tr>`
  })

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">梁配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">截面宽度 b</td><td style="border: 1px solid #000; padding: 6px;">${form.b} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">截面高度 h</td><td style="border: 1px solid #000; padding: 6px;">${form.h} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">混凝土等级</td><td style="border: 1px solid #000; padding: 6px;">${form.concrete} (ft=${ft} N/mm²)</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋级别</td><td style="border: 1px solid #000; padding: 6px;">${form.rebar} (fy=${fy} N/mm²)</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">保护层厚度</td><td style="border: 1px solid #000; padding: 6px;">${form.cover} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">箍筋直径</td><td style="border: 1px solid #000; padding: 6px;">φ${form.stirrupDiameter} mm</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、钢筋配置</h4>
      <p style="margin: 10px 0;"><strong>下部钢筋（受拉）</strong></p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr style="background: #f0f0f0;"><td style="border: 1px solid #000; padding: 6px;">排数</td><td style="border: 1px solid #000; padding: 6px;">配置</td><td style="border: 1px solid #000; padding: 6px;">面积</td></tr>
        ${bottomDetails}
      </table>
      <p style="margin-left: 20px; font-size: 12px;">受拉钢筋总面积：<strong>${result.value.AsBottom} mm²</strong></p>

      ${form.topRowCount > 0 ? `
      <p style="margin: 10px 0;"><strong>上部钢筋（受压）</strong></p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr style="background: #f0f0f0;"><td style="border: 1px solid #000; padding: 6px;">排数</td><td style="border: 1px solid #000; padding: 6px;">配置</td><td style="border: 1px solid #000; padding: 6px;">面积</td></tr>
        ${topDetails}
      </table>
      <p style="margin-left: 20px; font-size: 12px;">受压钢筋总面积：<strong>${result.value.AsTop} mm²</strong></p>
      ` : ''}

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、有效高度计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        h₀ = h - 保护层 - 各排钢筋直径之和<br>
        h₀ = ${form.h} - ${form.cover}
        ${form.bottomRows.map((r, i) => (i === 0 ? `- ${r.diameter}/2` : `- ${r.diameter}`)).join('')} = <strong>${result.value.h0} mm</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、配筋率计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        <strong>受拉钢筋（下部）：</strong><br>
        ρ_bottom = ${result.value.AsBottom} / (${form.b} × ${result.value.h0}) × 100% = <strong>${result.value.rhoBottom}%</strong><br>
        ${form.topRowCount > 0 ? `
        <strong>受压钢筋（上部）：</strong><br>
        ρ_top = ${result.value.AsTop} / (${form.b} × ${result.value.h0}) × 100% = <strong>${result.value.rhoTop}%</strong><br>` : ''}
        <strong>总配筋率：</strong><br>
        ρ = ${result.value.As.toFixed(2)} / (${form.b} × ${result.value.h0}) × 100% = <strong style="color: #409eff; font-size: 14px;">${result.value.rho}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">五、规范校验</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        受拉钢筋最小配筋率：ρ<sub>min</sub> = max(0.2%, 0.45ft/fy) = <strong>${result.value.rhoMin}%</strong><br>
        受拉钢筋配筋率 ${result.value.rhoBottom}% ${result.value.isValid ? '≥' : '<'} ${result.value.rhoMin}% → ${result.value.isValid ? '满足' : '不满足'}要求
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">六、结论</h4>
      <p style="margin-left: 20px; font-size: 13px; font-weight: bold; color: ${result.value.isValid ? '#67c23a' : '#f56c6c'};">
        ${result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求'}
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2024 第8.5.1条</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  dialogVisible.value = true
}

const exportWord = async () => {
  if (!result.value) return

  const ft = concreteGrades[form.concrete]?.ft || 1.61
  const fy = rebarGrades[form.rebar]?.fy || 360

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '梁配筋率计算书',
          heading: 'Heading1',
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        }),

        new Paragraph({ text: '一、基本参数', heading: 'Heading2', spacing: { before: 200, after: 100 } }),

        new Table({
          rows: [
            new TableRow({ children: [new TableCell({ children: [new Paragraph('截面宽度 b')] }), new TableCell({ children: [new Paragraph(`${form.b} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('截面高度 h')] }), new TableCell({ children: [new Paragraph(`${form.h} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('混凝土等级')] }), new TableCell({ children: [new Paragraph(`${form.concrete} (ft=${ft} N/mm²)`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('钢筋级别')] }), new TableCell({ children: [new Paragraph(`${form.rebar} (fy=${fy} N/mm²)`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('保护层厚度')] }), new TableCell({ children: [new Paragraph(`${form.cover} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('箍筋直径')] }), new TableCell({ children: [new Paragraph(`φ${form.stirrupDiameter} mm`)] })] })
          ]
        }),

        new Paragraph({ text: '二、钢筋配置', heading: 'Heading2', spacing: { before: 200, after: 100 } }),

        ...form.bottomRows.flatMap((row, i) => [
          new Paragraph({ text: `下部钢筋第${i + 1}排：${row.count}根 × φ${row.diameter}mm`, spacing: { after: 50 } })
        ]),

        ...form.topRows.flatMap((row, i) => [
          new Paragraph({ text: `上部钢筋第${i + 1}排：${row.count}根 × φ${row.diameter}mm`, spacing: { after: 50 } })
        ]),

        new Paragraph({ text: `受拉钢筋总面积：${result.value.AsBottom} mm²`, spacing: { after: 50 } }),
        ...(form.topRowCount > 0 ? [new Paragraph({ text: `受压钢筋总面积：${result.value.AsTop} mm²`, spacing: { after: 50 } })] : []),

        new Paragraph({ text: '三、配筋率计算', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `有效高度 h₀ = ${result.value.h0} mm`, spacing: { after: 50 } }),
        new Paragraph({ text: `总钢筋面积 Aₛ = ${result.value.As.toFixed(2)} mm²`, spacing: { after: 50 } }),
        new Paragraph({ text: `受拉钢筋配筋率：${result.value.rhoBottom}%`, spacing: { after: 50 } }),
        ...(form.topRowCount > 0 ? [new Paragraph({ text: `受压钢筋配筋率：${result.value.rhoTop}%`, spacing: { after: 50 } })] : []),
        new Paragraph({ text: `总配筋率：${result.value.rho}%`, spacing: { after: 50 } }),

        new Paragraph({ text: '四、规范校验', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `受拉钢筋最小配筋率：ρmin = ${result.value.rhoMin}%`, spacing: { after: 50 } }),
        new Paragraph({ text: `受拉钢筋配筋率 ${result.value.rhoBottom}% ${result.value.isValid ? '≥' : '<'} ${result.value.rhoMin}% → ${result.value.isValid ? '满足' : '不满足'}要求`, spacing: { after: 100 } }),

        new Paragraph({ text: '五、结论', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求', spacing: { after: 200 } }),

        new Paragraph({ text: '依据规范：《混凝土结构设计标准》GB/T 50010-2024 第8.5.1条', spacing: { after: 50 } }),
        new Paragraph({ text: `计算日期：${new Date().toLocaleDateString('zh-CN')}` })
      ]
    }]
  })

  const blob = await Packer.toBlob(doc)
  const arrayBuffer = await blob.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  const filePath = await save({
    defaultPath: '梁配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
}
</script>

<style scoped>
.calc-container {
  max-width: 900px;
}

.form-card {
  margin-bottom: 20px;
}

.card-header {
  font-weight: bold;
  font-size: 16px;
}

.result-card {
  margin-top: 20px;
}

.result-content {
  padding: 10px 0;
}

.result-status {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 20px;
  padding: 15px;
  border-radius: 8px;
  font-weight: bold;
  font-size: 16px;
}

.result-status.valid {
  background: #f0f9eb;
  color: #67c23a;
  border: 1px solid #e1f3d8;
}

.result-status.invalid {
  background: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fde2e2;
}

.rebar-row {
  margin-bottom: 10px;
}

.rebar-area {
  display: flex;
  align-items: center;
  height: 32px;
  color: #909399;
  font-size: 12px;
}

.rebar-info {
  padding-top: 2px;
  color: #E6A23C;
  font-size: 12px;
  line-height: 1.5;
}

:deep(.el-divider__text) {
  font-weight: bold;
  color: #303133;
}

:deep(.highlight) .el-descriptions-item__label {
  font-weight: bold;
  color: #409eff;
}
</style>
