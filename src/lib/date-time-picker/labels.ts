import type { UiLanguage } from '../i18n.js';

export const labels = {
  en_us: { open: 'Choose', day: 'Day', time: ['Hour', 'Minute', 'Second'], previous: 'Previous month', next: 'Next month', apply: 'Apply', cancel: 'Cancel', invalid: 'Invalid value' },
  zh_cn: { open: '选择', day: '日', time: ['时', '分', '秒'], previous: '上个月', next: '下个月', apply: '应用', cancel: '取消', invalid: '无效值' },
  zh_tw: { open: '選擇', day: '日', time: ['時', '分', '秒'], previous: '上個月', next: '下個月', apply: '套用', cancel: '取消', invalid: '無效值' }
} satisfies Record<UiLanguage, object>;
