export type ServiceScopeLocale = 'en' | 'ar';

export interface ServiceScopeSection {
  id: string;
  title: string;
  intro?: string;
  items: string[];
}

export interface ServiceScopeContent {
  title: string;
  subtitle: string;
  implementedLabel: string;
  plannedLabel: string;
  sections: ServiceScopeSection[];
  implemented: string[];
  planned: string[];
}

const EN: ServiceScopeContent = {
  title: 'Service Scope',
  subtitle: 'What the Hematology Section portal currently provides, who it is for, and where its boundary with the hospital LIS sits.',
  implementedLabel: 'Implemented',
  plannedLabel: 'Planned or not yet available',
  sections: [
    {
      id: 'purpose',
      title: 'Purpose and intended users',
      intro: 'The Laboratory Excellence Portal supports Hematology Section operations, quality records, staff workflows, and controlled documentation. It is an internal section system.',
      items: [
        'Intended users are Hematology Section staff and authorized viewers who sign in with an assigned portal account.',
        'Access depends on the signed-in role. The portal does not provide public clinical access.',
        'Arabic and English interfaces are available after sign-in.',
      ],
    },
    {
      id: 'modules',
      title: 'Available modules and services',
      intro: 'The live sidebar and related routes currently include the following implemented services.',
      items: [
        'Command Center dashboard, tasks, review center, approval center, calendar, and announcements.',
        'Quality: QC Hub, Alinity monthly checklist Form-Hema-024, stain QC, CV monitoring, comparison studies, environmental monitoring, and QC corrective actions.',
        'Operations: sample rejections, critical values, corrected results, pending samples, TAT, PPM and calibration, maintenance, and inventory.',
        'Electronic documentation: documents, document library, fillable forms, electronic forms, and form builder.',
        'Staff and education: employees, training, and meetings.',
        'Medical reports: mixing studies Form-Hema-023 and body-fluid worksheets Form-Hema-010.',
        'Administration: reports, report builder, instruments, notifications, settings, page content, audit center, and deleted-record restore for authorized roles.',
        'AI Assistant: bilingual read-only chat for portal guidance and permitted operational summaries.',
        'About pages: leadership, mission and vision, weekly newsletter, and this Service Scope page.',
      ],
    },
    {
      id: 'roles',
      title: 'Role-based access and existing workflows',
      intro: 'Each account has a primary role. Supplemental roles, when present, add to the effective permission set.',
      items: [
        'Operational roles include System Admin, Lab Director, Lab Manager, Head of Section, Supervisor, Quality Officer, Education Coordinator, Inventory Officer, Team Leader, Senior Technologist, Laboratory Technologist, and Trainee.',
        'Read Only can view assigned modules and cannot perform write, review, or approval actions.',
        'Restricted Viewer can view assigned operational modules and aggregate Critical Values and Sample Rejections statistics. Patient rows stay excluded. In-app print, export, and download actions are unavailable.',
        'Existing workflows include record create and edit where permitted, daily and monthly review, supervisor sign-off, task review and approval, and controlled form print for authorized staff.',
        'Opening a missing Alinity checklist month does not create a record. Creation requires QC manage permission and an explicit create action.',
      ],
    },
    {
      id: 'reporting',
      title: 'Reporting and statistics',
      items: [
        'The Reports page provides operational CSV exports for authorized staff.',
        'The report builder can assemble saved operational report templates for authorized roles.',
        'Restricted Viewers see Critical Values and Sample Rejections as aggregate statistics only, with small-count suppression and no patient drill-down.',
        'Dashboard cards and module summaries show operational counts from portal data.',
        'Authorized staff can export the existing Alinity monthly checklist as PDF. Restricted Viewers cannot print or export that checklist.',
      ],
    },
    {
      id: 'boundaries',
      title: 'Scope boundaries and the hospital LIS',
      items: [
        'The portal stores and displays section operational and quality records. It is not the hospital Laboratory Information System.',
        'There is no live LIS interface. Accession lookup searches prior portal records only.',
        'Patient testing, result release, and the legal laboratory record remain with the hospital LIS and laboratory procedures.',
        'The portal does not replace instrument middleware, billing, or hospital identity systems.',
      ],
    },
  ],
  implemented: [
    'Email sign-in, role permissions, and bilingual navigation.',
    'QC Hub and Form-Hema-024 monthly Alinity checklists for HQ1147 and HQ1149.',
    'Critical Values and Sample Rejections record workflows for authorized clinical roles.',
    'Restricted Viewer aggregate statistics for Critical Values and Sample Rejections.',
    'Mixing-study and body-fluid controlled worksheets.',
    'Inventory, maintenance, PPM/calibration, environmental monitoring, documents, forms, training, and operational reports.',
    'Bilingual AI Assistant for portal guidance and permission-aware operational summaries.',
  ],
  planned: [
    'AI Assistant replies require a configured server-side AI provider key.',
    'Hematology Work Sheet, Blood Film Reports, and Manual Test Reports remain placeholders until the official forms are configured.',
    'A direct hospital LIS interface is not implemented.',
  ],
};

const AR: ServiceScopeContent = {
  title: 'نطاق الخدمة',
  subtitle: 'ما تقدمه بوابة قسم أمراض الدم حالياً، ومن هم مستخدموها، وأين يقف حدها مع نظام معلومات المختبر في المستشفى.',
  implementedLabel: 'منفّذ',
  plannedLabel: 'مخطط أو غير متاح بعد',
  sections: [
    {
      id: 'purpose',
      title: 'الغرض والمستخدمون المقصودون',
      intro: 'تدعم بوابة التميز المختبري تشغيل قسم أمراض الدم وسجلات الجودة ومسارات عمل الموظفين والوثائق المضبوطة. وهي نظام داخلي للقسم.',
      items: [
        'المستخدمون المقصودون هم موظفو قسم أمراض الدم والمشاهدون المصرح لهم الذين يسجلون الدخول بحساب بوابة معيّن.',
        'يعتمد الوصول على دور الحساب المسجّل. لا توفر البوابة وصولاً سريرياً عاماً.',
        'تتوفر الواجهة بالعربية والإنجليزية بعد تسجيل الدخول.',
      ],
    },
    {
      id: 'modules',
      title: 'الوحدات والخدمات المتاحة',
      intro: 'تشمل القائمة الجانبية والمسارات المرتبطة حالياً الخدمات المنفّذة التالية.',
      items: [
        'لوحة مركز القيادة، والمهام، ومركز المراجعة، ومركز الاعتماد، والتقويم، والإعلانات.',
        'الجودة: مركز مراقبة الجودة، وقائمة تحقق ألينتي الشهرية نموذج Hema-024، وجودة الصبغات، ومراقبة معامل الاختلاف، ودراسات المقارنة، والمراقبة البيئية، والإجراءات التصحيحية لمراقبة الجودة.',
        'العمليات: رفض العينات، والقيم الحرجة، والنتائج المصححة، والعينات المعلقة، ووقت الإنجاز، والصيانة الوقائية والمعايرة، والصيانة، والمخزون.',
        'التوثيق الإلكتروني: الوثائق، ومكتبة الوثائق، والنماذج القابلة للتعبئة، والنماذج الإلكترونية، ومنشئ النماذج.',
        'الموظفون والتعليم: الموظفون، والتدريب، والاجتماعات.',
        'التقارير الطبية: دراسات المزج نموذج Hema-023 وأوراق عمل سوائل الجسم نموذج Hema-010.',
        'الإدارة: التقارير، ومنشئ التقارير، والأجهزة، والإشعارات، والإعدادات، ومحتوى الصفحات، ومركز التدقيق، واستعادة السجلات المحذوفة للأدوار المصرح لها.',
        'المساعد الذكي: محادثة ثنائية اللغة للقراءة فقط لإرشاد استخدام البوابة والملخصات التشغيلية المسموح بها.',
        'صفحات التعريف بالقسم: القيادة، والرسالة والرؤية، والنشرة الأسبوعية، وصفحة نطاق الخدمة هذه.',
      ],
    },
    {
      id: 'roles',
      title: 'الصلاحيات حسب الدور ومسارات العمل الحالية',
      intro: 'لكل حساب دور أساسي. الأدوار الإضافية، إن وُجدت، تُضاف إلى مجموعة الصلاحيات الفعلية.',
      items: [
        'تشمل الأدوار التشغيلية مدير النظام، ومدير المختبر، ومدير المختبر التشغيلي، ورئيس القسم، ومشرف القسم، ومسؤول الجودة، ومنسق التعليم، ومسؤول المخزون، وقائد الفريق، وفني المختبر الأول، وفني المختبر، والمتدرب.',
        'دور القراءة فقط يعرض الوحدات المعيّنة ولا ينفّذ الكتابة أو المراجعة أو الاعتماد.',
        'المشاهد المقيّد يعرض الوحدات التشغيلية المعيّنة وإحصاءات مجمّعة للقيم الحرجة ورفض العينات. تبقى صفوف المرضى مستبعدة. إجراءات الطباعة والتصدير والتنزيل داخل البوابة غير متاحة.',
        'تشمل مسارات العمل الحالية إنشاء السجلات وتعديلها حيث يُسمح بذلك، والمراجعة اليومية والشهرية، واعتماد المشرف، ومراجعة المهام واعتمادها، وطباعة النماذج المضبوطة للموظفين المصرح لهم.',
        'فتح شهر غير موجود في قائمة تحقق ألينتي لا ينشئ سجلاً. الإنشاء يتطلب صلاحية إدارة مراقبة الجودة وإجراء إنشاء صريحاً.',
      ],
    },
    {
      id: 'reporting',
      title: 'التقارير والإحصاءات',
      items: [
        'توفر صفحة التقارير تصدير CSV تشغيلي للموظفين المصرح لهم.',
        'يمكن لمنشئ التقارير إعداد قوالب تقارير تشغيلية محفوظة للأدوار المصرح لها.',
        'يرى المشاهد المقيّد القيم الحرجة ورفض العينات كإحصاءات مجمّعة فقط، مع إخفاء الأعداد الصغيرة ودون الانتقال إلى سجل مريض.',
        'تعرض بطاقات لوحة التحكم وملخصات الوحدات أعداداً تشغيلية من بيانات البوابة.',
        'يمكن للموظفين المصرح لهم تصدير قائمة تحقق ألينتي الشهرية الحالية بصيغة PDF. لا يمكن للمشاهد المقيّد طباعة هذه القائمة أو تصديرها.',
      ],
    },
    {
      id: 'boundaries',
      title: 'حدود النطاق وعلاقتها بنظام معلومات المختبر',
      items: [
        'تحفظ البوابة سجلات التشغيل والجودة الخاصة بالقسم وتعرضها. وهي ليست نظام معلومات المختبر في المستشفى.',
        'لا توجد واجهة مباشرة مع نظام معلومات المختبر. يبحث الاستعلام برقم العينة في سجلات البوابة السابقة فقط.',
        'يبقى فحص المرضى وإصدار النتائج والسجل المخبري النظامي ضمن نظام معلومات المختبر وإجراءات المختبر.',
        'لا تستبدل البوابة برمجيات الأجهزة أو الفوترة أو أنظمة الهوية في المستشفى.',
      ],
    },
  ],
  implemented: [
    'تسجيل الدخول بالبريد الإلكتروني، وصلاحيات الأدوار، والتنقل ثنائي اللغة.',
    'مركز مراقبة الجودة وقوائم تحقق ألينتي الشهرية نموذج Hema-024 للجهازين HQ1147 وHQ1149.',
    'مسارات سجلات القيم الحرجة ورفض العينات للأدوار السريرية المصرح لها.',
    'إحصاءات مجمّعة للمشاهد المقيّد حول القيم الحرجة ورفض العينات.',
    'أوراق عمل دراسات المزج وسوائل الجسم المضبوطة.',
    'المخزون، والصيانة، والصيانة الوقائية والمعايرة، والمراقبة البيئية، والوثائق، والنماذج، والتدريب، والتقارير التشغيلية.',
    'مساعد ذكي ثنائي اللغة لإرشاد استخدام البوابة وملخصات تشغيلية حسب الصلاحيات.',
  ],
  planned: [
    'تحتاج ردود المساعد الذكي إلى مفتاح مزود ذكاء اصطناعي مُعد على الخادم.',
    'ورقة عمل أمراض الدم، وتقارير لطاخة الدم، وتقارير الفحوصات اليدوية ما زالت صفحات تمهيدية حتى تُضبط النماذج الرسمية.',
    'واجهة مباشرة مع نظام معلومات المختبر في المستشفى غير منفّذة.',
  ],
};

export function getServiceScopeContent(locale: string): ServiceScopeContent {
  return locale === 'ar' ? AR : EN;
}
