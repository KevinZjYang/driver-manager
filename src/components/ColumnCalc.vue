<template>
  <div class="calc-container" id="column-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于矩形截面柱配筋率验证，依据《混凝土结构设计标准》GB/T 50010-2024 第8.5.1条"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>柱配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="截面宽度 b (mm)">
              <el-input-number v-model="form.b" :min="200" :max="1000" :step="50" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="截面高度 h (mm)">
              <el-input-number v-model="form.h" :min="200" :max="1000" :step="50" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="纵筋根数">
              <el-input-number v-model="form.rebarCount" :min="4" :max="20" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="纵筋直径 (mm)">
              <el-select v-model="form.rebarDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋级别">
              <el-select v-model="form.rebarGrade" style="width: 100%">
                <el-option label="HPB300" value="HPB300" />
                <el-option label="HRB335" value="HRB335" />
                <el-option label="HRB400" value="HRB400" />
                <el-option label="HRB500" value="HRB500" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="抗震等级">
              <el-select v-model="form.seismicLevel" style="width: 100%">
                <el-option label="一级" value="一级" />
                <el-option label="二级" value="二级" />
                <el-option label="三级" value="三级" />
                <el-option label="四级" value="四级" />
                <el-option label="非抗震" value="非抗震" />
              </el-select>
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
          <el-descriptions-item label="纵筋面积 As">{{ result.As.toFixed(2) }} mm²</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rho }} %</el-descriptions-item>
          <el-descriptions-item label="全部纵筋ρmin">{{ result.rhoMin }} %</el-descriptions-item>
          <el-descriptions-item label="一侧纵筋配筋率">{{ result.rhoOneSide }} %</el-descriptions-item>
          <el-descriptions-item label="一侧纵筋ρmin">≥ 0.20%</el-descriptions-item>
        </el-descriptions>

        <el-alert
          v-if="!result.isValidTotal"
          title="全部纵筋配筋率不足"
          type="error"
          :description="`当前 ${result.rho}% < 最小 ${result.rhoMin}%`"
          show-icon
          :closable="false"
          style="margin-top: 10px;"
        />

        <el-alert
          v-if="!result.isValidOneSide"
          title="一侧纵筋配筋率不足"
          type="error"
          :description="`当前 ${result.rhoOneSide}% < 最小 0.20%`"
          show-icon
          :closable="false"
          style="margin-top: 10px;"
        />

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
    <el-dialog v-model="dialogVisible" title="柱配筋率计算书" width="700px">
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

// 钢筋直径选项（12~32范围）
const rebarDiameters = [12, 14, 16, 18, 20, 22, 25, 28, 32]
import { CircleCheck, CircleClose } from '@element-plus/icons-vue'
import { calcColumnRebarRatio } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const form = reactive({
  b: 400,
  h: 400,
  rebarCount: 8,
  rebarDiameter: 16,
  rebarGrade: 'HRB400',
  seismicLevel: '四级'
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

const calculate = () => {
  result.value = calcColumnRebarRatio(form)
}

const reset = () => {
  form.b = 400
  form.h = 400
  form.rebarCount = 8
  form.rebarDiameter = 16
  form.rebarGrade = 'HRB400'
  form.seismicLevel = '四级'
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  const As1 = Math.PI * (form.rebarDiameter / 2) ** 2
  const totalAs = As1 * form.rebarCount

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">柱配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">截面宽度 b</td><td style="border: 1px solid #000; padding: 6px;">${form.b} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">截面高度 h</td><td style="border: 1px solid #000; padding: 6px;">${form.h} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">纵筋根数</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarCount} 根</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">纵筋直径 d</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋级别</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarGrade}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">抗震等级</td><td style="border: 1px solid #000; padding: 6px;">${form.seismicLevel}</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、计算过程</h4>

      <p style="margin: 10px 0;"><strong>1. 截面面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A = b × h = ${form.b} × ${form.h} = <strong>${form.b * form.h} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = <strong>${As1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>3. 总钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = n × A₁ = ${form.rebarCount} × ${As1.toFixed(2)} = <strong>${totalAs.toFixed(2)} mm²</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、配筋率计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / (b × h) × 100%<br>
        = ${totalAs.toFixed(2)} / (${form.b} × ${form.h}) × 100%<br>
        = <strong style="color: #409eff; font-size: 14px;">${result.value.rho}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、规范校验</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        1. 全部纵向钢筋最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMin}%</strong> (依据GB/T 50010-2024表8.5.1)<br>
        &nbsp;&nbsp;&nbsp;&nbsp;当前配筋率：${result.value.rho}% ${result.value.isValidTotal ? '✓ 满足' : '✗ 不满足'}
      </p>
      <p style="margin-left: 20px; font-size: 12px;">
        2. 一侧纵向钢筋最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMinOneSide}%</strong><br>
        &nbsp;&nbsp;&nbsp;&nbsp;当前一侧配筋率：${result.value.rhoOneSide}% ${result.value.isValidOneSide ? '✓ 满足' : '✗ 不满足'}
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">五、结论</h4>
      <p style="margin-left: 20px; font-size: 13px; font-weight: bold; color: ${result.value.isValid ? '#67c23a' : '#f56c6c'};">
        ${result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求'}
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第8.5.1条</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  dialogVisible.value = true
}

const exportWord = async () => {
  if (!result.value) return

  const As1 = Math.PI * (form.rebarDiameter / 2) ** 2
  const totalAs = As1 * form.rebarCount

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '柱配筋率计算书',
          heading: 'Heading1',
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        }),

        new Paragraph({ text: '一、基本参数', heading: 'Heading2', spacing: { before: 200, after: 100 } }),

        new Table({
          rows: [
            new TableRow({ children: [new TableCell({ children: [new Paragraph('截面宽度 b')] }), new TableCell({ children: [new Paragraph(`${form.b} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('截面高度 h')] }), new TableCell({ children: [new Paragraph(`${form.h} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('纵筋根数')] }), new TableCell({ children: [new Paragraph(`${form.rebarCount} 根`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('纵筋直径 d')] }), new TableCell({ children: [new Paragraph(`${form.rebarDiameter} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('钢筋级别')] }), new TableCell({ children: [new Paragraph(form.rebarGrade)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('抗震等级')] }), new TableCell({ children: [new Paragraph(form.seismicLevel)] })] })
          ]
        }),

        new Paragraph({ text: '二、计算过程', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `1. 截面面积：A = b × h = ${form.b} × ${form.h} = ${form.b * form.h} mm²`, spacing: { after: 100 } }),
        new Paragraph({ text: `2. 单根钢筋面积：A₁ = π × (d/2)² = ${As1.toFixed(2)} mm²`, spacing: { after: 100 } }),
        new Paragraph({ text: `3. 总钢筋面积：Aₛ = n × A₁ = ${form.rebarCount} × ${As1.toFixed(2)} = ${totalAs.toFixed(2)} mm²`, spacing: { after: 100 } }),

        new Paragraph({ text: '三、配筋率计算', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `ρ = Aₛ / (b × h) × 100% = ${totalAs.toFixed(2)} / (${form.b} × ${form.h}) × 100% = ${result.value.rho}%`, spacing: { after: 100 } }),

        new Paragraph({ text: '四、规范校验', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `1. 全部纵向钢筋最小配筋率：ρmin = ${result.value.rhoMin}% (依据GB/T 50010-2024表8.5.1)`, spacing: { after: 50 } }),
        new Paragraph({ text: `   当前配筋率：${result.value.rho}% ${result.value.isValidTotal ? '✓ 满足' : '✗ 不满足'}`, spacing: { after: 100 } }),
        new Paragraph({ text: `2. 一侧纵向钢筋最小配筋率：ρmin = ${result.value.rhoMinOneSide}%`, spacing: { after: 50 } }),
        new Paragraph({ text: `   当前一侧配筋率：${result.value.rhoOneSide}% ${result.value.isValidOneSide ? '✓ 满足' : '✗ 不满足'}`, spacing: { after: 100 } }),

        new Paragraph({ text: '五、结论', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求', spacing: { after: 200 } }),

        new Paragraph({ text: '依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第8.5.1条', spacing: { after: 50 } }),
        new Paragraph({ text: `计算日期：${new Date().toLocaleDateString('zh-CN')}` })
      ]
    }]
  })

  const blob = await Packer.toBlob(doc)
  const arrayBuffer = await blob.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  const filePath = await save({
    defaultPath: '柱配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
}

const exportPdf = () => {
  const element = document.getElementById('column-result')
  const opt = {
    margin: 10,
    filename: '柱配筋率计算书.pdf',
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
