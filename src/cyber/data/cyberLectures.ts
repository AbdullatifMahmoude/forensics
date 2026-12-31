export type CyberLabId = 'dh' | 'syslog' | 'chmod' | 'hash' | 'firewall' | 'risk';

export interface CyberModeMeta {
  id: string;
  label: string;
  shortDesc: string;
}

export interface CyberLectureMeta {
  id: number;
  titleAr: string;
  titleEn: string;
  shortTitle: string;
  slides: number;
  summary: string;
  keyTakeaways: string[];
  modes: CyberModeMeta[];
  recommendedLab?: CyberLabId;
}

export const CYBER_LECTURES: CyberLectureMeta[] = [
  {
    id: 1,
    titleAr: 'مقدمة في الأمن السيبراني',
    titleEn: 'Introduction to Cybersecurity',
    shortTitle: 'المقدمة و CIA',
    slides: 25,
    summary:
      'الفرق بين أمن المعلومات والأمن السيبراني وأمن البرمجيات والاختراق الأخلاقي، ونطاقات الأمن السيبراني الـ10، وثالوث CIA مع أمثلة اختراقات 2025.',
    keyTakeaways: [
      'التسلسل: Information Security (الأشمل: رقمي + مادي) ⊃ Cybersecurity (الفضاء الرقمي) ⊃ Software Security + Ethical Hacking.',
      'ثالوث CIA: Confidentiality (السرية مثل WhatsApp E2EE) • Integrity (السلامة مثل تعديل تحويل 100$ إلى 1000$) • Availability (التوافر الذي يكسره DoS).',
      'من اختراقات 2025: توقف مصانع JLR في بريطانيا، Qantas (6M عميل عبر طرف ثالث)، Oracle Cloud (6M سجل)، وقاعدة Elasticsearch بها 184M كلمة مرور مكشوفة.',
      'نطاق الأمن السيبراني يشمل 10 مجالات: الشبكات، التطبيقات، البيانات، السحابة، EDR، IAM (MFA/SSO)، البنية التحتية الحرجة، الاستجابة للحوادث، الاختراق الأخلاقي، والقانون (GDPR/HIPAA).',
    ],
    modes: [
      { id: 'hierarchy', label: 'التسلسل والمدى', shortDesc: 'حلقات Information Security ⊃ Cybersecurity ⊃ Software & Ethical Hacking.' },
      { id: 'cia', label: 'ثالوث CIA', shortDesc: 'حاكِ هجومًا مباشرًا على السرية أو السلامة أو التوافر.' },
    ],
  },
  {
    id: 2,
    titleAr: 'التهديدات السيبرانية (الجزء الأول)',
    titleEn: 'Cybersecurity Threats – Part 01',
    shortTitle: 'Malware و MitM',
    slides: 40,
    summary:
      'المصطلحات الأساسية (Vulnerability/Threat/Risk/Exploit)، أنواع القراصنة، القانون المصري 175 لسنة 2018، البرمجيات الخبيثة، الهندسة الاجتماعية، وهجمات MitM.',
    keyTakeaways: [
      'Risk = Probability × Impact، ونحو 50% من الثغرات أخطاء برمجية و50% عيوب تصميم.',
      'القانون المصري لمكافحة جرائم تقنية المعلومات رقم 175 لسنة 2018: غرامة 50,000 إلى 500,000 جنيه وحبس حتى 7 سنوات.',
      'الفرق الجوهري: Virus يحتاج ملف مضيف للتكرار • Worm ينتشر ذاتيًا عبر الشبكة (مثل Code Red 2001) • Trojan لا يكرر نفسه ويتخفى • Rootkit يخفي نفسه في النواة وحله إعادة التثبيت.',
      'Piggybacking: يسمح الموظف بدخول الشخص بعلمه • Tailgating: يتسلل الشخص دون علم الموظف المصرح له.',
    ],
    modes: [
      { id: 'malware', label: 'انتشار البرمجيات الخبيثة', shortDesc: 'قارن Virus و Worm و Trojan و Rootkit و Ransomware داخل شبكة 3D.' },
      { id: 'mitm', label: 'اعتراض MitM', shortDesc: 'شاهد المهاجم وهو يعترض ويعدّل الحزم بين Alice و Bob.' },
    ],
    recommendedLab: 'risk',
  },
  {
    id: 3,
    titleAr: 'التهديدات السيبرانية (الجزء الثاني)',
    titleEn: 'Cybersecurity Threats – Part 02',
    shortTitle: 'DDoS و الثغرات',
    slides: 44,
    summary:
      'هجمات DoS/DDoS وشبكات Botnet والفيضانات الـ4، وهجمات الحقن الـ7، وهجمات كلمات المرور الـ5، وثغرات العتاد والبرمجيات وCryptojacking.',
    keyTakeaways: [
      'أنواع DDoS الأربعة: HTTP Flood، وSYN Flood (يستغل المصافحة الثلاثية ويترك اتصالات half-open)، وUDP Flood، وICMP Flood (الطبقة الثالثة).',
      'هجمات الحقن الـ7: SQLi، NoSQLi، Code، OS Command، LDAP، XXE، وXSS.',
      'هجمات كلمات المرور: Password Spraying (بضعة كلمات شائعة على حسابات كثيرة لتجنب القفل)، Dictionary، Brute-Force، Rainbow Table، وTraffic Interception.',
      'ثغرات العتاد: Rowhammer (انقلاب بتات RAM) • Meltdown (كسر حاجز User/Kernel) • Spectre (استغلال التنفيذ التخميني للـCPU).',
    ],
    modes: [
      { id: 'ddos', label: 'محاكاة DDoS و SYN Flood', shortDesc: 'شاهد C2 والـZombies يملأون طابور الاتصالات نصف المفتوحة.' },
      { id: 'hardware_sw', label: 'ثغرات العتاد والبرمجيات', shortDesc: 'Buffer Overflow و Rowhammer و Meltdown و Spectre ثلاثية الأبعاد.' },
    ],
    recommendedLab: 'firewall',
  },
  {
    id: 4,
    titleAr: 'التشفير (Cryptography)',
    titleEn: 'Cryptography',
    shortTitle: 'التشفير و DH',
    slides: 51,
    summary:
      'عناصر تأمين الاتصال الـ4، التشفير المتماثل وغير المتماثل، تبادل مفاتيح Diffie-Hellman، الإخفاء (Steganography)، التجزئة وSalting، وHMAC والتوقيع الرقمي.',
    keyTakeaways: [
      'المتماثل (Symmetric): مفتاح واحد، سريع، Block/Stream (AES موصى به 128/192/256؛ DES/3DES/RC4 قديمة أو ضعيفة).',
      'غير المتماثل (Asymmetric): زوج مفاتيح ≥ 2048 بت (RSA/ECC/DSA/ElGamal). السرية = التشفير بمفتاح المستقبل العام • المصادقة = التشفير بمفتاح المرسل الخاص.',
      'مثال Diffie-Hellman في المحاضرة: p=23, g=5, a=6, b=15 ⇒ A=8, B=19 ⇒ السر المشترك S=2.',
      'Hash وحده معرّض لـ MitM؛ نضيف CSPRNG Salt قبل التجزئة لمقاومة Rainbow Tables، ونستخدم HMAC للتحقق من المصدر والسلامة.',
    ],
    modes: [
      { id: 'dh', label: 'تبادل Diffie-Hellman', shortDesc: 'محاكاة ألوان وحسابات p=23, g=5 بوجود Eve المتنصتة.' },
      { id: 'asym', label: 'المتماثل vs غير المتماثل', shortDesc: 'كيف تُؤمَّن السرية والمصادقة بمفاتيح Alice و Bob.' },
      { id: 'hash_salt', label: 'Hashing و Salting', shortDesc: 'لماذا يهزم Salt جداول Rainbow Tables مقارنة بالتجزئة العادية.' },
    ],
    recommendedLab: 'dh',
  },
  {
    id: 5,
    titleAr: 'أمن الشبكات',
    titleEn: 'Network Security',
    shortTitle: 'Onion و ZPF',
    slides: 41,
    summary:
      'الدفاع في العمق (Defense-in-Depth)، دورة حياة الأصول، Security Onion مقابل Artichoke، جدران الحماية وطوبولوجيا DMZ وZPF، وسجلات Syslog.',
    keyTakeaways: [
      'دورة حياة الأصول 5 مراحل: Procurement → Deployment → Utilization (الأطول) → Maintenance → Disposal (مسح البيانات).',
      'Security Onion يُقشّر طبقة طبقة، بينما Security Artichoke ينتزع المهاجم أوراقه للوصول مباشرة للبيانات.',
      'ZPF: الحركة داخل نفس المنطقة مسموحة افتراضيًا، وبين منطقتين ممنوعة افتراضيًا. الإجراءات: Inspect (Stateful)، Pass (اتجاه واحد)، Drop.',
      'معادلة Syslog عبر UDP 514 (حجم < 1KB): PRI = (Facility × 8) + Severity حيث Severity من 0 (Emergency) إلى 7 (Debug).',
    ],
    modes: [
      { id: 'onion', label: 'Onion مقابل Artichoke', shortDesc: 'قارن الدفاع متعدد الطبقات وتقشير الأوراق الخارجية.' },
      { id: 'zpf', label: 'محاكاة DMZ و ZPF', shortDesc: 'أطلق حزمًا بين Private/DMZ/Public وراقب Inspect و Pass و Drop.' },
    ],
    recommendedLab: 'syslog',
  },
  {
    id: 6,
    titleAr: 'أمن الأنظمة (1): Windows',
    titleEn: 'System Security – Part 01 (Windows)',
    shortTitle: 'Windows و NTFS',
    slides: 59,
    summary:
      'معمارية Windows (User Mode vs Kernel Mode وHAL)، أنظمة الملفات وبنية NTFS وADS، الإقلاع والـRegistry، أدوات المراقبة وPowerShell وWMI وnetstat -abno.',
    keyTakeaways: [
      'HAL يفصل بين النواة والعتاد. التطبيقات تعمل في User Mode بصلاحيات محدودة بينما النظام في Kernel Mode بصلاحيات كاملة.',
      'بنية NTFS: Partition Boot Sector → MFT → System Files → File Area → نسخة احتياطية للـBoot. الصيغة filename.txt:ADS للتيار البديل.',
      'مفتاح HKLM يشغّل خدمات الإقلاع لكل الجهاز، وHKCU يشغّل برامج المستخدم الحالي فقط. WMI قد يُستغل عن بُعد لأنه حركة موثوقة ولا تترك أثرًا واضحًا.',
      'أمر netstat -abno يربط كل اتصال TCP مفتوح برقم العملية PID لكشف البرمجيات الخبيثة، وSMB يستخدم صيغة UNC: \\\\server\\share\\file.',
    ],
    modes: [
      { id: 'arch', label: 'User vs Kernel و HAL', shortDesc: 'تفاعل مع طبقات معمارية Windows وصلاحيات Administrator.' },
      { id: 'ntfs', label: 'بنية NTFS و ADS', shortDesc: 'تفحص Boot Sector و MFT وتيار Alternate Data Stream المخفي.' },
      { id: 'netstat', label: 'مراقبة netstat و WMI', shortDesc: 'اربط الاتصالات الشبكية بأرقام PID واكشف المنفذ المشبوه.' },
    ],
  },
  {
    id: 7,
    titleAr: 'أمن الأنظمة (2): Linux والأطراف',
    titleEn: 'System Security – Part 02 (Linux & Endpoint)',
    shortTitle: 'Linux و chmod',
    slides: 44,
    summary:
      'ميزات Linux في SOC (Security Onion وSguil وKali)، الأوامر والمنافذ القياسية، الصلاحيات الثمانية chmod، الروابط الصلبة والرمزية، وأمن الأطراف والعتاد.',
    keyTakeaways: [
      'كل شيء في Linux ملف. المنافذ القياسية (0–1023): FTP 20/21، SSH 22، Telnet 23، SMTP 25، DNS 53، DHCP 67/68، HTTP 80، POP3 110، NTP 123، SNMP 161/162، HTTPS 443.',
      'Octal chmod: r=4, w=2, x=1 (مثلاً 764 = rwxrw-r--). فقط root يمكنه تجاوز صلاحيات الملفات.',
      'Hard Link (ln) يشترك في نفس الـinode وتبقى البيانات عند حذف أحد الأسماء؛ Symlink (ln -s) يشير للمسار وينكسر عند حذف الأصل ويدعم المجلدات وعبر الأقسام.',
      'تشفير القرص: Windows EFS (ملفات) vs BitLocker + TPM (كامل). Apple: FileVault، Secure Boot، XProtect، MRT، Gatekeeper. الحماية المادية: أقفاص Faraday وأقفال Cipher وRFID.',
    ],
    modes: [
      { id: 'perms', label: 'صلاحيات chmod والروابط', shortDesc: 'مكعبات rwx التفاعلية + تجربة حذف Hard Link مقابل Symlink.' },
      { id: 'ports_soc', label: 'منافذ Linux وأمن الأطراف', shortDesc: 'أغلق المنافذ غير المستخدمة وفعّل TPM/BitLocker وFaraday.' },
    ],
    recommendedLab: 'chmod',
  },
  {
    id: 8,
    titleAr: 'أمن الحوسبة السحابية',
    titleEn: 'Cloud Security',
    shortTitle: 'السحابة والـVM',
    slides: 35,
    summary:
      'المحاكاة الافتراضية (Type I/II Hypervisors وContainers)، نماذج XaaS، الحوسبة الضبابية والطرفية، التهديدات الـ7، نموذج المسؤولية المشتركة، وحالات البيانات الـ3.',
    keyTakeaways: [
      'Type I Hypervisor يعمل مباشرة على العتاد (أعلى كفاءة) • Type II يعمل كتطبيق فوق نظام التشغيل • Docker يغلّف التطبيق فقط وKubernetes يدير الحاويات.',
      'المسؤولية المشتركة: البيانات دائمًا مسؤولية العميل (Client) • البنية المادية CSP في IaaS/PaaS/SaaS • نظام التشغيل CSP في PaaS/SaaS فقط.',
      'Microsegmentation (Hypersegregation) يعزل أحمال العمل لمنع الحركة الجانبية (Lateral Movement)، وSDN يفصل مستوى التحكم عن التمرير.',
      'حالات البيانات الـ3: At Rest (AES-256) • In Transit (TLS/HMAC) • In Process (عزل الذاكرة وIAM). وVM Sprawl يعالج بالتدقيق والمراقبة المستمرة.',
    ],
    modes: [
      { id: 'virt', label: 'الافتراضية و Fog / Edge', shortDesc: 'قارن Type I و Type II و Containers وأبراج Edge → Fog → Cloud.' },
      { id: 'shared', label: 'المسؤولية المشتركة', shortDesc: 'بدّل بين On-Prem و IaaS و PaaS و SaaS لمشاهدة ملكية كل طبقة.' },
    ],
    recommendedLab: 'risk',
  },
  {
    id: 9,
    titleAr: 'التحكم في الوصول',
    titleEn: 'Access Controls',
    shortTitle: 'AAA و Zero Trust',
    slides: 31,
    summary:
      'الضوابط المادية والمنطقية والإدارية، إطار AAA، عوامل المصادقة الـ3 وMFA، ركائز Zero Trust، نماذج التحكم الـ6، وقواعد صلاحيات ملفات Windows.',
    keyTakeaways: [
      'AAA (مثال بطاقة الائتمان): Authentication (من أنت: Know/Have/Are) • Authorization (ما صلاحياتك) • Accounting (تسجيل كل نشاط).',
      'Zero Trust يمنع الثقة الضمنية والحركة الجانبية عبر 3 ركائز: Workforce (الأشخاص) • Workloads (التطبيقات/API) • Workplace (الأجهزة/IoT).',
      'نماذج الوصول: DAC (المالك يتحكم)، MAC (الأكثر صرامة وتصنيفات عسكرية)، RBAC (الأدوار)، ABAC (السمات والبيئة)، Rule-Based، TAC (الوقت).',
      'Explicit Deny يلغي أي Allow حتى للـAdmin. في NTFS: Move داخل نفس القرص يحتفظ بالصلاحيات، أما Copy أو Move لقرص آخر فيرث الهدف. القفل: 5 محاولات/30 دقيقة وكلمة المرور ≥8 خانات (3 من 4 أنواع) وتاريخ 24 كلمة.',
    ],
    modes: [
      { id: 'aaa_zt', label: 'مسار AAA و Zero Trust', shortDesc: 'اختبر المصادقة والمحاسبة وركائز الثقة الصفرية ضد الحركة الجانبية.' },
      { id: 'models', label: 'نماذج التحكم في الوصول', shortDesc: 'استعرض DAC و MAC و RBAC و ABAC و Rule-Based و TAC.' },
    ],
    recommendedLab: 'chmod',
  },
  {
    id: 10,
    titleAr: 'مقدمة في الاختراق الأخلاقي',
    titleEn: 'Introduction to Ethical Hacking',
    shortTitle: 'منهجية CHM',
    slides: 32,
    summary:
      'الفرق بين المخترق الأخلاقي (White Hat) والمهاجم (Cracker)، الالتزامات القانونية وNDA، خطوات التدقيق الأمني الـ6، ومنهجية CEH Hacking Methodology (CHM).',
    keyTakeaways: [
      'الفرق الأساسي بين المخترق الأخلاقي والـCracker هو الموافقة الكتابية المسبقة (Consent) والشفافية.',
      'الالتزامات الـ3: تفويض مكتوب وعقد موقّع، السرية التامة واتفاقية NDA، والالتزام الصارم بحدود النطاق (Scope).',
      'الأسئلة الـ3 الأساسية: ماذا يرى المهاجم؟ ماذا يمكنه فعله بهذه المعلومات؟ وهل تتم ملاحظة محاولاته؟',
      'مراحل CHM الخمس: 1) Footprinting → 2) Scanning → 3) Enumeration → 4) Vulnerability Analysis → 5) System Hacking (Gaining Access → Privilege Escalation → Maintaining Access → Clearing Logs).',
    ],
    modes: [
      { id: 'chm', label: 'منهجية CHM الخماسية', shortDesc: 'تتبّع مراحل الاختراق الأخلاقي الخمس وحدود NDA والنطاق القانوني.' },
    ],
  },
];
