import type { UILanguage } from '../types/factory';

export interface UIStrings {
  appName: string;
  tagline: string;
  footerNote: string;
  sampleRecordsLabel: string;
  nav: {
    dashboard: string;
    chat: string;
    workOrders: string;
    alerts: string;
    accuracy: string;
    testReading: string;
  };
  header: {
    activeAlerts: string;
    languageLabel: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    totalMachines: string;
    healthyGreen: string;
    warningYellow: string;
    criticalRed: string;
    filterAll: string;
    filterRed: string;
    filterYellow: string;
    filterGreen: string;
    sortRiskDesc: string;
    sortRiskAsc: string;
    sortIdAsc: string;
    searchPlaceholder: string;
    noMachinesMatch: string;
    resetFilters: string;
    statusRed: string;
    statusYellow: string;
    statusGreen: string;
    riskLabel: string;
    detailTitle: string;
    sensorReadings: string;
    whyFlagged: string;
    pastRepairs: string;
    noPastRepairs: string;
    askAiButton: string;
    createWoButton: string;
    closePanel: string;
  };
  chat: {
    title: string;
    subtitle: string;
    selectedMachine: string;
    allMachines: string;
    voiceLangLabel: string;
    inputPlaceholder: string;
    sendButton: string;
    micStart: string;
    micStop: string;
    readAloud: string;
    stopReading: string;
    similarRepair: string;
    createWoFromChat: string;
    retrievedManualTitle: string;
    retryButton: string;
    emptyPromptTitle: string;
    sampleQuestionsLabel: string;
    thinking: string;
    speechUnsupported: string;
  };
  workOrders: {
    title: string;
    subtitle: string;
    newManualWo: string;
    printPdf: string;
    statusOpen: string;
    statusInProgress: string;
    statusDone: string;
    emptyTitle: string;
    emptySubtitle: string;
    goToDashboard: string;
    assignedTech: string;
    downtimeHours: string;
    priority: string;
    date: string;
    repairSteps: string;
    generating: string;
  };
  alerts: {
    title: string;
    subtitle: string;
    simulateRedButton: string;
    supervisorSettings: string;
    supervisorPhoneLabel: string;
    supervisorEmailLabel: string;
    sendWhatsApp: string;
    sendEmail: string;
    createWo: string;
    emptyAlerts: string;
    redBannerPrefix: string;
    viewAlerts: string;
  };
  accuracy: {
    title: string;
    subtitle: string;
    datasetNote: string;
    precision: string;
    precisionDesc: string;
    recall: string;
    recallDesc: string;
    f1: string;
    f1Desc: string;
    threshold: string;
    thresholdDesc: string;
    testRows: string;
    testRowsDesc: string;
    modelTitle: string;
  };
  testReading: {
    title: string;
    subtitle: string;
    machineType: string;
    airTemp: string;
    processTemp: string;
    rpm: string;
    torque: string;
    toolWear: string;
    evaluateButton: string;
    loadFaultyPreset: string;
    loadHealthyPreset: string;
    resultTitle: string;
    createWoFromTest: string;
    createAlertFromTest: string;
    rulesTitle: string;
  };
}

export const UI_TRANSLATIONS: Record<UILanguage, UIStrings> = {
  en: {
    appName: 'FactoryMind AI',
    tagline: 'Predict. Guide. Automate.',
    footerNote: 'Demo uses public datasets and sample maintenance records',
    sampleRecordsLabel: 'Sample maintenance records',
    nav: {
      dashboard: 'Health Dashboard',
      chat: 'AI Technician Chat',
      workOrders: 'Work Orders',
      alerts: 'Alerts',
      accuracy: 'Accuracy',
      testReading: 'Test a New Reading',
    },
    header: {
      activeAlerts: 'critical machines',
      languageLabel: 'Language',
    },
    dashboard: {
      title: 'Plant Health Dashboard',
      subtitle: 'Live XGBoost failure risk overview across 100 factory machines',
      totalMachines: 'Total Machines',
      healthyGreen: 'Healthy (Green)',
      warningYellow: 'Warning (Yellow)',
      criticalRed: 'Critical (Red)',
      filterAll: 'All',
      filterRed: 'Red',
      filterYellow: 'Yellow',
      filterGreen: 'Green',
      sortRiskDesc: 'Highest risk first',
      sortRiskAsc: 'Lowest risk first',
      sortIdAsc: 'Machine ID',
      searchPlaceholder: 'Search ID or reason (e.g. M-054, torque)...',
      noMachinesMatch: 'No machines match the current filter.',
      resetFilters: 'Show All Machines',
      statusRed: 'Critical',
      statusYellow: 'Warning',
      statusGreen: 'Healthy',
      riskLabel: 'Failure Risk',
      detailTitle: 'Machine Detail',
      sensorReadings: '5 Sensor Readings',
      whyFlagged: 'Why Flagged',
      pastRepairs: 'Past Repairs',
      noPastRepairs: 'No prior repair entries logged for this machine.',
      askAiButton: 'Ask AI about this machine',
      createWoButton: 'Create work order',
      closePanel: 'Close panel',
    },
    chat: {
      title: 'AI Technician Chat',
      subtitle: 'Ask in English, Roman Urdu, or Urdu script — grounded strictly in the machine manual & repair history',
      selectedMachine: 'Machine Context',
      allMachines: 'General / No specific machine',
      voiceLangLabel: 'Voice Input',
      inputPlaceholder: 'Describe the issue (e.g. "motor bohat garam ho rahi hai aur awaaz aa rahi hai")...',
      sendButton: 'Send',
      micStart: 'Speak',
      micStop: 'Stop Mic',
      readAloud: 'Read aloud',
      stopReading: 'Stop audio',
      similarRepair: 'Similar past repair',
      createWoFromChat: 'Create work order from this',
      retrievedManualTitle: 'Retrieved Manual Pages',
      retryButton: 'Retry AI',
      emptyPromptTitle: 'Ask a floor maintenance question by voice or text',
      sampleQuestionsLabel: 'Quick demo questions',
      thinking: 'Searching manual & diagnosing...',
      speechUnsupported: 'Voice input is not supported in this browser. Please type your question in English, Roman Urdu, or Urdu.',
    },
    workOrders: {
      title: 'Maintenance Work Orders',
      subtitle: 'Auto-generated repair sheets ready for technician dispatch or PDF print',
      newManualWo: 'Create Work Order',
      printPdf: 'Print / Save as PDF',
      statusOpen: 'Open',
      statusInProgress: 'In progress',
      statusDone: 'Done',
      emptyTitle: 'No work orders created yet',
      emptySubtitle: 'Select a critical machine from the Health Dashboard or generate one directly from an AI Technician Chat diagnosis.',
      goToDashboard: 'Open Health Dashboard',
      assignedTech: 'Assigned Technician',
      downtimeHours: 'Est. Downtime',
      priority: 'Priority',
      date: 'Date',
      repairSteps: 'Repair Procedure',
      generating: 'Generating structured work order...',
    },
    alerts: {
      title: 'Supervisor Alerts',
      subtitle: 'Critical red-machine alerts ready for instant WhatsApp or email dispatch',
      simulateRedButton: 'Simulate machine turning red',
      supervisorSettings: 'Supervisor Contact Settings',
      supervisorPhoneLabel: 'Supervisor WhatsApp Number',
      supervisorEmailLabel: 'Supervisor Email',
      sendWhatsApp: 'Send to supervisor on WhatsApp',
      sendEmail: 'Send by email',
      createWo: 'Create work order',
      emptyAlerts: 'No active red alerts logged.',
      redBannerPrefix: 'CRITICAL ALERT',
      viewAlerts: 'Open Alerts',
    },
    accuracy: {
      title: 'Model Accuracy & Validation',
      subtitle: 'Evaluated on held-out test records before deployment',
      datasetNote: 'Trained with XGBoost on the public AI4I 2020 dataset',
      precision: 'Precision',
      precisionDesc: 'Of all machines flagged red, 86.3% were true failures — keeping false alarms low.',
      recall: 'Recall',
      recallDesc: 'The model caught 81.2% of all actual machine failures before breakdown.',
      f1: 'F1 Score',
      f1Desc: 'Balanced accuracy combining precision and recall into a single reliability score.',
      threshold: 'Alert Threshold',
      thresholdDesc: 'Predicted failure probability at or above 80.0% triggers a Critical (Red) alert.',
      testRows: 'Held-Out Test Rows',
      testRowsDesc: 'Unseen sensor records used to verify performance without data leakage.',
      modelTitle: 'Production Classifier',
    },
    testReading: {
      title: 'Test a New Reading',
      subtitle: 'Enter 5 live sensor values to run instant failure-rule & baseline scoring',
      machineType: 'Machine Grade / Type',
      airTemp: 'Air Temperature (K)',
      processTemp: 'Process Temperature (K)',
      rpm: 'Rotation Speed (rpm)',
      torque: 'Torque (Nm)',
      toolWear: 'Tool Wear (min)',
      evaluateButton: 'Run Risk Evaluation',
      loadFaultyPreset: 'Load Faulty Sample',
      loadHealthyPreset: 'Load Healthy Sample',
      resultTitle: 'Evaluation Result',
      createWoFromTest: 'Create Work Order',
      createAlertFromTest: 'Log Supervisor Alert',
      rulesTitle: 'Documented AI4I Failure Rules Checked',
    },
  },
  ur: {
    appName: 'فیکٹری مائنڈ AI',
    tagline: 'پیش گوئی۔ رہنمائی۔ خودکاری۔',
    footerNote: 'یہ ڈیمو عوامی ڈیٹا سیٹ اور نمونہ مینٹیننس ریکارڈ استعمال کرتا ہے',
    sampleRecordsLabel: 'نمونہ مینٹیننس ریکارڈز',
    nav: {
      dashboard: 'ہیلتھ ڈیش بورڈ',
      chat: 'AI ٹیکنیشن چیٹ',
      workOrders: 'ورک آرڈرز',
      alerts: 'الرٹس',
      accuracy: 'ماڈل کی درستگی',
      testReading: 'نئی ریڈنگ ٹیسٹ کریں',
    },
    header: {
      activeAlerts: 'خطرناک مشینیں',
      languageLabel: 'زبان',
    },
    dashboard: {
      title: 'پلانٹ ہیلتھ ڈیش بورڈ',
      subtitle: '100 فیکٹری مشینوں کے فیل ہونے کے خطرے کا جائزہ',
      totalMachines: 'کل مشینیں',
      healthyGreen: 'درست (سبز)',
      warningYellow: 'انتباہ (پیلا)',
      criticalRed: 'خطرناک (سرخ)',
      filterAll: 'تمام',
      filterRed: 'سرخ',
      filterYellow: 'پیلا',
      filterGreen: 'سبز',
      sortRiskDesc: 'سب سے زیادہ خطرہ پہلے',
      sortRiskAsc: 'سب سے کم خطرہ پہلے',
      sortIdAsc: 'مشین آئی ڈی',
      searchPlaceholder: 'مشین آئی ڈی یا وجہ تلاش کریں (مثلاً M-054)...',
      noMachinesMatch: 'اس فلٹر کے مطابق کوئی مشین نہیں ملی۔',
      resetFilters: 'تمام مشینیں دکھائیں',
      statusRed: 'خطرناک',
      statusYellow: 'انتباہ',
      statusGreen: 'درست',
      riskLabel: 'خطرے کا فیصد',
      detailTitle: 'مشین کی تفصیل',
      sensorReadings: '5 سینسر ریڈنگز',
      whyFlagged: 'انتباہ کی وجوہات',
      pastRepairs: 'پچھلی مرمت کا ریکارڈ',
      noPastRepairs: 'اس مشین کا کوئی پچھلا مرمت ریکارڈ موجود نہیں۔',
      askAiButton: 'اس مشین کے بارے میں AI سے پوچھیں',
      createWoButton: 'ورک آرڈر بنائیں',
      closePanel: 'پینل بند کریں',
    },
    chat: {
      title: 'AI ٹیکنیشن چیٹ',
      subtitle: 'اردو، رومن اردو یا انگریزی میں سوال پوچھیں — جواب صرف مینوئل اور ماضی کے ریکارڈ سے دیا جائے گا',
      selectedMachine: 'منتخب مشین',
      allMachines: 'عمومی / کوئی خاص مشین نہیں',
      voiceLangLabel: 'آواز کی زبان',
      inputPlaceholder: 'مسئلہ لکھیں (مثلاً "motor bohat garam ho rahi hai aur awaaz aa rahi hai")...',
      sendButton: 'بھیجیں',
      micStart: 'بولیں',
      micStop: 'مائیک بند کریں',
      readAloud: 'آواز میں سنیں',
      stopReading: 'آواز بند کریں',
      similarRepair: 'ملتا جلتا پچھلا ریکارڈ',
      createWoFromChat: 'اس سے ورک آرڈر بنائیں',
      retrievedManualTitle: 'مینوئل کے متعلقہ صفحات',
      retryButton: 'دوبارہ کوشش کریں',
      emptyPromptTitle: 'آواز یا تحریر کے ذریعے مرمت کا سوال پوچھیں',
      sampleQuestionsLabel: 'نمونہ سوالات',
      thinking: 'مینوئل تلاش کیا جا رہا ہے...',
      speechUnsupported: 'اس براؤزر میں وائس ان پٹ دستیاب نہیں ہے۔ براہ کرم اپنا سوال ٹائپ کریں۔',
    },
    workOrders: {
      title: 'مینٹیننس ورک آرڈرز',
      subtitle: 'ٹیکنیشن کے لیے خودکار مرمت شیٹس اور پرنٹ/PDF سہولت',
      newManualWo: 'نیا ورک آرڈر بنائیں',
      printPdf: 'پرنٹ / PDF محفوظ کریں',
      statusOpen: 'کھلا',
      statusInProgress: 'جاری ہے',
      statusDone: 'مکمل',
      emptyTitle: 'ابھی تک کوئی ورک آرڈر نہیں بنا',
      emptySubtitle: 'ہیلتھ ڈیش بورڈ سے کوئی مشین منتخب کریں یا AI چیٹ سے ورک آرڈر بنائیں۔',
      goToDashboard: 'ڈیش بورڈ کھولیں',
      assignedTech: 'متعین ٹیکنیشن',
      downtimeHours: 'متوقع بندش',
      priority: 'ترجیح',
      date: 'تاریخ',
      repairSteps: 'مرمت کے مراحل',
      generating: 'ورک آرڈر تیار کیا جا رہا ہے...',
    },
    alerts: {
      title: 'سپروائزر الرٹس',
      subtitle: 'سرخ مشینوں کے فوری واٹس ایپ اور ای میل الرٹس',
      simulateRedButton: 'مشین سرخ ہونے کا ڈیمو چلائیں',
      supervisorSettings: 'سپروائزر رابطہ ترتیبات',
      supervisorPhoneLabel: 'سپروائزر واٹس ایپ نمبر',
      supervisorEmailLabel: 'سپروائزر ای میل',
      sendWhatsApp: 'واٹس ایپ پر سپروائزر کو بھیجیں',
      sendEmail: 'ای میل کے ذریعے بھیجیں',
      createWo: 'ورک آرڈر بنائیں',
      emptyAlerts: 'کوئی فعال سرخ الرٹ موجود نہیں۔',
      redBannerPrefix: 'ہنگامی الرٹ',
      viewAlerts: 'الرٹس دیکھیں',
    },
    accuracy: {
      title: 'ماڈل کی درستگی اور جانچ',
      subtitle: 'علیحدہ ٹیسٹ ڈیٹا پر جانچ کے نتائج',
      datasetNote: 'عوامی AI4I 2020 ڈیٹا سیٹ پر XGBoost سے تربیت یافتہ',
      precision: 'پریسیژن (درستگی)',
      precisionDesc: 'سرخ قرار دی گئی مشینوں میں سے 86.3% واقعی خراب تھیں — جھوٹے الرٹ کم رہے۔',
      recall: 'ریکال (شناخت)',
      recallDesc: 'ماڈل نے خراب ہونے سے پہلے 81.2% حقیقی خرابیوں کو پکڑ لیا۔',
      f1: 'F1 اسکور',
      f1Desc: 'پریسیژن اور ریکال کا متوازن مجموعی معیار۔',
      threshold: 'الرٹ حد',
      thresholdDesc: '80.0% یا اس سے زیادہ خطرے پر سرخ الرٹ جاری ہوتا ہے۔',
      testRows: 'ٹیسٹ ریکارڈز',
      testRowsDesc: 'وہ غیر دیکھے سینسر ریکارڈ جن پر ماڈل کی جانچ کی گئی۔',
      modelTitle: 'ماڈل کا نام',
    },
    testReading: {
      title: 'نئی ریڈنگ ٹیسٹ کریں',
      subtitle: '5 سینسر اقدار درج کر کے فوری خطرے کی جانچ کریں',
      machineType: 'مشین کی قسم',
      airTemp: 'ہوا کا درجہ حرارت (K)',
      processTemp: 'پروسیس درجہ حرارت (K)',
      rpm: 'رفتار (RPM)',
      torque: 'ٹارک (Nm)',
      toolWear: 'ٹول گھسائی (منٹ)',
      evaluateButton: 'خطرے کی جانچ کریں',
      loadFaultyPreset: 'خراب نمونہ بھریں',
      loadHealthyPreset: 'درست نمونہ بھریں',
      resultTitle: 'جانچ کا نتیجہ',
      createWoFromTest: 'ورک آرڈر بنائیں',
      createAlertFromTest: 'سپروائزر الرٹ درج کریں',
      rulesTitle: 'جانچے گئے AI4I اصول',
    },
  },
};
