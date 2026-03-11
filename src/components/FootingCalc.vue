<template>
  <div class="calc-container" id="footing-result">
    <el-alert
      title="适用范围"
      type="info"
      description="适用于独立承台配筋率验证，依据《建筑桩基技术规范》JGJ 94-2008"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    />
    <el-card class="form-card">
      <template #header>
        <div class="card-header">
          <span>承台配筋率计算</span>
        </div>
      </template>

      <el-form :model="form" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="承台宽度 B (mm)">
              <el-input-number v-model="form.width" :min="500" :max="3000" :step="100" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="承台高度 H (mm)">
              <el-input-number v-model="form.height" :min="300" :max="1500" :step="100" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="输入方式">
              <el-radio-group v-model="form.inputType" @change="handleInputTypeChange">
                <el-radio value="count">按根数</el-radio>
                <el-radio value="spacing">按间距</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20" v-if="form.inputType === 'count'">
          <el-col :span="12">
            <el-form-item label="底部钢筋根数">
              <el-input-number v-model="form.rebarCount" :min="3" :max="20" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋直径 (mm)">
              <el-select v-model="form.rebarDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20" v-else>
          <el-col :span="12">
            <el-form-item label="钢筋间距 s (mm)">
              <el-input-number v-model="form.rebarSpacing" :min="50" :max="300" :step="10" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钢筋直径 (mm)">
              <el-select v-model="form.rebarDiameter" style="width: 100%">
              <el-option v-for="d in rebarDiameters" :key="d" :label="d + ' mm'" :value="d" />
            </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="保护层厚度 (mm)">
              <el-input-number v-model="form.cover" :min="35" :max="70" />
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
          <el-descriptions-item label="有效高度 h0">{{ result.h0 }} mm</el-descriptions-item>
          <el-descriptions-item label="钢筋根数">{{ result.actualRebars }} 根</el-descriptions-item>
          <el-descriptions-item label="实际间距">{{ result.actualSpacing }} mm</el-descriptions-item>
          <el-descriptions-item label="钢筋面积 As">{{ result.As.toFixed(2) }} mm²</el-descriptions-item>
          <el-descriptions-item label="配筋率 ρ">{{ result.rho }} %</el-descriptions-item>
          <el-descriptions-item label="最小配筋率 ρmin">{{ result.rhoMin }} %</el-descriptions-item>
        </el-descriptions>

        <el-alert
          v-if="result.spacingWarning"
          title="钢筋间距过大"
          type="warning"
          description="承台钢筋间距不宜大于200mm，建议调整"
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
    <el-dialog v-model="dialogVisible" title="承台配筋率计算书" width="700px">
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
import { calcFootingRebarRatio } from '../utils/calculation'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } from 'docx'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const form = reactive({
  width: 1200,
  height: 600,
  inputType: 'count',
  rebarCount: 9,
  rebarSpacing: 100,
  rebarDiameter: 16,
  cover: 50
})

const result = ref(null)
const dialogVisible = ref(false)
const calcDetailsHtml = ref('')

const handleInputTypeChange = () => {
  result.value = null
}

const calculate = () => {
  result.value = calcFootingRebarRatio(form)
}

const reset = () => {
  form.width = 1200
  form.height = 600
  form.inputType = 'count'
  form.rebarCount = 9
  form.rebarSpacing = 100
  form.rebarDiameter = 16
  form.cover = 50
  result.value = null
}

const showCalcDetails = () => {
  if (!result.value) return

  // 计算详细过程
  const r = form.rebarDiameter / 2
  const As1 = Math.PI * r * r
  const edgeDistance = form.cover + form.rebarDiameter / 2
  const usableWidth = form.width - 2 * edgeDistance

  calcDetailsHtml.value = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 10px; font-size: 13px;">
      <h3 style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">承台配筋率计算书</h3>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">一、基本参数</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12px;">
        <tr><td style="border: 1px solid #000; padding: 6px; width: 40%;">承台宽度 B</td><td style="border: 1px solid #000; padding: 6px;">${form.width} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">承台高度 H</td><td style="border: 1px solid #000; padding: 6px;">${form.height} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">保护层厚度</td><td style="border: 1px solid #000; padding: 6px;">${form.cover} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">钢筋直径 d</td><td style="border: 1px solid #000; padding: 6px;">${form.rebarDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 6px;">输入方式</td><td style="border: 1px solid #000; padding: 6px;">${form.inputType === 'count' ? `按根数 (${form.rebarCount}根)` : `按间距 (${form.rebarSpacing}mm)`}</td></tr>
      </table>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">二、计算过程</h4>

      <p style="margin: 10px 0;"><strong>1. 有效高度计算</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        h₀ = H - 保护层 - d/2<br>
        h₀ = ${form.height} - ${form.cover} - ${form.rebarDiameter}/2 = <strong>${result.value.h0} mm</strong>
      </p>

      <p style="margin: 10px 0;"><strong>2. 钢筋中心到边缘距离</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        边缘距离 = 保护层 + d/2<br>
        = ${form.cover} + ${form.rebarDiameter}/2 = <strong>${edgeDistance} mm</strong>
      </p>

      <p style="margin: 10px 0;"><strong>3. 可布置区域宽度</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        B_可 = B - 2 × 边缘距离<br>
        = ${form.width} - 2 × ${edgeDistance} = <strong>${usableWidth} mm</strong>
      </p>

      <p style="margin: 10px 0;"><strong>4. 钢筋根数计算</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        ${form.inputType === 'spacing'
          ? `根数 = floor(可布置区域 / 间距) + 1<br>
             = floor(${usableWidth} / ${form.rebarSpacing}) + 1 = <strong>${result.value.actualRebars} 根</strong>`
          : `根数 = <strong>${form.rebarCount} 根</strong>`
        }
      </p>

      <p style="margin: 10px 0;"><strong>5. 实际钢筋间距</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        s = ${usableWidth} / (${result.value.actualRebars} - 1) = <strong>${result.value.actualSpacing} mm</strong>
      </p>

      <p style="margin: 10px 0;"><strong>6. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = <strong>${As1.toFixed(2)} mm²</strong>
      </p>

      <p style="margin: 10px 0;"><strong>7. 总钢筋面积</strong></p>
      <p style="margin-left: 20px; font-size: 12px;">
        Aₛ = n × A₁ = ${result.value.actualRebars} × ${As1.toFixed(2)} = <strong>${result.value.As.toFixed(2)} mm²</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">三、配筋率计算</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        ρ = Aₛ / (B × h₀) × 100%<br>
        = ${result.value.As.toFixed(2)} / (${form.width} × ${result.value.h0}) × 100%<br>
        = <strong style="color: #409eff; font-size: 14px;">${result.value.rho}%</strong>
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">四、规范校验</h4>
      <p style="margin-left: 20px; font-size: 12px;">
        1. 最小配筋率：ρ<sub>min</sub> = <strong>${result.value.rhoMin}%</strong><br>
        2. 钢筋间距：s = ${result.value.actualSpacing} mm ${result.value.actualSpacing > 200 ? '> 200mm (不宜)' : '≤ 200mm (符合)'}
      </p>

      <h4 style="background: #f5f5f5; padding: 5px 10px; margin-top: 15px;">五、结论</h4>
      <p style="margin-left: 20px; font-size: 13px; font-weight: bold; color: ${result.value.isValid ? '#67c23a' : '#f56c6c'};">
        ${result.value.isValid ? '✓ 配筋率满足规范要求' : '✗ 配筋率不满足最小配筋率要求'}
      </p>

      <div style="margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版)</p>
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
  const edgeDistance = form.cover + form.rebarDiameter / 2
  const usableWidth = form.width - 2 * edgeDistance

  // 创建Word文档
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: '承台配筋率计算书',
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
                new TableCell({ children: [new Paragraph('承台宽度 B')] }),
                new TableCell({ children: [new Paragraph(`${form.width} mm`)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('承台高度 H')] }),
                new TableCell({ children: [new Paragraph(`${form.height} mm`)] })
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
                new TableCell({ children: [new Paragraph('钢筋直径 d')] }),
                new TableCell({ children: [new Paragraph(`${form.rebarDiameter} mm`)] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('输入方式')] }),
                new TableCell({ children: [new Paragraph(form.inputType === 'count' ? `按根数 (${form.rebarCount}根)` : `按间距 (${form.rebarSpacing}mm)`)] })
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
          text: `1. 有效高度计算：h₀ = H - 保护层 - d/2 = ${form.height} - ${form.cover} - ${form.rebarDiameter}/2 = ${result.value.h0} mm`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `2. 钢筋中心到边缘距离：边缘距离 = 保护层 + d/2 = ${form.cover} + ${form.rebarDiameter}/2 = ${edgeDistance} mm`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `3. 可布置区域宽度：B_可 = B - 2 × 边缘距离 = ${form.width} - 2 × ${edgeDistance} = ${usableWidth} mm`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: form.inputType === 'spacing'
            ? `4. 钢筋根数：根数 = floor(可布置区域/间距) + 1 = floor(${usableWidth}/${form.rebarSpacing}) + 1 = ${result.value.actualRebars} 根`
            : `4. 钢筋根数：${form.rebarCount} 根`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `5. 实际钢筋间距：s = ${usableWidth} / (${result.value.actualRebars} - 1) = ${result.value.actualSpacing} mm`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `6. 单根钢筋面积：A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = ${As1.toFixed(2)} mm²`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: `7. 总钢筋面积：Aₛ = n × A₁ = ${result.value.actualRebars} × ${As1.toFixed(2)} = ${result.value.As.toFixed(2)} mm²`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '三、配筋率计算',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: `ρ = Aₛ / (B × h₀) × 100% = ${result.value.As.toFixed(2)} / (${form.width} × ${result.value.h0}) × 100% = ${result.value.rho}%`,
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '四、规范校验',
          heading: 'Heading2',
          spacing: { before: 200, after: 100 }
        }),

        new Paragraph({
          text: `1. 最小配筋率：ρmin = ${result.value.rhoMin}%`,
          spacing: { after: 50 }
        }),

        new Paragraph({
          text: `2. 钢筋间距：s = ${result.value.actualSpacing} mm ${result.value.actualSpacing > 200 ? '> 200mm (不宜)' : '≤ 200mm (符合)'}`,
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
          text: `依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版)`,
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
    defaultPath: '承台配筋率计算书.docx',
    filters: [{ name: 'Word文档', extensions: ['docx'] }]
  })

  if (filePath) {
    await writeFile(filePath, uint8Array)
  }
}

const exportPdf = () => {
  if (!result.value) return

  // 计算详细过程
  const r = form.rebarDiameter / 2
  const As1 = Math.PI * r * r
  const edgeDistance = form.cover + form.rebarDiameter / 2
  const usableWidth = form.width - 2 * edgeDistance

  const calcContent = `
    <div style="font-family: 'SimSun', 'Times New Roman', serif; padding: 20px; font-size: 12px;">
      <h2 style="text-align: center; margin-bottom: 20px;">承台配筋率计算书</h2>

      <h3>一、基本参数</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
        <tr><td style="border: 1px solid #000; padding: 8px;">承台宽度 B</td><td style="border: 1px solid #000; padding: 8px;">${form.width} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 8px;">承台高度 H</td><td style="border: 1px solid #000; padding: 8px;">${form.height} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 8px;">保护层厚度</td><td style="border: 1px solid #000; padding: 8px;">${form.cover} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 8px;">钢筋直径 d</td><td style="border: 1px solid #000; padding: 8px;">${form.rebarDiameter} mm</td></tr>
        <tr><td style="border: 1px solid #000; padding: 8px;">输入方式</td><td style="border: 1px solid #000; padding: 8px;">${form.inputType === 'count' ? `按根数 (${form.rebarCount}根)` : `按间距 (${form.rebarSpacing}mm)`}</td></tr>
      </table>

      <h3>二、计算过程</h3>

      <p><strong>1. 有效高度计算</strong></p>
      <p style="margin-left: 20px;">
        h₀ = H - 保护层 - d/2<br>
        h₀ = ${form.height} - ${form.cover} - ${form.rebarDiameter}/2 = ${result.value.h0} mm
      </p>

      <p><strong>2. 钢筋中心到边缘距离</strong></p>
      <p style="margin-left: 20px;">
        边缘距离 = 保护层 + d/2<br>
        = ${form.cover} + ${form.rebarDiameter}/2 = ${edgeDistance} mm
      </p>

      <p><strong>3. 可布置区域宽度</strong></p>
      <p style="margin-left: 20px;">
        B_可 = B - 2 × 边缘距离<br>
        = ${form.width} - 2 × ${edgeDistance} = ${usableWidth} mm
      </p>

      <p><strong>4. 钢筋根数计算</strong></p>
      <p style="margin-left: 20px;">
        ${form.inputType === 'spacing'
          ? `根数 = 可布置区域 / 间距 + 1<br>
             = ${usableWidth} / ${form.rebarSpacing} + 1 = ${result.value.actualRebars} 根`
          : `根数 = ${form.rebarCount} 根`
        }
      </p>

      <p><strong>5. 实际钢筋间距</strong></p>
      <p style="margin-left: 20px;">
        s = ${usableWidth} / (${result.value.actualRebars} - 1) = ${result.value.actualSpacing} mm
      </p>

      <p><strong>6. 单根钢筋面积</strong></p>
      <p style="margin-left: 20px;">
        A₁ = π × (d/2)² = 3.1416 × (${form.rebarDiameter}/2)² = ${As1.toFixed(2)} mm²
      </p>

      <p><strong>7. 总钢筋面积</strong></p>
      <p style="margin-left: 20px;">
        Aₛ = n × A₁ = ${result.value.actualRebars} × ${As1.toFixed(2)} = ${result.value.As.toFixed(2)} mm²
      </p>

      <h3>三、配筋率计算</h3>
      <p style="margin-left: 20px;">
        ρ = Aₛ / (B × h₀) × 100%<br>
        = ${result.value.As.toFixed(2)} / (${form.width} × ${result.value.h0}) × 100%<br>
        = <strong>${result.value.rho}%</strong>
      </p>

      <h3>四、规范校验</h3>
      <p style="margin-left: 20px;">
        1. 最小配筋率：ρ<sub>min</sub> = 0.15%<br>
        2. 钢筋间距：s = ${result.value.actualSpacing} mm ${result.value.actualSpacing > 200 ? '> 200mm (不宜)' : '≤ 200mm (符合)'}
      </p>

      <h3>五、结论</h3>
      <p style="margin-left: 20px; font-size: 14px;">
        ${result.value.isValid
          ? '✓ 配筋率满足规范要求'
          : '✗ 配筋率不满足最小配筋率要求'
        }
      </p>

      <div style="margin-top: 30px; font-size: 10px; color: #666;">
        <p>依据规范：《混凝土结构设计标准》GB/T 50010-2010 (2024年版)</p>
        <p>计算日期：${new Date().toLocaleDateString('zh-CN')}</p>
      </div>
    </div>
  `

  const opt = {
    margin: 10,
    filename: '承台配筋率计算书.pdf',
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }

  // 创建临时元素
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = calcContent
  tempDiv.style.width = '190mm'
  document.body.appendChild(tempDiv)

  html2pdf().set(opt).from(tempDiv).save().then(() => {
    document.body.removeChild(tempDiv)
  })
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
