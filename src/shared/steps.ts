import { XPTransactionType } from "@prisma/client";

/**
 * حضور واحد اصلی امتیاز است. فعالیت‌های جانبی نباید از یک برنامه جلو بزنند.
 * ATTEND_EVENT = 100
 */
export const defaultStepRules: Partial<Record<XPTransactionType, number>> = {
  ATTEND_EVENT: 100,
  ATTEND_SPECIAL_EVENT: 140,
  COMPLETE_PROFILE: 20,
  REFER_USER: 20,
  CREATE_REWARD: 30,
  EVENT_PHOTO: 10
};

export const earnStepTypes: XPTransactionType[] = [
  XPTransactionType.ATTEND_EVENT,
  XPTransactionType.REFER_USER,
  XPTransactionType.CREATE_REWARD,
  XPTransactionType.COMPLETE_PROFILE,
  XPTransactionType.ATTEND_SPECIAL_EVENT,
  XPTransactionType.EVENT_PHOTO
];

export const stepTypeLabels: Record<XPTransactionType, string> = {
  ATTEND_EVENT: "حضور در برنامه",
  REFER_USER: "دعوت همراه",
  CREATE_REWARD: "ایجاد مزیت",
  COMPLETE_PROFILE: "تکمیل پروفایل",
  ATTEND_SPECIAL_EVENT: "حضور در برنامه ویژه",
  EVENT_PHOTO: "عکس تأییدشده برنامه",
  SPEND_REWARD: "خرج برای مزیت",
  ADMIN_ADJUSTMENT: "تنظیم ادمین"
};

export function formatSteps(amount: number) {
  return `${amount.toLocaleString("fa-IR")} امتیاز`;
}

/** Paths a member can actually take. Unused rule types stay out of this list. */
export const memberEarnPaths: {
  type: XPTransactionType;
  label: string;
  hint: string;
}[] = [
  {
    type: XPTransactionType.ATTEND_EVENT,
    label: "حضور در برنامه",
    hint: "بعد از برنامه، ادمین حضورت را تأیید کند."
  },
  {
    type: XPTransactionType.COMPLETE_PROFILE,
    label: "تکمیل پروفایل",
    hint: "فقط یک بار. پروفایلت را پر کن و ذخیره کن."
  },
  {
    type: XPTransactionType.REFER_USER,
    label: "دعوت دوست",
    hint: "لینکت را بفرست. امتیاز وقتی می‌آید که دوستت با همان لینک برای یک برنامه ثبت‌نام کند."
  },
  {
    type: XPTransactionType.EVENT_PHOTO,
    label: "عکس برنامه",
    hint: "در هر برنامه فقط دو عکس اول، آن هم بعد از تأیید ادمین، امتیاز دارد."
  }
];

export function visibleEarnPaths(
  rules: readonly { type: XPTransactionType; amount: number }[] = []
) {
  const amounts = new Map(rules.map((rule) => [rule.type, rule.amount]));
  return memberEarnPaths.flatMap((path) => {
    const amount = amounts.get(path.type) ?? defaultStepRules[path.type] ?? 0;
    if (amount <= 0) return [];
    return [
      {
        ...path,
        amount,
        label: path.label
      }
    ];
  });
}
