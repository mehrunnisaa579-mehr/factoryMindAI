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
    sensorCol: string;
    currentCol: string;
    healthyAvgCol: string;
    alertThresholdLabel: string;
    tempGapLabel: string;
    sensorAirTemp: string;
    sensorProcessTemp: string;
    sensorRpm: string;
    sensorTorque: string;
    sensorToolWear: string;
    replacedLabel: string;
    downtimeUnit: string;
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
    fallbackBanner: string;
    groundedInPages: string;
    groundedInSinglePage: string;
    noManualMatchNotice: string;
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
    modelCardTitle: string;
    modelCardDatasetLabel: string;
    modelCardDatasetValue: string;
    modelCardModelLabel: string;
    modelCardFeaturesLabel: string;
    modelCardFeaturesValue: string;
    modelCardWeightingLabel: string;
    modelCardWeightingValue: string;
    modelCardThresholdLabel: string;
    modelCardThresholdNote: string;
    modelCardTestRowsLabel: string;
    modelCardLimitationLabel: string;
    modelCardLimitationValue: string;
    impactTitle: string;
    impactNote: string;
    impactCostLabel: string;
    impactStopsLabel: string;
    impactHoursLabel: string;
    impactResultLabel: string;
    confusionMatrixTitle: string;
    confusionMatrixSupport: string;
    caughtFailures: string;
    falseAlarms: string;
    missedFailures: string;
    correctNormal: string;
    featureImportanceTitle: string;
    featureImportanceSubtitle: string;
    reproductionMismatchNote: string;
    featureNames: Record<string, string>;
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
    emptyFieldError: string;
    invalidNumberError: string;
    tempRangeError: string;
    rpmRangeError: string;
    torqueRangeError: string;
    toolWearRangeError: string;
    honestCaption: string;
    tempGapLabel: string;
    powerLabel: string;
    wearTorqueLabel: string;
    diagnosticReasonsTitle: string;
    typeLabel: string;
    loggedInAlerts: string;
    typeLOption: string;
    typeMOption: string;
    typeHOption: string;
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
      sensorCol: 'Sensor',
      currentCol: 'Current',
      healthyAvgCol: 'Healthy Avg',
      alertThresholdLabel: 'Alert Threshold',
      tempGapLabel: 'Temp Gap',
      sensorAirTemp: 'Air Temperature',
      sensorProcessTemp: 'Process Temperature',
      sensorRpm: 'Rotation Speed',
      sensorTorque: 'Torque',
      sensorToolWear: 'Tool Wear',
      replacedLabel: 'Replaced',
      downtimeUnit: 'h downtime',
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
      fallbackBanner: 'Live AI was unavailable — this answer comes from the ABB manual and past repair history only. You can retry anytime.',
      groundedInPages: 'Answer grounded in {count} manual pages',
      groundedInSinglePage: 'Answer grounded in 1 manual page',
      noManualMatchNotice: 'The loaded ABB manual does not cover this question — please ask a supervisor.',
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
      precisionDesc: 'Of all machines flagged red, {value}% were true failures — keeping false alarms low.',
      recall: 'Recall',
      recallDesc: 'The model caught {value}% of all actual machine failures before breakdown.',
      f1: 'F1 Score',
      f1Desc: 'Balanced accuracy combining precision and recall into a single reliability score.',
      threshold: 'Alert Threshold',
      thresholdDesc: 'Predicted failure probability at or above {value}% triggers a Critical (Red) alert.',
      testRows: 'Held-Out Test Rows',
      testRowsDesc: 'Unseen sensor records used to verify performance without data leakage.',
      modelTitle: 'Production Classifier',
      modelCardTitle: 'Model Card',
      modelCardDatasetLabel: 'Dataset',
      modelCardDatasetValue: 'AI4I 2020 (10,000 rows)',
      modelCardModelLabel: 'Algorithm',
      modelCardFeaturesLabel: 'Features',
      modelCardFeaturesValue: 'Machine type, air temperature, process temperature, rotation speed, torque, tool wear, temperature gap, power',
      modelCardWeightingLabel: 'Imbalance handling',
      modelCardWeightingValue: 'Class weighting for rare failures',
      modelCardThresholdLabel: 'Alert threshold',
      modelCardThresholdNote: 'Chosen for best F1 on a held-out split',
      modelCardTestRowsLabel: 'Test rows',
      modelCardLimitationLabel: 'Limitation',
      modelCardLimitationValue: 'Scores the 100 dashboard machines offline; live "Test a New Reading" uses a deterministic AI4I rule engine.',
      impactTitle: 'Impact estimator',
      impactNote: 'Illustrative calculator driven by your own assumptions — no claim is made about measured plant results.',
      impactCostLabel: 'Cost of 1 hour of unplanned downtime (PKR — illustrative, edit for your plant)',
      impactStopsLabel: 'Unplanned stops avoided per month',
      impactHoursLabel: 'Average hours per stop',
      impactResultLabel: 'Estimated monthly saving',
      confusionMatrixTitle: 'Confusion Matrix (Held-Out Test Set)',
      confusionMatrixSupport: '{failures} actual failures · {nonFailures} normal rows',
      caughtFailures: 'Caught failures',
      falseAlarms: 'False alarms',
      missedFailures: 'Missed failures',
      correctNormal: 'Correct normal',
      featureImportanceTitle: 'Top Feature Importances (Gain)',
      featureImportanceSubtitle: 'Normalized XGBoost gain contribution across all 8 input features',
      reproductionMismatchNote: 'Figures recomputed from the same public dataset; may differ slightly from the dashboard model run.',
      featureNames: {
        rpm: 'Rotation speed (rpm)',
        power: 'Mechanical power (W)',
        tool_wear: 'Tool wear (min)',
        torque: 'Torque (Nm)',
        temp_diff: 'Temperature gap (K)',
        process_temp: 'Process temperature (K)',
        air_temp: 'Air temperature (K)',
        type: 'Machine type (L/M/H)',
      },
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
      emptyFieldError: 'Please fill in all 5 sensor fields; empty fields cannot be evaluated.',
      invalidNumberError: 'Please enter valid numeric values for all 5 sensor readings.',
      tempRangeError: 'Air and process temperatures must each be between 250 K and 400 K.',
      rpmRangeError: 'Rotation speed must be between 1 rpm and 10,000 rpm.',
      torqueRangeError: 'Torque must be between 0 Nm and 200 Nm.',
      toolWearRangeError: 'Tool wear must be between 0 min and 500 min.',
      honestCaption: 'Rule engine based on the documented AI4I failure modes plus deviation from healthy baseline. The XGBoost model scores the 100 dashboard machines offline.',
      tempGapLabel: 'Temp Gap',
      powerLabel: 'Power',
      wearTorqueLabel: 'Wear × Torque',
      diagnosticReasonsTitle: 'Diagnostic Reasons',
      typeLabel: 'Type',
      loggedInAlerts: 'Logged in Alerts',
      typeLOption: 'Type L (Low duty)',
      typeMOption: 'Type M (Medium duty)',
      typeHOption: 'Type H (Heavy duty)',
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
      sensorCol: 'سینسر',
      currentCol: 'موجودہ ریڈنگ',
      healthyAvgCol: 'درست اوسط',
      alertThresholdLabel: 'الرٹ حد',
      tempGapLabel: 'درجہ حرارت فرق',
      sensorAirTemp: 'ہوا کا درجہ حرارت',
      sensorProcessTemp: 'پروسیس درجہ حرارت',
      sensorRpm: 'گردش کی رفتار',
      sensorTorque: 'ٹارک',
      sensorToolWear: 'ٹول کی گھسائی',
      replacedLabel: 'تبدیل شدہ پرزہ',
      downtimeUnit: 'گھنٹے بندش',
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
      fallbackBanner: 'لائیو AI دستیاب نہیں تھا — یہ جواب صرف ABB مینوئل اور ماضی کے مرمت ریکارڈ سے دیا گیا ہے۔ آپ کسی بھی وقت دوبارہ کوشش کر سکتے ہیں۔',
      groundedInPages: 'جواب مینوئل کے {count} صفحات پر مبنی ہے',
      groundedInSinglePage: 'جواب مینوئل کے 1 صفحے پر مبنی ہے',
      noManualMatchNotice: 'لوڈ کیے گئے ABB مینوئل میں اس سوال کا جواب موجود نہیں ہے — براہ کرم سپروائزر سے رجوع کریں۔',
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
      precisionDesc: 'سرخ قرار دی گئی مشینوں میں سے {value}% واقعی خراب تھیں — جھوٹے الرٹ کم رہے۔',
      recall: 'ریکال (شناخت)',
      recallDesc: 'ماڈل نے خراب ہونے سے پہلے {value}% حقیقی خرابیوں کو پکڑ لیا۔',
      f1: 'F1 اسکور',
      f1Desc: 'پریسیژن اور ریکال کا متوازن مجموعی معیار۔',
      threshold: 'الرٹ حد',
      thresholdDesc: '{value}% یا اس سے زیادہ خطرے پر سرخ الرٹ جاری ہوتا ہے۔',
      testRows: 'ٹیسٹ ریکارڈز',
      testRowsDesc: 'وہ غیر دیکھے سینسر ریکارڈ جن پر ماڈل کی جانچ کی گئی۔',
      modelTitle: 'ماڈل کا نام',
      modelCardTitle: 'ماڈل کارڈ',
      modelCardDatasetLabel: 'ڈیٹا سیٹ',
      modelCardDatasetValue: 'AI4I 2020 (10,000 ریکارڈز)',
      modelCardModelLabel: 'الگورتھم',
      modelCardFeaturesLabel: 'فیچرز',
      modelCardFeaturesValue: 'مشین قسم، ہوا کا درجہ حرارت، پروسیس درجہ حرارت، گردش کی رفتار، ٹارک، ٹول گھسائی، درجہ حرارت کا فرق، پاور',
      modelCardWeightingLabel: 'نایاب خرابیوں کا توازن',
      modelCardWeightingValue: 'نایاب خرابیوں کے لیے کلاس ویٹنگ',
      modelCardThresholdLabel: 'الرٹ حد',
      modelCardThresholdNote: 'علیحدہ ٹیسٹ حصے پر بہترین F1 کے لیے منتخب',
      modelCardTestRowsLabel: 'ٹیسٹ ریکارڈز',
      modelCardLimitationLabel: 'حدود',
      modelCardLimitationValue: 'ڈیش بورڈ کی 100 مشینوں کی اسکورنگ آف لائن ہے؛ "نئی ریڈنگ ٹیسٹ کریں" طے شدہ AI4I اصول استعمال کرتا ہے۔',
      impactTitle: 'بچت کا تخمینہ کار',
      impactNote: 'آپ کے اپنے مفروضات پر مبنی مثالی کیلکولیٹر — یہ حقیقی پلانٹ نتائج کا دعویٰ نہیں ہے۔',
      impactCostLabel: 'غیر متوقع بندش کے 1 گھنٹے کی لاگت (PKR — مثالی، اپنے پلانٹ کے مطابق بدلیں)',
      impactStopsLabel: 'ماہانہ روکی گئی غیر متوقع بندشیں',
      impactHoursLabel: 'فی بندش اوسط گھنٹے',
      impactResultLabel: 'متوقع ماہانہ بچت',
      confusionMatrixTitle: 'کنفیوژن میٹرکس (ٹیسٹ ڈیٹا)',
      confusionMatrixSupport: '{failures} حقیقی خرابیاں · {nonFailures} درست ریکارڈز',
      caughtFailures: 'پکڑی گئی خرابیاں',
      falseAlarms: 'غلط الرٹس',
      missedFailures: 'رہ جانے والی خرابیاں',
      correctNormal: 'درست نارمل مشینیں',
      featureImportanceTitle: 'اہم ترین فیچرز کی اہمیت (Gain)',
      featureImportanceSubtitle: 'تمام 8 ان پٹ فیچرز میں XGBoost کا فیصد حصہ',
      reproductionMismatchNote: 'یہ اعداد و شمار اسی عوامی ڈیٹا سیٹ سے دوبارہ شمار کیے گئے ہیں؛ ڈیش بورڈ ماڈل رن سے معمولی فرق ہو سکتا ہے۔',
      featureNames: {
        rpm: 'گردش کی رفتار (rpm)',
        power: 'مکینیکل پاور (W)',
        tool_wear: 'ٹول کی گھسائی (منٹ)',
        torque: 'ٹارک (Nm)',
        temp_diff: 'درجہ حرارت کا فرق (K)',
        process_temp: 'پروسیس درجہ حرارت (K)',
        air_temp: 'ہوا کا درجہ حرارت (K)',
        type: 'مشین کی قسم (L/M/H)',
      },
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
      emptyFieldError: 'براہ کرم تمام 5 سینسر خانے پُر کریں؛ خالی خانوں کی جانچ ممکن نہیں۔',
      invalidNumberError: 'براہ کرم تمام 5 سینسر ریڈنگز کے لیے درست اعداد درج کریں۔',
      tempRangeError: 'ہوا اور پروسیس کا درجہ حرارت 250 K سے 400 K کے درمیان ہونا ضروری ہے۔',
      rpmRangeError: 'رفتار (RPM) 1 سے 10,000 کے درمیان ہونی چاہیے۔',
      torqueRangeError: 'ٹارک 0 Nm سے 200 Nm کے درمیان ہونا چاہیے۔',
      toolWearRangeError: 'ٹول گھسائی 0 سے 500 منٹ کے درمیان ہونی چاہیے۔',
      honestCaption: 'دستاویزی AI4I خرابی کے اصولوں اور درست بیس لائن سے فرق پر مبنی اصولی انجن۔ XGBoost ماڈل ڈیش بورڈ کی 100 مشینوں کو آف لائن اسکور کرتا ہے۔',
      tempGapLabel: 'درجہ حرارت فرق',
      powerLabel: 'پاور',
      wearTorqueLabel: 'گھسائی × ٹارک',
      diagnosticReasonsTitle: 'تشخیصی وجوہات',
      typeLabel: 'قسم',
      loggedInAlerts: 'الرٹس میں درج ہو گیا',
      typeLOption: 'قسم L (ہلکا لوڈ)',
      typeMOption: 'قسم M (درمیانہ لوڈ)',
      typeHOption: 'قسم H (بھاری لوڈ)',
    },
  },
};

const SENSOR_NAME_URDU_MAP: Record<string, string> = {
  'air temperature': 'ہوا کا درجہ حرارت',
  'process temperature': 'پروسیس درجہ حرارت',
  'rotation speed': 'گردش کی رفتار',
  torque: 'ٹارک',
  'tool wear': 'ٹول کی گھسائی',
  'temperature gap': 'درجہ حرارت کا فرق',
  'power draw': 'پاور لوڈ',
};

export function translateMachineReason(reason: string, lang: UILanguage): string {
  if (lang !== 'ur') return reason;

  // Pattern 1: "<Sensor name> N% above/below normal"
  const pctMatch = reason.match(
    /^([A-Za-z ]+?)\s+(\d+(?:\.\d+)?)%\s+(above|below)\s+normal$/i
  );
  if (pctMatch) {
    const sensorKey = pctMatch[1].trim().toLowerCase();
    const sensorUr = SENSOR_NAME_URDU_MAP[sensorKey];
    if (sensorUr) {
      const dirUr = pctMatch[3].toLowerCase() === 'above' ? 'زیادہ' : 'کم';
      return `${sensorUr} معمول سے ${pctMatch[2]}% ${dirUr}`;
    }
  }

  // Pattern 2: scoring.ts healthy message
  if (reason === 'All 5 sensor readings are within healthy operating ranges') {
    return 'تمام 5 سینسر ریڈنگز درست حدود کے اندر ہیں';
  }

  // Pattern 3: Heat dissipation rule
  const heatRule = reason.match(
    /^Temperature gap is ([\d.]+) K \(below 8\.6 K\) while rotation speed is ([\d.]+) rpm \(below 1380 rpm\)$/
  );
  if (heatRule) {
    return `درجہ حرارت کا فرق ${heatRule[1]} K (8.6 K سے کم) ہے جبکہ گردش کی رفتار ${heatRule[2]} rpm (1380 rpm سے کم) ہے`;
  }

  // Pattern 4: Power rule
  const powerRule = reason.match(
    /^Mechanical power is ([\d,]+) W, (below 3,500 W|above 9,000 W) operating limit$/
  );
  if (powerRule) {
    const dirUr = powerRule[2].startsWith('below')
      ? '3,500 W کی کم حد سے نیچے'
      : '9,000 W کی زیادہ حد سے اوپر';
    return `مکینیکل پاور ${powerRule[1]} W ہے، جو ${dirUr} ہے`;
  }

  // Pattern 5: Overstrain rule
  const overstrainRule = reason.match(
    /^Overstrain load \(tool wear × torque\) is ([\d,]+), above the ([\d,]+) limit for Type ([LMH])$/
  );
  if (overstrainRule) {
    return `اوور اسٹرین لوڈ (گھسائی × ٹارک) ${overstrainRule[1]} ہے، جو قسم ${overstrainRule[3]} کی حد ${overstrainRule[2]} سے زیادہ ہے`;
  }

  // Pattern 6: Tool wear rule
  const wearRule = reason.match(
    /^Tool wear is ([\d.]+) min, at or above the 200 min limit$/
  );
  if (wearRule) {
    return `ٹول کی گھسائی ${wearRule[1]} منٹ ہے، جو 200 منٹ کی حد کے برابر یا اس سے زیادہ ہے`;
  }

  // Near-limit warnings from scoring.ts
  const nearHeat = reason.match(
    /^Temperature gap \(([\d.]+) K\) and speed \(([\d.]+) rpm\) are approaching the heat dissipation boundary$/
  );
  if (nearHeat) {
    return `درجہ حرارت کا فرق (${nearHeat[1]} K) اور رفتار (${nearHeat[2]} rpm) حرارت اخراج کی حد کے قریب پہنچ رہے ہیں`;
  }

  const nearPower = reason.match(
    /^Power draw \(([\d,]+) W\) is approaching the 3,500–9,000 W limit$/
  );
  if (nearPower) {
    return `پاور لوڈ (${nearPower[1]} W) 3,500–9,000 W کی حد کے قریب پہنچ رہا ہے`;
  }

  const nearOverstrain = reason.match(
    /^Overstrain load \(([\d,]+)\) is above 85% of the ([\d,]+) limit$/
  );
  if (nearOverstrain) {
    return `اوور اسٹرین لوڈ (${nearOverstrain[1]})، ${nearOverstrain[2]} کی حد کے 85% سے زیادہ ہے`;
  }

  const nearWear = reason.match(
    /^Tool wear is ([\d.]+) min, approaching the 200 min replacement threshold$/
  );
  if (nearWear) {
    return `ٹول کی گھسائی ${nearWear[1]} منٹ ہے، جو 200 منٹ کی تبدیلی حد کے قریب ہے`;
  }

  // Baseline deviation reasons from scoring.ts
  const baseDev = reason.match(
    /^(Torque|Rotation speed|Tool wear) is (\d+)% (above|below) healthy baseline \(([^)]+)\)$/
  );
  if (baseDev) {
    const sensorUr = SENSOR_NAME_URDU_MAP[baseDev[1].toLowerCase()];
    if (sensorUr) {
      const dirUr = baseDev[3] === 'above' ? 'زیادہ' : 'کم';
      return `${sensorUr} درست اوسط (${baseDev[4]}) سے ${baseDev[2]}% ${dirUr} ہے`;
    }
  }

  return reason;
}
