type ExerciseDemo = {
  url: string
  sourceUrl: string
}

type ExercisePreset = {
  id: string
  name: string
  targetMuscle: string
  tips: string
  datasetDemoFile: string
  demo: ExerciseDemo
}

type ExerciseGroup = {
  name: string
  exercises: readonly ExercisePreset[]
}

// 此提交的 data/exercises.json 提供原仓库演示文件的对应关系，站内要领为自行编写。
export const EXERCISE_DATASET_DEMOS = 'https://github.com/Devillmy/exercises-dataset-zh/blob/c335dbc6c9f21d70e585ebffec2481496c059b92/videos/'

function makePreset(
  id: string,
  name: string,
  targetMuscle: string,
  datasetDemoFile: string,
  tips: string,
): ExercisePreset {
  return {
    id,
    name,
    targetMuscle,
    datasetDemoFile,
    tips,
    demo: {
      url: `/fitness/${id}.gif`,
      sourceUrl: EXERCISE_DATASET_DEMOS + datasetDemoFile,
    },
  }
}

export const EXERCISE_GROUPS: readonly ExerciseGroup[] = [
  {
    name: '胸',
    exercises: [
      makePreset(
        'barbell-bench-press',
        '杠铃平板卧推',
        '胸大肌',
        '0025-EIeI8Vf.gif',
        '双脚踩稳地面，肩胛贴稳卧推凳。控制杠铃下放到胸前，再向上推起。',
      ),
      makePreset(
        'incline-dumbbell-press',
        '上斜哑铃卧推',
        '胸大肌上部',
        '0314-ns0SIbU.gif',
        '坐稳上斜凳，双手将哑铃推至胸口上方。缓慢下放，手腕保持自然对齐。',
      ),
      makePreset(
        'push-up',
        '俯卧撑',
        '胸大肌、肱三头肌',
        '0662-I4hDWkc.gif',
        '手掌撑稳，头、躯干和腿保持在一条线上。屈肘让胸口接近地面，再推回起点。',
      ),
    ],
  },
  {
    name: '背',
    exercises: [
      makePreset(
        'lat-pulldown',
        '高位下拉',
        '背阔肌',
        '2330-LEprlgG.gif',
        '固定大腿，坐直并微微后倾。肘部向下带动横杆到上胸前，控制横杆回升。',
      ),
      makePreset(
        'seated-cable-row',
        '坐姿绳索划船',
        '背阔肌、中背',
        '0861-fUBheHs.gif',
        '双脚踩稳，保持躯干稳定。让肘部向后把手柄拉向腹部，再缓慢伸臂。',
      ),
      makePreset(
        'pull-up',
        '引体向上',
        '背阔肌、肱二头肌',
        '0652-lBDjFxJ.gif',
        '双手握稳单杠，收紧躯干，向下拉肘带动身体上升。缓慢回落，避免靠摆腿借力。',
      ),
    ],
  },
  {
    name: '肩',
    exercises: [
      makePreset(
        'seated-dumbbell-press',
        '坐姿哑铃肩推',
        '三角肌前束、中束',
        '0405-znQUdHY.gif',
        '坐稳并让哑铃停在肩旁，向头顶上方推起。控制下放，避免腰部过度后仰。',
      ),
      makePreset(
        'dumbbell-lateral-raise',
        '哑铃侧平举',
        '三角肌中束',
        '0334-DsgkuIt.gif',
        '肘部微弯，手臂向身体两侧抬起，接近肩高后缓慢下放。保持躯干稳定。',
      ),
      makePreset(
        'dumbbell-reverse-fly',
        '哑铃反向飞鸟',
        '三角肌后束',
        '0383-EAs3xL9.gif',
        '屈髋前倾，背部保持自然，肘部微弯。将双臂向两侧打开，再控制回落。',
      ),
    ],
  },
  {
    name: '大腿和小腿',
    exercises: [
      makePreset(
        'barbell-squat',
        '杠铃深蹲',
        '股四头肌、臀大肌',
        '0043-qXTaZnJ.gif',
        '双脚踩稳，屈髋屈膝下蹲，膝盖朝脚尖方向。保持躯干稳定，踩地站起。',
      ),
      makePreset(
        'leg-press-45',
        '45° 腿举',
        '股四头肌、臀大肌',
        '1463-2Qh2J1e.gif',
        '背部和臀部贴稳靠垫，双脚踩住踏板。屈膝缓慢下放，再用脚掌把踏板推出。',
      ),
      makePreset(
        'seated-calf-raise',
        '坐姿提踵',
        '比目鱼肌',
        '0594-bOOdeyc.gif',
        '前脚掌踩稳踏板，缓慢抬起脚跟，再控制脚跟下降。避免用反弹带动负重。',
      ),
    ],
  },
  {
    name: '臀和大腿后侧',
    exercises: [
      makePreset(
        'barbell-romanian-deadlift',
        '杠铃罗马尼亚硬拉',
        '腘绳肌、臀大肌',
        '0085-wQ2c4XD.gif',
        '膝盖微弯，臀部向后移，让杠铃沿腿下落。感到大腿后侧拉伸后，伸髋站直。',
      ),
      makePreset(
        'barbell-glute-bridge',
        '杠铃臀桥',
        '臀大肌',
        '1409-qKBpF7I.gif',
        '仰卧屈膝，双脚踩地，杠铃垫稳在髋部。收紧臀部抬髋，再平稳下放。',
      ),
      makePreset(
        'seated-leg-curl',
        '坐姿腿弯举',
        '腘绳肌',
        '0599-Zg3XY7P.gif',
        '调整座椅，让膝关节与器械转轴对齐。弯曲膝盖带动滚垫向后，再缓慢还原。',
      ),
    ],
  },
  {
    name: '手臂',
    exercises: [
      makePreset(
        'dumbbell-biceps-curl',
        '哑铃弯举',
        '肱二头肌',
        '0294-NbVPDMW.gif',
        '上臂贴近身体，掌心向上，屈肘举起哑铃。控制下放，避免用身体摆动借力。',
      ),
      makePreset(
        'dumbbell-hammer-curl',
        '哑铃锤式弯举',
        '肱肌、肱桡肌',
        '0313-slDvUAU.gif',
        '掌心相对，手腕保持自然。上臂贴近身侧，屈肘举起哑铃后缓慢放下。',
      ),
      makePreset(
        'v-bar-triceps-pushdown',
        'V 杆绳索下压',
        '肱三头肌',
        '0241-gAwDzB3.gif',
        '肘部靠近身体并保持稳定，伸肘将 V 杆压下。让手柄缓慢回升，避免耸肩。',
      ),
    ],
  },
  {
    name: '核心',
    exercises: [
      makePreset(
        'plank-with-rotation',
        '转体平板支撑',
        '腹斜肌、腹部核心',
        '0464-CosupLu.gif',
        '前臂撑地，收紧腹部。让髋部缓慢向一侧转动，回到中间后换边。',
      ),
      makePreset(
        'floor-crunch',
        '地面卷腹',
        '腹直肌',
        '0274-TFqbd8t.gif',
        '仰卧屈膝，呼气时用腹部带动肩胛抬离地面。下放时保持动作平稳。',
      ),
      makePreset(
        'bench-lying-leg-raise',
        '凳上仰卧举腿',
        '屈髋肌群、腹部核心',
        '0620-WhuFnR7.gif',
        '仰卧在平凳上握稳凳边，抬起双腿，再缓慢下放到腰部能保持稳定的位置。',
      ),
    ],
  },
]

const presets = EXERCISE_GROUPS.flatMap(group => group.exercises)

export const exercisePresetsById = new Map(presets.map(preset => [preset.id, preset] as const))
export const exercisePresetsByName = new Map(presets.map(preset => [preset.name, preset] as const))
