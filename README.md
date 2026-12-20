# NFT Hunter AI

لوحة عربية RTL لاكتشاف إصدارات NFT ومتابعة المجموعات على **OpenSea**، مع التركيز على فرص Free Mint فقط.

## الوظائف

- استعراض إصدارات OpenSea: القادمة، المميزة، والتي بدأت/سُكّت حديثاً.
- تصفية الإصدارات حسب الشبكة، والبحث عن المجموعات.
- فحص مراحل الإصدار وسعر كل مرحلة من بيانات OpenSea.
- اعتبار المرحلة مجانية فقط إذا أعادت OpenSea قيمة سعر رقمية تساوي صفراً؛ لا يُستخدم سعر الإدراج في السوق كدليل على مجانية الـMint.
- حفظ عناوين المحافظ العامة محلياً في المتصفح، من دون مزامنة سحابية.
- روابط مباشرة إلى صفحات المجموعات والإصدارات على OpenSea.

## حدود الأمان والمال

- التطبيق للقراءة والاكتشاف فقط؛ لا يحتوي على شراء أو Mint أو نقل أو توقيع معاملات.
- لا يطلب أبداً seed phrase أو private key أو كلمة مرور المحفظة.
- رسوم الشبكة (Gas) منفصلة عن سعر الـMint وقد تظل مطلوبة حتى عندما يكون سعر المرحلة صفراً.
- بيانات السعر قد تتغير؛ راجع صفحة المشروع الرسمية وشروط المرحلة قبل اتخاذ أي قرار.
- لا توجد حالياً آلية إثبات مستقلة لعقود خارج OpenSea أو لمصداقية المشروع. تصنيف السعر الصفري يعني فقط أن بيانات مرحلة OpenSea أظهرت سعراً صفرياً، وليس ضماناً بأن المشروع آمن أو خالٍ من الرسوم الأخرى.

## إعداد الاتصال الآمن بـ OpenSea

المشروع يستخدم Cloudflare Pages Functions كوسيط خادمي. مفتاح OpenSea لا يوضع في HTML أو JavaScript أو GitHub؛ يُحفظ كسِرّ في إعدادات الاستضافة.

1. أنشئ حساب Cloudflare المجاني إن لم يكن لديك حساب، ثم افتح **Workers & Pages → Create → Pages → Connect to Git**.
2. اربط المستودع `hamatizeyad-alt/NFT-Hunter-AI` والفرع `main`.
3. اترك Build command فارغاً، واجعل Build output directory هو `.`، ثم انشر المشروع.
4. أنشئ مفتاح OpenSea API. يمكن استخدام المفتاح الفوري المجاني من وثائق OpenSea (لا يحتاج إلى محفظة أو تسجيل دخول عند توفر الخدمة): https://docs.opensea.io/reference/api-keys
5. في إعدادات مشروع Cloudflare Pages افتح **Settings → Variables and Secrets → Add**، وأضف متغيراً سرياً باسم `OPENSEA_API_KEY` والصق قيمة المفتاح فيه. لا تضفه كمتغير عام ولا في GitHub.
6. أعد نشر المشروع (Redeploy). افتح الموقع وتحقق من ظهور حالة «الخادم متصل».

المفتاح الفوري المجاني من OpenSea مؤقت، وتنتهي صلاحيته بعد 7 أيام بحسب الوثائق؛ عند انتهائه أنشئ مفتاحاً جديداً وبدّل السر في Cloudflare. حدود الطلبات تتغير، لذلك يعرض التطبيق رسائل الخطأ عند انتهاء الحد أو المفتاح.

## واجهة API الخادمية

المسار `/api/opensea` يسمح فقط بطلبات القراءة التالية: الشبكات، البحث، قائمة الإصدارات، وتفاصيل إصدار محدد. لا يعمل كوسيط مفتوح لأي عنوان URL ولا يقبل أوامر كتابة أو معاملات.

## تشغيل محلي

يمكن فتح `index.html` للمعاينة، لكن الاتصال المباشر يحتاج إلى بيئة تدعم Cloudflare Pages Functions. للتطوير المحلي استخدم Wrangler مع سر محلي غير مرفوع إلى GitHub:

```bash
npx wrangler pages dev .
npx wrangler pages secret put OPENSEA_API_KEY
```

## مراجع رسمية

- OpenSea API overview: https://docs.opensea.io/reference/api-overview
- OpenSea drops endpoint: https://docs.opensea.io/reference/get_drops
- OpenSea drop details: https://docs.opensea.io/reference/get_drop_by_slug
- Cloudflare Pages Functions: https://developers.cloudflare.com/pages/functions/

**الحالة:** الكود جاهز للنشر، لكن الاتصال الحي لن يعمل حتى يتم نشره على Cloudflare Pages وإضافة سر `OPENSEA_API_KEY` كما في الخطوات أعلاه.
