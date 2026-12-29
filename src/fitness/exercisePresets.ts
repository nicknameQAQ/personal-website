type ExerciseDemo = {
  url: string
  title: string
  author: string
  sourceUrl: string
  license: string
  licenseUrl?: string
  changes?: string
}

type ExercisePreset = {
  id: string
  name: string
  targetMuscle: string
  tips: string
  datasetDemoFile: string
  demo?: ExerciseDemo
}

type ExerciseGroup = {
  name: string
  exercises: readonly ExercisePreset[]
}

// 此提交的 data/exercises.json 提供原仓库演示文件的对应关系，站内要领为自行编写。
export const EXERCISE_DATASET_DEMOS = 'https://github.com/Devillmy/exercises-dataset-zh/blob/c335dbc6c9f21d70e585ebffec2481496c059b92/videos/'

export const EXERCISE_GROUPS: readonly ExerciseGroup[] = [
  {
    name: '胸',
    exercises: [
      {
        id: 'barbell-bench-press', name: '杠铃平板卧推', targetMuscle: '胸大肌',
        datasetDemoFile: '0025-EIeI8Vf.gif',
        tips: '双脚踩稳地面，肩胛贴稳卧推凳。控制杠铃下放到胸前，再向上推起。',
        demo: {
          url: '/fitness/barbell-bench-press.gif', title: 'Bench press - exercise demonstration video.webm',
          author: 'FitnessScape', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bench_press_-_exercise_demonstration_video.webm',
          license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', changes: '缩放并转为 GIF',
        },
      },
      {
        id: 'incline-dumbbell-press', name: '上斜哑铃卧推', targetMuscle: '胸大肌上部',
        datasetDemoFile: '0314-ns0SIbU.gif',
        tips: '坐稳上斜凳，双手将哑铃推至胸口上方。缓慢下放，手腕保持自然对齐。',
      },
      {
        id: 'push-up', name: '俯卧撑', targetMuscle: '胸大肌、肱三头肌',
        datasetDemoFile: '0662-I4hDWkc.gif',
        tips: '手掌撑稳，头、躯干和腿保持在一条线上。屈肘让胸口接近地面，再推回起点。',
        demo: {
          url: '/fitness/push-up.gif', title: 'Pushups.gif', author: 'Wensceslao',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pushups.gif',
          license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        },
      },
    ],
  },
  {
    name: '背',
    exercises: [
      {
        id: 'lat-pulldown', name: '高位下拉', targetMuscle: '背阔肌',
        datasetDemoFile: '2330-LEprlgG.gif',
        tips: '固定大腿，坐直并微微后倾。肘部向下带动横杆到上胸前，控制横杆回升。',
      },
      {
        id: 'seated-cable-row', name: '坐姿绳索划船', targetMuscle: '背阔肌、中背',
        datasetDemoFile: '0861-fUBheHs.gif',
        tips: '双脚踩稳，保持躯干稳定。让肘部向后把手柄拉向腹部，再缓慢伸臂。',
      },
      {
        id: 'pull-up', name: '引体向上', targetMuscle: '背阔肌、肱二头肌',
        datasetDemoFile: '0652-lBDjFxJ.gif',
        tips: '双手握稳单杠，收紧躯干，向下拉肘带动身体上升。缓慢回落，避免靠摆腿借力。',
        demo: {
          url: '/fitness/pull-up.gif', title: 'Pullup.gif', author: 'Extremistpullup（英语维基百科）',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pullup.gif',
          license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        },
      },
    ],
  },
  {
    name: '肩',
    exercises: [
      {
        id: 'seated-dumbbell-press', name: '坐姿哑铃肩推', targetMuscle: '三角肌前束、中束',
        datasetDemoFile: '0405-znQUdHY.gif',
        tips: '坐稳并让哑铃停在肩旁，向头顶上方推起。控制下放，避免腰部过度后仰。',
      },
      {
        id: 'dumbbell-lateral-raise', name: '哑铃侧平举', targetMuscle: '三角肌中束',
        datasetDemoFile: '0334-DsgkuIt.gif',
        tips: '肘部微弯，手臂向身体两侧抬起，接近肩高后缓慢下放。保持躯干稳定。',
      },
      {
        id: 'dumbbell-reverse-fly', name: '哑铃反向飞鸟', targetMuscle: '三角肌后束',
        datasetDemoFile: '0383-EAs3xL9.gif',
        tips: '屈髋前倾，背部保持自然，肘部微弯。将双臂向两侧打开，再控制回落。',
      },
    ],
  },
  {
    name: '大腿和小腿',
    exercises: [
      {
        id: 'barbell-squat', name: '杠铃深蹲', targetMuscle: '股四头肌、臀大肌',
        datasetDemoFile: '0043-qXTaZnJ.gif',
        tips: '双脚踩稳，屈髋屈膝下蹲，膝盖朝脚尖方向。保持躯干稳定，踩地站起。',
      },
      {
        id: 'leg-press-45', name: '45° 腿举', targetMuscle: '股四头肌、臀大肌',
        datasetDemoFile: '1463-2Qh2J1e.gif',
        tips: '背部和臀部贴稳靠垫，双脚踩住踏板。屈膝缓慢下放，再用脚掌把踏板推出。',
      },
      {
        id: 'seated-calf-raise', name: '坐姿提踵', targetMuscle: '比目鱼肌',
        datasetDemoFile: '0594-bOOdeyc.gif',
        tips: '前脚掌踩稳踏板，缓慢抬起脚跟，再控制脚跟下降。避免用反弹带动负重。',
      },
    ],
  },
  {
    name: '臀和大腿后侧',
    exercises: [
      {
        id: 'barbell-romanian-deadlift', name: '杠铃罗马尼亚硬拉', targetMuscle: '腘绳肌、臀大肌',
        datasetDemoFile: '0085-wQ2c4XD.gif',
        tips: '膝盖微弯，臀部向后移，让杠铃沿腿下落。感到大腿后侧拉伸后，伸髋站直。',
      },
      {
        id: 'barbell-glute-bridge', name: '杠铃臀桥', targetMuscle: '臀大肌',
        datasetDemoFile: '1409-qKBpF7I.gif',
        tips: '仰卧屈膝，双脚踩地，杠铃垫稳在髋部。收紧臀部抬髋，再平稳下放。',
      },
      {
        id: 'seated-leg-curl', name: '坐姿腿弯举', targetMuscle: '腘绳肌',
        datasetDemoFile: '0599-Zg3XY7P.gif',
        tips: '调整座椅，让膝关节与器械转轴对齐。弯曲膝盖带动滚垫向后，再缓慢还原。',
      },
    ],
  },
  {
    name: '手臂',
    exercises: [
      {
        id: 'dumbbell-biceps-curl', name: '哑铃弯举', targetMuscle: '肱二头肌',
        datasetDemoFile: '0294-NbVPDMW.gif',
        tips: '上臂贴近身体，掌心向上，屈肘举起哑铃。控制下放，避免用身体摆动借力。',
        demo: {
          url: '/fitness/dumbbell-biceps-curl.gif', title: 'Biceps curl-CDC strength training for older adults.gif', author: '美国疾病控制与预防中心（CDC）',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Biceps_curl-CDC_strength_training_for_older_adults.gif',
          license: '美国公有领域',
        },
      },
      {
        id: 'dumbbell-hammer-curl', name: '哑铃锤式弯举', targetMuscle: '肱肌、肱桡肌',
        datasetDemoFile: '0313-slDvUAU.gif',
        tips: '掌心相对，手腕保持自然。上臂贴近身侧，屈肘举起哑铃后缓慢放下。',
      },
      {
        id: 'v-bar-triceps-pushdown', name: 'V 杆绳索下压', targetMuscle: '肱三头肌',
        datasetDemoFile: '0241-gAwDzB3.gif',
        tips: '肘部靠近身体并保持稳定，伸肘将 V 杆压下。让手柄缓慢回升，避免耸肩。',
      },
    ],
  },
  {
    name: '核心',
    exercises: [
      {
        id: 'plank-with-rotation', name: '转体平板支撑', targetMuscle: '腹斜肌、腹部核心',
        datasetDemoFile: '0464-CosupLu.gif',
        tips: '前臂撑地，收紧腹部。让髋部缓慢向一侧转动，回到中间后换边。',
      },
      {
        id: 'floor-crunch', name: '地面卷腹', targetMuscle: '腹直肌',
        datasetDemoFile: '0274-TFqbd8t.gif',
        tips: '仰卧屈膝，呼气时用腹部带动肩胛抬离地面。下放时保持动作平稳。',
      },
      {
        id: 'bench-lying-leg-raise', name: '凳上仰卧举腿', targetMuscle: '屈髋肌群、腹部核心',
        datasetDemoFile: '0620-WhuFnR7.gif',
        tips: '仰卧在平凳上握稳凳边，抬起双腿，再缓慢下放到腰部能保持稳定的位置。',
      },
    ],
  },
]

const presets = EXERCISE_GROUPS.flatMap(group => group.exercises)

export const exercisePresetsById = new Map(presets.map(preset => [preset.id, preset] as const))
export const exercisePresetsByName = new Map(presets.map(preset => [preset.name, preset] as const))
export const exerciseDemoCredits = new Map(presets.flatMap(({ demo }) => demo ? [[demo.url, demo] as const] : []))
