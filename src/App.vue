<template>
  <div class="app-container">
    <div class="header">
      <h1>驱动管理工具</h1>
      <p class="subtitle">扫描并选择性卸载系统驱动</p>
    </div>

    <div class="content">
      <div class="toolbar">
        <el-button type="primary" @click="scanDrivers" :loading="scanning">
          <el-icon><Search /></el-icon>
          扫描驱动
        </el-button>
        <el-button
          type="danger"
          :disabled="selectedDrivers.length === 0"
          @click="uninstallSelected"
          :loading="uninstalling"
          style="margin-left: auto"
        >
          <el-icon><Delete /></el-icon>
          卸载选中 ({{ selectedDrivers.length }})
        </el-button>
      </div>

      <!-- 分类筛选标签 -->
      <div class="category-tabs" v-if="drivers.length > 0">
        <el-radio-group v-model="selectedCategory" @change="handleCategoryChange">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="bluetooth">蓝牙</el-radio-button>
          <el-radio-button value="cpu">CPU/处理器</el-radio-button>
          <el-radio-button value="gpu">显卡</el-radio-button>
          <el-radio-button value="network">网卡/网络</el-radio-button>
          <el-radio-button value="audio">声卡</el-radio-button>
          <el-radio-button value="storage">存储</el-radio-button>
          <el-radio-button value="usb">USB</el-radio-button>
          <el-radio-button value="display">显示器</el-radio-button>
          <el-radio-button value="other">其他</el-radio-button>
        </el-radio-group>
      </div>

      <el-alert
        v-if="message"
        :title="message"
        :type="messageType"
        :closable="true"
        @close="message = ''"
        style="margin-bottom: 16px"
      />

      <el-card class="driver-card">
        <template #header>
          <div class="card-header">
            <span>驱动程序列表</span>
            <el-tag v-if="drivers.length > 0" type="info">
              {{ filteredDrivers.length }} / {{ drivers.length }} 个驱动
            </el-tag>
          </div>
        </template>

        <div v-if="loading" class="loading">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>正在加载...</span>
        </div>

        <el-empty v-else-if="drivers.length === 0 && !scanning" description="点击「扫描驱动」按钮开始搜索" />

        <el-table
          v-else
          :data="filteredDrivers"
          @selection-change="handleSelectionChange"
          style="width: 100%"
          stripe
        >
          <el-table-column type="selection" width="55" />
          <el-table-column prop="name" label="设备名称" min-width="180" />
          <el-table-column prop="description" label="设备描述" min-width="200" />
          <el-table-column prop="category" label="分类" width="100">
            <template #default="scope">
              <el-tag :type="getCategoryTagType(scope.row.category)" size="small">
                {{ getCategoryName(scope.row.category) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'OK' ? 'success' : 'warning'" size="small">
                {{ scope.row.status || '未知' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="manufacturer" label="制造商" min-width="120" />
        </el-table>
      </el-card>

      <el-card class="info-card">
        <template #header>
          <span>使用说明</span>
        </template>
        <ul>
          <li>点击"扫描驱动"按钮列出系统中所有已安装的驱动</li>
          <li>使用上方的分类标签筛选特定类型的驱动</li>
          <li>勾选要卸载的驱动，然后点击"卸载选中"</li>
          <li><strong>注意：卸载驱动需要管理员权限</strong></li>
          <li><strong>卸载后需要重启电脑才能生效</strong></li>
          <li>误删驱动可能导致相关功能完全丧失，请谨慎操作</li>
        </ul>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Search, Delete, Loading } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { invoke } from '@tauri-apps/api/core'

const drivers = ref([])
const selectedDrivers = ref([])
const scanning = ref(false)
const uninstalling = ref(false)
const loading = ref(false)
const message = ref('')
const messageType = ref('info')
const selectedCategory = ref('')

// 分类关键词映射
const categoryKeywords = {
  bluetooth: ['bluetooth', 'bth', '蓝牙', 'bthci'],
  cpu: ['cpu', 'processor', 'intel', 'amd', '处理器', 'cpu driver', '核心处理器'],
  gpu: ['gpu', 'graphics', 'video', 'display', '显卡', 'nvidia', 'amd radeon', 'intel iris', 'intel uhd'],
  network: ['network', 'ethernet', 'lan', 'wi-fi', 'wifi', 'wireless', '网卡', '网络', 'realtek', 'intel(r) ethernet'],
  audio: ['audio', 'sound', 'speaker', 'microphone', '声卡', '音频', 'realtek high definition'],
  storage: ['storage', 'disk', 'sata', 'nvme', 'scsi', '硬盘', '存储', 'controller'],
  usb: ['usb', 'universal serial bus'],
  display: ['monitor', 'display', '屏幕', '显示器', 'hid'],
}

// 为每个驱动添加分类
const categorizeDriver = (driver) => {
  const text = (driver.name + ' ' + driver.description + ' ' + driver.manufacturer).toLowerCase()

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        return category
      }
    }
  }
  return 'other'
}

const getCategoryName = (category) => {
  const names = {
    bluetooth: '蓝牙',
    cpu: 'CPU',
    gpu: '显卡',
    network: '网卡',
    audio: '声卡',
    storage: '存储',
    usb: 'USB',
    display: '显示',
    other: '其他'
  }
  return names[category] || category
}

const getCategoryTagType = (category) => {
  const types = {
    bluetooth: 'primary',
    cpu: 'warning',
    gpu: 'danger',
    network: 'success',
    audio: 'info',
    storage: 'warning',
    usb: 'info',
    display: 'info',
    other: 'info'
  }
  return types[category] || 'info'
}

// 过滤后的驱动列表
const filteredDrivers = computed(() => {
  if (!selectedCategory.value) {
    return drivers.value
  }
  return drivers.value.filter(driver => driver.category === selectedCategory.value)
})

const handleCategoryChange = () => {
  selectedDrivers.value = []
}

const scanDrivers = async () => {
  scanning.value = true
  loading.value = true
  message.value = ''

  try {
    const result = await invoke('list_bluetooth_drivers')

    // 为每个驱动添加分类
    drivers.value = result.map(driver => ({
      ...driver,
      category: categorizeDriver(driver)
    }))

    message.value = `扫描完成，找到 ${result.length} 个驱动`
    messageType.value = 'success'
  } catch (error) {
    console.error('扫描失败:', error)
    message.value = `扫描失败: ${error}`
    messageType.value = 'error'
  } finally {
    scanning.value = false
    loading.value = false
  }
}

const handleSelectionChange = (selection) => {
  selectedDrivers.value = selection
}

const uninstallSelected = async () => {
  if (selectedDrivers.value.length === 0) {
    ElMessage.warning('请选择要卸载的驱动')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确定要卸载选中的 ${selectedDrivers.value.length} 个驱动吗？`,
      '确认卸载',
      {
        confirmButtonText: '确定卸载',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )

    uninstalling.value = true
    message.value = '正在卸载驱动...'
    messageType.value = 'info'

    const results = []
    const total = selectedDrivers.value.length

    for (let i = 0; i < selectedDrivers.value.length; i++) {
      const driver = selectedDrivers.value[i]
      message.value = `正在卸载 ${i + 1}/${total}: ${driver.name}`

      try {
        const result = await invoke('uninstall_driver', { driverId: driver.id })
        results.push({ name: driver.name, success: true, message: result })
        ElMessage.success(`「${driver.name}」卸载成功`)
      } catch (error) {
        results.push({ name: driver.name, success: false, message: error })
        ElMessage.error(`「${driver.name}」卸载失败: ${error}`)
      }
    }

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    if (failCount > 0) {
      message.value = `卸载完成：成功 ${successCount} 个，失败 ${failCount} 个。失败详情：${results.filter(r => !r.success).map(r => r.name).join(', ')}`
      messageType.value = 'warning'
    } else {
      message.value = `成功卸载 ${successCount} 个驱动。卸载后需要重启电脑才能生效。`
      messageType.value = 'success'
    }

    // 清除选择
    selectedDrivers.value = []
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(`卸载失败: ${error}`)
      message.value = `卸载失败: ${error}`
      messageType.value = 'error'
    }
  } finally {
    uninstalling.value = false
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.app-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px;
}

.header {
  text-align: center;
  color: white;
  margin-bottom: 24px;
}

.header h1 {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 14px;
  opacity: 0.9;
}

.content {
  max-width: 1200px;
  margin: 0 auto;
}

.toolbar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  align-items: center;
}

.category-tabs {
  margin-bottom: 16px;
  overflow-x: auto;
}

.category-tabs .el-radio-group {
  flex-wrap: nowrap;
}

.category-tabs .el-radio-button {
  white-space: nowrap;
}

.driver-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  color: #909399;
}

.loading .el-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.info-card ul {
  padding-left: 20px;
  line-height: 2;
}

.info-card li {
  color: #606266;
}

.info-card li strong {
  color: #f56c6c;
}

.el-button + .el-button {
  margin-left: 0;
}
</style>
