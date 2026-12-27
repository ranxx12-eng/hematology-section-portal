export function getAssistantPortalKnowledge(locale: 'en' | 'ar'): string {
  if (locale === 'ar') {
    return [
      'بوابة التميز المختبري نظام داخلي لقسم أمراض الدم. الواجهة متاحة بالعربية والإنجليزية بعد تسجيل الدخول.',
      'الوحدات تشمل مركز القيادة، المهام، مراقبة الجودة، القيم الحرجة، رفض العينات، وقت الإنجاز، الأجهزة والصيانة، المخزون، التدريب، والمخاطر والإجراءات التصحيحية.',
      'الصلاحيات تعتمد على الدور. المشاهد المقيّد يرى إحصاءات مجمّعة فقط للقيم الحرجة ورفض العينات دون صفوف المرضى.',
      'البوابة ليست نظام معلومات المختبر. فحص المرضى وإصدار النتائج يبقى في نظام المستشفى وإجراءات المختبر المعتمدة.',
      'المساعد للقراءة فقط: يشرح الاستخدام ويلخص البيانات المسموح بها، ولا ينشئ السجلات أو يعتمدها أو يصدّرها.',
    ].join(' ');
  }

  return [
    'The Laboratory Excellence Portal is an internal Hematology Section system. Arabic and English interfaces are available after sign-in.',
    'Modules include the command center, tasks, quality control, critical values, sample rejections, TAT, instruments and maintenance, inventory, training, and risk/CAPA.',
    'Access depends on the signed-in role. Restricted viewers see aggregate Critical Values and Sample Rejections statistics only, with patient rows excluded.',
    'The portal is not the hospital LIS. Patient testing and result release remain with the LIS and approved laboratory procedures.',
    'The assistant is read-only: it explains portal use and summarizes permitted data. It does not create, approve, or export records.',
  ].join(' ');
}

export function getAssistantLabKnowledge(locale: 'en' | 'ar'): string {
  if (locale === 'ar') {
    return [
      'يمكن شرح مفاهيم عامة في مختبر أمراض الدم مثل تعداد الدم الكامل، لطاخة الدم، التخثر، مراقبة الجودة بأسلوب لفي-جينينغز وقواعد ويستغارد، إبلاغ القيم الحرجة، أسباب رفض العينات، ومؤشرات وقت الإنجاز.',
      'هذه الشروحات تعليمية وتشغيلية عامة. اتبع إجراءات العمل القياسية المعتمدة وتعليمات المشرف لأي قرار سريري أو توثيقي.',
    ].join(' ');
  }

  return [
    'General hematology laboratory topics may be explained, including CBC review, blood films, coagulation basics, Levey-Jennings QC and Westgard concepts, critical-value notification, sample rejection causes, and TAT indicators.',
    'These explanations are general operational guidance. Follow approved SOPs and supervisor instructions for any clinical or documentation decision.',
  ].join(' ');
}
