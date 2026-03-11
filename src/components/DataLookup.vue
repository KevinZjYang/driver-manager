<template>
  <div class="data-lookup">
    <div class="page-header">
      <h2>数据速查</h2>
    </div>

    <el-tabs v-model="activeTab" class="data-tabs">
      <!-- 梁钢筋配置 -->
      <el-tab-pane label="梁钢筋配置" name="beam">
        <div class="table-section">
          <h3>{{ tables.beamStirrup.title }}</h3>
          <el-table :data="tables.beamStirrup.data" border stripe size="small" max-height="400">
            <el-table-column prop="spec" label="箍筋配置" width="120" align="center" fixed />
            <el-table-column v-for="(h, i) in tables.beamStirrup.headers.slice(1)" :key="i" align="center">
              <template #header>
                <span v-html="h"></span>
              </template>
              <template #default="{ row }">
                {{ [row.twoLeg, row.fourLeg][i] }}
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div class="table-section">
          <h3>{{ tables.beamRebarMax.title }}</h3>
          <p class="note">{{ tables.beamRebarMax.note }}</p>
          <el-table :data="tables.beamRebarMax.data" border stripe size="small" max-height="400">
            <el-table-column prop="width" label="梁宽b(mm)" width="120" align="center" fixed />
            <el-table-column v-for="(h, i) in tables.beamRebarMax.headers.slice(1)" :key="i" :label="h" align="center">
              <template #default="{ row }">
                {{ row.rebars[i] }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 板钢筋面积 -->
      <el-tab-pane label="板钢筋面积" name="slabRebar">
        <div class="table-section">
          <h3>{{ tables.estimate.slabRebar.title }}</h3>
          <p class="note">{{ tables.estimate.slabRebar.note }}</p>
          <el-table :data="tables.estimate.slabRebar.data" border stripe size="small" max-height="500">
            <el-table-column prop="spacing" label="钢筋间距(mm)" width="100" align="center" fixed />
            <el-table-column prop="a6" label="φ6" align="center" />
            <el-table-column prop="a6a8" label="6/8" align="center" />
            <el-table-column prop="a8" label="φ8" align="center" />
            <el-table-column prop="a8a10" label="8/10" align="center" />
            <el-table-column prop="a10" label="φ10" align="center" />
            <el-table-column prop="a10a12" label="10/12" align="center" />
            <el-table-column prop="a12" label="φ12" align="center" />
            <el-table-column prop="a12a14" label="12/14" align="center" />
            <el-table-column prop="a14" label="φ14" align="center" />
            <el-table-column prop="a14a16" label="14/16" align="center" />
            <el-table-column prop="a16" label="φ16" align="center" />
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 柱钢筋配置 -->
      <el-tab-pane label="柱钢筋配置" name="column">
        <div class="table-section">
          <h3>{{ tables.columnRebarMax.title }}</h3>
          <p class="note">{{ tables.columnRebarMax.note }}</p>
          <el-table :data="tables.columnRebarMax.data" border stripe size="small" max-height="400">
            <el-table-column prop="width" label="柱宽b(mm)" width="120" align="center" fixed />
            <el-table-column v-for="(h, i) in tables.columnRebarMax.headers.slice(1)" :key="i" :label="h" align="center">
              <template #default="{ row }">
                {{ row.rebars[i] }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 混凝土强度 -->
      <el-tab-pane label="混凝土强度" name="concrete">
        <div class="table-section">
          <h3>{{ tables.concreteStrength.standard.title }}</h3>
          <el-table :data="tables.concreteStrength.standard.data" border stripe size="small" max-height="400">
            <el-table-column label="强度种类" width="120" fixed>
              <template #default="{ row }">
                <span v-html="row.type"></span>
              </template>
            </el-table-column>
            <el-table-column v-for="(h, i) in tables.concreteStrength.standard.headers.slice(1)" :key="i" :label="h" align="center">
              <template #default="{ row }">
                {{ row.values[i] }}
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div class="table-section">
          <h3>{{ tables.concreteStrength.design.title }}</h3>
          <el-table :data="tables.concreteStrength.design.data" border stripe size="small" max-height="400">
            <el-table-column label="强度种类" width="120" fixed>
              <template #default="{ row }">
                <span v-html="row.type"></span>
              </template>
            </el-table-column>
            <el-table-column v-for="(h, i) in tables.concreteStrength.design.headers.slice(1)" :key="i" :label="h" align="center">
              <template #default="{ row }">
                {{ row.values[i] }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 钢筋截面面积 -->
      <el-tab-pane label="钢筋截面面积" name="rebar">
        <div class="table-section">
          <h3>{{ tables.rebarArea.title }}</h3>
          <el-table :data="tables.rebarArea.data" border stripe size="small" max-height="400">
            <el-table-column prop="diameter" label="公称直径(mm)" width="120" align="center" fixed />
            <el-table-column align="center">
              <template #header>
                <span v-html="tables.rebarArea.headers[1]"></span>
              </template>
              <el-table-column v-for="(h, i) in tables.rebarArea.subHeaders.slice(1, 10)" :key="i" :label="h" align="center">
                <template #default="{ row }">
                  {{ row.areas[i] }}
                </template>
              </el-table-column>
            </el-table-column>
            <el-table-column prop="weight" :label="tables.rebarArea.headers[10]" width="140" align="center" />
          </el-table>
        </div>
      </el-tab-pane>

      <!-- 钢筋锚固 -->
      <el-tab-pane label="钢筋锚固" name="anchor">
        <div class="table-section">
          <h3>{{ tables.anchorLength.title }}</h3>
          <p class="note">{{ tables.anchorLength.note }}</p>
          <el-table :data="tables.anchorLength.data" border stripe size="small" max-height="400">
            <el-table-column prop="diameter" label="钢筋直径(mm)" width="100" align="center" fixed />
            <el-table-column label="HRB335" align="center">
              <el-table-column prop="laE" label="锚固长度laE" align="center" />
              <el-table-column prop="fourTenths" label="0.4laE" align="center" />
              <el-table-column prop="fifteenD" label="0.7laE" align="center" />
            </el-table-column>
            <el-table-column label="HRB400" align="center">
              <el-table-column prop="laE2" label="锚固长度laE" align="center" />
              <el-table-column prop="fourTenths2" label="0.4laE" align="center" />
              <el-table-column prop="fifteenD2" label="0.7laE" align="center" />
            </el-table-column>
          </el-table>
          <p class="note" style="margin-top: 10px;">{{ tables.anchorLength.concreteNote }}</p>
        </div>
      </el-tab-pane>

      <!-- 估算参考 -->
      <el-tab-pane label="估算参考" name="estimate">
        <div class="table-section">
          <h3>{{ tables.estimate.beam.title }}</h3>
          <p class="note">{{ tables.estimate.beam.note }}</p>
          <el-table :data="tables.estimate.beam.data" border stripe size="small" max-height="400" :span-method="beamSpanMethod">
            <el-table-column :label="tables.estimate.beam.headers[0]" width="150" align="center">
              <template #default="{ row }">
                {{ row.category }}
              </template>
            </el-table-column>
            <el-table-column prop="subType" :label="tables.estimate.beam.headers[1]" align="center" width="80" />
            <el-table-column prop="continuous" :label="tables.estimate.beam.headers[2]" align="center" />
            <el-table-column prop="simply" :label="tables.estimate.beam.headers[3]" align="center" />
            <el-table-column prop="cantilever" :label="tables.estimate.beam.headers[4]" align="center" />
          </el-table>
          <p class="note">{{ tables.estimate.beam.extra }}</p>
        </div>
        <div class="table-section">
          <h3>{{ tables.estimate.slab.title }}</h3>
          <p class="note">{{ tables.estimate.slab.note }}</p>
          <el-table :data="tables.estimate.slab.data" border stripe size="small" max-height="400" :span-method="slabSpanMethod">
            <el-table-column :label="tables.estimate.slab.headers[0]" width="150" align="center">
              <template #default="{ row }">
                {{ row.category }}
              </template>
            </el-table-column>
            <el-table-column prop="subType" :label="tables.estimate.slab.headers[1]" align="center" width="80" />
            <el-table-column prop="continuous" :label="tables.estimate.slab.headers[2]" align="center" />
            <el-table-column prop="simply" :label="tables.estimate.slab.headers[3]" align="center" />
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { structureTables } from '../data/structureTables'

const tables = structureTables
const activeTab = ref('beam')

// 梁表格合并方法
const beamSpanMethod = ({ row, column, rowIndex, columnIndex }) => {
  // columnIndex: 0=支撑情况, 1=子类型, 2=连续, 3=简支, 4=悬臂
  if (columnIndex === 0) {
    if (row.category === '整体肋型梁') {
      // 整体肋型梁竖跨2行
      if (rowIndex === 0) {
        return { rowspan: 2, colspan: 1 }
      } else {
        return { rowspan: 0, colspan: 0 }
      }
    } else if (row.category === '独立梁') {
      // 独立梁横跨2列（支撑情况+子类型）
      return { rowspan: 1, colspan: 2 }
    }
  }
  if (columnIndex === 1 && row.category === '独立梁') {
    // 独立梁的子类型列隐藏
    return { rowspan: 0, colspan: 0 }
  }
  return { rowspan: 1, colspan: 1 }
}

// 板表格合并方法
const slabSpanMethod = ({ row, column, rowIndex, columnIndex }) => {
  // columnIndex: 0=支撑情况, 1=子类型, 2=连续, 3=简支
  if (columnIndex === 0) {
    if (row.category === '无梁楼盖') {
      // 无梁楼盖竖跨2行
      if (rowIndex === 4) {
        return { rowspan: 2, colspan: 1 }
      } else {
        return { rowspan: 0, colspan: 0 }
      }
    } else {
      // 其他类型横跨2列
      return { rowspan: 1, colspan: 2 }
    }
  }
  if (columnIndex === 1) {
    if (row.category === '无梁楼盖') {
      return { rowspan: 1, colspan: 1 }
    } else {
      // 非无梁楼盖，子类型列隐藏
      return { rowspan: 0, colspan: 0 }
    }
  }
  return { rowspan: 1, colspan: 1 }
}
</script>

<style scoped>
.data-lookup {
  padding: 20px;
  background: #fff;
  border-radius: 8px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  color: #303133;
  font-size: 20px;
}

.data-tabs {
  margin-top: 20px;
}

.table-section {
  margin-bottom: 30px;
}

.table-section h3 {
  margin: 0 0 15px 0;
  color: #303133;
  font-size: 16px;
}

.note {
  color: #909399;
  font-size: 12px;
  margin-bottom: 10px;
  line-height: 1.5;
}

:deep(.el-table) {
  font-size: 12px;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  font-weight: 600;
}

:deep(.el-table--border .el-table__cell) {
  padding: 8px 0;
}

/* 鼠标悬停时高亮当前行 */
:deep(.el-table__body tr:hover > td.el-table__cell) {
  background-color: #73d13d !important;
}

/* 高亮当前列 - 通过hover列头实现 */
:deep(.el-table__header th.el-table__cell:hover),
:deep(.el-table__header th.el-table__cell.hover-cell) {
  background-color: #73d13d !important;
}

/* 表格单元格hover时高亮整列 */
:deep(.el-table__body td.el-table__cell:hover) {
  background-color: #389e0d !important;
}
</style>
