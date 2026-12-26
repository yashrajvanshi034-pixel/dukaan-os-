import { Language } from '../types/dukaan';

export interface Translations {
  tagline: string;
  navMainMenu: string;
  navBusiness: string;
  navSystem: string;
  navDashboard: string;
  navStock: string;
  navQuickScan: string;
  navBilling: string;
  navReports: string;
  navInvoice: string;
  navSettings: string;
  newBillCta: string;
  localModeLabel: string;
  cancel: string;
  confirm: string;
  save: string;
  close: string;
  delete: string;
  archive: string;
  restore: string;
  edit: string;
  print: string;
  search: string;
  all: string;
  available: string;
  sold: string;
  archived: string;
  status: string;
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  supplier: string;
  purchasePrice: string;
  sellingPrice: string;
  imei1: string;
  imei2: string;
  optional: string;
  actions: string;
  date: string;
  amount: string;
  noData: string;

  // Dashboard
  welcomeGreeting: string;
  welcomeSubtitle: string;
  todaySales: string;
  totalStock: string;
  availablePhones: string;
  lowStockAlerts: string;
  stockValue: string;
  billsToday: string;
  units: string;
  modelsLow: string;
  quickActions: string;
  startQuickScan: string;
  addSingleStock: string;
  addBulkStock: string;
  viewAllStock: string;
  lowStockTitle: string;
  lowStockEmpty: string;
  restockBtn: string;
  recentTransactions: string;
  recentTransactionsEmpty: string;
  recentlyAddedStock: string;
  recentlyAddedEmpty: string;
  viewInvoice: string;

  // Stock
  stockSearchPlaceholder: string;
  allBrands: string;
  singleAddTitle: string;
  bulkAddTitle: string;
  editPriceTitle: string;
  updatePrice: string;
  usePendingScan: string;
  historyBtn: string;
  deviceHistoryTitle: string;
  archiveReasonPlaceholder: string;
  archiveConfirmTitle: string;
  archiveConfirmDesc: string;
  restoreConfirmTitle: string;
  restoreConfirmDesc: string;
  bulkImeiHelp: string;
  bulkImeiPlaceholder: string;
  stageToPending: string;
  saveStockNow: string;
  noStockFound: string;
  validationBrandModel: string;
  validationImei1: string;
  validationImei2: string;
  validationSameImei: string;
  validationDuplicateImei: string;
  validationPrice: string;
  stockSavedMsg: string;
  bulkStagedMsg: string;
  neverSilentDeleteNote: string;

  // QuickScan
  quickScanTitle: string;
  quickScanSubtitle: string;
  deviceDefaultsTitle: string;
  scannerReady: string;
  scannerHint: string;
  dualImeiMode: string;
  scanImei1Label: string;
  scanImei2Label: string;
  addScannedBtn: string;
  pendingBatchTitle: string;
  pendingPhonesCount: string;
  pendingEmpty: string;
  clearBatch: string;
  reviewAndSaveBatch: string;
  useFirstInForm: string;
  extractedNotice: string;
  validImei: string;
  duplicateImei: string;
  invalidImei: string;
  batchSaveModalTitle: string;
  batchSaveConfirmBtn: string;
  stepWaitingImei2: string;
  skipImei2: string;
  fillDemoScan: string;

  // Billing
  billingTabNew: string;
  billingTabHistory: string;
  customerDetails: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerGstin: string;
  selectProducts: string;
  scanOrSearchImei: string;
  noAvailablePhones: string;
  billSummary: string;
  noItemsSelected: string;
  subtotal: string;
  discount: string;
  gstRate: string;
  gstInclusive: string;
  gstExclusive: string;
  taxableAmount: string;
  cgst: string;
  sgst: string;
  grandTotal: string;
  paymentMethod: string;
  payCash: string;
  payUpi: string;
  payCard: string;
  payEmi: string;
  generateInvoice: string;
  billNotes: string;
  billsHistoryEmpty: string;
  validationCustomerName: string;
  validationCustomerPhone: string;
  validationCustomerGstin: string;
  validationSelectItem: string;

  // Reports
  reportsTitle: string;
  totalSalesRevenue: string;
  estimatedProfit: string;
  inventoryPurchaseValue: string;
  potentialSellingValue: string;
  brandBreakdown: string;
  paymentBreakdown: string;
  exportStockCsv: string;
  unitsSold: string;
  avgMargin: string;

  // Custom Invoice
  invoiceEditorTitle: string;
  invoicePreviewTitle: string;
  shopName: string;
  taglineLabel: string;
  shopPhone: string;
  shopEmail: string;
  shopAddress: string;
  gstinLabel: string;
  invoicePrefix: string;
  accentColor: string;
  logoUpload: string;
  removeLogo: string;
  warrantyPolicy: string;
  returnPolicy: string;
  footerNote: string;
  saveInvoiceSettings: string;
  printSampleInvoice: string;

  // Settings / History / Backup
  tabAuditHistory: string;
  tabBackup: string;
  tabShopProfile: string;
  tabRoadmap: string;
  ownerName: string;
  lowStockThreshold: string;
  defaultGstRate: string;
  languageLabel: string;
  downloadBackup: string;
  restoreBackup: string;
  resetDemoData: string;
  prototypeBannerTitle: string;
  prototypeBannerDesc: string;
  roadmapTitle: string;
  roadmapDesc: string;
  roleOwner: string;
  roleManager: string;
  roleStaff: string;
  plannedLabel: string;
  auditSearchPlaceholder: string;
  auditEmpty: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  hinglish: {
    tagline: 'Kam English. Kam Typing. Kam Tension.',
    navMainMenu: 'Main Menu',
    navBusiness: 'Business',
    navSystem: 'System',
    navDashboard: 'Dashboard',
    navStock: 'Stock Management',
    navQuickScan: 'QuickScan IMEI',
    navBilling: 'Fast Billing',
    navReports: 'Reports',
    navInvoice: 'Custom Invoice',
    navSettings: 'History & Backup',
    newBillCta: 'Naya Bill',
    localModeLabel: 'Local Prototype',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save Karein',
    close: 'Band Karein',
    delete: 'Hatayein',
    archive: 'Archive',
    restore: 'Wapas Laayein',
    edit: 'Edit',
    print: 'Print Invoice',
    search: 'Search',
    all: 'Sab',
    available: 'Available',
    sold: 'Sold',
    archived: 'Archived',
    status: 'Status',
    brand: 'Brand',
    model: 'Model',
    ram: 'RAM',
    storage: 'Storage',
    colour: 'Colour',
    supplier: 'Supplier',
    purchasePrice: 'Purchase Price (₹)',
    sellingPrice: 'Selling Price (₹)',
    imei1: 'IMEI 1',
    imei2: 'IMEI 2',
    optional: 'Optional',
    actions: 'Actions',
    date: 'Date',
    amount: 'Amount',
    noData: 'Koi record nahi mila.',

    welcomeGreeting: 'Namaste, Shop Owner!',
    welcomeSubtitle: 'Aaj aapke business mein kya chal raha hai? Ek nazar mein dekhein.',
    todaySales: 'Aaj Ki Sales',
    totalStock: 'Total Stock',
    availablePhones: 'Available Phones',
    lowStockAlerts: 'Low Stock Alerts',
    stockValue: 'Stock Value',
    billsToday: 'bill aaj',
    units: 'units',
    modelsLow: 'model kam hain',
    quickActions: 'Quick Actions',
    startQuickScan: 'Start QuickScan',
    addSingleStock: 'Phone Add Karein',
    addBulkStock: 'Bulk Add Stock',
    viewAllStock: 'Sab Stock Dekhein',
    lowStockTitle: 'Low Stock Alerts',
    lowStockEmpty: 'Sabhi models sufficient stock mein hain.',
    restockBtn: 'Restock',
    recentTransactions: 'Recent Transactions',
    recentTransactionsEmpty: 'Abhi tak koi bill nahi bana hai.',
    recentlyAddedStock: 'Haal Hi Mein Aaya Stock',
    recentlyAddedEmpty: 'Abhi koi stock add nahi hua hai.',
    viewInvoice: 'Bill Dekhein',

    stockSearchPlaceholder: 'Brand, model, IMEI ya supplier search karein...',
    allBrands: 'Sabhi Brands',
    singleAddTitle: 'Naya Phone Add Karein',
    bulkAddTitle: 'Bulk Phones Add Karein',
    editPriceTitle: 'Price Update Karein',
    updatePrice: 'Price Save Karein',
    usePendingScan: 'Pending Scan Load Karein',
    historyBtn: 'History',
    deviceHistoryTitle: 'Device Stock History',
    archiveReasonPlaceholder: 'Archive karne ka reason likhein (jaise: Damaged box, Return to supplier)...',
    archiveConfirmTitle: 'Stock record archive karein?',
    archiveConfirmDesc: 'DukaanOS kabhi bhi stock silently delete nahi karta. Ye record Archived tab mein history ke saath safe rahega.',
    restoreConfirmTitle: 'Record wapas Available karein?',
    restoreConfirmDesc: 'Ye phone phir se Available stock aur billing list mein dikhai dega.',
    bulkImeiHelp: 'Har line mein ek IMEI paste ya type karein. Dual IMEI ke liye comma se separate karein: IMEI1, IMEI2',
    bulkImeiPlaceholder: '356938035643809\n356938035643817, 356938035643825',
    stageToPending: 'Pending Batch Mein Bhejein',
    saveStockNow: 'Stock Save Karein',
    noStockFound: 'Filter ke hisaab se koi phone nahi mila.',
    validationBrandModel: 'Brand aur Model dono zaroori hain.',
    validationImei1: 'IMEI 1 valid 15-digit Luhn IMEI hona chahiye.',
    validationImei2: 'IMEI 2 valid 15-digit Luhn IMEI hona chahiye.',
    validationSameImei: 'IMEI 1 aur IMEI 2 same nahi ho sakte.',
    validationDuplicateImei: 'Duplicate IMEI! Ye phone pehle se stock ya pending batch mein hai.',
    validationPrice: 'Valid Purchase aur Selling Price daalein (0 ya zyada).',
    stockSavedMsg: 'Stock safaltapoorvak save ho gaya!',
    bulkStagedMsg: 'valid phone(s) Pending Batch mein add ho gaye. Review karke save karein.',
    neverSilentDeleteNote: 'Safety rule: Koi bhi stock record silently delete nahi hota — sirf reason ke saath Archive hota hai.',

    quickScanTitle: 'QuickScan – USB Barcode Ready',
    quickScanSubtitle: 'Pehle phone details ek baar set karein. Phir box se seedha IMEI scan karte jayein.',
    deviceDefaultsTitle: 'Phone Details (Batch Defaults)',
    scannerReady: 'Scanner Ready',
    scannerHint: 'USB barcode scanner se scan karein ya 15-digit IMEI manually type karein.',
    dualImeiMode: 'Dual IMEI Mode (IMEI 1 → IMEI 2)',
    scanImei1Label: 'Scan / Enter IMEI 1',
    scanImei2Label: 'Scan / Enter IMEI 2',
    addScannedBtn: 'Batch Mein Add Karein',
    pendingBatchTitle: 'Pending Stock Batch (Save Se Pehle Review Karein)',
    pendingPhonesCount: 'Pending Phones',
    pendingEmpty: 'Abhi pending batch khali hai. Upar se IMEI scan karein.',
    clearBatch: 'Batch Clear Karein',
    reviewAndSaveBatch: 'Review & Save Batch',
    useFirstInForm: 'Single Form Mein Kholein',
    extractedNotice: 'Dirty barcode string se IMEI auto-extract kiya gaya:',
    validImei: 'Valid',
    duplicateImei: 'Duplicate',
    invalidImei: 'Invalid',
    batchSaveModalTitle: 'Pending Stock Batch Save Karein?',
    batchSaveConfirmBtn: 'Confirm & Save Sabhi',
    stepWaitingImei2: 'IMEI 1 mil gaya! Ab IMEI 2 scan karein ya skip karein.',
    skipImei2: 'IMEI 2 Skip Karein & Add',
    fillDemoScan: 'Demo Valid IMEI',

    billingTabNew: 'Naya Bill Banayein',
    billingTabHistory: 'Purane Bills',
    customerDetails: 'Customer Details',
    customerName: 'Customer Name',
    customerPhone: 'Mobile Number',
    customerAddress: 'Address',
    customerGstin: 'Customer GSTIN',
    selectProducts: 'Phone / IMEI Chunein',
    scanOrSearchImei: 'IMEI scan karein ya model search karein...',
    noAvailablePhones: 'Bikne ke liye koi available phone nahi bacha.',
    billSummary: 'Bill Summary',
    noItemsSelected: 'Bill banane ke liye left side se phone chunein.',
    subtotal: 'Subtotal',
    discount: 'Discount',
    gstRate: 'GST Rate',
    gstInclusive: 'GST Inclusive',
    gstExclusive: 'GST Exclusive',
    taxableAmount: 'Taxable Value',
    cgst: 'CGST',
    sgst: 'SGST',
    grandTotal: 'Grand Total',
    paymentMethod: 'Payment Method',
    payCash: 'Cash',
    payUpi: 'UPI',
    payCard: 'Card',
    payEmi: 'EMI / Finance',
    generateInvoice: 'Invoice Banayein',
    billNotes: 'Bill Note / Freebies',
    billsHistoryEmpty: 'Abhi tak koi invoice generate nahi hua hai.',
    validationCustomerName: 'Customer ka naam likhein.',
    validationCustomerPhone: 'Valid 10-digit Indian mobile number daalein.',
    validationCustomerGstin: 'GSTIN format galat hai (15 characters).',
    validationSelectItem: 'Kam se kam ek phone select karein.',

    reportsTitle: 'Stock & Sales Reports',
    totalSalesRevenue: 'Total Sales Revenue',
    estimatedProfit: 'Estimated Margin',
    inventoryPurchaseValue: 'Inventory Purchase Value',
    potentialSellingValue: 'Potential Selling Value',
    brandBreakdown: 'Brand-wise Stock Summary',
    paymentBreakdown: 'Payment Method Breakdown',
    exportStockCsv: 'Stock CSV Download',
    unitsSold: 'Units Sold',
    avgMargin: 'Est. Margin',

    invoiceEditorTitle: 'Custom Invoice Settings',
    invoicePreviewTitle: 'Live Invoice Preview',
    shopName: 'Shop Name',
    taglineLabel: 'Shop Tagline',
    shopPhone: 'Shop Mobile Number',
    shopEmail: 'Email',
    shopAddress: 'Shop Address',
    gstinLabel: 'Shop GSTIN',
    invoicePrefix: 'Invoice Prefix',
    accentColor: 'Invoice Accent Colour',
    logoUpload: 'Logo Upload Karein',
    removeLogo: 'Logo Hatayein',
    warrantyPolicy: 'Warranty Policy',
    returnPolicy: 'Return / Exchange Policy',
    footerNote: 'Footer Note',
    saveInvoiceSettings: 'Invoice Design Save Karein',
    printSampleInvoice: 'Print Sample',

    tabAuditHistory: 'Stock History',
    tabBackup: 'Backup & Restore',
    tabShopProfile: 'Shop Profile',
    tabRoadmap: 'Permissions (Planned)',
    ownerName: 'Owner Name',
    lowStockThreshold: 'Low Stock Alert Limit (units)',
    defaultGstRate: 'Default GST Rate (%)',
    languageLabel: 'App Language',
    downloadBackup: 'JSON Backup Download Karein',
    restoreBackup: 'Backup File Restore Karein',
    resetDemoData: 'Sab Data Reset Karein',
    prototypeBannerTitle: 'Frontend Prototype Notice',
    prototypeBannerDesc:
      'Ye DukaanOS ka initial browser prototype hai. Sabhi records aapke browser ke localStorage mein saved hain — cloud sync ya production security abhi backend integration ke saath future version mein aayegi. Regular JSON backup lete rahein.',
    roadmapTitle: 'User Permissions (Future Version)',
    roadmapDesc:
      'Ye role-based access control abhi sirf future backend version ke liye planned hai. Is prototype mein koi login/password active nahi hai.',
    roleOwner: 'Owner',
    roleManager: 'Store Manager',
    roleStaff: 'Sales Staff',
    plannedLabel: 'Planned',
    auditSearchPlaceholder: 'Action, IMEI, model ya bill number search karein...',
    auditEmpty: 'Koi history record nahi mila.',
  },

  hi: {
    tagline: 'कम इंग्लिश। कम टाइपिंग। कम टेंशन।',
    navMainMenu: 'मुख्य मेनू',
    navBusiness: 'व्यापार',
    navSystem: 'सिस्टम',
    navDashboard: 'डैशबोर्ड',
    navStock: 'स्टॉक प्रबंधन',
    navQuickScan: 'क्विकस्कैन IMEI',
    navBilling: 'फास्ट बिलिंग',
    navReports: 'रिपोर्ट्स',
    navInvoice: 'कस्टम इनवॉइस',
    navSettings: 'हिस्ट्री व बैकअप',
    newBillCta: 'नया बिल',
    localModeLabel: 'लोकल प्रोटोटाइप',
    cancel: 'रद्द करें',
    confirm: 'पुष्टि करें',
    save: 'सेव करें',
    close: 'बंद करें',
    delete: 'हटाएं',
    archive: 'आर्काइव',
    restore: 'वापस लाएं',
    edit: 'बदलें',
    print: 'इनवॉइस प्रिंट करें',
    search: 'खोजें',
    all: 'सभी',
    available: 'उपलब्ध',
    sold: 'बिका हुआ',
    archived: 'आर्काइव्ड',
    status: 'स्थिति',
    brand: 'ब्रांड',
    model: 'मॉडल',
    ram: 'RAM',
    storage: 'स्टोरेज',
    colour: 'रंग',
    supplier: 'सप्लायर',
    purchasePrice: 'खरीद मूल्य (₹)',
    sellingPrice: 'बिक्री मूल्य (₹)',
    imei1: 'IMEI 1',
    imei2: 'IMEI 2',
    optional: 'वैकल्पिक',
    actions: 'क्रियाएं',
    date: 'तारीख',
    amount: 'राशि',
    noData: 'कोई रिकॉर्ड नहीं मिला।',

    welcomeGreeting: 'नमस्ते, दुकान मालिक!',
    welcomeSubtitle: 'आज आपके व्यवसाय का सारांश यहाँ देखें।',
    todaySales: 'आज की बिक्री',
    totalStock: 'कुल स्टॉक',
    availablePhones: 'उपलब्ध फोन',
    lowStockAlerts: 'कम स्टॉक अलर्ट',
    stockValue: 'स्टॉक मूल्य',
    billsToday: 'बिल आज',
    units: 'यूनिट',
    modelsLow: 'मॉडल कम हैं',
    quickActions: 'त्वरित कार्य',
    startQuickScan: 'क्विकस्कैन शुरू करें',
    addSingleStock: 'फोन जोड़ें',
    addBulkStock: 'बल्क स्टॉक जोड़ें',
    viewAllStock: 'सारा स्टॉक देखें',
    lowStockTitle: 'कम स्टॉक अलर्ट',
    lowStockEmpty: 'सभी मॉडल पर्याप्त स्टॉक में हैं।',
    restockBtn: 'रीस्टॉक',
    recentTransactions: 'हाल की बिक्री',
    recentTransactionsEmpty: 'अभी तक कोई बिल नहीं बना है।',
    recentlyAddedStock: 'हाल में जोड़ा गया स्टॉक',
    recentlyAddedEmpty: 'अभी तक कोई स्टॉक नहीं जोड़ा गया।',
    viewInvoice: 'बिल देखें',

    stockSearchPlaceholder: 'ब्रांड, मॉडल, IMEI या सप्लायर खोजें...',
    allBrands: 'सभी ब्रांड',
    singleAddTitle: 'नया फोन जोड़ें',
    bulkAddTitle: 'बल्क फोन जोड़ें',
    editPriceTitle: 'मूल्य अपडेट करें',
    updatePrice: 'मूल्य सेव करें',
    usePendingScan: 'पेंडिंग स्कैन भरें',
    historyBtn: 'हिस्ट्री',
    deviceHistoryTitle: 'डिवाइस स्टॉक हिस्ट्री',
    archiveReasonPlaceholder: 'आर्काइव करने का कारण लिखें (जैसे: डैमेज बॉक्स, सप्लायर रिटर्न)...',
    archiveConfirmTitle: 'स्टॉक रिकॉर्ड आर्काइव करें?',
    archiveConfirmDesc: 'DukaanOS कभी भी स्टॉक रिकॉर्ड चुपचाप डिलीट नहीं करता। यह रिकॉर्ड इतिहास के साथ आर्काइव्ड में सुरक्षित रहेगा।',
    restoreConfirmTitle: 'रिकॉर्ड फिर से उपलब्ध करें?',
    restoreConfirmDesc: 'यह फोन फिर से उपलब्ध स्टॉक और बिलिंग सूची में दिखाई देगा।',
    bulkImeiHelp: 'हर लाइन में एक IMEI लिखें या पेस्ट करें। दो IMEI के लिए कॉमा लगाएं: IMEI1, IMEI2',
    bulkImeiPlaceholder: '356938035643809\n356938035643817, 356938035643825',
    stageToPending: 'पेंडिंग बैच में भेजें',
    saveStockNow: 'स्टॉक सेव करें',
    noStockFound: 'खोज के अनुसार कोई फोन नहीं मिला।',
    validationBrandModel: 'ब्रांड और मॉडल दोनों आवश्यक हैं।',
    validationImei1: 'IMEI 1 वैध 15-अंकों का IMEI होना चाहिए।',
    validationImei2: 'IMEI 2 वैध 15-अंकों का IMEI होना चाहिए।',
    validationSameImei: 'IMEI 1 और IMEI 2 समान नहीं हो सकते।',
    validationDuplicateImei: 'डुप्लीकेट IMEI! यह फोन पहले से स्टॉक या पेंडिंग बैच में मौजूद है।',
    validationPrice: 'वैध खरीद और बिक्री मूल्य दर्ज करें।',
    stockSavedMsg: 'स्टॉक सफलतापूर्वक सेव हो गया!',
    bulkStagedMsg: 'वैध फोन पेंडिंग बैच में जोड़े गए। जांच के बाद सेव करें।',
    neverSilentDeleteNote: 'सुरक्षा नियम: कोई भी स्टॉक रिकॉर्ड चुपचाप नहीं हटता — केवल कारण सहित आर्काइव होता है।',

    quickScanTitle: 'क्विकस्कैन – USB बारकोड तैयार',
    quickScanSubtitle: 'पहले फोन का विवरण सेट करें, फिर सीधे बारकोड से IMEI स्कैन करते जाएं।',
    deviceDefaultsTitle: 'फोन विवरण (बैच डिफ़ॉल्ट)',
    scannerReady: 'स्कैनर तैयार है',
    scannerHint: 'USB बारकोड स्कैनर से स्कैन करें या 15-अंकों का IMEI लिखें।',
    dualImeiMode: 'डुअल IMEI मोड (IMEI 1 → IMEI 2)',
    scanImei1Label: 'IMEI 1 स्कैन / दर्ज करें',
    scanImei2Label: 'IMEI 2 स्कैन / दर्ज करें',
    addScannedBtn: 'बैच में जोड़ें',
    pendingBatchTitle: 'पेंडिंग स्टॉक बैच (सेव से पहले जांचें)',
    pendingPhonesCount: 'पेंडिंग फोन',
    pendingEmpty: 'पेंडिंग बैच खाली है। ऊपर से IMEI स्कैन करें।',
    clearBatch: 'बैच साफ करें',
    reviewAndSaveBatch: 'जांचें और बैच सेव करें',
    useFirstInForm: 'सिंगल फॉर्म में खोलें',
    extractedNotice: 'बारकोड टेक्स्ट से IMEI ऑटो-निकाला गया:',
    validImei: 'वैध',
    duplicateImei: 'डुप्लीकेट',
    invalidImei: 'अवैध',
    batchSaveModalTitle: 'पेंडिंग स्टॉक बैच सेव करें?',
    batchSaveConfirmBtn: 'पुष्टि करें और सभी सेव करें',
    stepWaitingImei2: 'IMEI 1 मिल गया! अब IMEI 2 स्कैन करें या स्किप करें।',
    skipImei2: 'IMEI 2 छोड़ें और जोड़ें',
    fillDemoScan: 'डेमो वैध IMEI',

    billingTabNew: 'नया बिल बनाएं',
    billingTabHistory: 'पुराने बिल',
    customerDetails: 'ग्राहक विवरण',
    customerName: 'ग्राहक का नाम',
    customerPhone: 'मोबाइल नंबर',
    customerAddress: 'पता',
    customerGstin: 'ग्राहक GSTIN',
    selectProducts: 'फोन / IMEI चुनें',
    scanOrSearchImei: 'IMEI स्कैन करें या मॉडल खोजें...',
    noAvailablePhones: 'बिक्री के लिए कोई उपलब्ध फोन नहीं है।',
    billSummary: 'बिल सारांश',
    noItemsSelected: 'बिल बनाने के लिए बाईं ओर से फोन चुनें।',
    subtotal: 'उप-योग',
    discount: 'छूट (Discount)',
    gstRate: 'GST दर',
    gstInclusive: 'GST सहित',
    gstExclusive: 'GST अलग से',
    taxableAmount: 'कर योग्य राशि',
    cgst: 'CGST',
    sgst: 'SGST',
    grandTotal: 'कुल देय राशि',
    paymentMethod: 'भुगतान माध्यम',
    payCash: 'नकद (Cash)',
    payUpi: 'UPI',
    payCard: 'कार्ड',
    payEmi: 'EMI / फाइनेंस',
    generateInvoice: 'इनवॉइस बनाएं',
    billNotes: 'बिल नोट',
    billsHistoryEmpty: 'अभी तक कोई बिल नहीं बना है।',
    validationCustomerName: 'कृपया ग्राहक का नाम लिखें।',
    validationCustomerPhone: 'कृपया वैध 10-अंकों का मोबाइल नंबर लिखें।',
    validationCustomerGstin: 'GSTIN प्रारूप गलत है (15 अक्षर)।',
    validationSelectItem: 'कम से कम एक फोन चुनें।',

    reportsTitle: 'स्टॉक व बिक्री रिपोर्ट',
    totalSalesRevenue: 'कुल बिक्री राजस्व',
    estimatedProfit: 'अनुमानित मार्जिन',
    inventoryPurchaseValue: 'स्टॉक खरीद मूल्य',
    potentialSellingValue: 'अनुमानित बिक्री मूल्य',
    brandBreakdown: 'ब्रांड के अनुसार स्टॉक',
    paymentBreakdown: 'भुगतान माध्यम के अनुसार बिक्री',
    exportStockCsv: 'स्टॉक CSV डाउनलोड करें',
    unitsSold: 'बिके यूनिट',
    avgMargin: 'अनुमानित मार्जिन',

    invoiceEditorTitle: 'कस्टम इनवॉइस सेटिंग्स',
    invoicePreviewTitle: 'लाइव इनवॉइस प्रीव्यू',
    shopName: 'दुकान का नाम',
    taglineLabel: 'टैगलाइन',
    shopPhone: 'दुकान का मोबाइल नंबर',
    shopEmail: 'ईमेल',
    shopAddress: 'दुकान का पता',
    gstinLabel: 'दुकान GSTIN',
    invoicePrefix: 'इनवॉइस प्रीफिक्स',
    accentColor: 'इनवॉइस रंग',
    logoUpload: 'लोगो अपलोड करें',
    removeLogo: 'लोगो हटाएं',
    warrantyPolicy: 'वारंटी नीति',
    returnPolicy: 'रिटर्न / एक्सचेंज नीति',
    footerNote: 'फुटर संदेश',
    saveInvoiceSettings: 'इनवॉइस डिज़ाइन सेव करें',
    printSampleInvoice: 'सैंपल प्रिंट करें',

    tabAuditHistory: 'स्टॉक हिस्ट्री',
    tabBackup: 'बैकअप व रिस्टोर',
    tabShopProfile: 'दुकान प्रोफ़ाइल',
    tabRoadmap: 'अनुमतियाँ (आगामी)',
    ownerName: 'मालिक का नाम',
    lowStockThreshold: 'कम स्टॉक अलर्ट सीमा (यूनिट)',
    defaultGstRate: 'डिफ़ॉल्ट GST दर (%)',
    languageLabel: 'ऐप भाषा',
    downloadBackup: 'JSON बैकअप डाउनलोड करें',
    restoreBackup: 'बैकअप फ़ाइल रिस्टोर करें',
    resetDemoData: 'सभी डेटा रीसेट करें',
    prototypeBannerTitle: 'फ्रंटएंड प्रोटोटाइप सूचना',
    prototypeBannerDesc:
      'यह DukaanOS का प्रारंभिक ब्राउज़र प्रोटोटाइप है। सभी रिकॉर्ड आपके ब्राउज़र के localStorage में सेव हैं। क्लाउड सिंक व सुरक्षा भविष्य के बैकएंड संस्करण में आएंगे। कृपया नियमित JSON बैकअप लेते रहें।',
    roadmapTitle: 'यूज़र अनुमतियाँ (भविष्य के संस्करण में)',
    roadmapDesc:
      'यह रोल-आधारित अनुमति प्रणाली भविष्य के बैकएंड संस्करण के लिए नियोजित है। इस प्रोटोटाइप में लॉगिन सक्रिय नहीं है।',
    roleOwner: 'मालिक (Owner)',
    roleManager: 'स्टोर मैनेजर',
    roleStaff: 'सेल्स स्टाफ',
    plannedLabel: 'आगामी',
    auditSearchPlaceholder: 'कार्य, IMEI, मॉडल या बिल नंबर खोजें...',
    auditEmpty: 'कोई हिस्ट्री रिकॉर्ड नहीं मिला।',
  },

  en: {
    tagline: 'Less English. Less Typing. Less Stress.',
    navMainMenu: 'Main Menu',
    navBusiness: 'Business',
    navSystem: 'System',
    navDashboard: 'Dashboard',
    navStock: 'Stock Management',
    navQuickScan: 'QuickScan IMEI',
    navBilling: 'Billing',
    navReports: 'Reports',
    navInvoice: 'Custom Invoice',
    navSettings: 'History & Backup',
    newBillCta: 'New Bill',
    localModeLabel: 'Local Prototype',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    close: 'Close',
    delete: 'Remove',
    archive: 'Archive',
    restore: 'Restore',
    edit: 'Edit',
    print: 'Print Invoice',
    search: 'Search',
    all: 'All',
    available: 'Available',
    sold: 'Sold',
    archived: 'Archived',
    status: 'Status',
    brand: 'Brand',
    model: 'Model',
    ram: 'RAM',
    storage: 'Storage',
    colour: 'Colour',
    supplier: 'Supplier',
    purchasePrice: 'Purchase Price (₹)',
    sellingPrice: 'Selling Price (₹)',
    imei1: 'IMEI 1',
    imei2: 'IMEI 2',
    optional: 'Optional',
    actions: 'Actions',
    date: 'Date',
    amount: 'Amount',
    noData: 'No records found.',

    welcomeGreeting: 'Welcome, Shop Owner',
    welcomeSubtitle: 'Here is today’s snapshot of your mobile & electronics store.',
    todaySales: "Today's Sales",
    totalStock: 'Total Stock',
    availablePhones: 'Available Phones',
    lowStockAlerts: 'Low Stock Alerts',
    stockValue: 'Stock Value',
    billsToday: 'bill(s) today',
    units: 'units',
    modelsLow: 'model(s) low',
    quickActions: 'Quick Actions',
    startQuickScan: 'Start QuickScan',
    addSingleStock: 'Add Single Phone',
    addBulkStock: 'Bulk Add Stock',
    viewAllStock: 'View All Stock',
    lowStockTitle: 'Low Stock Alerts',
    lowStockEmpty: 'All models are comfortably stocked.',
    restockBtn: 'Restock',
    recentTransactions: 'Recent Transactions',
    recentTransactionsEmpty: 'No invoices created yet.',
    recentlyAddedStock: 'Recently Added Stock',
    recentlyAddedEmpty: 'No stock added yet.',
    viewInvoice: 'View Invoice',

    stockSearchPlaceholder: 'Search brand, model, IMEI, or supplier...',
    allBrands: 'All Brands',
    singleAddTitle: 'Add Single Phone',
    bulkAddTitle: 'Bulk Add Phones',
    editPriceTitle: 'Update Device Price',
    updatePrice: 'Save Price',
    usePendingScan: 'Use Pending Scan',
    historyBtn: 'History',
    deviceHistoryTitle: 'Device Stock History',
    archiveReasonPlaceholder: 'Reason for archiving (e.g., Damaged box, Returned to supplier)...',
    archiveConfirmTitle: 'Archive this stock record?',
    archiveConfirmDesc: 'DukaanOS never silently deletes stock records. It will remain safely stored under Archived with full history.',
    restoreConfirmTitle: 'Restore record to Available?',
    restoreConfirmDesc: 'This phone will appear again in available inventory and billing.',
    bulkImeiHelp: 'Enter one IMEI per line. For dual IMEI devices, separate with a comma: IMEI1, IMEI2',
    bulkImeiPlaceholder: '356938035643809\n356938035643817, 356938035643825',
    stageToPending: 'Stage to Pending Batch',
    saveStockNow: 'Save Stock',
    noStockFound: 'No phones match your current filters.',
    validationBrandModel: 'Brand and Model are required.',
    validationImei1: 'IMEI 1 must be a valid 15-digit Luhn IMEI.',
    validationImei2: 'IMEI 2 must be a valid 15-digit Luhn IMEI.',
    validationSameImei: 'IMEI 1 and IMEI 2 cannot be identical.',
    validationDuplicateImei: 'Duplicate IMEI detected in stock or pending batch.',
    validationPrice: 'Enter valid purchase and selling prices (0 or greater).',
    stockSavedMsg: 'Stock saved successfully.',
    bulkStagedMsg: 'valid phone(s) staged to Pending Batch. Review before saving.',
    neverSilentDeleteNote: 'Safety rule: Stock records are never silently deleted — only archived with a logged reason.',

    quickScanTitle: 'QuickScan – USB Barcode Ready',
    quickScanSubtitle: 'Set device details once, then scan IMEIs straight off the boxes.',
    deviceDefaultsTitle: 'Device Details (Batch Defaults)',
    scannerReady: 'Scanner Ready',
    scannerHint: 'Scan with a USB barcode scanner or enter a 15-digit IMEI manually.',
    dualImeiMode: 'Dual IMEI Mode (IMEI 1 → IMEI 2)',
    scanImei1Label: 'Scan / Enter IMEI 1',
    scanImei2Label: 'Scan / Enter IMEI 2',
    addScannedBtn: 'Add to Pending Batch',
    pendingBatchTitle: 'Pending Stock Batch (Review Before Saving)',
    pendingPhonesCount: 'Pending Phones',
    pendingEmpty: 'Pending batch is empty. Scan an IMEI above to start.',
    clearBatch: 'Clear Batch',
    reviewAndSaveBatch: 'Review & Save Batch',
    useFirstInForm: 'Open in Single Form',
    extractedNotice: 'IMEI auto-extracted from scanner string:',
    validImei: 'Valid',
    duplicateImei: 'Duplicate',
    invalidImei: 'Invalid',
    batchSaveModalTitle: 'Save Pending Stock Batch?',
    batchSaveConfirmBtn: 'Confirm & Save All',
    stepWaitingImei2: 'IMEI 1 captured. Scan IMEI 2 now or skip.',
    skipImei2: 'Skip IMEI 2 & Add',
    fillDemoScan: 'Demo Valid IMEI',

    billingTabNew: 'Create New Bill',
    billingTabHistory: 'Bills History',
    customerDetails: 'Customer Details',
    customerName: 'Customer Name',
    customerPhone: 'Mobile Number',
    customerAddress: 'Address',
    customerGstin: 'Customer GSTIN',
    selectProducts: 'Select Phone / IMEI',
    scanOrSearchImei: 'Scan IMEI or search model...',
    noAvailablePhones: 'No available phones left to bill.',
    billSummary: 'Bill Summary',
    noItemsSelected: 'Select one or more phones from the left panel.',
    subtotal: 'Subtotal',
    discount: 'Discount',
    gstRate: 'GST Rate',
    gstInclusive: 'GST Inclusive',
    gstExclusive: 'GST Exclusive',
    taxableAmount: 'Taxable Value',
    cgst: 'CGST',
    sgst: 'SGST',
    grandTotal: 'Grand Total',
    paymentMethod: 'Payment Method',
    payCash: 'Cash',
    payUpi: 'UPI',
    payCard: 'Card',
    payEmi: 'EMI / Finance',
    generateInvoice: 'Generate Invoice',
    billNotes: 'Invoice Note',
    billsHistoryEmpty: 'No invoices generated yet.',
    validationCustomerName: 'Customer name is required.',
    validationCustomerPhone: 'Enter a valid 10-digit Indian mobile number.',
    validationCustomerGstin: 'Invalid GSTIN format (15 characters).',
    validationSelectItem: 'Select at least one phone to generate an invoice.',

    reportsTitle: 'Stock & Sales Reports',
    totalSalesRevenue: 'Total Sales Revenue',
    estimatedProfit: 'Estimated Margin',
    inventoryPurchaseValue: 'Inventory Purchase Value',
    potentialSellingValue: 'Potential Selling Value',
    brandBreakdown: 'Brand-wise Stock Summary',
    paymentBreakdown: 'Payment Method Breakdown',
    exportStockCsv: 'Export Stock CSV',
    unitsSold: 'Units Sold',
    avgMargin: 'Est. Margin',

    invoiceEditorTitle: 'Custom Invoice Settings',
    invoicePreviewTitle: 'Live Invoice Preview',
    shopName: 'Shop Name',
    taglineLabel: 'Tagline',
    shopPhone: 'Shop Phone',
    shopEmail: 'Email',
    shopAddress: 'Shop Address',
    gstinLabel: 'Shop GSTIN',
    invoicePrefix: 'Invoice Prefix',
    accentColor: 'Invoice Accent Colour',
    logoUpload: 'Upload Logo',
    removeLogo: 'Remove Logo',
    warrantyPolicy: 'Warranty Policy',
    returnPolicy: 'Return / Exchange Policy',
    footerNote: 'Footer Note',
    saveInvoiceSettings: 'Save Invoice Design',
    printSampleInvoice: 'Print Sample',

    tabAuditHistory: 'Stock History',
    tabBackup: 'Backup & Restore',
    tabShopProfile: 'Shop Profile',
    tabRoadmap: 'Permissions (Planned)',
    ownerName: 'Owner Name',
    lowStockThreshold: 'Low Stock Alert Limit (units)',
    defaultGstRate: 'Default GST Rate (%)',
    languageLabel: 'Language',
    downloadBackup: 'Download JSON Backup',
    restoreBackup: 'Restore JSON Backup',
    resetDemoData: 'Reset All Data',
    prototypeBannerTitle: 'Frontend Prototype Notice',
    prototypeBannerDesc:
      'This is a frontend-only browser prototype of DukaanOS. Data is stored locally in localStorage — cloud sync, backups, and backend security are planned for future versions. Download regular JSON backups.',
    roadmapTitle: 'User Permissions (Future Version)',
    roadmapDesc:
      'Role-based access permissions are planned for the future backend version and are not enforced in this local prototype.',
    roleOwner: 'Owner',
    roleManager: 'Store Manager',
    roleStaff: 'Sales Staff',
    plannedLabel: 'Planned',
    auditSearchPlaceholder: 'Search action, IMEI, model, or invoice #...',
    auditEmpty: 'No history records found.',
  },
};
