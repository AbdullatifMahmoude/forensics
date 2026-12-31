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
    summary: 'مراحل التحقيق الجنائي الرقمي، تصنيفاته الستة، المشكلتان الأساسيتان، والأنواع الثلاثة لتزوير الصور.',
    examTrap: 'انتبه للترتيب الصحيح لمراحل التحقيق: Identification ← Preservation ← Analysis ← Documentation ← Presentation. وأصعب نوع تزوير في الاكتشاف هو Copy-Move.',
    linkedSolvers: [],
    modes: [
      { id: 'pipeline', labelAr: 'خطوات التحقيق', labelEn: '5-Step Process' },
      { id: 'forgery', labelAr: 'أنواع التزوير', labelEn: '3 Forgery Types' },
    ],
    concepts: [
      {
        titleAr: 'خطوات التحقيق الجنائي الرقمي',
        termEn: '5-Step Digital Forensics Process',
        bullets: [
          'Identification (التحديد): تحديد الأجهزة ومصادر الدليل الرقمي.',
          'Preservation (الحفظ): عزل الدليل وحمايته من أي تعديل.',
          'Analysis (التحليل): فحص البيانات واستخراج الأدلة.',
          'Documentation (التوثيق): تسجيل كل خطوة وإجراء بدقة.',
          'Presentation (العرض): تقديم التقرير للمحكمة بشكل مقنع.',
        ],
      },
      {
        titleAr: 'تصنيفات الأدلة الجنائية الرقمية (6)',
        termEn: '6 Classifications',
        bullets: [
          'Computer • Network • Multimedia • Mobile • Memory (RAM dump) • Cloud Forensics.',
          'تحديات العصر: نمو الأجهزة، سهولة أدوات الاختراق، غياب الدليل المادي، التخزين بالـ TB، تغيّر التكنولوجيا.',
        ],
      },
      {
        titleAr: 'مشكلتان أساسيتان وأمثلة تاريخية',
        termEn: 'Main Problems & Famous Cases',
        bullets: [
          '1) Image Source Identification (معرفة الكاميرا/المصدر) 2) Image Forgery Detection.',
          'Context Forgery: جنيات كوتنجلي (1917) ولوخ نيس (1934). Content/Copy-Move: صواريخ إيران (2008).',
          'Face Morphing: دمج وجهين بنسبة 50/50 لاختراق أنظمة الجوازات.',
        ],
      },
      {
        titleAr: 'الأنواع الثلاثة للتزوير',
        termEn: '3 Types of Image Forgery',
        bullets: [
          'Created by Graphical Software (CG/Deepfake/AI): إضاءة أو ظلال غير طبيعية، خامات ناعمة جداً، عيوب الحواف والانعكاسات.',
          'Content Altered: Copy-Move، Retouching، إزالة كائن.',
          'Context Altered: استخدام صورة قديمة كحديثة، أو Splicing/Mislabeling.',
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
    summary: 'الفرق بين الطرق النشطة والسلبية، العلامة المائية في النطاق المكاني والترددي، التوقيع الرقمي.',
    examTrap: 'العلامة في Low Frequency تقلل جودة الصورة، وفي High Frequency تضيع مع ضغط JPEG، لذلك نضعها في Low/Mid Frequency (خاصة DCT Mid-band).',
    linkedSolvers: ['lsb', 'dwt', 'spread'],
    modes: [
      { id: 'lsb', labelAr: 'مستويات LSB', labelEn: 'Bit-Planes' },
      { id: 'dwt', labelAr: 'تقسيم DWT', labelEn: 'Sub-bands' },
      { id: 'spread', labelAr: 'الطيف المنتشر', labelEn: 'Spread-Spectrum' },
      { id: 'signature', labelAr: 'التوقيع الرقمي', labelEn: 'Digital Signature' },
    ],
    concepts: [
      {
        titleAr: 'تصنيف العلامة المائية',
        termEn: 'Watermark Taxonomy',
        bullets: [
          'حسب الإدراك: Visible vs Invisible.',
          'حسب المتانة: Fragile (تنكسر مع أي تعديل) • Semi-fragile • Robust (تقاوم الهجمات).',
          'حسب الاستخراج: Non-blind (تحتاج الصورة الأصلية) vs Blind (لا تحتاج الأصل).',
          'الفرق: Steganography تخفي وجود الرسالة، Watermarking تحمي الملكية/السلامة، Forensic تحدد مسرّب الصورة.',
        ],
      },
      {
        titleAr: 'النطاق المكاني: LSB',
        termEn: 'Least Significant Bit',
        bullets: [
          'تغيير آخر بت (Bit 0) يغيّر قيمة البكسل بمقدار ±1 فقط (غير مرئي للعين).',
          'مثال: {254,1,254} ← {254,1,253}. عيبه: يدمّره ضغط JPEG بسهولة.',
        ],
        formula: 'Pixel_new = (Pixel & 0xFE) | watermark_bit',
      },
      {
        titleAr: 'النطاق الترددي: DCT / DWT / DFT',
        termEn: 'Frequency Domain Watermarking',
        bullets: [
          'DCT: يوازن بين المتانة وعدم الظهور في الترددات المتوسطة.',
          'DWT: يقسم الصورة إلى LL (التقريب الأهم بصرياً)، LH، HL، HH (الحواف والتفاصيل).',
          'DFT: مقاوم جداً للهجمات الهندسية مثل التدوير (Rotation) والتكبير (Scaling).',
        ],
        formula: "LL' = LL + α × Watermark",
      },
      {
        titleAr: 'الطيف المنتشر والتوقيع الرقمي',
        termEn: 'Spread-Spectrum & Digital Signatures',
        bullets: [
          'Spread-Spectrum: ينشر العلامة على الإشارة باستخدام تسلسل عشوائي ثنائي PN ∈ {+1,-1}.',
          'Digital Signature: نحسب Hash ← يُشفَّر بالمفتاح الخاص للمرسل ← يُفك بالمفتاح العام للمستقبل للمقارنة.',
        ],
        formula: "X' = X + α × W × PN",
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
    summary: 'التصنيفات الخمسة للتحليل السلبي بدون معلومات مسبقة: البكسل، الصيغة، الكاميرا، الفيزياء، والهندسة.',
    examTrap: 'في مرشح Bayer CFA: كل خلية 2×2 تحتوي 2G + 1R + 1B (حساسية العين أعلى للأخضر)، الكاميرا تلتقط 1/3 القيم فقط و2/3 يتم تعويضها (Interpolation)!',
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
          '1) Pixel-based (Cloning, Resampling, Splicing, Statistical).',
          '2) Format-based (JPEG Quantization, Double JPEG, Blocking).',
          '3) Camera-based (Chromatic Aberration, Bayer CFA, CRF, Sensor Noise).',
          '4) Physically-based (Light Direction 2D/3D, Light Environment).',
          '5) Geometric-based (Principal Point, Metric Measurements).',
        ],
      },
      {
        titleAr: 'الزيغ اللوني الجانبي',
        termEn: 'Lateral Chromatic Aberration',
        bullets: [
          'الأطوال الموجية المختلفة (أحمر xr وأزرق xb) تنكسر بزوايا مختلفة عبر العدسة.',
          'نقارن التقدير الكلي (Global) بمناطق صغيرة (Local Blocks)؛ أي انحراف يعني جسم مضاف (مثل مثال السمكة).',
          'يشترط أن يكون الجزء المزور صغيراً نسبياً حتى لا يفسد التقدير الكلي.',
        ],
      },
      {
        titleAr: 'استجابة الكاميرا وضوضاء الحساس',
        termEn: 'CRF & Sensor Noise',
        bullets: [
          'CRF: دالة غير خطية تحول شدة الضوء الساقط إلى قيمة بكسل. اختلافها بين حافتين يكشف الدمج.',
          'مسار الحساس: Quantization → White Balancing → Demosaicking → Color/Gamma → Filtering → JPEG.',
        ],
      },
      {
        titleAr: 'الفيزياء واتجاه الإضاءة',
        termEn: '2D / 3D Lighting Direction',
        bullets: [
          '2D: تقدير الإضاءة من تدرج السطوع على الوجه.',
          '3D: تقدير موقع الضوء من البقعة البيضاء اللامعة (Specular Highlight) على نموذج 3D للعين.',
          'Light Environment: الإضاءة المعقدة متعددة الألوان تُمثّل على سطح كرة.',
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
    summary: 'تطبيق عملي ثلاثي الأبعاد لأهم 3 مسائل حسابية في الامتحان: مصفوفة GLCM، خوارزمية LBP، ومرشح Sobel.',
    examTrap: 'انتبه لقانون Homogeneity في السلايد: المقام هو 1 + |i - j| (قيمة مطلقة وليس تربيع!). وفي LBP نبدأ دائماً من أعلى اليسار (2⁷) مع عقارب الساعة والشرط: Neighbor ≥ Center ← 1.',
    linkedSolvers: ['glcm', 'lbp', 'sobel'],
    modes: [
      { id: 'glcm', labelAr: 'مصفوفة GLCM', labelEn: 'GLCM 3D' },
      { id: 'lbp', labelAr: 'نمط LBP', labelEn: 'LBP Clockwise' },
      { id: 'sobel', labelAr: 'حواف Sobel', labelEn: 'Sobel Kernels' },
    ],
    concepts: [
      {
        titleAr: 'فئات استخراج الخصائص (4)',
        termEn: 'Manual vs Automated',
        bullets: [
          '1) Statistical: HOG, GLCM, Mean/SD, LBP.',
          '2) Transform: FT, WT, Gabor Filters, DCT.',
          '3) Structural: Sobel, Canny, Hu/Zernike Moments, Skeletonization.',
          '4) Model-based: CNN feature maps.',
        ],
      },
      {
        titleAr: 'مصفوفة GLCM وخصائصها الـ 5',
        termEn: 'GLCM (d=(1,1), 135°)',
        bullets: [
          'في صورة 5×5 وزاوية 135° يوجد 16 زوجاً. نقسم كل خلية على 16 لنحصل على مصفوفة الاحتمالات Nd.',
          'نتائج مثال المحاضرة: Energy=0.1328 • Entropy=2.9528 • Contrast=1.5625 • Homogeneity=0.5521 • Correlation=-0.2354.',
        ],
        formula: 'Hom = Σ N/(1+|i-j|)  |  Con = Σ (i-j)²·N',
      },
      {
        titleAr: 'النمط الثنائي المحلي LBP',
        termEn: 'Local Binary Pattern',
        bullets: [
          '8 جيران حول البكسل المركزي تعطي 2⁸ = 256 كود ممكن.',
          'الشرط: الجار ≥ المركز ← 1، وإلا 0. نجمع الأوزان [128,64,32,16,8,4,2,1] ← 197.',
        ],
        formula: '11000101₂ = 128+64+4+1 = 197',
      },
      {
        titleAr: 'كاشف حواف Sobel',
        termEn: 'Sobel Operator',
        bullets: [
          'حجم الخرج لصورة n×n مع فلتر f×f هو: (n - f + 1) × (n - f + 1) ← مثال 5-3+1 = 3×3.',
          'نحسب العتبة T = متوسط |G| (≈ 15). البكسل يصبح حافة (1) فقط إذا كان f(i,j) > T.',
        ],
        formula: '|G| = √(Gx² + Gy²)  أو  |Gx| + |Gy|',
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
    summary: 'مقارنة 3D بين طرق البلوكات (Block-based) وطرق النقاط المميزة (Key-point-based) وعيوب كل منهما.',
    examTrap: 'عيوب Block-based السبعة مهمة جداً في النظري، وأبرزها: التكلفة الحسابية العالية، الفشل في المناطق الملساء (Smooth/Flat)، والحساسية للتدوير والتكبير.',
    linkedSolvers: [],
    modes: [
      { id: 'block', labelAr: 'البلوكات والفرز', labelEn: 'Block-Based' },
      { id: 'keypoint', labelAr: 'النقاط المميزة', labelEn: 'Key-Point' },
    ],
    concepts: [
      {
        titleAr: 'تعريف CMFD وخطواته الخمس',
        termEn: 'General Workflow',
        bullets: [
          'نسخ منطقة ولصقها داخل نفس الصورة (لإخفاء أو تكرار كائن).',
          'Pre-processing → Feature Extraction → Matching → Filtering → Post-processing.',
        ],
      },
      {
        titleAr: 'طرق البلوكات (Block-Based)',
        termEn: 'Overlapping Blocks & Sorting',
        bullets: [
          'تقسم الصورة لبلوكات متداخلة، نستخرج DCT/LBP/DWT/PCA لكل بلوك.',
          'نرتب المتجهات أبجدياً (Lexicographical Sorting) لتصبح البلوكات المتطابقة متجاورة.',
          'العيوب: تكلفة عالية، حجم بلوك ثابت، حساسة للتحويلات الهندسية وPost-processing، إنذارات كاذبة، ضعيفة في المساحات المسطحة.',
        ],
      },
      {
        titleAr: 'طرق النقاط المميزة (Key-Point)',
        termEn: 'SIFT / SURF & Homography',
        bullets: [
          'بدون تقسيم الصورة: تستخرج متجهات فقط عند النقاط المميزة (كفاءة عالية).',
          'المطابقة: Cosine / Euclidean Distance أو خوارزمية Best-Bin-First (BBF).',
          'مصفوفة Homographic Matrix تربط النقاط المتطابقة بعد الدوران أو تغيير الحجم.',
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
    summary: 'استكشف هرم Scale-Space و DoG ومكعب 26 جار ووصف الـ 128 بُعد في 3D، مع الفرق عن Image Splicing.',
    examTrap: 'احفظ الأرقام السحرية في SIFT: (5 صور × 4 أوكتاف)، مقارنة مع 26 جار (8+9+9)، حذف التباين < 0.03، وحذف الحواف بـ Harris، توجيه 36 خانة (10° لكل خانة)، وواصف 16×16 ← 4×4×8 = 128 (45° لكل خانة)!',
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
        termEn: '6 Attack Types',
        bullets: [
          '1) Basic CMF • 2) Geometric (Rotate/Scale/Translate/Flip) • 3) Post-processing (Blur/JPEG/Noise).',
          '4) Region Deformation (Elastic/Perspective) • 5) Multi-Region • 6) Hybrid.',
        ],
      },
      {
        titleAr: 'كشف النقاط القصوى وحذف الضعيفة',
        termEn: 'DoG & Keypoint Elimination',
        bullets: [
          'Scale-Space: 5 درجات تمويه Gaussian × 4 Octaves → طرحهم يعطي DoG.',
          'Local Extrema: مقارنة البكسل بـ 26 جار (8 في نفس الطبقة + 9 فوق + 9 تحت).',
          'الحذف: تباين < 0.03 يحذف المساحات المسطحة، ونسبة الانحناء (Harris) تحذف الحواف (مثال: 832 → 729 → 536).',
        ],
      },
      {
        titleAr: 'التوجيه وواصف الـ 128 بُعد',
        termEn: 'Orientation & Descriptor',
        bullets: [
          'Orientation Assignment: 360° ÷ 10° = 36 خانة؛ القمة العليا تحدد اتجاه النقطة.',
          'Descriptor: نافذة 16×16 ← 16 بلوك فرعي (4×4) × 8 اتجاهات (45° لكل خانة) = 128 بُعد.',
        ],
        formula: '16 × 8 = 4 × 4 × 8 = 128 dims',
      },
      {
        titleAr: 'تزوير الدمج (Image Splicing)',
        termEn: 'Splicing vs Copy-Move',
        bullets: [
          'Copy-Move: من نفس الصورة. Splicing: نسخ جزء من صورة ولصقه في صورة أخرى (Photomontage).',
          'أصعب في الاكتشاف لاختلاف الإضاءة والخامات، وتُستخدم الشبكات CNN لاكتشاف الاثنين.',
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
    summary: 'الطرق الهندسية الثلاث لهاني فريد (VP، الانعكاس، الظل)، خط أنابيب ضغط JPEG، وآثار الضغط المزدوج Double JPEG.',
    examTrap: 'في Double JPEG احفظ القاعدتين بالعكس لا تتلخبط: لما الخطوة تصغر (3 → 2) تظهر خانات فارغة (Empty Bins)! ولما الخطوة تكبر (2 → 3) تظهر قمم مزدوجة دورية (Periodic Double Peaks)!',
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
        titleAr: 'Bicoherence والطرق الهندسية (هاني فريد)',
        termEn: 'Hany Farid Geometric Forensics',
        bullets: [
          'Bicoherence: الدمج يُحدث ارتباطات إحصائية غير طبيعية عالية الرتبة في Fourier.',
          'Vanishing Point: 3 نقاط تلاشي تكوّن مثلثاً؛ تقاطع ارتفاعاته هو Orthocenter (Principal Point). انحرافه عن منتصف الصورة يكشف التزوير.',
          'Reflection: الخطوط الواصلة بين الجسم وانعكاسه متوازية ويجب أن تتقاطع في نقطة واحدة.',
          'Shadow: الظل الساقط يحدد موضع مصدر الضوء؛ عدم الاتساق يكشف الكائن المضاف.',
        ],
      },
      {
        titleAr: 'إعادة المعاينة (Resampling)',
        termEn: 'Periodic Correlations',
        bullets: [
          'التكبير/التصغير/التدوير يعيد توزيع البكسلات على شبكة جديدة (New Lattice) محدثاً ارتباطاً دورياً غير طبيعي (مثال 1.5× و 2.1×).',
          'الفرق: Retouching (تجميلي) • Morphing (دمج وجهين) • Enhanced (تحسين ألوان بدون تغيير المعنى).',
        ],
      },
      {
        titleAr: 'خط أنابيب ضغط JPEG والتكميم',
        termEn: 'RGB→YUV → DCT → Quant → Zig-Zag',
        bullets: [
          'YUV 4:2:0: Y=0.299R+0.587G+0.114B. صورة 640×480 تصبح U,V بحجم 320×240 (توفير 50%).',
          'Quantization هو المصدر الرئيسي لفقد البيانات (Lossy). بصمة الكاميرا تخزن 192 قيمة (3×64) في الهيدر.',
          'Zig-Zag: يحول 8×8 لمتجه 1×64 (F(0,0) = DC بالـ DPCM، والباقي AC بالـ RLE ثم Huffman).',
        ],
        formula: "F'(u,v) = round(F(u,v) / q(u,v))",
      },
      {
        titleAr: 'الضغط المزدوج (Double JPEG)',
        termEn: 'Double Quantization Artifacts',
        bullets: [
          'التكميم غير قابل للعكس (Not invertible): نكمم بـ b ← نفك التكميم بـ b ← نكمم بـ a.',
          'Step 3 → 2 (تصغير الخطوة): خانات فارغة في الهيستوجرام (Empty Bins).',
          'Step 2 → 3 (تكبير الخطوة): قمم مزدوجة دورية (Double Peaks).',
        ],
        formula: 'q_ab(c) = ⌊ ⌊c / b⌋ · b / a ⌋',
      },
    ],
  },
];
