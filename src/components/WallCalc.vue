<template>
  <div class="calc-container" id="wall-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于剪力墙分布钢筋配筋率验证，依据《混凝土结构设计标准》GB/T 50010-2024 第11.7.14条"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>剪力墙配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="墙厚 b (mm)">
              <el-input-number v-model="form.thickness" :min="100" :max="500" :step="20" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="抗震等级">
              <el-select v-model="form.seismicLevel" style="width: 100%">
                <el-option label="非抗震" value="0" />
                <el-option label="四级" value="4" />
                <el-option label="三级" value="3" />
                <el-option label="二级" value="2" />
                <el-option label="一级" value="1" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">水平分布钢筋</el-divider>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋直径 (mm)">
              <el-select v-model="form.horizontalDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋间距 s (mm)">
              <el-input-number v-model="form.horizontalSpacing" :min="50" :max="300" :step="10" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">竖向分布钢筋</el-divider>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋直径 (mm)">
              <el-select v-model="form.verticalDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋间距 s (mm)">
              <el-input-number v-model="form.verticalSpacing" :min="50" :max="300" :step="10" />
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
        <el-divider content-position="left">水平分布钢筋</el-divider>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="钢筋面积 As">{{ result.AsH.toFixed(2) }} mm²/m</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rhoH }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMinH }} %</el-descriptions-item>
        </el-descriptions>
        <div class="result-status" :class="result.isValidH ? 'valid' : 'invalid'">
          <el-icon :size="20">
            <CircleCheck v-if="result.isValidH" />
            <CircleClose v-else />
          </el-icon>
          <span>{{ result.isValidH ? '满足要求' : '不满足最小配筋率要求' }}</span>
        </div>

        <el-divider content-position="left">竖向分布钢筋</el-divider>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="钢筋面积 As">{{ result.AsV.toFixed(2) }} mm²/m</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rhoV }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMinV }} %</el-descriptions-item>
        </el-descriptions>
        <div class="result-status" :class="result.isValidV ? 'valid' : 'invalid'">
          <el-icon :size="20">
            <CircleCheck v-if="result.isValidV" />
            <CircleClose v-else />
          </el-icon>
          <span>{{ result.isValidV ? '满足要求 (GB/T 50010-2010 (2024年版) 第9.4.4条)' : '不满足最小配筋率要求' }}</span>
        </div>
      </div>
    </el-card>

    <!-- 计算书详情对话框 -->
    <el-dialog v-model="dialogVisible" title="剪力墙配筋率计算书" width="700px">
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
import { calcWallRebarRatio } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const form = reactive({
  thickness: 200,
  seismicLevel: '4',
  horizontalDiameter: 8,
  horizontalSpacing: 200,
  verticalDiameter: 8,
  verticalSpacing: 200
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

const calculate = () => {
  result.value = calcWallRebarRatio(form)
}

const reset = () => {
  form.thickness = 200
  form.seismicLevel = '4'
  form.horizontalDiameter = 8
  form.horizontalSpacing = 200
  form.verticalDiameter = 8
  form.verticalSpacing = 200
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  const AsH1 = Math.PI * (form.horizontalDiameter / 2) ** 2
  const AsHPerMeter = AsH1 * (1000 / form.horizontalSpacing)
  const AsV1 = Math.PI * (form.verticalDiameter / 2) ** 2
  const AsVPerMeter = AsV1 * (1000 / form.verticalSpacing)

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">剪力墙配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">墙厚 b</td><td style="border: 1px solid #000; padding: 6px;">${form.thickness} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">抗震等级</td><td style="border: 1px solid #000; padding: 6px;">${form.seismicLevel === '0' ? '非抗震' : `抗震等级${form.seismicLevel}级`}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">水平分布钢筋直径</td><td style="border: 1px solid #000; padding: 6px;">${form.horizontalDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">水平分布钢筋间距</td><td style="border: 1px solid #000; padding: 6px;">${form.horizontalSpacing} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">竖向分布钢筋直径</td><td style="border: 1px solid #000; padding: 6px;">${form.verticalDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">竖向分布钢筋间距</td><td style="border: 1px solid #000; padding: 6px;">${form.verticalSpacing} mm</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、水平分布钢筋计算</h4>

      <p style="margin: 10px 0;"><strong>1. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.horizontalDiameter}/2)² = <strong>${AsH1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 每米钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = A₁ × (1000/s) = ${AsH1.toFixed(2)} × (1000/${form.horizontalSpacing}) = <strong>${AsHPerMeter.toFixed(2)} mm²/m</strong>
      </p>

      <p style="margin: 10px 0;"><strong>3. 配筋率</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / b × 100% = ${AsHPerMeter.toFixed(2)} / ${form.thickness} × 100% = <strong style="color: #409eff; font-size: 14px;">${result.value.rhoH}%</strong>
      </p>

      <p style="margin-left: 20px; font-size: 12px;">
        最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMinH}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、竖向分布钢筋计算</h4>

      <p style="margin: 10px 0;"><strong>1. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.verticalDiameter}/2)² = <strong>${AsV1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 每米钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = A₁ × (1000/s) = ${AsV1.toFixed(2)} × (1000/${form.verticalSpacing}) = <strong>${AsVPerMeter.toFixed(2)} mm²/m</strong>
      </p>

      <p style="margin: 10px 0;"><strong>3. 配筋率</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / b × 100% = ${AsVPerMeter.toFixed(2)} / ${form.thickness} × 100% = <strong style="color: #409eff; font-size: 14px;">${result.value.rhoV}%</strong>
      </p>

      <p style="margin-left: 20px; font-size: 12px;">
        最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMinV}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、结论</h4>
      <p style="margin-left: 20px; font-size: 13px;">
        <span style="color: ${result.value.isValidH ? '#67c23a' : '#f56c6c'};">水平分布钢筋：${result.value.isValidH ? '✓ 满足要求' : '✗ 不满足要求'}</span><br>
        <span style="color: ${result.value.isValidV ? '#67c23a' : '#f56c6c'};">竖向分布钢筋：${result.value.isValidV ? '✓ 满足要求' : '✗ 不满足要求'}</span>
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第9.4.4条</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  dialogVisible.value = true
}

const exportWord = async () => {
  if (!result.value) return

  const AsH1 = Math.PI * (form.horizontalDiameter / 2) ** 2
  const AsHPerMeter = AsH1 * (1000 / form.horizontalSpacing)
  const AsV1 = Math.PI * (form.verticalDiameter / 2) ** 2
  const AsVPerMeter = AsV1 * (1000 / form.verticalSpacing)

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '剪力墙配筋率计算书',
          heading: 'Heading1',
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        }),

        new Paragraph({ text: '一、基本参数', heading: 'Heading2', spacing: { before: 200, after: 100 } }),

        new Table({
          rows: [
            new TableRow({ children: [new TableCell({ children: [new Paragraph('墙厚 b')] }), new TableCell({ children: [new Paragraph(`${form.thickness} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('抗震等级')] }), new TableCell({ children: [new Paragraph(form.seismicLevel === '0' ? '非抗震' : `抗震等级${form.seismicLevel}级`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('水平分布钢筋直径')] }), new TableCell({ children: [new Paragraph(`${form.horizontalDiameter} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('水平分布钢筋间距')] }), new TableCell({ children: [new Paragraph(`${form.horizontalSpacing} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('竖向分布钢筋直径')] }), new TableCell({ children: [new Paragraph(`${form.verticalDiameter} mm`)] })] }),
            new TableRow({ children: [new TableCell({ children: [new Paragraph('竖向分布钢筋间距')] }), new TableCell({ children: [new Paragraph(`${form.verticalSpacing} mm`)] })] })
          ]
        }),

        new Paragraph({ text: '二、水平分布钢筋计算', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `1. 单根钢筋面积：A₁ = π × (d/2)² = ${AsH1.toFixed(2)} mm²`, spacing: { after: 50 } }),
        new Paragraph({ text: `2. 每米钢筋面积：Aₛ = ${AsHPerMeter.toFixed(2)} mm²/m`, spacing: { after: 50 } }),
        new Paragraph({ text: `3. 配筋率：ρ = ${result.value.rhoH}%（最小：${result.value.rhoMinH}%）`, spacing: { after: 100 } }),

        new Paragraph({ text: '三、竖向分布钢筋计算', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `1. 单根钢筋面积：A₁ = π × (d/2)² = ${AsV1.toFixed(2)} mm²`, spacing: { after: 50 } }),
        new Paragraph({ text: `2. 每米钢筋面积：Aₛ = ${AsVPerMeter.toFixed(2)} mm²/m`, spacing: { after: 50 } }),
        new Paragraph({ text: `3. 配筋率：ρ = ${result.value.rhoV}%（最小：${result.value.rhoMinV}%）`, spacing: { after: 100 } }),

        new Paragraph({ text: '四、结论', heading: 'Heading2', spacing: { before: 200, after: 100 } }),
        new Paragraph({ text: `水平分布钢筋：${result.value.isValidH ? '✓ 满足要求' : '✗ 不满足要求'}`, spacing: { after: 50 } }),
        new Paragraph({ text: `竖向分布钢筋：${result.value.isValidV ? '✓ 满足要求' : '✗ 不满足要求'}`, spacing: { after: 200 } }),

        new Paragraph({ text: '依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版) 第9.4.4条', spacing: { after: 50 } }),
        new Paragraph({ text: `计算日期：${new Date().toLocaleDateString('zh-CN')}` })
      ]
    }]
  })

  const blob = await Packer.toBlob(doc)
  const arrayBuffer = await blob.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  const filePath = await save({
    defaultPath: '剪力墙配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
}

const exportPdf = () => {
  const element = document.getElementById('wall-result')
  const opt = {
    margin: 10,
    filename: '剪力墙配筋率计算书.pdf',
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
  gap: 8px;
  margin-top: 10px;
  margin-bottom: 20px;
  padding: 10px;
  border-radius: 6px;
  font-weight: bold;
  font-size: 14px;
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
