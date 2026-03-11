<template>
  <div class="calc-container" id="slab-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于板类受弯构件配筋率验证，依据《混凝土结构设计标准》GB/T 50010-2024 第8.5.1条"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>板配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="板厚 h (mm)">
              <el-input-number v-model="form.thickness" :min="60" :max="500" :step="10" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="混凝土等级">
              <el-select v-model="form.concrete" style="width: 100%">
                <el-option label="C20" value="C20" />
                <el-option label="C25" value="C25" />
                <el-option label="C30" value="C30" />
                <el-option label="C35" value="C35" />
                <el-option label="C40" value="C40" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋直径 (mm)">
              <el-select v-model="form.rebarDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋级别">
              <el-select v-model="form.rebar" style="width: 100%">
                <el-option label="HRB400" value="HRB400" />
                <el-option label="HRB500" value="HRB500" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋间距 s (mm)">
              <el-input-number v-model="form.rebarSpacing" :min="50" :max="300" :step="10" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="板类型">
              <el-radio-group v-model="form.slabType">
                <el-radio value="one-way">单向板</el-radio>
                <el-radio value="two-way">双向板</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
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
          <el-descriptions-item label="每米钢筋面积 As">{{ result.As.toFixed(2) }} mm²/m</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rho }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMin }} %</el-descriptions-item>
        </el-descriptions>

        <div class="result-status" :class="result.isValid ? 'valid' : 'invalid'">
          <el-icon :size="24">
            <CircleCheck v-if="result.isValid" />
            <CircleClose v-else />
          </el-icon>
          <span>{{ result.isValid ? '满足规范要求 (GB/T 50010-2010 (2024年版) 第9.5.1条)' : '不满足最小配筋率要求' }}</span>
        </div>
      </div>
    </el-card>

    <!-- 计算书详情对话框 -->
    <el-dialog v-model="dialogVisible" title="板配筋率计算书" width="700px">
      <div class="calc-details" v-html="calcDetailsHtml"></div>
      <template #footer>
        <el-button type="primary" @click="exportWord">导出Word</el-button>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'

// 钢筋直径选项（6~16范围）
const rebarDiameters = [6, 8, 10, 12, 14, 16]
import { CircleCheck, CircleClose } from '@element-plus/icons-vue'
import { calcSlabRebarRatio } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const form = reactive({
  thickness: 120,
  concrete: 'C30',
  rebar: 'HRB400',
  rebarDiameter: 8,
  rebarSpacing: 150,
  slabType: 'one-way'
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

const calculate = () => {
  result.value = calcSlabRebarRatio(form)
}

const reset = () => {
  form.thickness = 120
  form.concrete = 'C30'
  form.rebar = 'HRB400'
  form.rebarDiameter = 8
  form.rebarSpacing = 150
  form.slabType = 'one-way'
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  const As1 = Math.PI * (form.rebarDiameter / 2) ** 2
  const AsPerMeter = As1 * (1000 / form.rebarSpacing)

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">板配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">板厚 h</td><td style="border: 1px solid #000; padding: 6px;">${form.thickness} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">混凝土等级</td><td style="border: 1px solid #000; padding: 6px;">${form.concrete}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋级别</td><td style="border: 1px solid #000; padding: 6px;">${form.rebar}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋直径 d</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋间距 s</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarSpacing} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">板类型</td><td style="border: 1px solid #000; padding: 6px;">${form.slabType === 'one-way' ? '单向板' : '双向板'}</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、计算过程</h4>

      <p style="margin: 10px 0;"><strong>1. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = <strong>${As1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 每米钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = A₁ × (1000/s) = ${As1.toFixed(2)} × (1000/${form.rebarSpacing}) = <strong>${AsPerMeter.toFixed(2)} mm²/m</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、配筋率计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / (1000 × h) × 100%<br>
        = ${AsPerMeter.toFixed(2)} / (1000 × ${form.thickness}) × 100%<br>
        = <strong style="color: #409eff; font-size: 14px;">${result.value.rho}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、规范校验</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMin}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">五、结论</h4>
      <p style="margin-left: 20px; font-size: 13px; font-weight: bold; color: ${result.value.isValid ? '#67c23a' : '#f56c6c'};">
        ${result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求'}
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第9.5.1条</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  dialogVisible.value = true
}

const exportWord = async () => {
  if (!result.value) return

  const As1 = Math.PI * (form.rebarDiameter / 2) ** 2
  const AsPerMeter = As1 * (1000 / form.rebarSpacing)

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '板配筋率计算书',
          heading: 'Heading1',
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        }),

        new Paragraph({ text: '一、基本参数', heading: 'Heading2', spacing: { before: 200, after: 100 } }),

        new Table({
          rows: [
            new TableRow({ children: [new TableCell({ children: [new Paragraph('板厚 h')] }), new TableCell({ children: [new Paragraph(`${form.thickness} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('混凝土等级')] }), new TableCell({ children: [new Paragraph(form.concrete)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('钢筋级别')] }), new TableCell({ children: [new Paragraph(form.rebar)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('钢筋直径 d')] }), new TableCell({ children: [new Paragraph(`${form.rebarDiameter} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('钢筋间距 s')] }), new TableCell({ children: [new Paragraph(`${form.rebarSpacing} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('板类型')] }), new TableCell({ children: [new Paragraph(form.slabType === 'one-way' ? '单向板' : '双向板')] })] })
          ]
        }),

        new Paragraph({ text: '二、计算过程', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `1. 单根钢筋面积：A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = ${As1.toFixed(2)} mm²`, spacing: { after: 100 } }),
        new Paragraph({ text: `2. 每米钢筋面积：Aₛ = A₁ × (1000/s) = ${As1.toFixed(2)} × (1000/${form.rebarSpacing}) = ${AsPerMeter.toFixed(2)} mm²/m`, spacing: { after: 100 } }),

        new Paragraph({ text: '三、配筋率计算', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `ρ = Aₛ / (1000 × h) × 100% = ${AsPerMeter.toFixed(2)} / (1000 × ${form.thickness}) × 100% = ${result.value.rho}%`, spacing: { after: 100 } }),

        new Paragraph({ text: '四、规范校验', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `最小配筋率：ρmin = ${result.value.rhoMin}%`, spacing: { after: 100 } }),

        new Paragraph({ text: '五、结论', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求', spacing: { after: 200 } }),

        new Paragraph({ text: '依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第9.5.1条', spacing: { after: 50 } }),
        new Paragraph({ text: `计算日期：${new Date().toLocaleDateString('zh-CN')}` })
      ]
    }]
  })

  const blob = await Packer.toBlob(doc)
  const arrayBuffer = await blob.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  const filePath = await save({
    defaultPath: '板配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
}

const exportPdf = () => {
  const element = document.getElementById('slab-result')
  const opt = {
    margin: 10,
    filename: '板配筋率计算书.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }
  html2pdf().set(opt).from(element).save()
}
</script>

<style scoped>
.calc-container {
  max-width: 800px;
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
</style>
