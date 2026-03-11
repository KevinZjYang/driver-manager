// 结构工程常用表格数据
// 数据来源: sourcedata/结构常用表1.xlsx

export const structureTables = {
  // 混凝土强度
  concreteStrength: {
    // 混凝土强度标准值
    standard: {
      title: '混凝土强度标准值 (N/mm²)',
      headers: ['强度种类', 'C15', 'C20', 'C25', 'C30', 'C35', 'C40', 'C45', 'C50', 'C55', 'C60', 'C65', 'C70', 'C75', 'C80'],
      data: [
        { type: '轴心抗压 f<sub>ck</sub>', values: [10, 13.4, 16.7, 20.1, 23.4, 26.8, 29.6, 32.4, 35.5, 38.5, 41.5, 44.5, 47.4, 50.2] },
        { type: '轴心抗拉 f<sub>tk</sub>', values: [1.27, 1.54, 1.78, 2.01, 2.20, 2.39, 2.51, 2.64, 2.74, 2.85, 2.93, 2.99, 3.05, 3.11] }
      ]
    },
    // 混凝土强度设计值
    design: {
      title: '混凝土强度设计值 (N/mm²)',
      headers: ['强度种类', 'C15', 'C20', 'C25', 'C30', 'C35', 'C40', 'C45', 'C50', 'C55', 'C60', 'C65', 'C70', 'C75', 'C80'],
      data: [
        { type: '轴心抗压 f<sub>c</sub>', values: [7.2, 9.6, 11.9, 14.3, 16.7, 19.1, 21.1, 23.1, 25.3, 27.5, 29.7, 31.8, 33.8, 35.9] },
        { type: '轴心抗拉 f<sub>t</sub>', values: [0.91, 1.10, 1.27, 1.43, 1.57, 1.71, 1.80, 1.89, 1.96, 2.04, 2.09, 2.14, 2.18, 2.22] }
      ]
    }
  },

  // 钢筋的计算截面面积及理论重量
  rebarArea: {
    title: '钢筋的计算截面面积及理论重量',
    headers: ['公称直径(mm)', '不同根数钢筋的计算截面面积A<sub>s</sub> (mm²)', '', '', '', '', '', '', '', '', '单根钢筋理论重量(kg/m)'],
    subHeaders: ['', '一根', '二根', '三根', '四根', '五根', '六根', '七根', '八根', '九根', ''],
    data: [
      { diameter: 6, areas: [28.3, 57, 85, 113, 141, 170, 198, 226, 255], weight: 0.222 },
      { diameter: 8, areas: [50.3, 101, 151, 201, 252, 302, 352, 402, 452], weight: 0.395 },
      { diameter: 10, areas: [78.5, 157, 236, 314, 393, 471, 550, 628, 707], weight: 0.617 },
      { diameter: 12, areas: [113.1, 226, 339, 452, 565, 679, 792, 905, 1018], weight: 0.888 },
      { diameter: 14, areas: [153.9, 308, 462, 615, 770, 924, 1078, 1232, 1385], weight: 1.208 },
      { diameter: 16, areas: [201.1, 402, 603, 804, 1005, 1206, 1407, 1608, 1810], weight: 1.578 },
      { diameter: 18, areas: [254.5, 509, 763, 1018, 1272, 1527, 1781, 2036, 2290], weight: 1.998 },
      { diameter: 20, areas: [314.2, 628, 942, 1256, 1570, 1885, 2199, 2513, 2827], weight: 2.466 },
      { diameter: 22, areas: [380.1, 760, 1140, 1520, 1900, 2281, 2661, 3041, 3421], weight: 2.984 },
      { diameter: 25, areas: [490.9, 982, 1473, 1964, 2454, 2945, 3436, 3927, 4418], weight: 3.85 },
      { diameter: 28, areas: [615.8, 1232, 1847, 2463, 3079, 3695, 4310, 4926, 5542], weight: 4.83 }
    ]
  },

  // 梁箍筋速查表
  beamStirrup: {
    title: '梁箍筋速查表',
    headers: ['箍筋配置', '双肢<span style="display:inline-block;text-align:center;vertical-align:middle"><span style="display:block;border-bottom:1px solid #000">A<sub>sv</sub></span><span style="display:block">s</span></span>(mm²)', '四肢<span style="display:inline-block;text-align:center;vertical-align:middle"><span style="display:block;border-bottom:1px solid #000">A<sub>sv</sub></span><span style="display:block">s</span></span>(mm²)'],
    data: [
      { spec: 'φ6@200', twoLeg: 0.28, fourLeg: 0.57 },
      { spec: 'φ6@150', twoLeg: 0.38, fourLeg: 0.75 },
      { spec: 'φ6@100', twoLeg: 0.57, fourLeg: 1.13 },
      { spec: 'φ8@200', twoLeg: 0.51, fourLeg: 1.01 },
      { spec: 'φ8@150', twoLeg: 0.67, fourLeg: 1.35 },
      { spec: 'φ8@100', twoLeg: 1.01, fourLeg: 2.02 },
      { spec: 'φ10@200', twoLeg: 0.79, fourLeg: 1.57 },
      { spec: 'φ10@150', twoLeg: 1.05, fourLeg: 2.09 },
      { spec: 'φ10@100', twoLeg: 1.57, fourLeg: 3.14 },
      { spec: 'φ12@200', twoLeg: 1.13, fourLeg: 2.26 },
      { spec: 'φ12@150', twoLeg: 1.51, fourLeg: 3.02 },
      { spec: 'φ12@100', twoLeg: 2.26, fourLeg: 4.52 }
    ]
  },

  // 梁纵向钢筋单排最大根数
  beamRebarMax: {
    title: '梁纵向钢筋单排最大根数',
    note: '注：1. 表内分数值，分子为梁上部纵筋单排最大根数，分母为梁下部钢筋单排最大根数。2. 混凝土保护层厚度为25mm。',
    headers: ['梁宽b(mm)', 'φ14', 'φ16', 'φ18', 'φ20', 'φ22', 'φ25', 'φ28'],
    data: [
      { width: 150, rebars: ['2', '2', '2', '2', '2', '2', '1/2'] },
      { width: 200, rebars: ['3/4', '3/4', '3', '3', '3', '2/3', '2/3'] },
      { width: 250, rebars: ['5', '4/5', '4/5', '4', '4', '3/4', '3'] },
      { width: 300, rebars: ['6', '5/6', '5/6', '5', '4/5', '4/5', '4'] },
      { width: 350, rebars: ['7/8', '6/7', '6/7', '6/7', '5/6', '5/6', '4/5'] },
      { width: 400, rebars: ['8/9', '8', '7/8', '7/8', '6/7', '6/7', '5/6'] },
      { width: 450, rebars: ['9/10', '9/10', '8/9', '8/9', '7/8', '6/8', '6/7'] },
      { width: 500, rebars: ['10/11', '10/11', '9/10', '9/10', '8/9', '7/9', '6/8'] },
      { width: 550, rebars: ['11/13', '11/12', '10/11', '10/11', '9/10', '8/10', '7/9'] },
      { width: 600, rebars: ['12/14', '12/13', '11/13', '11/12', '10/12', '9/11', '8/10'] }
    ]
  },

  // 柱纵向钢筋单排最大根数
  columnRebarMax: {
    title: '柱纵向钢筋单排最大根数',
    note: '注：混凝土保护层厚度为30mm。',
    headers: ['柱宽b(mm)', 'φ14', 'φ16', 'φ18', 'φ20', 'φ22', 'φ25', 'φ28'],
    data: [
      { width: 250, rebars: [3, 3, 3, 3, 3, 3, 3] },
      { width: 300, rebars: [4, 4, 4, 4, 4, 3, 3] },
      { width: 350, rebars: [5, 5, 5, 4, 4, 4, 4] },
      { width: 400, rebars: [6, 5, 5, 5, 5, 4, 5] },
      { width: 450, rebars: [6, 6, 6, 6, 6, 5, 5] },
      { width: 500, rebars: [7, 7, 7, 7, 6, 5, 6] },
      { width: 550, rebars: [8, 8, 7, 7, 7, 6, 6] },
      { width: 600, rebars: [9, 8, 8, 8, 8, 6, 7] },
      { width: 650, rebars: [10, 9, 9, 9, 8, 7, 8] },
      { width: 700, rebars: [10, 10, 10, 9, 9, 8, 8] },
      { width: 750, rebars: [11, 11, 10, 10, 10, 9, 9] },
      { width: 800, rebars: [12, 11, 11, 11, 10, 9, 10] },
      { width: 850, rebars: [13, 12, 12, 12, 11, 10, 10] },
      { width: 900, rebars: [13, 13, 13, 12, 11, 11, 11] }
    ]
  },

  // 钢筋抗震锚固长度
  anchorLength: {
    title: '钢筋抗震锚固长度',
    note: '注：三级抗震等级，最小长度大于等于250mm',
    headers: ['钢筋直径', '三级HRB335 C25', '', '', '三级HRB400 C30', '', ''],
    subHeaders: ['', '锚固长度laE', '0.4laE', '0.7laE', '锚固长度laE', '0.4laE', '0.7laE'],
    data: [
      { diameter: 8, laE: 278, fourTenths: 111, fifteenD: 195, laE2: 250, fourTenths2: 100, fifteenD2: 175 },
      { diameter: 10, laE: 347, fourTenths: 139, fifteenD: 243, laE2: 308, fourTenths2: 123, fifteenD2: 216 },
      { diameter: 12, laE: 417, fourTenths: 167, fifteenD: 292, laE2: 370, fourTenths2: 148, fifteenD2: 259 },
      { diameter: 14, laE: 486, fourTenths: 194, fifteenD: 340, laE2: 432, fourTenths2: 173, fifteenD2: 302 },
      { diameter: 16, laE: 556, fourTenths: 222, fifteenD: 389, laE2: 493, fourTenths2: 197, fifteenD2: 345 },
      { diameter: 18, laE: 625, fourTenths: 250, fifteenD: 438, laE2: 555, fourTenths2: 222, fifteenD2: 389 },
      { diameter: 20, laE: 694, fourTenths: 278, fifteenD: 486, laE2: 617, fourTenths2: 247, fifteenD2: 432 },
      { diameter: 22, laE: 764, fourTenths: 306, fifteenD: 535, laE2: 678, fourTenths2: 271, fifteenD2: 475 },
      { diameter: 25, laE: 868, fourTenths: 347, fifteenD: 608, laE2: 771, fourTenths2: 308, fifteenD2: 540 }
    ],
    concreteNote: '三级 HPB235 C25 锚固长度laE=28d，三级 HPB235 C30 锚固长度laE=25d'
  },

  // 估算参考
  estimate: {
    // 估算梁高度
    beam: {
      title: '估算梁截面 (高跨比h/L)',
      note: '注：h为梁高度，L为梁计算跨度',
      headers: ['支撑情况', '子类型', '连续', '简支', '悬臂'],
      data: [
        { category: '整体肋型梁', subType: '主梁', continuous: '1/15', simply: '1/12', cantilever: '1/6' },
        { category: '整体肋型梁', subType: '次梁', continuous: '1/25', simply: '1/20', cantilever: '1/8' },
        { category: '独立梁', subType: '', continuous: '1/15', simply: '1/12', cantilever: '1/6' }
      ],
      extra: '为降低高度便于管道通过，可以做扁梁，1/10~1/18 ≥ 400mm'
    },
    // 估算板厚度
    slab: {
      title: '估算板厚度',
      note: '注：h为板厚度，L为板短边跨度',
      headers: ['支撑情况', '子类型', '连续', '简支'],
      data: [
        { category: '单向板', subType: '', continuous: '1/40', simply: '1/35' },
        { category: '双向板', subType: '', continuous: '1/45 1/35 1/38', simply: '1/40' },
        { category: '悬臂板', subType: '', continuous: '1/12', simply: '' },
        { category: '梯板', subType: '', continuous: '1/30', simply: '' },
        { category: '无梁楼盖', subType: '有柱帽', continuous: '1/35', simply: '' },
        { category: '无梁楼盖', subType: '无柱帽', continuous: '1/30', simply: '' }
      ]
    },
    // 板宽1000mm内钢筋截面面积
    slabRebar: {
      title: '板宽b=1000mm内各种钢筋间距时钢筋截面面积 (mm²)',
      headers: ['钢筋间距(mm)', 'φ6', '6/8', 'φ8', '8/10', 'φ10', '10/12', 'φ12', '12/14', 'φ14', '14/16', 'φ16'],
      note: '注：表中钢筋直径中的6/8、8/10.....等系指两种直径的钢筋间隔放置。',
      data: [
        { spacing: 70, a6: 404, a6a8: 561, a8: 719, a8a10: 920, a10: 1121, a10a12: 1369, a12: 1616, a12a14: 1908, a14: 2199, a14a16: 2536, a16: 2872 },
        { spacing: 75, a6: 377, a6a8: 524, a8: 671, a8a10: 859, a10: 1047, a10a12: 1277, a12: 1508, a12a14: 1780, a14: 2053, a14a16: 2367, a16: 2681 },
        { spacing: 80, a6: 354, a6a8: 491, a8: 629, a8a10: 805, a10: 981, a10a12: 1198, a12: 1414, a12a14: 1669, a14: 1924, a14a16: 2218, a16: 2513 },
        { spacing: 85, a6: 333, a6a8: 462, a8: 592, a8a10: 758, a10: 924, a10a12: 1127, a12: 1331, a12a14: 1571, a14: 1811, a14a16: 2088, a16: 2365 },
        { spacing: 90, a6: 314, a6a8: 437, a8: 559, a8a10: 716, a10: 872, a10a12: 1064, a12: 1257, a12a14: 1484, a14: 1710, a14a16: 1972, a16: 2234 },
        { spacing: 95, a6: 298, a6a8: 414, a8: 529, a8a10: 678, a10: 826, a10a12: 1008, a12: 1190, a12a14: 1405, a14: 1620, a14a16: 1868, a16: 2116 },
        { spacing: 100, a6: 283, a6a8: 393, a8: 503, a8a10: 644, a10: 785, a10a12: 958, a12: 1131, a12a14: 1335, a14: 1539, a14a16: 1775, a16: 2011 },
        { spacing: 110, a6: 257, a6a8: 357, a8: 457, a8a10: 585, a10: 714, a10a12: 871, a12: 1028, a12a14: 1214, a14: 1399, a14a16: 1614, a16: 1828 },
        { spacing: 120, a6: 236, a6a8: 327, a8: 419, a8a10: 537, a10: 654, a10a12: 798, a12: 942, a12a14: 1112, a14: 1283, a14a16: 1480, a16: 1676 },
        { spacing: 125, a6: 226, a6a8: 314, a8: 402, a8a10: 515, a10: 628, a10a12: 766, a12: 905, a12a14: 1068, a14: 1232, a14a16: 1420, a16: 1608 },
        { spacing: 130, a6: 218, a6a8: 302, a8: 387, a8a10: 495, a10: 604, a10a12: 737, a12: 870, a12a14: 1027, a14: 1184, a14a16: 1366, a16: 1547 },
        { spacing: 140, a6: 202, a6a8: 281, a8: 359, a8a10: 460, a10: 561, a10a12: 684, a12: 808, a12a14: 954, a14: 1100, a14a16: 1268, a16: 1436 },
        { spacing: 150, a6: 189, a6a8: 262, a8: 335, a8a10: 429, a10: 523, a10a12: 639, a12: 754, a12a14: 890, a14: 1026, a14a16: 1183, a16: 1340 },
        { spacing: 160, a6: 177, a6a8: 246, a8: 314, a8a10: 403, a10: 491, a10a12: 599, a12: 707, a12a14: 834, a14: 962, a14a16: 1110, a16: 1257 },
        { spacing: 170, a6: 166, a6a8: 231, a8: 296, a8a10: 379, a10: 462, a10a12: 564, a12: 665, a12a14: 786, a14: 906, a14a16: 1044, a16: 1183 },
        { spacing: 180, a6: 157, a6a8: 218, a8: 279, a8a10: 358, a10: 436, a10a12: 532, a12: 628, a12a14: 742, a14: 855, a14a16: 985, a16: 1117 },
        { spacing: 190, a6: 149, a6a8: 207, a8: 265, a8a10: 339, a10: 413, a10a12: 504, a12: 595, a12a14: 702, a14: 810, a14a16: 934, a16: 1058 },
        { spacing: 200, a6: 141, a6a8: 196, a8: 251, a8a10: 322, a10: 393, a10a12: 479, a12: 565, a12a14: 668, a14: 770, a14a16: 888, a16: 1005 },
        { spacing: 220, a6: 129, a6a8: 178, a8: 228, a8a10: 292, a10: 357, a10a12: 436, a12: 514, a12a14: 607, a14: 700, a14a16: 807, a16: 914 },
        { spacing: 240, a6: 118, a6a8: 164, a8: 209, a8a10: 268, a10: 327, a10a12: 399, a12: 471, a12a14: 556, a14: 641, a14a16: 740, a16: 838 },
        { spacing: 250, a6: 113, a6a8: 157, a8: 201, a8a10: 258, a10: 314, a10a12: 385, a12: 452, a12a14: 534, a14: 616, a14a16: 710, a16: 804 },
        { spacing: 260, a6: 109, a6a8: 151, a8: 193, a8a10: 248, a10: 302, a10a12: 368, a12: 435, a12a14: 514, a14: 592, a14a16: 682, a16: 773 },
        { spacing: 280, a6: 101, a6a8: 140, a8: 180, a8a10: 230, a10: 281, a10a12: 342, a12: 404, a12a14: 477, a14: 550, a14a16: 634, a16: 718 },
        { spacing: 300, a6: 94, a6a8: 131, a8: 168, a8a10: 215, a10: 262, a10a12: 320, a12: 377, a12a14: 445, a14: 513, a14a16: 592, a16: 670 }
      ]
    }
  }
}

export default structureTables
