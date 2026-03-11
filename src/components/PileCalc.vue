<template>
  <div class="calc-container" id="pile-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于灌注桩（圆形截面）配筋率验证，依据《建筑桩基技术规范》JGJ 94-2008。不适用于预制桩、方形桩及承载力计算。"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>桩基配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="桩径 D (mm)">
              <el-input-number v-model="form.pileDiameter" :min="300" :max="2000" :step="50" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="混凝土等级">
              <el-select v-model="form.concrete">
                <el-option v-for="(item, key) in concreteGrades" :key="key" :label="key" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="钢筋级别">
              <el-select v-model="form.rebarGrade">
                <el-option v-for="(item, key) in rebarGrades" :key="key" :label="key" :value="key" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="保护层厚度 (mm)">
              <el-input-number v-model="form.cover" :min="30" :max="70" />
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
          <el-descriptions-item label="桩截面积">{{ result.pileArea }} mm²</el-descriptions-item>
          <el-descriptions-item label="纵筋面积 As">{{ result.As.toFixed(2) }} mm²</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rho }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMin }} %</el-descriptions-item>
          <el-descriptions-item label="纵筋平均间距">{{ result.actualSpacing }} mm</el-descriptions-item>
        </el-descriptions>

        <el-alert
          v-if="result.spacingWarning"
          title="纵筋间距过大"
          type="warning"
          description="桩基纵筋间距不宜大于200mm，建议调整"
          show-icon
          :closable="false"
          style="margin-top: 15px;"
        />

        <div class="result-status" :class="result.isValid ? 'valid' : 'invalid'">
          <el-icon :size="24">
            <CircleCheck v-if="result.isValid" />
            <CircleClose v-else />
          </el-icon>
          <span>{{ result.isValid ? '满足规范要求' : '不满足最小配筋率要求' }}</span>
        </div>
      </div>
    </el-card>

    <!-- 计算书详情对话框 -->
    <el-dialog v-model="dialogVisible" title="桩基配筋率计算书" width="700px">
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
import { calcPileRebarRatio, concreteGrades, rebarGrades } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const form = reactive({
  pileDiameter: 600,
  concrete: 'C30',
  rebarGrade: 'HRB400',
  rebarCount: 8,
  rebarDiameter: 16,
  cover: 50
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

const calculate = () => {
  result.value = calcPileRebarRatio(form)
}

const reset = () => {
  form.pileDiameter = 600
  form.concrete = 'C30'
  form.rebarGrade = 'HRB400'
  form.rebarCount = 8
  form.rebarDiameter = 16
  form.cover = 50
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  // 计算详细过程
  const r = form.rebarDiameter / 2
  const As1 = Math.PI * r * r
  const pileArea = Math.PI * Math.pow(form.pileDiameter / 2, 2)
  const perimeter = Math.PI * (form.pileDiameter - 2 * form.cover)

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">桩基配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">桩径 D</td><td style="border: 1px solid #000; padding: 6px;">${form.pileDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">混凝土等级</td><td style="border: 1px solid #000; padding: 6px;">${form.concrete}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋级别</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarGrade}</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">保护层厚度</td><td style="border: 1px solid #000; padding: 6px;">${form.cover} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">纵筋根数</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarCount} 根</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">纵筋直径 d</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarDiameter} mm</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、计算过程</h4>

      <p style="margin: 10px 0;"><strong>1. 桩身截面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A = π × (D/2)² = 3.1416 × (${form.pileDiameter}/2)² = <strong>${pileArea.toFixed(1)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 单根纵筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = <strong>${As1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>3. 纵筋总面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = n × A₁ = ${form.rebarCount} × ${As1.toFixed(2)} = <strong>${result.value.As.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>4. 纵筋平均间距</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        周长 = π × (D - 2c) = 3.1416 × (${form.pileDiameter} - 2×${form.cover}) = ${perimeter.toFixed(1)} mm<br>
        间距 = 周长 / n = ${perimeter.toFixed(1)} / ${form.rebarCount} = <strong>${result.value.actualSpacing} mm</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、配筋率计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / A × 100%<br>
        = ${result.value.As.toFixed(2)} / ${pileArea.toFixed(1)} × 100%<br>
        = <strong style="color: #409eff; font-size: 14px;">${result.value.rho}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、规范校验</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        1. 最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMin}%</strong> (JGJ 94-2008 第4.1.1条)<br>
        2. 纵筋间距：${result.value.actualSpacing} mm ${result.value.spacingWarning ? '> 200mm (不宜)' : '≤ 200mm (符合)'}
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">五、结论</h4>
      <p style="margin-left: 20px; font-size: 13px; font-weight: bold; color: ${result.value.isValid ? '#67c23a' : '#f56c6c'};">
        ${result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求'}
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《建筑桩基技术规范》JGJ 94-2008</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  dialogVisible.value = true
}

const exportWord = async () => {
  if (!result.value) return

  const r = form.rebarDiameter / 2
  const As1 = Math.PI * r * r
  const pileArea = Math.PI * Math.pow(form.pileDiameter / 2, 2)
  const perimeter = Math.PI * (form.pileDiameter - 2 * form.cover)

  // 创建Word文档
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '桩基配筋率计算书',
          heading: 'Heading1',
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 }
        }),

        new Paragraph({
          text: '一、基本参数',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Table({
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('桩径 D')] }),
                new TableCell({ children: [new Paragraph(`${form.pileDiameter} mm`)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('混凝土等级')] }),
                new TableCell({ children: [new Paragraph(form.concrete)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('钢筋级别')] }),
                new TableCell({ children: [new Paragraph(form.rebarGrade)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('保护层厚度')] }),
                new TableCell({ children: [new Paragraph(`${form.cover} mm`)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('纵筋根数')] }),
                new TableCell({ children: [new Paragraph(`${form.rebarCount} 根`)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('纵筋直径 d')] }),
                new TableCell({ children: [new Paragraph(`${form.rebarDiameter} mm`)] })
              ]
            })
          ]
        }),

        new Paragraph({
          text: '二、计算过程',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: `1. 桩身截面积：A = π × (D/2)² = 3.1416 × (${form.pileDiameter}/2)² = ${pileArea.toFixed(1)} mm²`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `2. 单根纵筋面积：A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = ${As1.toFixed(2)} mm²`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `3. 纵筋总面积：Aₛ = n × A₁ = ${form.rebarCount} × ${As1.toFixed(2)} = ${result.value.As.toFixed(2)} mm²`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `4. 纵筋平均间距：周长 = π × (D - 2c) = ${perimeter.toFixed(1)} mm，间距 = ${perimeter.toFixed(1)} / ${form.rebarCount} = ${result.value.actualSpacing} mm`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '三、配筋率计算',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: `ρ = Aₛ / A × 100% = ${result.value.As.toFixed(2)} / ${pileArea.toFixed(1)} × 100% = ${result.value.rho}%`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '四、规范校验',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: `1. 最小配筋率：ρmin = ${result.value.rhoMin}% (JGJ 94-2008 第4.1.1条)`,
          spacing: { after: 50 }
        }),

        new Paragraph({
          text: `2. 纵筋间距：${result.value.actualSpacing} mm ${result.value.spacingWarning ? '> 200mm (不宜)' : '≤ 200mm (符合)'}`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '五、结论',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求',
          spacing: { after: 200 }
        }),

        new Paragraph({
          text: `依据规范：《建筑桩基技术规范》JGJ 94-2008`,
          spacing: { after: 50 }
        }),

        new Paragraph({
          text: `计算日期：${new Date().toLocaleDateString('zh-CN')}`
        })
      ]
    }]
  })

  // 生成并下载Word文档
  const blob = await Packer.toBlob(doc)
  const arrayBuffer = await blob.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  const filePath = await save({
    defaultPath: '桩基配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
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
