import type { LocalizedText } from '../../../types/api';

export type SymptomId =
  | 'fatigue'
  | 'headache'
  | 'mild-fever'
  | 'dry-cough'
  | 'dizziness'
  | 'nausea'
  | 'chest-tightness'
  | 'shortness-breath'
  | 'joint-ache'
  | 'sleep-disruption';

export type TriageUrgency = 'self-care' | 'schedule-clinic' | 'urgent-care' | 'emergency';

export interface SymptomOption {
  id: SymptomId;
  label: LocalizedText;
  category: 'neuro' | 'respiratory' | 'cardio' | 'systemic';
  redFlag?: boolean;
}

export interface SymptomIntakeInput {
  symptoms: SymptomId[];
  durationDays: number;
  severity: number; // 1-10
  temperatureC?: number;
  preRiskFactors: string[];
}

export interface SymptomTriageReport {
  urgency: TriageUrgency;
  urgencyLabel: LocalizedText;
  riskScore: number; // 0-100
  patternSummary: LocalizedText;
  earlyWarningSigns: LocalizedText[];
  nextSteps: LocalizedText[];
  disclaimer: LocalizedText;
}

export interface MedicationItem {
  id: string;
  name: string;
  genericClass: string;
  standardDosage: LocalizedText;
  usageWindow: LocalizedText;
  foodNote: LocalizedText;
  caution: LocalizedText;
}

export interface DrugInteractionAlert {
  id: string;
  pair: [string, string];
  severity: 'major' | 'moderate' | 'timing-gap';
  title: LocalizedText;
  mechanism: LocalizedText;
  action: LocalizedText;
}

export interface HealthVaultEntry {
  id: string;
  kind: 'lab' | 'prescription' | 'followup' | 'consult-prep';
  date: string;
  title: LocalizedText;
  summary: LocalizedText;
  metricOrDose: string;
  completed?: boolean;
}

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  { id: 'fatigue', label: { en: 'Persistent Fatigue', fa: 'خستگی مداوم' }, category: 'systemic' },
  { id: 'headache', label: { en: 'Throbbing Headache', fa: 'سردرد ضربان‌دار' }, category: 'neuro' },
  { id: 'mild-fever', label: { en: 'Low-Grade Fever', fa: 'تب خفیف' }, category: 'systemic' },
  { id: 'dry-cough', label: { en: 'Dry Cough', fa: 'سرفه خشک' }, category: 'respiratory' },
  { id: 'dizziness', label: { en: 'Lightheadedness', fa: 'سرگیجه و سبکی سر' }, category: 'neuro' },
  { id: 'nausea', label: { en: 'Nausea / GI Upset', fa: 'تهوع یا ناراحتی گوارشی' }, category: 'systemic' },
  {
    id: 'chest-tightness',
    label: { en: 'Chest Tightness / Pressure', fa: 'فشار یا تنگی قفسه سینه' },
    category: 'cardio',
    redFlag: true,
  },
  {
    id: 'shortness-breath',
    label: { en: 'Shortness of Breath', fa: 'تنگی نفس' },
    category: 'respiratory',
    redFlag: true,
  },
  { id: 'joint-ache', label: { en: 'Muscle & Joint Ache', fa: 'بدن‌درد و درد مفاصل' }, category: 'systemic' },
  {
    id: 'sleep-disruption',
    label: { en: 'Fragmented Sleep', fa: 'اختلال خواب و بیداری شبانه' },
    category: 'neuro',
  },
];

export const PRE_RISK_FACTORS: Array<{ id: string; label: LocalizedText }> = [
  { id: 'dehydration', label: { en: 'Low fluid intake (<1L today)', fa: 'مصرف کم آب امروز' } },
  { id: 'hypertension', label: { en: 'History of elevated BP', fa: 'سابقه فشار خون بالا' } },
  { id: 'recent-travel', label: { en: 'Recent flight / long travel', fa: 'سفر طولانی اخیر' } },
  { id: 'high-stress', label: { en: 'Sustained sleep debt / stress', fa: 'کم‌خوابی یا استرس شدید' } },
];

export function analyzeSymptomTriage(input: SymptomIntakeInput): SymptomTriageReport {
  const uniqueSymptoms = Array.from(new Set(input.symptoms));
  const hasRedFlag =
    uniqueSymptoms.includes('chest-tightness') ||
    uniqueSymptoms.includes('shortness-breath');
  const highFever = typeof input.temperatureC === 'number' && input.temperatureC >= 39.2;
  const clampedSeverity = Math.max(1, Math.min(10, Math.round(input.severity)));
  const clampedDays = Math.max(1, Math.min(30, Math.round(input.durationDays)));

  let rawScore =
    uniqueSymptoms.length * 11 +
    clampedSeverity * 5 +
    Math.min(18, clampedDays * 2) +
    input.preRiskFactors.length * 6;
  if (hasRedFlag) rawScore += 34;
  if (highFever) rawScore += 22;
  const riskScore = Math.max(8, Math.min(98, rawScore));

  let urgency: TriageUrgency = 'self-care';
  let urgencyLabel: LocalizedText = {
    en: 'Monitor & Guided Self-Care',
    fa: 'پایش خانگی و خودمراقبتی هدفمند',
  };

  if (hasRedFlag && (clampedSeverity >= 7 || uniqueSymptoms.length >= 2)) {
    urgency = 'emergency';
    urgencyLabel = {
      en: 'Immediate Emergency Evaluation',
      fa: 'ارزیابی فوری اورژانس پزشکی',
    };
  } else if (hasRedFlag || highFever || clampedSeverity >= 8) {
    urgency = 'urgent-care';
    urgencyLabel = {
      en: 'Same-Day Urgent Care Recommended',
      fa: 'مراجعه فوری در همان روز توصیه می‌شود',
    };
  } else if (clampedDays >= 4 || clampedSeverity >= 5 || uniqueSymptoms.length >= 3) {
    urgency = 'schedule-clinic';
    urgencyLabel = {
      en: 'Book Primary Clinician Review (24–48h)',
      fa: 'رزرو ویزیت پزشک عمومی (۲۴ تا ۴۸ ساعت آینده)',
    };
  }

  const earlyWarningSigns: LocalizedText[] = [];
  if (hasRedFlag) {
    earlyWarningSigns.push({
      en: 'Cardiopulmonary red-flag signal detected (chest tightness or dyspnea) — do not wait for symptoms to self-resolve.',
      fa: 'نشانه هشدار قلبی-تنفسی (فشار قفسه سینه یا تنگی نفس) ثبت شده است — بررسی فوری ضروری است.',
    });
  }
  if (
    uniqueSymptoms.includes('fatigue') &&
    uniqueSymptoms.includes('sleep-disruption') &&
    input.preRiskFactors.includes('high-stress')
  ) {
    earlyWarningSigns.push({
      en: 'Pre-symptom autonomic burnout cluster: prolonged sleep fragmentation plus daytime fatigue can precede viral vulnerability or blood-pressure spikes.',
      fa: 'الگوی پیش‌علائم فرسودگی: ترکیب اختلال خواب و خستگی مزمن می‌تواند پیش‌درآمد افت ایمنی یا نوسان فشار باشد.',
    });
  }
  if (uniqueSymptoms.includes('dizziness') && input.preRiskFactors.includes('dehydration')) {
    earlyWarningSigns.push({
      en: 'Orthostatic dehydration cue: lightheadedness paired with low fluid intake often signals electrolyte depletion.',
      fa: 'نشانه کم‌آبی وضعیتی: سرگیجه همراه با مصرف کم مایعات معمولاً به کمبود الکترولیت اشاره دارد.',
    });
  }
  if (earlyWarningSigns.length === 0) {
    earlyWarningSigns.push({
      en: 'Watch for sudden fever spikes (>38.8°C), worsening pain, or new breathing difficulty over the next 24 hours.',
      fa: 'در ۲۴ ساعت آینده مراقب افزایش ناگهانی تب (بالای ۳۸.۸ درجه)، تشدید درد یا تنگی نفس جدید باشید.',
    });
  }

  const patternSummary: LocalizedText =
    urgency === 'emergency'
      ? {
          en: `High-priority cardiopulmonary pattern across ${uniqueSymptoms.length} symptom(s) at severity ${clampedSeverity}/10.`,
          fa: `الگوی پرخطر قلبی-تنفسی در ${uniqueSymptoms.length} علامت با شدت ${clampedSeverity} از ۱۰.`,
        }
      : urgency === 'urgent-care'
        ? {
            en: `Elevated acute symptom cluster lasting ${clampedDays} day(s) — warrants prompt clinician exam to rule out systemic infection or vascular strain.`,
            fa: `خوشه علائم حاد با مدت ${clampedDays} روز — معاینه پزشک در همان روز توصیه می‌شود.`,
          }
        : urgency === 'schedule-clinic'
          ? {
              en: `Persistent multi-symptom pattern (${clampedDays} days, severity ${clampedSeverity}/10) best reviewed via primary care or tele-visit.`,
              fa: `الگوی پایدار چندعلامتی (${clampedDays} روز، شدت ${clampedSeverity}/۱۰) نیازمند بررسی کلینیکی یا ویزیت آنلاین است.`,
            }
          : {
              en: `Mild, early-stage pattern (${uniqueSymptoms.length || 1} cue) suitable for hydration, rest, and structured 24-hour symptom logging.`,
              fa: `الگوی خفیف و اولیه مناسب استراحت، آب‌رسانی و ثبت روند علائم در ۲۴ ساعت آینده.`,
            };

  const nextSteps: LocalizedText[] =
    urgency === 'emergency'
      ? [
          {
            en: 'Contact local emergency services or proceed to the nearest emergency department immediately.',
            fa: 'فوراً با اورژانس تماس بگیرید یا به نزدیک‌ترین مرکز اورژانس مراجعه کنید.',
          },
          {
            en: 'Avoid driving yourself; keep your active medication list ready for clinicians.',
            fa: 'از رانندگی خودداری کنید و فهرست داروهای مصرفی خود را آماده نگه دارید.',
          },
        ]
      : urgency === 'urgent-care'
        ? [
            {
              en: 'Schedule a same-day urgent care visit or immediate clinician video triage.',
              fa: 'امروز برای ویزیت فوری حضوری یا آنلاین اقدام کنید.',
            },
            {
              en: 'Record temperature, resting pulse, and exact symptom onset times in your Care Vault.',
              fa: 'دمای بدن، ضربان استراحت و زمان شروع دقیق علائم را در پرونده سلامت ثبت کنید.',
            },
          ]
        : [
            {
              en: 'Hydrate with water/electrolytes and re-check symptom severity in 12 hours.',
              fa: 'مایعات و الکترولیت کافی مصرف کنید و شدت علائم را ۱۲ ساعت دیگر مجدداً بررسی کنید.',
            },
            {
              en: 'Export a Consultation Prep Note if symptoms persist past 72 hours.',
              fa: 'در صورت تداوم علائم بیش از ۷۲ ساعت، یادداشت آماده‌سازی ویزیت را آماده کنید.',
            },
          ];

  return {
    urgency,
    urgencyLabel,
    riskScore,
    patternSummary,
    earlyWarningSigns,
    nextSteps,
    disclaimer: {
      en: 'Informational AI triage only — not a medical diagnosis. Always consult a licensed physician or call emergency services for severe or worsening symptoms.',
      fa: 'این ارزیابی صرفاً اطلاع‌رسانی هوشمند است و جایگزین تشخیص پزشک نیست. در علائم شدید یا روبه‌افزایش فوراً با پزشک یا اورژانس تماس بگیرید.',
    },
  };
}

export const MEDICATION_CATALOG: MedicationItem[] = [
  {
    id: 'ibuprofen',
    name: 'Ibuprofen 400mg',
    genericClass: 'NSAID · Anti-inflammatory',
    standardDosage: { en: '200–400mg every 6–8h (max 1,200mg OTC/day)', fa: '۲۰۰ تا ۴۰۰ میلی‌گرم هر ۶ تا ۸ ساعت' },
    usageWindow: { en: 'Short-term pain or fever relief', fa: 'کاهش کوتاه‌مدت درد یا تب' },
    foodNote: { en: 'Take with food or milk to protect gastric lining', fa: 'همراه با غذا مصرف شود تا معده تحریک نشود' },
    caution: { en: 'Avoid combining with blood thinners or kidney-sensitive regimens', fa: 'از مصرف همزمان با رقیق‌کننده‌های خون خودداری شود' },
  },
  {
    id: 'warfarin',
    name: 'Warfarin 5mg',
    genericClass: 'Anticoagulant · Vitamin K Antagonist',
    standardDosage: { en: 'Individualized daily dose guided by INR lab', fa: 'دوز روزانه اختصاصی طبق آزمایش INR' },
    usageWindow: { en: 'Consistent time every evening', fa: 'هر شب در ساعت ثابت' },
    foodNote: { en: 'Maintain steady daily Vitamin K intake', fa: 'مصرف روزانه ویتامین K را ثابت نگه دارید' },
    caution: { en: 'High interaction sensitivity with NSAIDs and certain antibiotics', fa: 'تداخل حساس با مسکن‌های NSAID و برخی آنتی‌بیوتیک‌ها' },
  },
  {
    id: 'lisinopril',
    name: 'Lisinopril 10mg',
    genericClass: 'ACE Inhibitor · Blood Pressure',
    standardDosage: { en: '10–20mg once daily', fa: '۱۰ تا ۲۰ میلی‌گرم روزی یک‌بار' },
    usageWindow: { en: 'Morning with water', fa: 'صبح‌ها همراه با آب' },
    foodNote: { en: 'With or without food; monitor potassium supplements', fa: 'با یا بدون غذا؛ مراقب مکمل‌های پتاسیم باشید' },
    caution: { en: 'NSAIDs can blunt blood-pressure lowering and strain kidneys', fa: 'مسکن‌های NSAID اثر کاهش فشار را کم می‌کنند' },
  },
  {
    id: 'metformin',
    name: 'Metformin 500mg ER',
    genericClass: 'Biguanide · Glycemic Control',
    standardDosage: { en: '500–1000mg with evening meal', fa: '۵۰۰ تا ۱۰۰۰ میلی‌گرم همراه با شام' },
    usageWindow: { en: 'With largest meal to minimize GI upset', fa: 'همراه وعده اصلی برای کاهش ناراحتی گوارشی' },
    foodNote: { en: 'Always take with food', fa: 'حتماً همراه با غذا مصرف شود' },
    caution: { en: 'Check renal labs periodically; avoid excessive alcohol', fa: 'آزمایش کلیه را منظم بررسی کنید' },
  },
  {
    id: 'levothyroxine',
    name: 'Levothyroxine 50mcg',
    genericClass: 'Thyroid Hormone Replacement',
    standardDosage: { en: '50mcg once daily upon waking', fa: '۵۰ میکروگرم ناشتا پس از بیدار شدن' },
    usageWindow: { en: '30–60 minutes before breakfast or coffee', fa: '۳۰ تا ۶۰ دقیقه پیش از صبحانه و قهوه' },
    foodNote: { en: 'Empty stomach only; separate 4h from calcium/iron/antacids', fa: 'ناشتا؛ حداقل ۴ ساعت فاصله با کلسیم، آهن و آنتی‌اسید' },
    caution: { en: 'PPIs like Omeprazole can reduce absorption if taken together', fa: 'داروهای معده مانند امپرازول جذب آن را کاهش می‌دهند' },
  },
  {
    id: 'omeprazole',
    name: 'Omeprazole 20mg',
    genericClass: 'Proton Pump Inhibitor (PPI)',
    standardDosage: { en: '20mg once daily before first meal', fa: '۲۰ میلی‌گرم یک‌بار در روز پیش از صبحانه' },
    usageWindow: { en: '30 minutes before breakfast', fa: '۳۰ دقیقه قبل از صبحانه' },
    foodNote: { en: 'Swallow whole; do not crush delayed-release capsule', fa: 'کپسول را کامل ببلعید و نجوید' },
    caution: { en: 'Space away from thyroid medication and review long-term magnesium/B12', fa: 'با داروی تیروئید فاصله زمانی رعایت شود' },
  },
];

const INTERACTION_RULES: DrugInteractionAlert[] = [
  {
    id: 'int-warfarin-ibuprofen',
    pair: ['warfarin', 'ibuprofen'],
    severity: 'major',
    title: {
      en: 'Major Bleeding Risk: Warfarin + Ibuprofen',
      fa: 'هشدار جدی خونریزی: وارفارین + ایبوپروفن',
    },
    mechanism: {
      en: 'NSAIDs inhibit platelet aggregation and irritate gastric mucosa while Warfarin slows clotting, multiplying GI bleeding risk.',
      fa: 'ایبوپروفن تجمع پلاکتی را مهار و مخاط معده را تحریک می‌کند و در کنار وارفارین خطر خونریزی گوارشی را به‌شدت افزایش می‌دهد.',
    },
    action: {
      en: 'Avoid combining without explicit physician approval; ask your pharmacist about safer pain-relief alternatives.',
      fa: 'بدون تایید مستقیم پزشک همزمان مصرف نکنید؛ درباره مسکن جایگزین ایمن‌تر با داروساز مشورت کنید.',
    },
  },
  {
    id: 'int-lisinopril-ibuprofen',
    pair: ['lisinopril', 'ibuprofen'],
    severity: 'moderate',
    title: {
      en: 'Reduced BP Control & Renal Load: Lisinopril + Ibuprofen',
      fa: 'کاهش اثر فشارخون و فشار کلیوی: لیزینوپریل + ایبوپروفن',
    },
    mechanism: {
      en: 'Prostaglandin inhibition from Ibuprofen can counteract ACE-inhibitor vasodilation and reduce kidney perfusion.',
      fa: 'ایبوپروفن می‌تواند اثر گشادکنندگی عروقی لیزینوپریل را تضعیف کرده و جریان خون کلیوی را کاهش دهد.',
    },
    action: {
      en: 'Limit NSAID duration, stay hydrated, and monitor blood pressure with your care team.',
      fa: 'مصرف مسکن را محدود کنید، آب کافی بنوشید و فشار خون را کنترل نمایید.',
    },
  },
  {
    id: 'int-levo-omeprazole',
    pair: ['levothyroxine', 'omeprazole'],
    severity: 'timing-gap',
    title: {
      en: 'Absorption Timing Gap: Levothyroxine + Omeprazole',
      fa: 'نیاز به فاصله زمانی جذب: لووتیروکسین + امپرازول',
    },
    mechanism: {
      en: 'Reduced gastric acidity from Omeprazole lowers Levothyroxine dissolution and intestinal absorption.',
      fa: 'کاهش اسید معده توسط امپرازول می‌تواند جذب لووتیروکسین را کاهش دهد.',
    },
    action: {
      en: 'Separate administration by at least 4 hours and keep TSH follow-up labs consistent.',
      fa: 'حداقل ۴ ساعت بین مصرف این دو دارو فاصله بگذارید و آزمایش TSH را پیگیری کنید.',
    },
  },
];

export function checkDrugInteractions(selectedMedIds: string[]): DrugInteractionAlert[] {
  const set = new Set(selectedMedIds);
  return INTERACTION_RULES.filter(
    (rule) => set.has(rule.pair[0]) && set.has(rule.pair[1]),
  );
}

export const INITIAL_HEALTH_VAULT: HealthVaultEntry[] = [
  {
    id: 'hv-1',
    kind: 'lab',
    date: 'Nov 18',
    title: { en: 'Comprehensive Metabolic & Lipid Panel', fa: 'آزمایش کامل متابولیک و چربی خون' },
    summary: {
      en: 'Fasting glucose 92 mg/dL, LDL 104 mg/dL, Vitamin D slightly low (26 ng/mL).',
      fa: 'قند ناشتا ۹۲، کلسترول LDL ۱۰۴ و ویتامین D کمی پایین (۲۶).',
    },
    metricOrDose: 'HbA1c 5.3% · Vit D 26',
  },
  {
    id: 'hv-2',
    kind: 'prescription',
    date: 'Nov 12',
    title: { en: 'Vitamin D3 2000 IU + Morning Lisinopril', fa: 'ویتامین D3 ۲۰۰۰ واحد + لیزینوپریل صبحگاهی' },
    summary: {
      en: 'Take Lisinopril at 08:00 with water; Vitamin D3 with lunch for fat-soluble absorption.',
      fa: 'لیزینوپریل ساعت ۸ صبح با آب و ویتامین D3 همراه ناهار مصرف شود.',
    },
    metricOrDose: 'Daily · 30d Refill',
  },
  {
    id: 'hv-3',
    kind: 'followup',
    date: 'Dec 04',
    title: { en: 'Cardiology Tele-Check & BP Log Review', fa: 'پیگیری آنلاین قلب و بررسی دفترچه فشار خون' },
    summary: {
      en: 'Bring 14-day morning/evening blood pressure readings and sleep tracker export.',
      fa: 'گزارش ۱۴ روزه فشار خون صبح و شب را پیش از ویزیت آماده کنید.',
    },
    metricOrDose: '10:30 AM · Reminder',
    completed: false,
  },
  {
    id: 'hv-4',
    kind: 'consult-prep',
    date: 'Ready',
    title: { en: 'Doctor Consultation Prep Questions', fa: 'پرسش‌های آماده برای جلسه ویزیت پزشک' },
    summary: {
      en: '1) Should Vitamin D dose increase for winter? 2) Safe non-NSAID option for occasional tension headaches?',
      fa: '۱) آیا دوز ویتامین D در زمستان افزایش یابد؟ ۲) بهترین مسکن ایمن جایگزین NSAID چیست؟',
    },
    metricOrDose: '2 Questions Queued',
  },
];
