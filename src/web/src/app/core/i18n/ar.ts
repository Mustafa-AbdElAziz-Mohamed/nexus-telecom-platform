export const AR: Record<string, string> = {
  'app.tagline': 'منصة عمليات الاتصالات',

  // التنقل
  'nav.group.overview': 'نظرة عامة', 'nav.group.customers': 'العملاء', 'nav.group.billing': 'الفوترة والإيرادات',
  'nav.group.noc': 'عمليات الشبكة', 'nav.group.enterprise': 'خدمات الشركات ومركز البيانات', 'nav.group.portal': 'حسابي', 'nav.group.admin': 'الإدارة',
  'nav.dashboard': 'لوحة الإدارة التنفيذية', 'nav.customers': 'العملاء', 'nav.billing': 'نظرة عامة على الفوترة', 'nav.invoices': 'الفواتير',
  'nav.assurance': 'ضمان الإيرادات', 'nav.simulator': 'محاكي التسعير', 'nav.nocOverview': 'نظرة عامة على الشبكة', 'nav.incidents': 'الأعطال',
  'nav.capacity': 'نظرة عامة على السعة', 'nav.accounts': 'حسابات الشركات', 'nav.orders': 'طلبات الخدمات', 'nav.myServices': 'خدماتي',
  'nav.myInvoices': 'فواتيري', 'nav.support': 'الدعم', 'nav.plans': 'الباقات والأسعار', 'nav.audit': 'سجل النشاط',

  // عام
  'common.all': 'الكل', 'common.cancel': 'إلغاء', 'common.close': 'إغلاق', 'common.confirm': 'تأكيد', 'common.create': 'إنشاء',
  'common.language': 'تغيير اللغة', 'common.loading': 'جارٍ التحميل...', 'common.menu': 'القائمة', 'common.next': 'التالي', 'common.prev': 'السابق',
  'common.noResults': 'لا توجد بيانات للعرض.', 'common.or': 'أو', 'common.refresh': 'تحديث', 'common.search': 'بحث',
  'common.showing': 'عرض {from}-{to} من {total}', 'common.signOut': 'تسجيل الخروج', 'common.status': 'الحالة', 'common.type': 'النوع', 'common.viewAll': 'عرض الكل',

  // شاشة التهيئة
  'gate.initTitle': 'جارٍ تجهيز المنصة', 'gate.initText': 'يتم إنشاء قاعدة البيانات الآن. يحدث ذلك عند أول تشغيل فقط.',
  'gate.seedingTitle': 'جارٍ توليد بيانات العرض', 'gate.seedingText': 'يتم توليد ملايين العملاء وسجلات الاستهلاك والفواتير والأعطال. أول تشغيل يستغرق بضع دقائق.',
  'gate.failedTitle': 'تعذر تجهيز قاعدة البيانات', 'gate.unreachableTitle': 'في انتظار الخادم',
  'gate.unreachableText': 'خدمة الـ API غير متاحة بعد. تعيد هذه الصفحة المحاولة تلقائياً.',

  // تسجيل الدخول
  'login.title': 'تسجيل الدخول', 'login.email': 'البريد الإلكتروني', 'login.password': 'كلمة المرور', 'login.signIn': 'دخول', 'login.signingIn': 'جارٍ الدخول...',
  'login.failed': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'login.heroTitle': 'منصة واحدة للفوترة والشبكة وخدمات الشركات.',
  'login.point1': 'تسعير ملايين سجلات الاستهلاك وكشف تسرب الإيرادات.', 'login.point2': 'توزيع أعطال الشبكة على الفرق مع متابعة مهلة الـ SLA.',
  'login.point3': 'بيع سعة مركز البيانات مع فحص فوري للسعة المتاحة.', 'login.demoNote': 'بيئة تجريبية ببيانات وهمية',
  'login.demoAccounts': 'دخول سريع بحساب تجريبي', 'login.demoPassword': 'كلمة المرور لكل الحسابات التجريبية',

  // لوحة الإدارة
  'dash.title': 'لوحة الإدارة التنفيذية', 'dash.subtitle': 'أداء الإيرادات والشبكة وخدمات الشركات في شاشة واحدة.',
  'dash.customers': 'العملاء', 'dash.activeSubs': 'الاشتراكات النشطة', 'dash.openTickets': 'طلبات الدعم المفتوحة', 'dash.sitesAtRisk': 'مواقع متدهورة أو متوقفة',
  'dash.linesDown': 'خطوط ألياف متوقفة', 'dash.dcMrr': 'الإيراد الشهري لمركز البيانات', 'dash.pendingOrders': 'طلبات قيد الانتظار',
  'dash.lever.revenue': 'نمو الإيرادات', 'dash.lever.cost': 'خفض التكلفة', 'dash.lever.experience': 'تجربة العملاء والشركات',
  'dash.revenueTrend': 'الإيراد المفوتر مقابل المحصّل', 'dash.billed': 'مفوتر', 'dash.collected': 'محصّل', 'dash.billedLatest': 'المفوتر (آخر فترة)',
  'dash.collectionRate': 'نسبة التحصيل', 'dash.overdue': 'المبالغ المتأخرة', 'dash.invoices': 'فاتورة', 'dash.open': 'فتح الوحدة',

  // العملاء
  'cust.title': 'العملاء', 'cust.subtitle': 'ابحث عن العملاء وافتح ملفاتهم وأدر اشتراكاتهم.', 'cust.new': 'عميل جديد',
  'cust.searchHint': 'الاسم أو رقم العميل أو الهاتف (يبدأ بـ)', 'cust.segment': 'الشريحة', 'cust.governorate': 'المحافظة', 'cust.no': 'رقم العميل',
  'cust.name': 'الاسم', 'cust.phone': 'الهاتف', 'cust.email': 'البريد الإلكتروني', 'cust.subs': 'الاشتراكات', 'cust.subscriptions': 'الاشتراكات',
  'cust.addSub': 'إضافة اشتراك', 'cust.outstanding': 'الرصيد المستحق', 'cust.openTickets': 'الطلبات المفتوحة', 'cust.since': 'عميل منذ',
  'cust.serviceNo': 'رقم الخدمة', 'cust.plan': 'الباقة', 'cust.fee': 'الاشتراك الشهري', 'cust.wallet': 'رصيد المحفظة', 'cust.changePlan': 'تغيير الباقة',
  'cust.topUp': 'شحن رصيد', 'cust.amount': 'المبلغ (جنيه)', 'cust.suspend': 'إيقاف مؤقت', 'cust.reactivate': 'إعادة تفعيل', 'cust.terminate': 'إنهاء',
  'cust.terminateConfirm': 'إنهاء الخدمة {no}؟ لا يمكن التراجع عن ذلك.', 'cust.recentInvoices': 'أحدث الفواتير',
  'cust.planChanged': 'تم تغيير الباقة.', 'cust.subAdded': 'تمت إضافة الاشتراك.', 'cust.statusChanged': 'تم تحديث حالة الاشتراك.',
  'cust.topUpOk': 'تم شحن المحفظة.',

  // الفوترة
  'bill.title': 'نظرة عامة على الفوترة', 'bill.subtitle': 'دورات الفوترة الآجلة والتحصيل وتوزيع الباقات.', 'bill.runCycle': 'تشغيل دورة فوترة',
  'bill.billed': 'المفوتر', 'bill.collected': 'المحصّل', 'bill.ofBilled': 'من المفوتر', 'bill.overdue': 'المتأخر', 'bill.arpu': 'متوسط الإيراد لكل عميل (آجل)',
  'bill.arpuHint': 'متوسط الفاتورة في آخر فترة', 'bill.invoicesIssued': 'الفواتير الصادرة', 'bill.planMix': 'الاشتراكات النشطة حسب الباقة',
  'bill.cycles': 'دورات الفوترة', 'bill.runBy': 'نفّذها', 'bill.runAt': 'وقت البدء',
  'bill.runExplain': 'يتم تسعير كل اشتراك آجل عن الشهر المغلق المختار وإصدار الفواتير. تُنفَّذ العملية دفعة واحدة داخل SQL Server ويمكن تكرارها بأمان: الأشهر التي سبقت فوترتها يتم تخطيها.',
  'bill.runNow': 'تشغيل الآن', 'bill.running': 'جارٍ التشغيل...', 'bill.runDone': 'اكتملت الفوترة: {count} فاتورة بإجمالي {total}.',
  'inv.title': 'فاتورة', 'inv.subtitle': 'ابحث عن الفواتير وحصّلها.', 'inv.no': 'رقم الفاتورة', 'inv.searchHint': 'رقم الفاتورة (يبدأ بـ)', 'inv.customer': 'العميل',
  'inv.service': 'الخدمة', 'inv.period': 'فترة الفوترة', 'inv.due': 'تاريخ الاستحقاق', 'inv.paidOn': 'تاريخ السداد', 'inv.item': 'البند', 'inv.qty': 'الكمية',
  'inv.unit': 'سعر الوحدة', 'inv.amount': 'المبلغ', 'inv.subtotal': 'الإجمالي قبل الضريبة', 'inv.vat': 'ضريبة القيمة المضافة (14%)', 'inv.total': 'الإجمالي', 'inv.method': 'طريقة الدفع',
  'inv.pay': 'سداد {amount}', 'inv.paidOk': 'تم استلام الدفعة. شكراً لك.',

  // ضمان الإيرادات
  'ra.title': 'ضمان الإيرادات', 'ra.subtitle': 'يكشف الأموال التي تم كسبها ولم تُفوتر.', 'ra.latest': 'آخر فترة', 'ra.scan': 'فحص الآن',
  'ra.how': 'ثلاثة فحوص على سجلات استهلاك الفترة: فواتير أقل مما يبرره الاستهلاك، واشتراكات مستحقة الفوترة بدون أي فاتورة، واستهلاك مسجل بعد إنهاء الاشتراك.',
  'ra.scanning': 'جارٍ فحص ملايين سجلات الاستهلاك...', 'ra.recoverable': 'إيراد قابل للاسترداد', 'ra.findings': 'حالة', 'ra.clean': 'لم يتم العثور على تسرب في هذه الفترة.',
  'ra.topFindings': 'أكبر الحالات', 'ra.finding': 'نوع الحالة', 'ra.expected': 'المتوقع', 'ra.billed': 'المفوتر', 'ra.difference': 'الفرق', 'ra.detail': 'التوضيح',
  'ra.type.UnderBilled': 'فواتير ناقصة', 'ra.type.UnbilledSubscription': 'اشتراكات بدون فاتورة', 'ra.type.UsageAfterTermination': 'استهلاك بعد الإنهاء',
  'ra.detail.UnderBilled': 'الاستهلاك الإضافي في الفاتورة أقل من الاستهلاك المسجل.',
  'ra.detail.UnbilledSubscription': 'لا توجد فاتورة لهذا الاشتراك الآجل النشط.',
  'ra.detail.UsageAfterTermination': 'استمر الاستهلاك بعد تاريخ إنهاء الاشتراك.',

  // المحاكي
  'sim.title': 'محاكي التسعير', 'sim.subtitle': 'اعرف ما سيدفعه العميل عن استهلاك معين، بنفس قواعد دورة الفوترة.',
  'sim.input': 'الاستهلاك', 'sim.dataGb': 'البيانات المستهلكة (جيجا)', 'sim.minutes': 'دقائق المكالمات', 'sim.calculate': 'احسب', 'sim.result': 'الرسوم',
  'sim.empty': 'اختر باقة وأدخل الاستهلاك لعرض الفاتورة.', 'sim.planInfo': 'الاشتراك الشهري {fee}. يشمل {quota} من البيانات و{minutes} دقيقة.',
  'sim.prepaidNote': 'الباقات المسبقة الدفع تُخصم من المحفظة لحظياً؛ هذا هو الرسم الشهري المكافئ.',

  // الشبكة
  'noc.title': 'عمليات الشبكة', 'noc.subtitle': 'متابعة مباشرة للأعطال ومهل الـ SLA وحالة الشبكة.', 'noc.active': 'الأعطال النشطة', 'noc.critical': 'حرجة',
  'noc.breached': 'تجاوزت الـ SLA', 'noc.atRisk': 'معرّضة للخطر', 'noc.slaCompliance': 'الالتزام بالـ SLA', 'noc.last30': 'آخر 30 يوماً', 'noc.mttr': 'متوسط زمن الإصلاح',
  'noc.sitesDegraded': 'مواقع متدهورة', 'noc.sitesOffline': 'مواقع متوقفة', 'noc.linesDown': 'خطوط ألياف متوقفة', 'noc.trend': 'الأعطال في آخر 14 يوماً',
  'noc.opened': 'فُتحت', 'noc.resolved': 'تم حلها', 'noc.bySeverity': 'الأعطال النشطة حسب الخطورة', 'noc.byGovernorate': 'الأعطال حسب المحافظة',
  'noc.activeAnd30': 'نشطة / آخر 30 يوماً',
  'inc.subtitle': 'وزّع أعطال الشبكة وتابعها وأغلقها.', 'inc.new': 'عطل جديد', 'inc.searchHint': 'رقم العطل أو العنوان', 'inc.scope': 'عرض',
  'inc.scopeActive': 'الأعطال النشطة', 'inc.scopeAll': 'كل الأعطال', 'inc.sla': 'الـ SLA', 'inc.severity': 'الخطورة', 'inc.no': 'العطل', 'inc.titleCol': 'العنوان',
  'inc.team': 'الفريق', 'inc.opened': 'وقت الفتح', 'inc.left': 'متبقي {time}', 'inc.over': 'تأخير {time}', 'inc.site': 'الموقع', 'inc.category': 'التصنيف',
  'inc.deadline': 'مهلة الـ SLA', 'inc.resolvedAt': 'وقت الحل', 'inc.affected': 'العملاء المتأثرون', 'inc.dispatch': 'التوزيع', 'inc.autoAssign': 'إسناد تلقائي لأنسب فريق',
  'inc.pickTeam': 'اختر فريقاً', 'inc.assign': 'إسناد', 'inc.siteHint': 'ابحث عن موقع بالاسم أو الكود', 'inc.pickSite': 'من فضلك اختر موقعاً من القائمة.',
  'inc.description': 'الوصف', 'inc.to.InProgress': 'بدء العمل', 'inc.to.Resolved': 'تم الحل', 'inc.to.Closed': 'إغلاق',

  // الشركات
  'ent.title': 'خدمات الشركات ومركز البيانات', 'ent.subtitle': 'السعة والإيرادات المتكررة وخدمات الشركات.', 'ent.mrr': 'الإيراد الشهري المتكرر', 'ent.accounts': 'حسابات الشركات',
  'ent.pending': 'طلبات قيد الانتظار', 'ent.expiring': 'عقود قاربت على الانتهاء', 'ent.next90': 'خلال 90 يوماً', 'ent.capacityTitle': 'سعة مراكز البيانات', 'ent.racks': 'الرفوف',
  'ent.power': 'الطاقة', 'ent.byCategory': 'الإيراد الشهري حسب فئة الخدمة',
  'ent.cat.Colocation': 'استضافة الخوادم', 'ent.cat.Compute': 'الحوسبة', 'ent.cat.Storage': 'التخزين', 'ent.cat.Connectivity': 'الاتصال', 'ent.cat.Security': 'الأمان',
  'acc.subtitle': 'عملاء الشركات الذين يستخدمون خدمات مركز البيانات والاتصال.', 'acc.searchHint': 'الشركة أو المجال (يبدأ بـ)', 'acc.company': 'الشركة',
  'acc.industry': 'المجال', 'acc.manager': 'مدير الحساب', 'acc.contractStart': 'بداية العقد', 'acc.contractEnd': 'نهاية العقد', 'acc.orders': 'الطلبات', 'acc.mrr': 'الإيراد الشهري',
  'ord.subtitle': 'لا يتم تفعيل الطلب إلا إذا كان في المركز رفوف وطاقة كافية.', 'ord.new': 'طلب خدمة جديد', 'ord.account': 'الحساب',
  'ord.searchAccount': 'اكتب حرفين على الأقل من اسم الشركة', 'ord.selected': 'المختار', 'ord.pickAccount': 'من فضلك اختر حساباً.', 'ord.service': 'الخدمة',
  'ord.facility': 'مركز البيانات', 'ord.quantity': 'الكمية', 'ord.monthly': 'الرسم الشهري', 'ord.notes': 'ملاحظات', 'ord.capacityCheck': 'فحص السعة', 'ord.fits': 'متاح',
  'ord.noFit': 'غير متاح', 'ord.afterOrder': 'نسبة استخدام المركز إذا تم تفعيل هذا الطلب', 'ord.submit': 'إرسال الطلب', 'ord.provision': 'تفعيل',

  // البوابة
  'portal.welcome': 'أهلاً {name}', 'portal.customerNo': 'رقم العميل', 'portal.overdue': 'متأخرة', 'portal.myServices': 'خدماتي', 'portal.dataUsed': 'البيانات المستهلكة هذا الشهر',
  'portal.minutesUsed': 'الدقائق المستهلكة هذا الشهر', 'portal.estimate': 'الفاتورة المتوقعة هذا الشهر', 'portal.payments': 'أحدث المدفوعات', 'portal.invoicesSubtitle': 'كل فواتيرك. افتح أي فاتورة لعرض التفاصيل أو سدادها.',
  'sup.subtitle': 'أخبرنا بالمشكلة وتابع طلباتك.', 'sup.myTickets': 'طلباتي', 'sup.new': 'طلب جديد', 'sup.subject': 'الموضوع', 'sup.category': 'التصنيف',
  'sup.submit': 'إرسال الطلب', 'sup.created': 'تم إرسال طلبك وسنرد عليك قريباً.', 'sup.none': 'ليس لديك طلبات دعم حتى الآن.',

  // الإدارة
  'plan.subtitle': 'الباقات هي أساس الفوترة: الاشتراك الشهري والاستهلاك المشمول وأسعار الزيادة.', 'plan.new': 'باقة جديدة', 'plan.code': 'الكود', 'plan.nameEn': 'الاسم (إنجليزي)',
  'plan.nameAr': 'الاسم (عربي)', 'plan.serviceType': 'نوع الخدمة', 'plan.paymentType': 'نوع الدفع', 'plan.quota': 'البيانات المشمولة', 'plan.quotaMb': 'البيانات المشمولة (ميجا)',
  'plan.minutes': 'الدقائق المشمولة', 'plan.rateMb': 'سعر الميجا الإضافي (جنيه)', 'plan.rateMin': 'سعر الدقيقة الإضافية (جنيه)', 'plan.created': 'تم إنشاء الباقة.',
  'audit.subtitle': 'من غيّر ماذا. كل عملية كتابة في النظام تُسجَّل هنا.', 'audit.when': 'الوقت', 'audit.user': 'المستخدم', 'audit.action': 'الإجراء', 'audit.entity': 'العنصر',
  'audit.details': 'التفاصيل', 'audit.empty': 'لا يوجد نشاط مسجل حتى الآن.',

  // الوحدات
  'unit.gb': 'جيجا', 'unit.mb': 'ميجا', 'unit.h': 'س', 'unit.m': 'د', 'unit.d': 'يوم', 'unit.min': 'دقيقة',

  // قيم الحالات
  'v.Active': 'نشط', 'v.Suspended': 'موقوف', 'v.Closed': 'مغلق', 'v.Terminated': 'منتهٍ', 'v.Paid': 'مدفوعة', 'v.Issued': 'صادرة', 'v.Overdue': 'متأخرة',
  'v.Online': 'متصل', 'v.Degraded': 'أداء منخفض', 'v.Offline': 'غير متصل', 'v.Up': 'يعمل', 'v.Down': 'متوقف', 'v.Provisioned': 'تم التفعيل', 'v.Requested': 'مطلوب',
  'v.Cancelled': 'ملغي', 'v.Resolved': 'تم الحل', 'v.Open': 'مفتوح', 'v.Assigned': 'مُسنَد', 'v.InProgress': 'قيد التنفيذ', 'v.Healthy': 'سليم',
  'v.Warning': 'تحذير', 'v.Critical': 'حرج', 'v.Met': 'تم الالتزام', 'v.OnTrack': 'في الموعد', 'v.AtRisk': 'معرّض للخطر', 'v.Breached': 'تم تجاوزه',
  'sev.1': 'حرج', 'sev.2': 'رئيسي', 'sev.3': 'ثانوي',
  'role.Admin': 'مدير النظام', 'role.Billing': 'فريق الفوترة', 'role.Noc': 'عمليات الشبكة', 'role.Enterprise': 'فريق خدمات الشركات', 'role.Customer': 'عميل',
  'seg.Residential': 'منزلي', 'seg.SME': 'شركات صغيرة ومتوسطة', 'seg.Corporate': 'شركات كبرى',
  'svc.Fiber': 'فايبر', 'svc.DSL': 'DSL', 'svc.Voice': 'خط أرضي', 'svc.Mobile': 'موبايل',
  'pay.Prepaid': 'مسبق الدفع', 'pay.Postpaid': 'آجل', 'pt.Invoice': 'سداد فاتورة', 'pt.TopUp': 'شحن رصيد',
  'method.Card': 'بطاقة', 'method.Fawry': 'فوري', 'method.Wallet': 'محفظة', 'method.Cash': 'نقداً', 'method.Bank': 'تحويل بنكي',
  'line.MonthlyFee': 'الاشتراك الشهري للباقة', 'line.DataOverage': 'بيانات إضافية', 'line.VoiceOverage': 'دقائق مكالمات إضافية',
  'cat.FiberCut': 'قطع كابل ألياف', 'cat.PowerFailure': 'انقطاع الكهرباء', 'cat.EquipmentFault': 'عطل في المعدات', 'cat.Congestion': 'ازدحام الخط', 'cat.Maintenance': 'صيانة مخططة',
  'tcat.Billing': 'الفواتير', 'tcat.Connectivity': 'الاتصال', 'tcat.Speed': 'السرعة', 'tcat.Service': 'الخدمة', 'tcat.Other': 'أخرى',
  'ind.Banking': 'البنوك', 'ind.Healthcare': 'الرعاية الصحية', 'ind.Retail': 'التجزئة', 'ind.Logistics': 'الخدمات اللوجستية', 'ind.Manufacturing': 'الصناعة', 'ind.Education': 'التعليم', 'ind.Government': 'الحكومة',
};
