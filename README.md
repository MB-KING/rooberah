# رو به راه | rooberah

مینی‌اپ تلگرام جامعهٔ **رو به راه**. برنامه‌های گروهی، ثبت‌نام، حضور، امتیاز و دعوت دوستان.

سایت: [rooberah.net](https://rooberah.net)

## چه کار می‌کند

- ورود با تلگرام و پروفایل عضو
- برنامه، ثبت‌نام، ظرفیت و لیست انتظار
- تأیید حضور و امتیاز فصل
- دعوت دوست با لینک معرفی
- تبریک تولد در گروه
- پنل ادمین برای برنامه، اعضا، اطلاع‌رسانی و بستن فصل

## اجرا روی سیستم خودت

```bash
npm install
cp .env.example .env
npm run db:up
npm run db:setup
npm run dev
```

برنامه روی `http://localhost:3000` باز می‌شود. پایگاه داده PostgreSQL است. برای ورود محلی، در `.env` مقدار `ALLOW_DEV_AUTH=true` و `DEV_TELEGRAM_ID=1000000001` را بگذار.

```bash
npm test
npm run typecheck
npm run build
```
