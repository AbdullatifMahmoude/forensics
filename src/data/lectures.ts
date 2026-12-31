export type SolverId = 'lsb' | 'dwt' | 'spread' | 'glcm' | 'lbp' | 'sobel' | 'sift' | 'jpeg';

export interface LectureConcept {
  titleAr: string;
  termEn: string;
  bullets: string[];
  formula?: string;
}

export interface LectureMeta {
  id: number;
  shortLabel: string;
  titleAr: string;
  titleEn: string;
  pages: number;
  accent: string;
  summary: string;
  examTrap: string;
  linkedSolvers: SolverId[];
  modes: { id: string; labelAr: string; labelEn: string }[];
  concepts: LectureConcept[];
}

export const LECTURES: LectureMeta[] = [
  {
    id: 1,
    shortLabel: 'م1',
    titleAr: 'مقدمة الأدلة الجنائية للصور',
    titleEn: 'General Introduction',
    pages: 55,
    accent: 'cyan',
    summary:
      'تعريف التحقيق الجنائي الرقمي، مراحله الخمس بالترتيب، تصنيفاته الستة، تحديات العصر الرقمي، المشكلتان الأساسيتان، والأنواع الثلاثة لتزوير الصور مع أشهر القضايا التاريخية.',
    examTrap:
      'الترتيب الإلزامي لمراحل التحقيق: Identification ← Preservation ← Analysis ← Documentation ← Presentation. وأصعب أنواع التزوير في الاكتشاف هو Copy-Move لأن الإضاءة والضوضاء وجودة JPEG متطابقة مع باقي الصورة.',
    linkedSolvers: [],
    modes: [
      { id: 'pipeline', labelAr: 'خطوات التحقيق', labelEn: '5-Step Process' },
      { id: 'forgery', labelAr: 'أنواع التزوير', labelEn: '3 Forgery Types' },
    ],
    concepts: [
      {
        titleAr: 'مفهوم التحقيق الجنائي الرقمي ومراحله الـ5',
        termEn: '5-Step Digital Forensics Process',
        bullets: [
          '1) Identification (التحديد): رصد الأجهزة ومصادر الدليل الرقمي (كمبيوتر، هاتف، سحابة، ذاكرة) وحجم القضية.',
          '2) Preservation (الحفظ والعزل): عزل الدليل عن الشبكة واستخدام أجهزة Write-Blocker وحساب Hash لمنع أي تعديل.',
          '3) Analysis (التحليل): فحص الصور والبيانات الوصفية واستخراج الأدلة الرقمية بأدوات موثوقة ومعتمدة.',
          '4) Documentation (التوثيق): تدوين كل خطوة، أداة، إصدار، وتوقيت بدقة لضمان النزاهة وإمكانية تكرار الفحص (Repeatability).',
          '5) Presentation (العرض): تقديم تقرير واضح وموضوعي قابل للقبول أمام المحكمة والجهات القانونية.',
        ],
      },
      {
        titleAr: 'تصنيفات الأدلة الجنائية الرقمية (6)',
        termEn: '6 Classifications',
        bullets: [
          'Computer Forensics: تحليل الأقراص الصلبة وأنظمة الملفات وسجلات النظام.',
          'Network Forensics: مراقبة وتحليل حزم الشبكة (Traffic/Logs) لاكتشاف الهجمات.',
          'Multimedia Forensics: فحص الصور والفيديو والصوت لكشف التزوير أو تحديد المصدر.',
          'Mobile Forensics: استخراج وتحليل بيانات الهواتف الذكية والرسائل والتطبيقات.',
          'Memory Forensics: تحليل تفريغ الذاكرة العشوائية (RAM dump) لاكتشاف العمليات النشطة والبرمجيات الخبيثة.',
          'Cloud Forensics: التعامل مع الأدلة الموزعة على الخوادم السحابية والجهات الخارجية.',
        ],
      },
      {
        titleAr: 'تحديات التحقيق الجنائي الرقمي الحديثة',
        termEn: 'Key Challenges',
        bullets: [
          'النمو الهائل في عدد الأجهزة الرقمية وتنوع أنظمتها وتشفيرها.',
          'سهولة توافر أدوات التعديل والتزوير والاختراق (برامج التحرير والذكاء الاصطناعي).',
          'غياب الدليل المادي الملموس (Intangible Evidence) وسهولة حذف أو تعديل البيانات دون أثر ظاهر.',
          'أحجام التخزين الضخمة (Terabytes) والتطور السريع في التكنولوجيا وصيغ الملفات.',
        ],
      },
      {
        titleAr: 'المشكلتان الأساسيتان في Image Forensics',
        termEn: 'Two Core Problems',
        bullets: [
          '1) Image Source Identification (تحديد المصدر): معرفة نوع/موديل الكاميرا أو هل الصورة حقيقية أم مولدة ببرامج/AI.',
          '2) Image Forgery Detection (كشف التزوير): إثبات هل تعرضت الصورة لأي تلاعب أو حذف أو إضافة أو إعادة تركيب وتحديد مكانه.',
        ],
      },
      {
        titleAr: 'الأنواع الثلاثة لتزوير الصور',
        termEn: '3 Types of Image Forgery',
        bullets: [
          'Created by Graphical Software (CG / Deepfake / AI): صور مولدة كليًا بالحاسوب. علاماتها: إضاءة/ظلال غير متسقة، خامات ملساء زيادة، عيوب بالعين واليد والحواف.',
          'Content Altered (تعديل المحتوى): Copy-Move (نسخ ولصق داخل نفس الصورة)، Splicing (دمج من صورة أخرى)، Retouching (تجميل/إزالة عيوب)، إزالة كائن.',
          'Context Altered (تعديل السياق): صورة حقيقية أو مركبة تُقدَّم بمعلومات مضللة (زمان/مكان/حدث مختلف) أو Mislabeling.',
        ],
      },
      {
        titleAr: 'حالات تاريخية وتقنية شهيرة (للامتحان)',
        termEn: 'Famous Cases & Morphing',
        bullets: [
          'جنيات كوتنجلي (1917) وصورة وحش لوخ نيس (1934): أمثلة على تزوير السياق والخداع البصري.',
          'إزالة المفوض من صورة ستالين: إزالة كائن (Object Removal / Retouching).',
          'اختبار صواريخ إيران (يوليو 2008): Copy-Move — نُسخ صاروخ منطلق فوق صاروخ لم ينطلق.',
          'Face Morphing: دمج وجهين بنسبة 50/50 لإنتاج وجه يطابق الشخصين وخداع أنظمة التحقق من الجوازات.',
        ],
      },
    ],
  },
  {
    id: 2,
    shortLabel: 'م2',
    titleAr: 'الطرق النشطة والعلامة المائية',
    titleEn: 'Active Forensics & Watermarking',
    pages: 47,
    accent: 'emerald',
    summary:
      'الفرق الجوهري بين الطرق النشطة (Active) والسلبية (Passive)، تصنيف العلامة المائية، التضمين في النطاق المكاني (LSB) والترددي (DCT/DWT/DFT)، الطيف المنتشر، والتوقيع الرقمي.',
    examTrap:
      'التضمين في Low Frequency يشوّه الصورة بصريًا، وفي High Frequency يُحذف مع ضغط JPEG؛ لذلك الترددات المتوسطة (Mid-frequency في DCT) هي الأفضل للتوازن. وانتبه: LSB غير مقاوم إطلاقًا لضغط JPEG.',
    linkedSolvers: ['lsb', 'dwt', 'spread'],
    modes: [
      { id: 'lsb', labelAr: 'مستويات LSB', labelEn: 'Bit-Planes' },
      { id: 'dwt', labelAr: 'تقسيم DWT', labelEn: 'Sub-bands' },
      { id: 'spread', labelAr: 'الطيف المنتشر', labelEn: 'Spread-Spectrum' },
      { id: 'signature', labelAr: 'التوقيع الرقمي', labelEn: 'Digital Signature' },
    ],
    concepts: [
      {
        titleAr: 'Active مقابل Passive والفرق عن Steganography',
        termEn: 'Active vs Passive & Related Fields',
        bullets: [
          'Active (النشطة): تتطلب معلومات مسبقة تُضمّن وقت إنشاء الصورة (مثل Digital Signature أو Watermark داخل الكاميرا).',
          'Passive / Blind (السلبية): لا تحتاج أي معلومة مسبقة؛ تفحص خصائص الصورة نفسها فقط.',
          'Steganography: إخفاء وجود الرسالة السرية نفسها داخل غطاء.',
          'Watermarking: إثبات الملكية أو سلامة المحتوى (وقد تكون ظاهرة أو خفية).',
          'Forensic Marking / Fingerprinting: تضمين معرف فريد لكل نسخة لكشف مصدر التسريب.',
        ],
      },
      {
        titleAr: 'تصنيف العلامات المائية ومتطلبات الجودة',
        termEn: 'Watermark Taxonomy & Requirements',
        bullets: [
          'حسب الإدراك: Visible (ظاهرة مثل شعار قناة) vs Invisible (غير مرئية للعين).',
          'حسب المتانة: Fragile (تنكسر عند أي تعديل ولو بكسل لكشف التلاعب) • Semi-fragile (تتجاهل الضغط البسيط وتنكسر بالتلاعب) • Robust (تقاوم الضغط والقص والتدوير لحماية الملكية).',
          'حسب الاستخراج: Non-blind (تشترط الصورة الأصلية) • Semi-blind • Blind (تُستخرج بدون الأصل).',
          'الخصائص المطلوبة: Imperceptibility (عدم التشويه البصري)، Robustness (المتانة)، Capacity (السعة)، Security (صعوبة الإزالة أو التزييف).',
        ],
      },
      {
        titleAr: 'النطاق المكاني: LSB (Least Significant Bit)',
        termEn: 'Spatial Domain — LSB',
        bullets: [
          'يُستبدل البت الأقل أهمية (Bit 0) في تمثيل البكسل بـ 8 بتات ببت العلامة (0 أو 1).',
          'أقصى تغير في شدة البكسل هو ±1 فقط، فلا تلاحظه العين البشرية (PSNR مرتفع جدًا).',
          'المميزات: بسيط، سريع جدًا، سعة تخزين عالية. العيب القاتل: هش جدًا أمام ضغط JPEG الفاقد والتمويه والضوضاء.',
          'مثال المحاضرة: المصفوفة [[240,187],[90,136]] + بتات "1010" ⇒ [[241,186],[91,136]].',
        ],
        formula: "Pixel' = (Pixel & 0xFE) | w_bit   |   Δ ∈ {-1, 0, +1}",
      },
      {
        titleAr: 'النطاق الترددي: DCT / DWT / DFT',
        termEn: 'Frequency Domain Transforms',
        bullets: [
          'DCT (Discrete Cosine Transform): الترددات المنخفضة تحوي معظم الطاقة (تغيّرها واضح بصريًا)، والعالية تُحذف في JPEG، لذا التضمين الأفضل في Mid-frequency.',
          'DWT (Haar 1-Level): يقسم الصورة لـ4 حزم: LL (متوسط×متوسط — التقريب الأهم بصريًا)، HL (متوسط×فرق)، LH (فرق×متوسط)، HH (فرق×فرق — التفاصيل الدقيقة والزوايا).',
          'خطوات DWT في المحاضرة: أولًا نحسب Row LP=(a+b)/2 و Row HP=(a-b)/2 لكل صف، ثم نطبق نفس العملية على كل عمود.',
          'DFT (Discrete Fourier Transform): الأفضل لمقاومة الهجمات الهندسية مثل التدوير (Rotation) والتكبير/التصغير (Scaling) والإزاحة.',
        ],
        formula: "LL' = LL + α × W",
      },
      {
        titleAr: 'الطيف المنتشر (Spread-Spectrum)',
        termEn: 'Spread-Spectrum Watermarking',
        bullets: [
          'تُنشر بتة العلامة W ∈ {+1, -1} على مجموعة عناصر باستخدام تسلسل عشوائي زائف PN ∈ {+1, -1} معروف لدى المرسل والمستقبل.',
          'معامل القوة α يوازن بين عدم الظهور والمتانة: زيادة α تزيد المقاومة لكنها تقلل جودة الصورة.',
          'الاستخراج: نضرب الفرق (X\' - X) في PN ونأخذ المتوسط (Correlation)؛ إذا كان ≥ 0 ⇒ W=+1 وإلا W=-1.',
        ],
        formula: "X' = X + α·W·PN   |   Corr = (1/N) Σ (X' - X)·PN",
      },
      {
        titleAr: 'التوقيع الرقمي والهجمات على العلامة المائية',
        termEn: 'Digital Signature & Watermark Attacks',
        bullets: [
          'خطوات التوقيع: حساب Hash للصورة ← تشفير الـHash بمفتاح المرسل الخاص (Private Key) ← عند التحقق يُفك التشفير بالمفتاح العام (Public Key) ويُقارن مع Hash الصورة المستلمة.',
          'أي تعديل ولو بكسل واحد يغيّر الـHash كليًا (Avalanche Effect) فتفشل المطابقة.',
          'أنواع الهجمات: Removal (حذف/ضغط JPEG/تمويه/ضوضاء)، Geometric (تدوير/قص/تكبير)، Cryptographic/Protocol (تزوير أو إعادة استخدام).',
        ],
      },
    ],
  },
  {
    id: 3,
    shortLabel: 'م3',
    titleAr: 'الطرق السلبية والكاميرا والفيزياء',
    titleEn: 'Passive, Camera & Physics',
    pages: 45,
    accent: 'amber',
    summary:
      'التصنيفات الخمسة للتحليل السلبي (Blind)، مسار التقاط الصورة داخل الكاميرا، مرشح Bayer CFA، الزيغ اللوني الجانبي، دالة استجابة الكاميرا CRF، واتجاه الإضاءة ثلاثي الأبعاد.',
    examTrap:
      'في Bayer CFA: كل خلية 2×2 تحوي 2G + 1R + 1B (حساسية العين أعلى للأخضر). الكاميرا تلتقط فعليًا 1/3 القيم اللونية فقط وتُستنتج الـ2/3 المتبقية بـ Demosaicking / Interpolation. وتذكر: Resampling تُصنَّف Forgery-independent!',
    linkedSolvers: [],
    modes: [
      { id: 'chromatic', labelAr: 'الزيغ اللوني', labelEn: 'Chromatic Aberration' },
      { id: 'bayer', labelAr: 'مرشح Bayer', labelEn: 'Bayer CFA' },
      { id: 'eye3d', labelAr: 'انعكاس العين 3D', labelEn: '3D Eye Lighting' },
    ],
    concepts: [
      {
        titleAr: 'التصنيفات الخمسة للطرق السلبية',
        termEn: '5 Passive Categories',
        bullets: [
          '1) Pixel-based: تفحص الشذوذ الإحصائي على مستوى البكسلات (Copy-Move, Splicing, Resampling, Statistical).',
          '2) Format-based: تعتمد على آثار صيغة الضغط مثل JPEG Quantization و Double JPEG و Blocking Artifacts.',
          '3) Camera-based: تعتمد على بصمة الكاميرا والعدسة (Chromatic Aberration, Bayer CFA, CRF, Sensor Noise / PRNU).',
          '4) Physically-based: تفحص قوانين الفيزياء واتجاه الضوء (2D/3D Light Direction) وبيئة الإضاءة.',
          '5) Geometric-based: تفحص الهندسة المنظورية (Principal Point / Vanishing Points, Reflections, Shadows).',
        ],
      },
      {
        titleAr: 'Forgery-Dependent مقابل Forgery-Independent',
        termEn: 'Detection Scope',
        bullets: [
          'Forgery-dependent: تستهدف نوع تزوير معينًا مثل Copy-Move أو Splicing.',
          'Forgery-independent: تبحث عن آثار معالجة أو تحويل عامة (مثل Resampling أو Re-compression) دون افتراض نوع تزوير محدد.',
        ],
      },
      {
        titleAr: 'مسار تكوين الصورة داخل الكاميرا الرقمية',
        termEn: 'Camera Imaging Pipeline',
        bullets: [
          'الضوء يمر عبر العدسة ← مرشح Bayer CFA ← حساس CCD/CMOS ← Quantization ← White Balancing ← Demosaicking (Interpolation) ← Color Correction / Gamma ← Filtering / Sharpening ← ضغط JPEG.',
          'أي خطوة تترك أثرًا مميزًا يمكن استخدامه كبصمة أو لكشف تعديل/دمج جزء من كاميرا مختلفة.',
        ],
      },
      {
        titleAr: 'الزيغ اللوني الجانبي',
        termEn: 'Lateral Chromatic Aberration',
        bullets: [
          'لأن معامل الانكسار يختلف حسب الطول الموجي، تصل الأشعة الحمراء (xr) والزرقاء (xb) لموضعين مختلفين على الحساس.',
          'تزداد الإزاحة اللونية كلما ابتعدنا عن المركز البصري باتجاه حواف الصورة.',
          'آلية الكشف: نقارن التقدير الكلي للزيغ اللوني (Global Estimate) بالتقدير المحلي لكل بلوك (Local Blocks)؛ وجود متجهات مخالفة يكشف الجسم المدمج.',
          'الشرط الأساسي: أن يكون الجزء المزور صغيرًا نسبيًا حتى لا يفسد التقدير الكلي.',
        ],
      },
      {
        titleAr: 'مرشح Bayer CFA والاستيفاء اللوني',
        termEn: 'Color Filter Array & Demosaicking',
        bullets: [
          'كل موقع بكسل في الحساس يسجل لونًا واحدًا فقط (1/3 المعلومات اللونية)، ويُستنتج اللونان الآخران (2/3) من الجيران عبر Interpolation.',
          'الخلية المتكررة 2×2 تضم 2 أخضر (G) + 1 أحمر (R) + 1 أزرق (B) لأن العين البشرية أكثر حساسية للون الأخضر.',
          'التلاعب أو الدمج يكسر النمط الدوري (Periodic Correlation) الناتج عن خوارزمية Demosaicking.',
        ],
      },
      {
        titleAr: 'دالة CRF واتجاه الإضاءة 2D/3D',
        termEn: 'CRF & Specular Eye Highlights',
        bullets: [
          'CRF (Camera Response Function): علاقة غير خطية تحوّل كمية الضوء الساقط (Irradiance) لقيمة البكسل النهائية؛ اختلافها بين منطقتين يكشف الدمج.',
          'Sensor Noise: ضوضاء الحساس (خاصة PRNU) تعمل كبصمة فريدة لكل كاميرا.',
          '2D Lighting: تقدير اتجاه الإضاءة من تدرج السطوع على الوجه/الأجسام.',
          '3D Lighting (قرنية العين): البقعة البيضاء اللامعة (Specular Highlight) على نموذج 3D للعين تحدد اتجاه مصدر الضوء بدقة.',
          'Light Environment: تُنمذج بيئة الإضاءة المعقدة متعددة الألوان كدالة متصلة مجزأة (Piecewise continuous function) على سطح كرة.',
        ],
      },
    ],
  },
  {
    id: 4,
    shortLabel: 'م4',
    titleAr: 'استخراج الخصائص والخوارزميات الرقمية',
    titleEn: 'Feature Extraction & Algorithms',
    pages: 34,
    accent: 'cyan',
    summary:
      'الفئات الأربع لاستخراج الخصائص، والشرح التفصيلي لأهم 3 مسائل حسابية في الامتحان: مصفوفة GLCM وخصائصها الخمس، النمط الثنائي المحلي LBP، وكاشف حواف Sobel.',
    examTrap:
      'انتبه لقانون Homogeneity في سلايد د. مي كمال: المقام هو 1 + |i - j| (قيمة مطلقة وليس تربيع!). وفي LBP نبدأ دائمًا من أعلى اليسار (2⁷ = 128) مع عقارب الساعة بشرط Neighbor ≥ Center → 1. وفي Sobel البكسل يصبح حافة (1) فقط إذا كان |G| > T (أكبر تمامًا وليس ≥).',
    linkedSolvers: ['glcm', 'lbp', 'sobel'],
    modes: [
      { id: 'glcm', labelAr: 'مصفوفة GLCM', labelEn: 'GLCM 3D' },
      { id: 'lbp', labelAr: 'نمط LBP', labelEn: 'LBP Clockwise' },
      { id: 'sobel', labelAr: 'حواف Sobel', labelEn: 'Sobel Kernels' },
    ],
    concepts: [
      {
        titleAr: 'الفئات الأربع لاستخراج الخصائص',
        termEn: '4 Feature Extraction Categories',
        bullets: [
          '1) Statistical (إحصائية): GLCM, LBP, HOG, Mean / Standard Deviation.',
          '2) Transform-based (تحويلية): Fourier (FT), Wavelet (WT), Gabor Filters, DCT.',
          '3) Structural (هيكلية): Sobel, Canny, Skeletonization, Hu / Zernike Moments.',
          '4) Model-based / Automated (مبنية على النماذج): خرائط خصائص CNN (التعلم العميق).',
        ],
      },
      {
        titleAr: 'خطوات حساب مصفوفة GLCM (مثال 5×5)',
        termEn: 'GLCM Matrix Construction',
        bullets: [
          'نحدد الزاوية والمسافة d: زاوية 0° ← (0,+1) (20 زوجًا)، 90° ← (-1,0) (20 زوجًا)، 45° ← (-1,+1) (16 زوجًا)، 135° ← (+1,+1) (16 زوجًا).',
          'نعد تكرار كل زوج مستويات رمادية (i → j) لنكوّن المصفوفة الخام Pd(i,j) بحجم L×L (3×3 للمستويات 0,1,2).',
          'التطبيع (Normalization): نقسم كل خلية على العدد الكلي للأزواج N للحصول على مصفوفة الاحتمالات Nd(i,j) بحيث مجموعها = 1.',
        ],
        formula: 'Nd(i,j) = Pd(i,j) / N   (N = 16 for d=(1,1) in 5×5)',
      },
      {
        titleAr: 'القوانين الخمسة لخصائص نسيج GLCM',
        termEn: '5 Haralick Texture Features',
        bullets: [
          'Energy = Σ Nd² (تقيس الانتظام/التجانس؛ قيمة المثال = 0.1328).',
          'Entropy = -Σ Nd·log₂(Nd) (تقيس العشوائية/الفوضى؛ قيمة المثال = 2.9528 بت).',
          'Contrast = Σ (i - j)²·Nd (تقيس التباين المحلي؛ قيمة المثال = 1.5625).',
          'Homogeneity = Σ Nd / (1 + |i - j|) (انتبه: قيمة مطلقة خطية! المثال = 0.5521).',
          'Correlation = Σ (i - μx)(j - μy)·Nd / (σx·σy) (الارتباط الخطي؛ المثال = -0.2354).',
        ],
        formula: 'Hom = Σ Nd/(1+|i-j|)  |  Con = Σ (i-j)²·Nd',
      },
      {
        titleAr: 'النمط الثنائي المحلي LBP (مع عقارب الساعة)',
        termEn: 'Local Binary Pattern',
        bullets: [
          'نأخذ نافذة 3×3 حول البكسل المركزي (القيم خارج الحدود تُعامل كـ 0 عند الحواف).',
          'نقارن كل جار مع المركز بشرط: Neighbor ≥ Center ← 1، وإلا 0.',
          'نرتب البتات الـ8 مع عقارب الساعة بدءًا من أعلى اليسار بأوزان [128, 64, 32, 16, 8, 4, 2, 1].',
          'عدد الأكواد الممكنة = 2⁸ = 256 قيمة (0..255). مثال المحاضرة (المركز 4): 11000101₂ = 197.',
        ],
        formula: '11000101₂ = 128 + 64 + 4 + 1 = 197',
      },
      {
        titleAr: 'كاشف حواف Sobel وقاعدة العتبة',
        termEn: 'Sobel Operator & Thresholding',
        bullets: [
          'نطبق فلترين 3×3: Kx (حواف رأسية) = [[-1,0,1],[-2,0,2],[-1,0,1]] و Ky (حواف أفقية) = [[1,2,1],[0,0,0],[-1,-2,-1]].',
          'حجم الخرج (بدون Padding): (n - f + 1) × (n - f + 1) ← في صورة 5×5 يصبح 3×3.',
          'نحسب شدة التدرج |G| = √(Gx² + Gy²) (أو التقريب |Gx| + |Gy|)، ثم العتبة T = round(متوسط |G|).',
          'قاعدة التصنيف الصارمة: إذا كان |G(i,j)| > T ⇒ حافة (1)، وإذا ≤ T ⇒ غير حافة (0).',
          'ملاحظة سلايد م4 ص31: سقطت إشارة السالب سهوًا من Gy(2,0) فكُتبت 5 بدل -5، بينما |G| ≈ 5 صحيحة.',
        ],
        formula: 'out = n - f + 1  |  |G| = √(Gx²+Gy²)  |  Edge=1 iff |G| > T',
      },
    ],
  },
  {
    id: 5,
    shortLabel: 'م5',
    titleAr: 'اكتشاف تزوير النسخ واللصق (CMFD)',
    titleEn: 'Copy-Move Forgery Detection',
    pages: 31,
    accent: 'rose',
    summary:
      'الفرق بين طرق البلوكات المتداخلة (Block-based) وطرق النقاط المميزة (Key-point-based)، سير العمل الخماسي، الفرز الأبجدي، مصفوفة Homography، والعيوب السبعة لـ Block-based.',
    examTrap:
      'عيوب Block-based السبعة سؤال نظري متكرر جدًا! أهمها: التكلفة الحسابية العالية، حجم البلوك الثابت، الحساسية للدوران والتكبير والتمويه/الضغط، الإنذارات الكاذبة، وضعف الأداء في المناطق المسطحة (Smooth/Flat مثل السماء).',
    linkedSolvers: [],
    modes: [
      { id: 'block', labelAr: 'البلوكات والفرز', labelEn: 'Block-Based' },
      { id: 'keypoint', labelAr: 'النقاط المميزة', labelEn: 'Key-Point' },
    ],
    concepts: [
      {
        titleAr: 'تعريف Copy-Move وخطوات الكشف الخمس',
        termEn: 'General CMFD Workflow',
        bullets: [
          'التعريف: نسخ منطقة من صورة ولصقها داخل نفس الصورة (لإخفاء جسم أو تكراره).',
          '1) Pre-processing: تحويل لـ Grayscale وتصغير/فلترة (Low-pass) لتقليل الضوضاء والحسابات.',
          '2) Feature Extraction: تمثيل كل بلوك أو نقطة مميزة بمتجه عددي.',
          '3) Matching: إيجاد المتجهات المتطابقة أو شديدة التقارب.',
          '4) Filtering: حذف التطابقات الخاطئة والعشوائية (Spurious/False matches).',
          '5) Post-processing: توضيح وتجميع المناطق المزورة (Morphological ops / Bounding).',
        ],
      },
      {
        titleAr: 'طرق البلوكات المتداخلة (Block-Based CMFD)',
        termEn: 'Overlapping Blocks & Lexicographical Sort',
        bullets: [
          'تقسم الصورة إلى بلوكات متداخلة بحجم ثابت (مثل 16×16 أو 8×8) بمقدار إزاحة 1 بكسل.',
          'تُستخرج الخصائص لكل بلوك باستخدام DCT / DWT / LBP / PCA (تقليل الأبعاد Dimensionality Reduction).',
          'تُرتَّب المتجهات أبجديًا (Lexicographical Sorting) حتى تصبح البلوكات المتشابهة متجاورة فتقل المقارنات من O(N²) إلى مقارنة الجيران فقط.',
        ],
      },
      {
        titleAr: 'العيوب السبعة لطرق Block-Based',
        termEn: '7 Drawbacks of Block-Based',
        bullets: [
          '1) تكلفة حسابية ووقت معالجة مرتفع جدًا.',
          '2) تعتمد على حجم بلوك ثابت قد لا يناسب المنطقة المنسوخة.',
          '3) حساسة للتحويلات الهندسية (التدوير، التكبير/التصغير، الانعكاس).',
          '4) حساسة لعمليات ما بعد المعالجة (Post-processing: تمويه، ضغط JPEG، ضوضاء).',
          '5) صعوبة اكتشاف المناطق المنسوخة الصغيرة جدًا.',
          '6) أداء ضعيف في المناطق المسطحة/الملساء (Flat/Smooth) لأن كل بلوكاتها متشابهة طبيعيًا.',
          '7) ارتفاع معدل الإنذارات الكاذبة (False Positives).',
        ],
      },
      {
        titleAr: 'طرق النقاط المميزة (Key-Point-Based CMFD)',
        termEn: 'SIFT / SURF, BBF & Homography',
        bullets: [
          'لا تقسم الصورة لبلوكات؛ بل تكتشف النقاط البارزة فقط (الزوايا والتباين العالي) فتكون أسرع وأكفأ.',
          'مقاومة ممتازة للدوران (Rotation) والتكبير/التصغير (Scaling) وتغيرات الإضاءة.',
          'المطابقة تتم بمقاييس مثل Euclidean Distance أو Cosine Distance أو خوارزمية Best-Bin-First (BBF).',
          'مصفوفة Homographic Matrix تربط رياضيًا النقاط المتطابقة بين المنطقة الأصلية والمنسوخة بعد التحويل الهندسي.',
          'العيب الرئيسي: تفقد فعاليتها في المناطق الملساء جدًا التي لا تحتوي نقاطًا مميزة كافية.',
        ],
      },
    ],
  },
  {
    id: 6,
    shortLabel: 'م6',
    titleAr: 'هجمات Copy-Move وخوارزمية SIFT و Splicing',
    titleEn: 'CMF Attacks, SIFT & Splicing',
    pages: 41,
    accent: 'violet',
    summary:
      'الأنواع الستة لهجمات Copy-Move، الخطوات الأربع الكاملة لخوارزمية SIFT مع جميع الأرقام القياسية، ومقارنة شاملة مع Image Splicing.',
    examTrap:
      'احفظ أرقام SIFT جيدًا: 5 نسخ تمويه × 4 أوكتافات • 26 جارًا (8 نفس المستوى + 9 فوق + 9 تحت) • حذف التباين < 0.03 • حذف الحواف بـ Harris (مثال: 832 → 729 → 536) • توجيه 36 خانة (10° لكل خانة) • واصف 16×16 ← 4×4×8 = 128 بُعدًا (45° لكل خانة).',
    linkedSolvers: ['sift'],
    modes: [
      { id: 'pyramid', labelAr: 'هرم Scale-Space', labelEn: 'DoG Pyramid' },
      { id: 'extrema26', labelAr: 'مكعب 26 جار', labelEn: '26 Neighbors' },
      { id: 'descriptor128', labelAr: 'واصف 128 بُعد', labelEn: '128-D Vector' },
      { id: 'attacks', labelAr: 'أنواع الهجمات (6)', labelEn: '6 CMF Attacks' },
    ],
    concepts: [
      {
        titleAr: 'الأنواع الستة لهجمات Copy-Move',
        termEn: '6 CMF Attack Types',
        bullets: [
          '1) Basic CMF: نسخ ولصق مباشر بدون تعديل.',
          '2) Geometric Attacks: تدوير (Rotate)، تكبير/تصغير (Scale)، نقل (Translate)، قلب (Flip).',
          '3) Post-processing Attacks: تمويه (Blur)، ضغط JPEG، إضافة ضوضاء، تعديل إضاءة/تباين.',
          '4) Region Deformation: تشويه مرن (Elastic) أو منظوري (Perspective).',
          '5) Multi-Region Copy-Move: تكرار نفس المنطقة أكثر من مرة أو نسخ عدة مناطق.',
          '6) Hybrid Attacks: دمج أكثر من هجوم معًا (مثل تدوير + تمويه + ضغط JPEG).',
        ],
      },
      {
        titleAr: 'المرحلة 1 و 2 في SIFT: Scale-Space و DoG وحذف النقاط',
        termEn: 'Extrema Detection & Keypoint Localization',
        bullets: [
          'Scale-Space Pyramid: نكوّن 4 Octaves (نصف الأبعاد في كل أوكتاف) × 5 صور مموهة بمرشح Gaussian.',
          'DoG (Difference of Gaussian): طرح كل صورتين متجاورتين في نفس الأوكتاف (ينتج 4 صور DoG لكل أوكتاف).',
          'Local Extrema: تُقارَن كل نقطة مع 26 جارًا (8 في نفس الطبقة + 9 فوق + 9 تحت)؛ إن كانت أكبر من الكل أو أصغر من الكل فهي مرشحة.',
          'تنقية النقاط: حذف Low Contrast (< 0.03)، ثم حذف نقاط الحواف غير المستقرة باستخدام نسبة الانحناء/Harris Detector (مثال المحاضرة: 832 ← 729 ← 536 نقطة).',
        ],
      },
      {
        titleAr: 'المرحلة 3 و 4 في SIFT: التوجيه والواصف 128-D',
        termEn: 'Orientation Assignment & 128-D Descriptor',
        bullets: [
          'حساب التدرج: dx = L(x+1,y) - L(x-1,y)، و dy = L(x,y+1) - L(x,y-1).',
          'الشدة والزاوية: m(x,y) = √(dx² + dy²)، و θ(x,y) = atan2(dy, dx).',
          'Orientation Assignment: هيستوجرام من 36 خانة (10° لكل خانة، 360°÷10°=36) لتعيين الاتجاه السائد للنقطة (لضمان مقاومة الدوران).',
          'Descriptor Vector: نأخذ نافذة 16×16 حول النقطة، نقسمها لـ16 مربعًا فرعيًا (4×4)، لكل مربع هيستوجرام من 8 اتجاهات (45° لكل خانة) ⇒ 16 × 8 = 128 بُعدًا.',
        ],
        formula: 'm = √(dx²+dy²)  |  36 bins (10°)  |  4×4×8 = 128 dims',
      },
      {
        titleAr: 'تزوير الدمج (Image Splicing / Photomontage)',
        termEn: 'Splicing vs Copy-Move',
        bullets: [
          'Copy-Move: النسخ واللصق داخل نفس الصورة.',
          'Splicing: أخذ كائن/منطقة من صورة ودمجها في صورة مختلفة (Photomontage).',
          'أكثر شيوعًا وكثيرًا ما يترك اختلافات في الإضاءة، الحواف، مستوى الضوضاء، وجودة JPEG؛ وتتفوق الشبكات العصبية العميقة (CNN) في كشف الاثنين.',
        ],
      },
    ],
  },
  {
    id: 7,
    shortLabel: 'م7',
    titleAr: 'الهندسة الجنائية وضغط JPEG المزدوج',
    titleEn: 'Geometry & JPEG Forensics',
    pages: 46,
    accent: 'emerald',
    summary:
      'الطرق الهندسية الثلاث لهاني فريد، Bicoherence، إعادة المعاينة (Resampling)، خط أنابيب ضغط JPEG الكامل، وبصمة جداول التكميم، وآثار الضغط المزدوج Double JPEG.',
    examTrap:
      'في Double JPEG احفظ الاتجاهين بالعكس حتى لا تخطئ: تصغير الخطوة (3 → 2) يولّد خانات فارغة (Empty Bins / Comb-like gaps)، بينما تكبير الخطوة (2 → 3) يولّد قممًا مزدوجة دورية (Double Peaks).',
    linkedSolvers: ['jpeg'],
    modes: [
      { id: 'vanishing', labelAr: 'نقطة التلاشي', labelEn: 'Vanishing Point' },
      { id: 'reflection', labelAr: 'الانعكاس', labelEn: 'Reflection' },
      { id: 'shadow', labelAr: 'الظلال', labelEn: 'Shadow' },
      { id: 'dct', labelAr: 'DCT و Zig-Zag', labelEn: '8×8 DCT' },
      { id: 'double-jpeg', labelAr: 'الضغط المزدوج', labelEn: 'Double JPEG' },
    ],
    concepts: [
      {
        titleAr: 'الطرق الهندسية الثلاث لهاني فريد (Hany Farid)',
        termEn: 'Geometric Forensic Methods',
        bullets: [
          '1) Vanishing Point (نقطة التلاشي): 3 نقاط تلاشي متعامدة تكوّن مثلثًا؛ نقطة تقاطع ارتفاعاته العمودية (Orthocenter) هي المركز البصري للكاميرا (Principal Point). انحرافها عن منتصف الصورة غير المقصوصة يكشف القص أو التلاعب.',
          '2) Reflection (الانعكاس): الخطوط الواصلة بين الجسم وصورته المنعكسة في المرآة متوازية في الواقع وبالتالي يجب أن تلتقي في نقطة تقاطع واحدة على مستوى الصورة.',
          '3) Shadow (الظلال): الخطوط من قمة كل ظل نحو قمة جسمه تتجه لمصدر الضوء؛ أي جسم مضاف يخالف نقطة الالتقاء يكشف التزوير.',
        ],
      },
      {
        titleAr: 'Bicoherence وإعادة المعاينة (Resampling)',
        termEn: 'Bicoherence & Periodic Lattice Artifacts',
        bullets: [
          'Bicoherence: قياس إحصائي من الرتبة العليا في نطاق Fourier يكشف الارتباطات الطورية غير الطبيعية الناتجة عن دمج الصور.',
          'Resampling: التكبير/التصغير/التدوير (مثل 1.5× أو 2.1×) ينقل البكسلات لشبكة عينات جديدة (New Lattice) عبر Interpolation محدثًا ارتباطًا دوريًا غير طبيعي بين البكسلات المتجاورة.',
          'الفرق بين المصطلحات: Retouching (تحسين/تجميل)، Morphing (دمج وجهين)، Enhanced (تحسين ألوان/تباين بدون تغيير الحقيقة).',
        ],
      },
      {
        titleAr: 'خط أنابيب ضغط JPEG الكامل',
        termEn: 'JPEG Encoding Pipeline',
        bullets: [
          '1) تحويل الألوان RGB → YUV لفصل السطوع عن اللون.',
          '2) Chroma Subsampling (4:2:0): نحتفظ بكامل دقة السطوع Y ونقلّص U و V للنصف عرضًا وارتفاعًا (توفير 50% من العينات).',
          '3) تقسيم الصورة لبلوكات 8×8 ثم تطبيق DCT لتحويلها لترددات (F(0,0) = DC، والباقي 63 معامل AC).',
          '4) Quantization: القسمة على جدول التكميم والتقريب — المصدر الرئيسي لفقد البيانات (Lossy) وغير قابل للعكس.',
          '5) Zig-Zag Scan (من 8×8 إلى متجه 1×64): يُرمَّز DC باستخدام DPCM، وAC باستخدام RLE ثم Huffman Coding.',
        ],
        formula: "Y=0.299R+0.587G+0.114B  |  F'(u,v)=round(F(u,v)/q(u,v))",
      },
      {
        titleAr: 'بصمة الكاميرا في هيدر JPEG',
        termEn: 'Quantization Table Fingerprint',
        bullets: [
          'تُخزن في هيدر ملف JPEG ثلاثة جداول تكميم (8×8 لكل جدول): 3 × 64 = 192 قيمة تمثل بصمة الكاميرا أو برنامج التحرير.',
          'جدول Luminance (Y) أكثر دقة من جدول Chrominance (U,V) الذي يحتوي قيمًا أكبر (99) لأن العين أقل حساسية لفقدان التفاصيل اللونية.',
        ],
      },
      {
        titleAr: 'آثار الضغط المزدوج (Double JPEG Compression)',
        termEn: 'Double Quantization Math',
        bullets: [
          'عند فتح صورة JPEG وحفظها مرة أخرى بجودة مختلفة، يتعرض كل معامل DCT لتكميم أول بخطوة b ثم فك تكميم بـ b ثم تكميم ثانٍ بخطوة a.',
          'تصغير الخطوة (b=3 ← a=2): توزيع 42 خانة على 64 خانة يخلق خانات فارغة دورية (Empty Bins / Comb-like Gaps).',
          'تكبير الخطوة (b=2 ← a=3): تكدّس عدة خانات داخل خانة واحدة يخلق قممًا مزدوجة دورية (Double Peaks).',
          'إذا كانت b = a (نفس الخطوة/الجودة) لا يظهر تشويه دوري.',
        ],
        formula: 'q_ab(c) = ⌊ ⌊c / b⌋ · b / a ⌋',
      },
    ],
  },
];
