// 混凝土参数 (GB/T 50010-2010 (2024年版))
export const concreteGrades = {
  C15: { ft: 0.78 },
  C20: { ft: 1.10 },
  C25: { ft: 1.48 },
  C30: { ft: 1.61 },
  C35: { ft: 1.74 },
  C40: { ft: 1.83 },
  C45: { ft: 1.91 },
  C50: { ft: 1.98 },
  C55: { ft: 2.04 },
  C60: { ft: 2.09 },
  C65: { ft: 2.14 },
  C70: { ft: 2.18 },
  C75: { ft: 2.22 },
  C80: { ft: 2.25 }
}

// 钢筋参数
export const rebarGrades = {
  HPB300: { fy: 270, symbol: 'Φ' },
  HRB335: { fy: 300, symbol: 'Φ' },
  HRB400: { fy: 360, symbol: 'Φ' },
  HRB500: { fy: 435, symbol: 'Φ' }
}

// 计算钢筋面积 (mm²)
export function calcRebarArea(diameter, count) {
  const r = diameter / 2
  return Math.PI * r * r * count
}

// ==================== 梁配筋率计算 ====================
// 支持多排上下部钢筋
export function calcBeamRebarRatio(params) {
  const { b, h, concrete, rebar, cover = 25, bottomRows, topRows } = params

  const ft = concreteGrades[concrete]?.ft || 1.61
  const fy = rebarGrades[rebar]?.fy || 360

  // 计算有效高度 h0（按第一排受拉钢筋中心计算）
  // 单排：h0 = h - 保护层 - d1/2
  // 双排：h0 = h - 保护层 - d1 - d2/2
  let h0 = h - cover
  if (bottomRows && bottomRows.length > 0) {
    // 第一排钢筋半径
    h0 -= bottomRows[0].diameter / 2
    // 后续各排钢筋直径
    for (let i = 1; i < bottomRows.length; i++) {
      h0 -= bottomRows[i].diameter
    }
  }

  // 计算受拉钢筋面积（下部钢筋各排之和）
  let AsBottom = 0
  const bottomDetails = []
  if (bottomRows) {
    for (const row of bottomRows) {
      const area = calcRebarArea(row.diameter, row.count)
      AsBottom += area
      bottomDetails.push({ count: row.count, diameter: row.diameter, area })
    }
  }

  // 计算受压钢筋面积（上部钢筋各排之和）
  let AsTop = 0
  const topDetails = []
  if (topRows) {
    for (const row of topRows) {
      const area = calcRebarArea(row.diameter, row.count)
      AsTop += area
      topDetails.push({ count: row.count, diameter: row.diameter, area })
    }
  }

  // 总钢筋面积
  const As = AsBottom + AsTop

  // 受拉钢筋配筋率（按有效高度计算）
  const rhoBottom = (AsBottom / (b * h0)) * 100
  // 受压钢筋配筋率（按有效高度计算）
  const rhoTop = (AsTop / (b * h0)) * 100
  // 总配筋率
  const rho = ((AsBottom + AsTop) / (b * h0)) * 100

  // 最小配筋率 (GB/T 50010-2024 第8.5.1条) - 针对受拉钢筋
  const rhoMin = Math.max(0.2, (0.45 * ft / fy) * 100)

  // 计算每排最大根数（根据净间距要求 ≥25mm 且 ≥钢筋直径）
  const usableWidth = b - 2 * cover
  const maxRebarsPerRow = (rowDiameter) => {
    if (rowDiameter <= 0) return 0
    const spacing = Math.max(rowDiameter, 25)  // 净间距应≥钢筋直径且≥25mm
    return Math.floor(usableWidth / spacing) + 1
  }

  return {
    rho: rho.toFixed(3),
    rhoBottom: rhoBottom.toFixed(3),
    rhoTop: rhoTop.toFixed(3),
    rhoMin: rhoMin.toFixed(3),
    isValid: rhoBottom >= rhoMin,  // 受拉钢筋需满足最小配筋率
    As,
    h0: h0.toFixed(1),
    bottomDetails,
    topDetails,
    AsBottom: AsBottom.toFixed(1),
    AsTop: AsTop.toFixed(1),
    maxRebarsPerRow,
    usableWidth
  }
}

// ==================== 板配筋率计算 ====================
export function calcSlabRebarRatio(params) {
  const { thickness, concrete, rebar, rebarDiameter, rebarSpacing } = params

  // 每米宽度钢筋面积 (mm²/m)
  const As = (Math.PI * Math.pow(rebarDiameter / 2, 2)) * (1000 / rebarSpacing)

  // 配筋率
  const rho = (As / (1000 * thickness)) * 100

  // 最小配筋率 (GB/T 50010-2024 第8.5.1条)
  // 板类受弯构件：max(0.15%, 0.45ft/fy%)
  const ft = concreteGrades[concrete]?.ft || 1.61
  const fy = rebarGrades[rebar]?.fy || 360
  const rhoMin = Math.max(0.15, (0.45 * ft / fy) * 100)

  return {
    rho: rho.toFixed(3),
    rhoMin: rhoMin.toFixed(3),
    isValid: rho >= rhoMin,
    As,
    perMeter: true
  }
}

// ==================== 墙配筋率计算 ====================
export function calcWallRebarRatio(params) {
  const { thickness, seismicLevel = '4', horizontalDiameter, horizontalSpacing, verticalDiameter, verticalSpacing } = params

  // 水平分布钢筋
  const AsH = (Math.PI * Math.pow(horizontalDiameter / 2, 2)) * (1000 / horizontalSpacing)
  const rhoH = (AsH / (1000 * thickness)) * 100

  // 竖向分布钢筋
  const AsV = (Math.PI * Math.pow(verticalDiameter / 2, 2)) * (1000 / verticalSpacing)
  const rhoV = (AsV / (1000 * thickness)) * 100

  // 最小配筋率 (GB/T 50010-2024 第9.4.4条)
  // 2024版标准：所有剪力墙分布钢筋最小配筋率均不应小于 0.25%
  const rhoMinH = 0.25
  const rhoMinV = 0.25

  return {
    rhoH: rhoH.toFixed(3),
    rhoV: rhoV.toFixed(3),
    rhoMinH: rhoMinH.toFixed(3),
    rhoMinV: rhoMinV.toFixed(3),
    isValidH: rhoH >= rhoMinH,
    isValidV: rhoV >= rhoMinV,
    AsH,
    AsV
  }
}

// ==================== 柱配筋率计算 ====================
// GB/T 50010-2024 第8.5.1条 表8.5.1
// 全部纵向钢筋最小配筋率(%)
const columnRhoMinTable = {
  '一级': { 'HPB300': 0.9, 'HRB335': 0.8, 'HRB400': 0.7, 'HRB500': 0.6 },
  '二级': { 'HPB300': 0.8, 'HRB335': 0.7, 'HRB400': 0.6, 'HRB500': 0.5 },
  '三级': { 'HPB300': 0.7, 'HRB335': 0.6, 'HRB400': 0.5, 'HRB500': 0.45 },
  '四级': { 'HPB300': 0.6, 'HRB335': 0.6, 'HRB400': 0.55, 'HRB500': 0.5 },
  '非抗震': { 'HPB300': 0.6, 'HRB335': 0.6, 'HRB400': 0.55, 'HRB500': 0.5 }
}

export function calcColumnRebarRatio(params) {
  const { b, h, rebarCount, rebarDiameter, rebarGrade = 'HRB400', seismicLevel = '四级' } = params

  // 纵筋面积
  const As = calcRebarArea(rebarDiameter, rebarCount)

  // 配筋率
  const rho = (As / (b * h)) * 100

  // 全部纵向钢筋最小配筋率 (GB/T 50010-2024 第8.5.1条 表8.5.1)
  const rhoMin = columnRhoMinTable[seismicLevel]?.[rebarGrade] || 0.55

  // 一侧纵向钢筋最小配筋率 (固定值 0.2%)
  const rhoMinOneSide = 0.20

  // 计算一侧配筋率（假设纵筋均匀布置，一侧为总钢筋的约一半）
  // 简化计算：一侧配筋率 = 总配筋率 / 2
  const rhoOneSide = rho / 2

  const isValid = rho >= rhoMin && rhoOneSide >= rhoMinOneSide

  return {
    rho: rho.toFixed(3),
    rhoMin: rhoMin.toFixed(3),
    rhoMinOneSide: rhoMinOneSide.toFixed(2),
    rhoOneSide: rhoOneSide.toFixed(3),
    isValid: isValid,
    isValidTotal: rho >= rhoMin,
    isValidOneSide: rhoOneSide >= rhoMinOneSide,
    As
  }
}

// ==================== 承台配筋率计算 ====================
export function calcFootingRebarRatio(params) {
  const { width, height, inputType, rebarCount, rebarSpacing, rebarDiameter, cover = 50 } = params

  // 有效高度：高度 - 保护层厚度 - 钢筋半径（更精确）
  const h0 = height - cover - rebarDiameter / 2

  // 钢筋中心到边缘距离 = 保护层 + 钢筋半径
  const edgeDistance = cover + rebarDiameter / 2

  // 钢筋根数
  let actualRebars, actualSpacing
  if (inputType === 'spacing') {
    // 按间距计算：考虑钢筋不能布置在边缘
    // 可布置区域 = 宽度 - 2 × 边缘距离
    // 根数 = 可布置区域 / 间距 + 1
    const usableWidth = width - 2 * edgeDistance
    actualRebars = Math.floor(usableWidth / rebarSpacing) + 1
    actualSpacing = usableWidth / (actualRebars - 1)
  } else {
    // 按根数计算：实际间距 = 可布置区域 / (根数 - 1)
    const usableWidth = width - 2 * edgeDistance
    actualRebars = rebarCount
    actualSpacing = rebarCount > 1 ? usableWidth / (rebarCount - 1) : width
  }

  // 钢筋面积
  const As = calcRebarArea(rebarDiameter, actualRebars)

  // 配筋率
  const rho = (As / (width * h0)) * 100

  // 最小配筋率 (GB/T 50010-2010 (2024年版))
  const rhoMin = 0.15

  // 钢筋间距校验（不宜大于200mm）
  const spacingWarning = actualSpacing > 200

  return {
    rho: rho.toFixed(3),
    rhoMin: rhoMin.toFixed(3),
    isValid: rho >= rhoMin,
    As,
    h0: h0.toFixed(1),
    actualRebars,
    actualSpacing: actualSpacing.toFixed(1),
    spacingWarning
  }
}

// ==================== 桩基配筋率计算 ====================
// 依据：《建筑桩基技术规范》JGJ 94-2008 第4.1.1条
export function calcPileRebarRatio(params) {
  const { pileDiameter, concrete, rebarGrade, rebarCount, rebarDiameter, cover = 50 } = params

  // 桩身截面面积
  const pileArea = Math.PI * Math.pow(pileDiameter / 2, 2)

  // 纵筋面积
  const As = calcRebarArea(rebarDiameter, rebarCount)

  // 配筋率 (桩基配筋率按桩身截面积计算)
  const rho = (As / pileArea) * 100

  // 最小配筋率 (JGJ 94-2008 第4.1.1条：不宜小于0.2%)
  const rhoMin = 0.20

  // 纵筋间距校验（不宜大于200mm）
  // 简化计算：按圆周长计算平均间距
  const perimeter = Math.PI * (pileDiameter - 2 * cover)
  const actualSpacing = rebarCount > 1 ? perimeter / rebarCount : perimeter
  const spacingWarning = actualSpacing > 200

  return {
    rho: rho.toFixed(3),
    rhoMin: rhoMin.toFixed(3),
    isValid: rho >= rhoMin,
    As,
    pileArea: pileArea.toFixed(1),
    actualSpacing: actualSpacing.toFixed(1),
    spacingWarning
  }
}
