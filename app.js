/* =====================================================================
   Exam Study Planner — app.js
   Plain JavaScript, no build step. All user data lives in localStorage.

   Part 1 (StudyCore): config, lecture data, dates, plan generation,
   timer engine and storage helpers. It has no DOM code, so the same
   file can be loaded in Node for tests:  const Core = require('./app.js')
   Part 2: the user interface (runs only in a browser).
   ===================================================================== */
'use strict';

(function (root, factory) {
  var core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.StudyCore = core;
})(typeof window !== 'undefined' ? window : null, function () {

  /* ===================================================================
     CONFIG — edit exam dates and rounds here.
     All dates are YYYY-MM-DD. After changing them, reload the page.
     =================================================================== */
  var CONFIG = {
    modules: [
      {
        id: 'surg', name: 'Surgery & Integrated Problems I', short: 'Surgery',
        color: '#e1452c', soft: '#4a1f2a',
        codes: 'SIP 401 · SURG 723', subtitle: 'Surgery & Integrated Problem I (endocrine & urology)',
        exams: { theory: '2026-12-26', osce: ['2026-12-27', '2026-12-28'] },
        sessions: [
          { date: '2026-12-26', start: '09:15', end: '10:00', type: 'SAQ', group: 'Seven/576', place: 'Halls & labs' },
          { date: '2026-12-26', start: '10:15', end: '10:45', type: 'MCQ', group: 'Seven/195', place: 'Computer labs' },
          { date: '2026-12-26', start: '10:55', end: '11:25', type: 'MCQ', group: 'Seven/257', place: 'Computer labs' },
          { date: '2026-12-26', start: '11:35', end: '12:05', type: 'MCQ', group: 'Seven/124', place: 'Computer labs' },
          { date: '2026-12-27', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null },
          { date: '2026-12-28', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null }
        ],
        tip: 'Surgery loves red flags: know what makes a lump malignant.'
      },
      {
        id: 'child', name: 'Child Health Problems I', short: 'Child Health',
        color: '#2f6fd0', soft: '#1b2d63',
        codes: 'CHP 404 · CWH 725', subtitle: 'Child & Women Health I (Pediatric)',
        exams: { theory: '2027-01-02', osce: ['2027-01-03', '2027-01-04'] },
        sessions: [
          { date: '2027-01-02', start: '09:15', end: '09:45', type: 'MCQ', group: 'Seven/206', place: 'Computer labs' },
          { date: '2027-01-02', start: '09:55', end: '10:25', type: 'MCQ', group: 'Seven/257', place: 'Computer labs' },
          { date: '2027-01-02', start: '10:35', end: '11:05', type: 'MCQ', group: 'Seven/112', place: 'Computer labs' },
          { date: '2027-01-02', start: '11:20', end: '12:20', type: 'SAQ', group: 'Seven/576', place: 'Halls & labs' },
          { date: '2027-01-03', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null },
          { date: '2027-01-04', start: '09:30', end: null, type: 'OSCE', group: 'Seven/287', place: null }
        ],
        tip: 'Neonatology is high-yield: thresholds and timings win marks.'
      },
      {
        id: 'med', name: 'Medicine & Integrated Problems I', short: 'Medicine',
        detail: 'Endocrinology, Nephrology, Oncology',
        color: '#e9a823', soft: '#4a3d14',
        codes: 'MIP 402 · MED 724', subtitle: 'Medicine & Integrated Problems I (endocrine & nephrology)',
        exams: { theory: '2027-01-09', osce: ['2027-01-10', '2027-01-11'] },
        sessions: [
          { date: '2027-01-09', start: '09:45', end: '10:15', type: 'MCQ', group: 'Seven/242', place: 'Computer labs' },
          { date: '2027-01-09', start: '10:25', end: '10:55', type: 'MCQ', group: 'Seven/334', place: 'Computer labs' },
          { date: '2027-01-09', start: '11:15', end: '12:00', type: 'SAQ', group: 'Seven/576', place: 'Halls & labs' },
          { date: '2027-01-10', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null },
          { date: '2027-01-11', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null }
        ],
        tip: 'Diagnostic cut-offs and first-line drugs are classic MCQs.'
      },
      {
        id: 'women', name: 'Women Health Problems I', short: "Women's Health",
        color: '#d6336c', soft: '#4a1a3a',
        codes: 'WPH 403 · CWH 725', subtitle: 'Child & Women Health I (Gynecology)',
        exams: { theory: '2027-01-16', osce: ['2027-01-17', '2027-01-18'] },
        sessions: [
          { date: '2027-01-16', start: '09:15', end: '09:45', type: 'MCQ', group: 'Seven/207', place: 'Computer labs' },
          { date: '2027-01-16', start: '09:55', end: '10:25', type: 'MCQ', group: 'Seven/257', place: 'Computer labs' },
          { date: '2027-01-16', start: '10:35', end: '11:05', type: 'MCQ', group: 'Seven/112', place: 'Computer labs' },
          { date: '2027-01-16', start: '11:20', end: '12:20', type: 'SAQ', group: 'Seven/576', place: 'Halls & labs' },
          { date: '2027-01-17', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null },
          { date: '2027-01-18', start: '09:30', end: null, type: 'OSCE', group: 'Seven/288', place: null }
        ],
        tip: 'Pair every tumour with its marker and its first step.'
      }
    ]
  };

  /* ===================================================================
     LECTURES — one item per lecture.
     Row format: [code, title, flags, key takeaway]
     flags: "mcq" exam-critical, "review" review lecture, "osce" OSCE lecture
     Takeaway markup: [[key term]] = yellow, !!important point!! = pink
     =================================================================== */
  var RAW_LECTURES = [
    { module: 'surg', items: [
      ['L19', 'Surgical anatomy of lip & lip cancer', '', ''],
      ['L20', 'Surgical anatomy of tongue & tongue lesions', '', ''],
      ['L21', 'Tongue cancer', '', ''],
      ['L22', 'Jaw swellings I', '', ''],
      ['L23', 'Jaw swellings II', '', ''],
      ['L24', 'Surgical anatomy of breast & axilla', '', ''],
      ['L25', 'Benign breast lesions I', '', ''],
      ['L26', 'Benign breast lesions II', '', ''],
      ['L27', 'Benign skin lesions I', '', ''],
      ['L28', 'Benign skin lesions II', '', ''],
      ['L29', 'Basal cell carcinoma', '', ''],
      ['L32', 'Breast cancer III (TTT)', '', ''],
      ['L33', 'Squamous cell carcinoma', '', ''],
      ['L34', 'Melanoma', '', ''],
      ['L13', 'Tumors of salivary glands', 'mcq', '[[Pleomorphic adenoma]] of the parotid is the commonest salivary tumour. !!Facial nerve palsy, pain or rapid growth suggests malignancy!!.'],
      ['L30', 'Breast cancer I (Pathology)', 'mcq', '[[Invasive ductal carcinoma (NST)]] is the commonest type. !!ER, PR and HER2 status drive treatment and prognosis!!.'],
      ['L31', 'Breast cancer II (Clinical picture)', 'mcq', 'Hard painless lump, skin tethering, peau d’orange, nipple retraction. !!Every lump gets triple assessment!!: [[clinical exam + imaging + core biopsy]].'],
      ['L35', 'Soft tissue sarcoma I', '', 'Red flags: !!mass > 5 cm, deep to fascia, growing or painful!!. [[Undifferentiated pleomorphic sarcoma]] and [[liposarcoma]] are common in adults.'],
      ['L36', 'Soft tissue sarcoma II', 'mcq', '[[Core needle biopsy]] placed along the future excision line; MRI for the limb, CT chest for staging. !!Spread is mainly haematogenous to the lungs!!.'],
      ['L37', 'Testicular tumors', 'mcq', '[[Seminoma]] is the commonest germ cell tumour. Markers: AFP, β-hCG, LDH. !!Never biopsy through the scrotum: do an inguinal orchidectomy!!.'],
      ['L38', 'Testicular absence', '', 'Separate [[undescended, retractile, ectopic and absent]] testis. !!Orchidopexy at 6–18 months!! lowers infertility and cancer risk; impalpable testis → laparoscopy.']
    ]},
    { module: 'child', items: [
      ['L7', 'Modes of inheritance', '', ''],
      ['L12', 'Down syndrome, other common genetic & dysmorphological disorders I', '', ''],
      ['L13', 'Down syndrome, other common genetic & dysmorphological disorders II', '', ''],
      ['L21', 'Genetic counseling & pedigree', '', ''],
      ['L25', 'Gastroenteritis & dehydration I', '', ''],
      ['L26', 'Gastroenteritis & dehydration II', '', ''],
      ['L35', 'Neonatal examinations I', '', ''],
      ['L36', 'Neonatal examinations II', '', ''],
      ['L37', 'Hepatitis I', '', ''],
      ['L38', 'Hepatitis II', '', ''],
      ['L39', 'Chronic liver disease I', '', ''],
      ['L40', 'Chronic liver disease II', '', ''],
      ['L41', 'Neonatal resuscitation I', '', ''],
      ['L42', 'Neonatal resuscitation II', '', ''],
      ['L16', 'Vomiting, abdominal pain, constipation & GERD I', 'mcq', '!!Bilious vomiting in a neonate = malrotation with volvulus until proven otherwise!!. [[Physiological reflux]] in infants usually settles by 12–18 months.'],
      ['L17', 'Vomiting, abdominal pain, constipation & GERD II', '', '[[Functional constipation]]: Rome IV criteria; disimpact, then osmotic laxative (PEG). !!Meconium passed after 48 h → think Hirschsprung disease!!.'],
      ['L22', 'Teratogenic agents & their effects on fetus & child health', 'mcq', '!!Organogenesis (weeks 3–8) is the most sensitive window!!. Know the pairs: [[valproate → neural tube defects]], warfarin embryopathy, alcohol → FASD, isotretinoin.'],
      ['L23', 'Renal failure I', '', '[[AKI]]: pre-renal, renal or post-renal. !!Hyperkalaemia is the most dangerous early complication!!; HUS is a classic paediatric cause.'],
      ['L24', 'Renal failure II', '', 'In children, [[CAKUT]] is the leading cause of CKD. !!Watch growth failure, renal bone disease and anaemia!!.'],
      ['L27', 'Newborn screening', 'mcq', 'Screen treatable disorders before symptoms: [[PKU, congenital hypothyroidism, galactosaemia]]. !!Heel-prick sample after 48–72 h of feeding!!.'],
      ['L28', 'Diarrhea I', '', '!!The degree of dehydration drives management!!. [[Rotavirus]] is a leading cause of severe infant diarrhoea.'],
      ['L29', 'Diarrhea II', 'mcq', '[[Low-osmolarity ORS]] + continued feeding + !!zinc for 10–14 days!!. IV fluids for severe dehydration or shock.'],
      ['L30', 'Short stature', 'mcq', 'Plot [[height velocity]] and check [[bone age]]. !!Familial: normal velocity, bone age = age. Constitutional delay: bone age delayed!!.'],
      ['L31', 'Congenital hypothyroidism', 'review mcq', 'Commonest cause: [[thyroid dysgenesis]]. !!Start levothyroxine within the first 2 weeks of life to protect IQ!!.'],
      ['L32', 'Puberty', 'review', '!!Precocious: girls < 8 y, boys < 9 y. Delayed: no signs by 13 (girls) / 14 (boys)!!. Stage with [[Tanner staging]].'],
      ['L33', 'Insulin dependent DM & diabetic ketoacidosis I', '', 'Type 1 DM = [[autoimmune β-cell destruction]]. !!Classic picture: polyuria, polydipsia, weight loss!!.'],
      ['L34', 'Insulin dependent DM & diabetic ketoacidosis II', 'mcq', 'DKA = [[hyperglycaemia + ketosis + acidosis (pH < 7.3)]]. !!Fluids first, insulin infusion after; watch for cerebral oedema and low K⁺!!.'],
      ['L43', 'Neonatal Cholestasis', 'mcq', '!!Conjugated bilirubin > 1 mg/dL (or > 20% of total) is always abnormal!!. Exclude [[biliary atresia]] early: Kasai works best before 60 days.'],
      ['L44', 'Approach to hepatosplenomegaly', 'review osce', 'Sort causes by mechanism: [[infection, haemolysis, storage, infiltration, congestion]]. !!Palpate the spleen from the right iliac fossa towards the left costal margin!!.'],
      ['L45', 'Prematurity I', '', 'Preterm = [[< 37 weeks]] of gestation. !!Antenatal steroids cut RDS, IVH and death!!.'],
      ['L46', 'Prematurity II', 'mcq', 'Complications: [[RDS, IVH, NEC, ROP, BPD]]. !!Screen at-risk preterm babies for ROP!!.'],
      ['L47', 'Neonate hypoglycaemia & IDM', 'mcq', 'Common treatment threshold: [[glucose < 2.6 mmol/L (47 mg/dL)]]. !!Infant of a diabetic mother: macrosomia, hypoglycaemia, hypocalcaemia, polycythaemia!!.'],
      ['L48', 'Neonatal jaundice', 'mcq', '!!Jaundice in the first 24 hours is always pathological!!. Use [[bilirubin nomograms]] to decide phototherapy or exchange.'],
      ['L49', 'Neonatal sepsis', 'mcq', 'Early-onset (< 72 h): [[GBS and E. coli]]; late-onset is often hospital-acquired. !!Take cultures, then start empirical antibiotics fast!!.'],
      ['L50', 'Calcium homeostasis & Tetany', '', 'Tetany signs: [[Chvostek and Trousseau]], carpopedal spasm. !!Symptomatic hypocalcaemia → slow IV calcium gluconate with ECG monitoring!!.'],
      ['L51', 'Respiratory distress & disorders I', 'mcq', '[[RDS]] = surfactant deficiency in preterm babies; CXR shows ground glass and air bronchograms. !!Treat with CPAP ± surfactant!!.'],
      ['L52', 'Respiratory distress & disorders II', '', '[[TTN]]: term baby after C-section, settles in 24–72 h. !!Scaphoid abdomen + distress → think congenital diaphragmatic hernia!!.'],
      ['L53', 'Birth asphyxia', 'mcq', 'Grade [[HIE]] with Sarnat staging. !!Therapeutic hypothermia within 6 h for moderate–severe HIE (≥ 36 weeks)!!.'],
      ['L54', 'Neonatal hematology problems', 'mcq', '[[Vitamin K deficiency bleeding]] is prevented by IM vitamin K at birth. !!Polycythaemia = venous haematocrit > 65%!!.']
    ]},
    { module: 'women', items: [
      ['L25', 'Dysmenorrhea', '', ''],
      ['L9', 'Benign ovarian tumors', '', '[[Mature cystic teratoma (dermoid)]] is the commonest benign ovarian tumour in young women. !!Torsion is the key acute complication!!.'],
      ['L10', 'Malignant ovarian tumors', 'mcq', '[[Epithelial (high-grade serous)]] tumours are the commonest. !!CA-125 + RMI guide referral; staging is surgical (FIGO)!!.'],
      ['L15', 'Menopause', 'mcq', 'Diagnosis is clinical: [[12 months of amenorrhoea]] after 45. !!HRT with a uterus needs a progestogen!!.'],
      ['L16', 'Choriocarcinoma', 'mcq', 'Very high [[β-hCG]]; blood-borne spread to the lungs. !!Highly chemosensitive: methotrexate or EMA-CO!!.'],
      ['L17', 'Female genital mutilation (FGM)', '', 'WHO [[types I–IV]]. !!Illegal and a safeguarding issue; complications include pain, infection and obstructed labour!!.'],
      ['L18', 'Vulval cancer', 'mcq', 'Mostly [[squamous cell carcinoma]] in older women; lichen sclerosus and VIN are precursors. !!Persistent vulval itch or ulcer → biopsy!!.'],
      ['L19', 'Vaginal cancer', '', 'Primary is rare: !!most vaginal cancers are secondary (metastatic)!!. Primary is usually [[SCC]]; clear cell adenocarcinoma is linked to DES.'],
      ['L20', 'Female stress urinary incontinence', 'mcq', 'Leak on cough or sneeze from [[urethral hypermobility or sphincter weakness]]. !!First line: supervised pelvic floor training for ≥ 3 months!!.'],
      ['L21', 'Pelvic inflammatory diseases (PID)', 'mcq', 'Usually [[Chlamydia and gonorrhoea]]. !!Treat empirically on suspicion: delay risks tubal infertility and ectopic pregnancy!!.'],
      ['L22', 'Contraception', '', 'Most effective: [[LARC]] (implant, IUD). !!Check medical eligibility (UKMEC / WHO MEC) before prescribing!!.'],
      ['L23', 'Ovulation disorders', 'mcq', 'WHO groups I–III; [[PCOS]] (group II) is the commonest. !!Letrozole is first-line ovulation induction in PCOS!!.'],
      ['L24', 'Sexually transmitted diseases (STDs)', '', '[[Syphilis]]: painless chancre. [[Herpes]]: painful ulcers. !!Treat partners and screen for HIV and other STIs!!.'],
      ['L26', 'Vulvovaginitis & cervicitis', 'mcq', '[[Bacterial vaginosis]]: fishy odour, clue cells, pH > 4.5. Candida: thick white, normal pH. !!BV and trichomonas → metronidazole!!.'],
      ['L27', 'Pre-invasive diseases', 'mcq', '[[CIN]] is driven by high-risk HPV (16/18). !!Screening, colposcopy and LLETZ prevent cervical cancer!!.'],
      ['L28', 'PCOD & hyperandrogenism', 'mcq', 'Rotterdam, 2 of 3: [[oligo/anovulation, hyperandrogenism, polycystic ovaries]]. !!Screen for insulin resistance; protect the endometrium!!.']
    ]},
    { module: 'med', sub: 'Endocrinology', subShort: 'Endo', items: [
      ['L8', 'Adrenal gland I (Hyper)', '', ''],
      ['L9', 'Adrenal gland II (Hyper)', '', ''],
      ['L10', 'Adrenal gland III (Hypo)', '', ''],
      ['L13', 'DM diagnosis I', '', ''],
      ['L11', 'Pituitary disorder I', 'mcq', '[[Prolactinoma]] is the commonest functioning pituitary adenoma. !!Dopamine agonists (cabergoline) are first line!!.'],
      ['L12', 'Pituitary disorder II', 'mcq', '[[Acromegaly]]: screen with IGF-1, confirm with GH not suppressing on OGTT. !!Chiasm compression → bitemporal hemianopia!!.'],
      ['L14', 'DM diagnosis II', 'mcq', 'Diabetes if [[FPG ≥ 126 mg/dL, 2-h OGTT ≥ 200, HbA1c ≥ 6.5%]], or random ≥ 200 with symptoms. !!Without symptoms, repeat to confirm!!.'],
      ['L15', 'Acute diabetic complications', 'mcq', '[[DKA vs HHS]]: HHS = very high glucose and osmolality with little ketosis. !!Fluids first, then insulin; watch potassium!!.'],
      ['L16', 'Chronic diabetic complications', '', 'Microvascular: [[retinopathy, nephropathy, neuropathy]]. !!Screen urine albumin (UACR) and eyes every year!!.'],
      ['L17', 'Oral therapy for DM I', 'mcq', '[[Metformin]] is first line; stop if eGFR < 30. !!GI upset is common; lactic acidosis is rare but serious!!.'],
      ['L18', 'Oral therapy for DM II', '', '[[SGLT2 inhibitors]] protect heart and kidneys; sulfonylureas cause hypoglycaemia. !!SGLT2i: genital infections, euglycaemic DKA!!.'],
      ['L19', 'Injectable therapy for DM', '', '[[Basal-bolus insulin]] mimics normal secretion; GLP-1 RAs lower weight and CV risk. !!Hypoglycaemia is the main insulin risk!!.'],
      ['L20', 'Dyslipidemia', '', '[[Statins]] are first line to lower LDL. !!Rule out secondary causes: hypothyroidism, nephrotic syndrome, diabetes!!.'],
      ['L21', 'Obesity', '', '[[BMI ≥ 30]] = obesity; waist size reflects visceral fat. !!Lifestyle first; drugs or bariatric surgery for selected patients!!.'],
      ['L22', 'Diseases of the testis & PCOS', 'mcq', '[[Klinefelter (47,XXY)]] is the commonest cause of primary hypogonadism. !!Primary: high LH/FSH. Secondary: low or normal LH/FSH!!.']
    ]},
    { module: 'med', sub: 'Nephrology', subShort: 'Neph', items: [
      ['L6', 'Glomerular diseases', '', 'Recognise the [[nephrotic vs nephritic]] pattern first. !!Renal biopsy is the key to the diagnosis!!.'],
      ['L7', 'Nephrotic syndrome', 'mcq', '[[Proteinuria > 3.5 g/day]], low albumin, oedema, high lipids. !!Hypercoagulable: watch for renal vein thrombosis!!.'],
      ['L8', 'Nephritic syndrome', 'mcq', '[[Haematuria with red cell casts]], hypertension, oliguria. !!Post-streptococcal GN: low C3!!.'],
      ['L9', 'Renal replacement therapy', 'osce mcq', 'Urgent dialysis (AEIOU): [[Acidosis, Electrolytes (K⁺), Intoxication, Overload, Uraemia]]. !!Know HD vs PD access and complications!!.'],
      ['L10', 'Kidney in systemic diseases', '', '[[Diabetic kidney disease]] is the leading cause of end-stage kidney disease. !!Lupus nephritis: biopsy to classify (ISN/RPS)!!.'],
      ['L11', 'Acid-base & electrolytes disturbance', 'mcq', '[[Anion gap]] = Na⁺ − (Cl⁻ + HCO₃⁻). !!Hyperkalaemia with ECG changes → IV calcium first!!.'],
      ['L12', 'Tubulointerstitial diseases', '', '[[Drug-induced interstitial nephritis]] (NSAIDs, β-lactams, PPIs): fever, rash, eosinophilia. !!Stop the culprit drug ± steroids!!.']
    ]},
    { module: 'med', sub: 'Oncology', subShort: 'Onc', items: [
      ['L1', 'Cancer screening I', '', 'Good screening follows the [[Wilson–Jungner criteria]]. !!Lead-time and length-time bias can make survival look better!!.'],
      ['L2', 'Cancer screening II', '', 'Programmes: [[mammography, cervical HPV testing, colorectal FIT/colonoscopy]]. !!Low-dose CT for high-risk smokers!!.'],
      ['L3', 'Cancer therapy I', 'mcq', '[[Surgery, radiotherapy, chemotherapy]]; neoadjuvant = before, adjuvant = after. !!Neutropenic fever is an emergency!!.'],
      ['L4', 'Cancer therapy II', '', '[[Targeted therapy and immunotherapy]] (checkpoint inhibitors). !!Immune-related side effects: colitis, pneumonitis, endocrinopathies!!.'],
      ['L5', 'Paraneoplastic syndromes I', 'mcq', '[[SIADH]] and ectopic ACTH → small cell lung cancer. !!Hypercalcaemia via PTHrP → squamous cell carcinoma!!.'],
      ['L6', 'Paraneoplastic syndromes II', '', '[[Lambert–Eaton syndrome]] (small cell lung cancer) improves with repeated effort. !!Neurological syndromes can appear before the cancer is found!!.']
    ]}
  ];

  var LECTURES = [];
  RAW_LECTURES.forEach(function (group) {
    group.items.forEach(function (row) {
      var flags = row[2] ? row[2].split(' ') : [];
      LECTURES.push({
        id: group.module + (group.subShort ? '-' + group.subShort.toLowerCase() : '') + '-' + row[0],
        module: group.module,
        sub: group.sub || null,
        subShort: group.subShort || null,
        code: row[0],
        title: row[1],
        done: false,
        mcq: flags.indexOf('mcq') >= 0,
        review: flags.indexOf('review') >= 0,
        osce: flags.indexOf('osce') >= 0,
        seedDone: flags.indexOf('done') >= 0,
        n: parseInt(row[0].slice(1), 10),
        takeaway: row[3]
      });
    });
  });
  var LECTURE_BY_ID = {};
  LECTURES.forEach(function (l) { LECTURE_BY_ID[l.id] = l; });
  var MODULE_BY_ID = {};
  CONFIG.modules.forEach(function (m) { MODULE_BY_ID[m.id] = m; });

  /* Subjects: Medicine is split into its three taught subjects. */
  var SUBJECT_INFO = {
    'surg': { code: 'SI', name: 'Surgery' }, 'child': { code: 'CH', name: 'Child Health' }, 'women': { code: 'WH', name: "Women's Health" },
    'med:Endo': { code: 'ME', name: 'Endocrinology' }, 'med:Neph': { code: 'MN', name: 'Nephrology' }, 'med:Onc': { code: 'MO', name: 'Oncology' }
  };
  var SUBJECTS = [], SUBJECT_BY_KEY = {};
  CONFIG.modules.forEach(function (m) {
    Object.keys(SUBJECT_INFO).filter(function (k) { return k.split(':')[0] === m.id; }).forEach(function (k) {
      var sj = { key: k, module: m.id, code: SUBJECT_INFO[k].code, name: SUBJECT_INFO[k].name };
      SUBJECTS.push(sj); SUBJECT_BY_KEY[k] = sj;
    });
  });
  LECTURES.forEach(function (l) { l.subject = l.module + (l.subShort ? ':' + l.subShort : ''); });
  LECTURES.sort(function (a, b) {
    return (SUBJECTS.indexOf(SUBJECT_BY_KEY[a.subject]) - SUBJECTS.indexOf(SUBJECT_BY_KEY[b.subject])) || (a.n - b.n);
  });

  /* ===================================================================
     Dates — stored as 'YYYY-MM-DD' strings, computed in UTC to avoid
     daylight-saving surprises.
     =================================================================== */
  var DAY_MS = 86400000;
  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var D = {
    isISO: function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(D.parse(s)); },
    parse: function (iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); },
    fromMs: function (ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); },
    add: function (iso, n) { return D.fromMs(D.parse(iso) + n * DAY_MS); },
    diff: function (from, to) { return Math.round((D.parse(to) - D.parse(from)) / DAY_MS); },
    range: function (from, to) { var out = []; for (var d = from; d <= to; d = D.add(d, 1)) out.push(d); return out; },
    weekday: function (iso) { return new Date(D.parse(iso)).getUTCDay(); },
    localToday: function (now) {
      now = now || new Date();
      return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    },
    // "Sat 26 Dec 2026", or "Sat 26 Dec" with {year:false}, or "Saturday 26 Dec" with {long:true}
    format: function (iso, opts) {
      opts = opts || {};
      var d = new Date(D.parse(iso));
      var wd = opts.long ? WEEKDAYS_LONG[d.getUTCDay()] : WEEKDAYS[d.getUTCDay()];
      var s = wd + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
      if (opts.year !== false) s += ' ' + d.getUTCFullYear();
      return s;
    },
    short: function (iso) { var d = new Date(D.parse(iso)); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; },
    daysLeft: function (today, target) { return D.diff(today, target); }
  };

  /* ===================================================================
     Exam sessions (rounds) from the official poster
     myRounds = { moduleId: { MCQ: index, OSCE: index } } marks the
     student's own round; SAQ rounds are for everyone.
     =================================================================== */
  function sessionList(cfg) {
    var out = [];
    cfg.modules.forEach(function (m) {
      (m.sessions || []).forEach(function (s, i) { out.push({ module: m, s: s, index: i, startMs: sessionMs(s.date, s.start), endMs: s.end ? sessionMs(s.date, s.end) : null }); });
    });
    return out.sort(function (a, b) { return a.startMs - b.startMs; });
  }
  function sessionMs(date, hhmm) {
    var p = date.split('-'), t = (hhmm || '00:00').split(':');
    return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]).getTime();
  }
  // true = it is the student's round, false = someone else's, null = not chosen
  function isMine(myRounds, moduleId, s, index) {
    if (s.type === 'SAQ') return true;
    var pick = myRounds && myRounds[moduleId] && myRounds[moduleId][s.type];
    if (typeof pick !== 'number') return null;
    return pick === index;
  }
  function nextSession(cfg, nowMs, myRounds) {
    var list = sessionList(cfg);
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      if (isMine(myRounds, x.module.id, x.s, x.index) === false) continue;
      var ends = x.endMs || (x.startMs + 3 * 3600000);
      if (ends > nowMs) return x;
    }
    return null;
  }
  function sessionsOn(cfg, date) { return sessionList(cfg).filter(function (x) { return x.s.date === date; }); }
  function sessionTotals(cfg) {
    var t = { rounds: 0, MCQ: 0, SAQ: 0, OSCE: 0, days: {} };
    sessionList(cfg).forEach(function (x) { t.rounds++; t[x.s.type]++; t.days[x.s.date] = true; });
    t.days = Object.keys(t.days).length;
    return t;
  }
  function fmtTime(hhmm) {
    if (!hhmm) return '';
    var t = hhmm.split(':');
    return (+t[0]) + ':' + t[1];
  }

  /* ===================================================================
     Focus timer engine (pure functions, times in ms)
     A state is { phase:'focus'|'break', status:'idle'|'running'|'paused',
                  durationMs, remainingMs, endsAt }
     =================================================================== */
  function clampMinutes(v, max) {
    var n = Math.round(Number(v));
    if (!isFinite(n) || n < 1) return null;
    return Math.min(n, max || 240);
  }
  var Timer = {
    phaseMs: function (phase, settings) { return (phase === 'focus' ? settings.focusMin : settings.breakMin) * 60000; },
    initial: function (settings, phase) {
      phase = phase || 'focus';
      var ms = Timer.phaseMs(phase, settings);
      return { phase: phase, status: 'idle', durationMs: ms, remainingMs: ms, endsAt: null };
    },
    remaining: function (t, now) { return t.status === 'running' ? Math.max(0, t.endsAt - now) : t.remainingMs; },
    start: function (t, now) {
      if (t.status === 'running') return t;
      return { phase: t.phase, status: 'running', durationMs: t.durationMs, remainingMs: t.remainingMs, endsAt: now + t.remainingMs };
    },
    pause: function (t, now) {
      if (t.status !== 'running') return t;
      var left = Math.max(0, t.endsAt - now);
      return { phase: t.phase, status: 'paused', durationMs: t.durationMs, remainingMs: left, endsAt: null };
    },
    reset: function (t, settings) { return Timer.initial(settings, 'focus'); },
    skip: function (t, settings, now) {
      // Focus → start the break now. Break → back to a ready focus session.
      return t.phase === 'focus' ? Timer.start(Timer.initial(settings, 'break'), now) : Timer.initial(settings, 'focus');
    },
    // New lengths apply right away only when the timer is idle.
    applySettings: function (t, settings) { return t.status === 'idle' ? Timer.initial(settings, t.phase) : t; },
    /**
     * Advance the timer to `now`. When focus ends, the break starts at the
     * moment focus ended. When the break ends, focus waits for Start.
     * Returns { state, events: [{type:'focus-end'|'break-end', at, durationMs}] }
     */
    tick: function (t, settings, now) {
      var events = [];
      var guard = 0;
      while (t.status === 'running' && now >= t.endsAt && guard++ < 4) {
        var at = t.endsAt;
        if (t.phase === 'focus') {
          events.push({ type: 'focus-end', at: at, durationMs: t.durationMs });
          t = Timer.start(Timer.initial(settings, 'break'), at);
        } else {
          events.push({ type: 'break-end', at: at, durationMs: t.durationMs });
          t = Timer.initial(settings, 'focus');
        }
      }
      return { state: t, events: events };
    },
    format: function (ms) {
      var total = Math.ceil(ms / 1000);
      var h = Math.floor(total / 3600);
      var m = Math.floor((total % 3600) / 60);
      var s = total % 60;
      return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s);
    }
  };

  /* ===================================================================
     Progress, hero stages and Smart Suggestions
     =================================================================== */
  var STAGES = [
    { n: 1, name: 'Rookie', from: 0 }, { n: 2, name: 'Rising', from: 20 }, { n: 3, name: 'Charged', from: 40 },
    { n: 4, name: 'Blazing', from: 60 }, { n: 5, name: 'Legend', from: 80 }
  ];
  function stageFor(pct) {
    var st = STAGES[0];
    STAGES.forEach(function (x) { if (pct >= x.from) st = x; });
    return st;
  }
  function progress(state) {
    var done = 0;
    LECTURES.forEach(function (l) { if (state.lectureDone[l.id]) done++; });
    var pct = LECTURES.length ? done / LECTURES.length * 100 : 0;
    var st = stageFor(pct);
    var next = STAGES[st.n] || null;
    var need = next ? Math.max(1, Math.ceil(next.from / 100 * LECTURES.length - 1e-9) - done) : 0;
    return { done: done, total: LECTURES.length, pct: pct, stage: st, next: next, toNext: need };
  }
  function subjectStats(state) {
    var out = {};
    SUBJECTS.forEach(function (sj) { out[sj.key] = { subject: sj, done: 0, total: 0, left: 0 }; });
    LECTURES.forEach(function (l) {
      var o = out[l.subject]; o.total++;
      if (state.lectureDone[l.id]) o.done++; else o.left++;
    });
    return out;
  }

  var DEFAULT_WEIGHTS = { urgency: 35, importance: 25, workload: 20, subject: 10, balance: 10 };
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /**
   * Score every unfinished lecture with five adjustable factors (each 0..1):
   *  urgency    – how close the subject's theory exam is (1 / (1 + days/14))
   *  importance – the lecture itself: MCQ-critical, OSCE, review
   *  workload   – lectures still to do in the subject, relative to the biggest backlog
   *  subject    – the 1–5 priority the student gave the subject
   *  balance    – subjects that are further behind score higher
   * The top list then picks greedily with a small penalty for repeating a
   * module, so one nearby exam cannot take every slot.
   */
  function suggest(state, today, opts) {
    opts = opts || {};
    var W = cleanWeights(opts.weights || (state.suggest && state.suggest.weights));
    var IMP = cleanImportance(opts.importance || (state.suggest && state.suggest.importance));
    var total = W.urgency + W.importance + W.workload + W.subject + W.balance;
    if (!total) { Object.keys(W).forEach(function (k) { W[k] = 1; }); total = 5; }
    var stats = subjectStats(state);
    var maxLeft = 1;
    Object.keys(stats).forEach(function (k) { if (stats[k].left > maxLeft) maxLeft = stats[k].left; });
    var items = [];
    LECTURES.forEach(function (l) {
      if (state.lectureDone[l.id]) return;
      var m = MODULE_BY_ID[l.module], st = stats[l.subject];
      var days = D.diff(today, m.exams.theory);
      var parts = {
        urgency: days < 0 ? 0 : 1 / (1 + days / 14),
        importance: clamp01(0.3 + (l.mcq ? 0.4 : 0) + (l.osce ? 0.2 : 0) + (l.review ? 0.1 : 0)),
        workload: st.left / maxLeft,
        subject: (IMP[l.subject] - 1) / 4,
        balance: st.total ? 1 - st.done / st.total : 0
      };
      var contrib = {}, score = 0;
      Object.keys(parts).forEach(function (k) { contrib[k] = parts[k] * W[k] / total; score += contrib[k]; });
      items.push({ lecture: l, subject: l.subject, parts: parts, contrib: contrib, base: score, score: score, days: days, left: st.left, subjectDone: st.done, subjectTotal: st.total });
    });
    var chosen = [], used = {}, limit = opts.limit || 5;
    var pool = items.slice();
    while (chosen.length < limit && pool.length) {
      var bestI = -1, best = -1;
      pool.forEach(function (it, i) {
        var adj = it.base * Math.pow(0.88, used[it.lecture.module] || 0);
        if (adj > best + 1e-12 || (Math.abs(adj - best) <= 1e-12 && bestI >= 0 && it.lecture.n < pool[bestI].lecture.n)) { best = adj; bestI = i; }
      });
      var pick = pool.splice(bestI, 1)[0];
      pick.score = best;
      pick.reasons = reasonsFor(pick, IMP);
      used[pick.lecture.module] = (used[pick.lecture.module] || 0) + 1;
      chosen.push(pick);
    }
    return chosen;
  }
  function reasonsFor(it, IMP) {
    var l = it.lecture, sj = SUBJECT_BY_KEY[it.subject];
    var text = {
      urgency: it.days > 0 ? 'Exam in ' + it.days + ' day' + (it.days === 1 ? '' : 's') : it.days === 0 ? 'Exam today' : 'Exam passed',
      importance: l.mcq ? 'MCQ-critical' : l.osce ? 'OSCE lecture' : l.review ? 'Review lecture' : 'Core lecture',
      workload: it.left + ' left in ' + sj.name,
      subject: 'Priority ' + IMP[it.subject] + '/5 subject',
      balance: it.subjectDone + '/' + it.subjectTotal + ' done in ' + sj.name
    };
    return Object.keys(it.contrib).sort(function (a, b) { return it.contrib[b] - it.contrib[a]; }).slice(0, 3).map(function (k) { return { key: k, text: text[k] }; });
  }

  /* ---------- screenshot import: map extracted rows onto the real lecture list ---------- */
  function normTitle(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  /** row = { subject: 'SI'|'CH'|…|null, code: 'L19'|null, title: string|null, done: boolean|null }. Never invents a match. */
  function resolveImportRow(row) {
    var sj = null;
    SUBJECTS.forEach(function (x) { if (row.subject && x.code === String(row.subject).toUpperCase().trim()) sj = x; });
    var n = row.code != null ? parseInt(String(row.code).replace(/[^0-9]/g, ''), 10) : NaN;
    var hit = null, how = null;
    if (sj && isFinite(n)) {
      LECTURES.forEach(function (l) { if (l.subject === sj.key && l.n === n) hit = l; });
      if (hit) how = 'code';
    }
    if (!hit && row.title) {
      var nt = normTitle(row.title), cand = [];
      LECTURES.forEach(function (l) { if (normTitle(l.title) === nt && (!sj || l.subject === sj.key)) cand.push(l); });
      if (cand.length === 1) { hit = cand[0]; how = 'title'; }
    }
    // A code match whose title disagrees is flagged, not silently trusted.
    var titleMismatch = !!(hit && how === 'code' && row.title && normTitle(row.title) !== normTitle(hit.title) &&
      normTitle(hit.title).indexOf(normTitle(row.title)) < 0 && normTitle(row.title).indexOf(normTitle(hit.title)) < 0);
    return { lecture: hit, how: how, titleMismatch: titleMismatch, subject: sj };
  }
  /** picks = [{ id, done }] → how many lectures changed. */
  function applyImport(state, picks) {
    var changed = 0, seen = {};
    picks.forEach(function (p) {
      if (!LECTURE_BY_ID[p.id] || seen[p.id]) return;
      seen[p.id] = true;
      var was = !!state.lectureDone[p.id];
      if (p.done && !was) { state.lectureDone[p.id] = true; changed++; }
      else if (!p.done && was) { delete state.lectureDone[p.id]; changed++; }
    });
    return changed;
  }

  /* ===================================================================
     State and storage
     =================================================================== */
  var STORE_KEY = 'studyPlanner.v1';
  var STATE_VERSION = 1;

  var SEED_V = 3;
  // Lectures that v2 ticked on first run; v3 unticks them (the seed ticks are gone).
  var OLD_SEED_DONE = ['surg-L19','surg-L20','surg-L21','surg-L22','surg-L23','surg-L24','surg-L25','surg-L26','surg-L27','surg-L28','surg-L29','surg-L32','surg-L33','surg-L34','child-L7','child-L12','child-L13','child-L21','child-L25','child-L26','child-L35','child-L36','child-L37','child-L38','child-L39','child-L40','child-L41','child-L42','med-endo-L8','med-endo-L9','med-endo-L10','med-endo-L13','women-L25'];
  function cleanWeights(raw) {
    var w = {};
    Object.keys(DEFAULT_WEIGHTS).forEach(function (k) {
      var v = raw && Number(raw[k]);
      w[k] = isFinite(v) && v >= 0 ? Math.min(100, Math.round(v)) : DEFAULT_WEIGHTS[k];
    });
    return w;
  }
  function cleanImportance(raw) {
    var o = {};
    SUBJECTS.forEach(function (sj) {
      var v = raw && Math.round(Number(raw[sj.key]));
      o[sj.key] = isFinite(v) && v >= 1 && v <= 5 ? v : 3;
    });
    return o;
  }
  function seedDone() {
    var d = {};
    LECTURES.forEach(function (l) { if (l.seedDone) d[l.id] = true; });
    return d;
  }

  function createState(today) {
    return {
      v: STATE_VERSION,
      seedV: SEED_V,
      createdAt: new Date().toISOString(),
      lectureDone: seedDone(),
      timerSettings: { focusMin: 25, breakMin: 5 },
      timer: null,
      focusLabel: '',
      stats: {},
      settings: { sound: true, notify: false },
      suggest: { weights: cleanWeights(), importance: cleanImportance() },
      myRounds: {}
    };
  }

  function normalizeState(raw, today) {
    if (!raw || typeof raw !== 'object') throw new Error('Not a study backup.');
    if (raw.v !== STATE_VERSION) throw new Error('Unsupported backup version.');
    var base = createState(today);
    var s = {
      v: STATE_VERSION,
      seedV: SEED_V,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : base.createdAt,
      lectureDone: {},
      timerSettings: base.timerSettings,
      timer: null,
      focusLabel: typeof raw.focusLabel === 'string' ? raw.focusLabel.slice(0, 80) : '',
      stats: {},
      settings: base.settings,
      suggest: { weights: cleanWeights(raw.suggest && raw.suggest.weights), importance: cleanImportance(raw.suggest && raw.suggest.importance) },
      myRounds: {}
    };
    var done = raw.lectureDone && typeof raw.lectureDone === 'object' ? raw.lectureDone : {};
    Object.keys(done).forEach(function (id) { if (LECTURE_BY_ID[id] && done[id]) s.lectureDone[id] = true; });
    if (Array.isArray(raw.lectures)) { // exported lecture list with done flags
      raw.lectures.forEach(function (l) { if (l && LECTURE_BY_ID[l.id] && l.done) s.lectureDone[l.id] = true; });
    }
    // One-time migration: lectures already completed when the lecture list was extended
    if (raw.seedV !== SEED_V && (raw.seedV === undefined || raw.seedV < 3)) OLD_SEED_DONE.forEach(function (id) { delete s.lectureDone[id]; });
    if (raw.timerSettings) {
      var f = clampMinutes(raw.timerSettings.focusMin, 240);
      var b = clampMinutes(raw.timerSettings.breakMin, 120);
      s.timerSettings = { focusMin: f || 25, breakMin: b || 5 };
    }
    var tm = raw.timer;
    if (tm && (tm.phase === 'focus' || tm.phase === 'break') && ['idle', 'running', 'paused'].indexOf(tm.status) >= 0 &&
        typeof tm.durationMs === 'number' && typeof tm.remainingMs === 'number' &&
        (tm.status !== 'running' || typeof tm.endsAt === 'number')) {
      s.timer = { phase: tm.phase, status: tm.status, durationMs: tm.durationMs, remainingMs: tm.remainingMs, endsAt: tm.status === 'running' ? tm.endsAt : null };
    }
    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(raw.stats).forEach(function (k) {
        var v = raw.stats[k];
        if (D.isISO(k) && v && typeof v.sessions === 'number') s.stats[k] = { sessions: v.sessions, minutes: Number(v.minutes) || 0 };
      });
    }
    if (raw.settings && typeof raw.settings === 'object') {
      s.settings = { sound: raw.settings.sound !== false, notify: !!raw.settings.notify };
    }
    if (raw.myRounds && typeof raw.myRounds === 'object') {
      Object.keys(raw.myRounds).forEach(function (mid) {
        var m = MODULE_BY_ID[mid], r = raw.myRounds[mid];
        if (!m || !r || typeof r !== 'object') return;
        var keep = {};
        ['MCQ', 'OSCE'].forEach(function (k) {
          var i = r[k];
          if (typeof i === 'number' && m.sessions[i] && m.sessions[i].type === k) keep[k] = i;
        });
        if (Object.keys(keep).length) s.myRounds[mid] = keep;
      });
    }
    return s;
  }

  function loadState(storage, today) {
    try {
      var text = storage.getItem(STORE_KEY);
      if (text) return normalizeState(JSON.parse(text), today);
    } catch (e) { /* corrupt data: start fresh */ }
    return createState(today);
  }
  function saveState(storage, state) {
    try { storage.setItem(STORE_KEY, JSON.stringify(state)); return true; } catch (e) { return false; }
  }

  function buildExport(state) {
    var out = JSON.parse(JSON.stringify(state));
    out.app = 'a-five-focus';
    out.exportedAt = new Date().toISOString();
    out.lectures = LECTURES.map(function (l) {
      return { id: l.id, module: l.module, code: l.code, title: l.title, done: !!state.lectureDone[l.id] };
    });
    return out;
  }
  function parseImport(text, today) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { throw new Error('This file is not valid JSON.'); }
    return normalizeState(raw, today);
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function renderMarkup(s) {
    return escapeHTML(s)
      .replace(/\[\[(.+?)\]\]/g, '<mark class="kt">$1</mark>')
      .replace(/!!(.+?)!!/g, '<mark class="imp">$1</mark>');
  }

  return {
    CONFIG: CONFIG, LECTURES: LECTURES, LECTURE_BY_ID: LECTURE_BY_ID, MODULE_BY_ID: MODULE_BY_ID,
    D: D, Timer: Timer, clampMinutes: clampMinutes,
    STORE_KEY: STORE_KEY, createState: createState, normalizeState: normalizeState, loadState: loadState, saveState: saveState,
    buildExport: buildExport, parseImport: parseImport, escapeHTML: escapeHTML,
    SUBJECTS: SUBJECTS, SUBJECT_BY_KEY: SUBJECT_BY_KEY, DEFAULT_WEIGHTS: DEFAULT_WEIGHTS, STAGES: STAGES, stageFor: stageFor, progress: progress,
    subjectStats: subjectStats, suggest: suggest, resolveImportRow: resolveImportRow, applyImport: applyImport,
    sessionList: sessionList, sessionMs: sessionMs, isMine: isMine, nextSession: nextSession, sessionsOn: sessionsOn, sessionTotals: sessionTotals, fmtTime: fmtTime, renderMarkup: renderMarkup
  };
});

/* =====================================================================
   Part 2 — User interface (browser only)
   ===================================================================== */
if (typeof document !== 'undefined') (function (C) {
  var CONFIG = C.CONFIG, D = C.D, Timer = C.Timer, esc = C.escapeHTML;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var params = new URLSearchParams(location.search);
  var TODAY_OVERRIDE = D.isISO(params.get('today') || '') ? params.get('today') : null; // ?today=2026-12-20 for testing
  function today() { return TODAY_OVERRIDE || D.localToday(); }

  var storage = (function () {
    try { localStorage.setItem('__sp_test', '1'); localStorage.removeItem('__sp_test'); return localStorage; }
    catch (e) { var mem = {}; return { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } }; }
  })();
  var state = C.loadState(storage, today());
  if (!state.timer) state.timer = Timer.initial(state.timerSettings);
  var saveTimer = null;
  function save() { C.saveState(storage, state); }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

  var VIEWS = ['missions', 'lectures', 'exams', 'timer', 'settings'];
  var currentView = null;
  var lastToday = today();

  /* ---------- helpers ---------- */
  function mod(id) { return C.MODULE_BY_ID[id] || null; }
  function moduleVars(m) { return m ? '--mc:' + m.color + ';--ms:' + m.soft + ';' : '--mc:#aab3d6;--ms:#16214a;'; }
  function badge(n) { return '<span class="num-badge" aria-hidden="true">' + (n < 10 ? '0' : '') + n + '</span>'; }
  function sticker(id, cls) { return '<svg class="sticker ' + (cls || '') + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function icon(id) { return '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function relDay(d) {
    var n = D.diff(today(), d);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    return D.format(d, { year: false });
  }
  /* ---------- count-up animation ---------- */
  function countUp(el, to, from) {
    var suffix = el.getAttribute('data-suffix') || '';
    from = typeof from === 'number' ? from : 0;
    if (reduceMotion.matches || from === to) { el.textContent = to + suffix; return; }
    var start = null;
    var dur = Math.min(1200, 500 + Math.abs(to - from) * 12);
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function runCountUps(scope) {
    $$('[data-count]', scope).forEach(function (el) { countUp(el, Number(el.getAttribute('data-count'))); });
  }
  // Story numbers count up the first time they slide into view
  function watchCounts(scope) {
    var els = $$('[data-count]', scope);
    if (!('IntersectionObserver' in window) || reduceMotion.matches) { els.forEach(function (el) { countUp(el, Number(el.getAttribute('data-count'))); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        countUp(en.target, Number(en.target.getAttribute('data-count')));
      });
    }, { threshold: .6 });
    els.forEach(function (el) { io.observe(el); });
  }
  function setCount(el, to) {
    if (!el) return;
    var from = parseInt(el.textContent, 10);
    el.setAttribute('data-count', to);
    countUp(el, to, isNaN(from) ? 0 : from);
  }

  /* ---------- toasts ---------- */
  function toast(msg, opts) {
    opts = opts || {};
    var box = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast' + (opts.type ? ' toast-' + opts.type : '');
    el.innerHTML = '<span>' + esc(msg) + '</span>';
    if (opts.action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-btn';
      b.textContent = opts.action;
      b.addEventListener('click', function () { opts.onAction(); close(); });
      el.appendChild(b);
    }
    box.appendChild(el);
    var timer = setTimeout(close, opts.duration || 4200);
    function close() { clearTimeout(timer); el.classList.add('toast-out'); setTimeout(function () { el.remove(); }, 260); }
  }

  function emblem(m, cls) {
    return '<svg class="emblem ' + (cls || '') + '" viewBox="0 0 64 72" aria-hidden="true">' +
      '<path d="M32 3 L60 14 V37 C60 53 48 64 32 69 C16 64 4 53 4 37 V14 Z" fill="' + m.color + '" stroke="#151112" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M32 11 L52.5 19 V37 C52.5 48.5 44 57 32 61.5 C20 57 11.5 48.5 11.5 37 V19 Z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>' +
      '<path d="M4 14 L60 14" stroke="rgba(0,0,0,.18)" stroke-width="0"/>' +
      '<text x="32" y="48" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="31" fill="#fff" stroke="#151112" stroke-width="1.4" paint-order="stroke">' + esc(m.short.charAt(0)) + '</text></svg>';
  }
  function typeChip(type) { return '<span class="xtype x-' + type.toLowerCase() + '">' + type + '</span>'; }
  function timeRange(s) { return C.fmtTime(s.start) + (s.end ? '–' + C.fmtTime(s.end) : ''); }
  function nowMs() {
    var n = new Date();
    if (!TODAY_OVERRIDE) return n.getTime();
    var p = TODAY_OVERRIDE.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], n.getHours(), n.getMinutes(), n.getSeconds()).getTime();
  }
  // Short summary of one module's rounds on a date, e.g. "9:15–12:05 · SAQ + 3 MCQ rounds"
  /* ===================================================================
     STORY ART: one animated illustration per exam panel.
     Every actor reads --a (0 → 1, how far its panel has slid in), so the
     drawing happens as you scroll; idle loops keep it alive afterwards.
     =================================================================== */
  var INK = '#151112', CREAM = '#f2ead9';
  function rays(cx, cy, col, n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var a0 = i * 360 / n, a1 = a0 + 360 / n * .45, r = 700;
      var p = function (a) { var t = a * Math.PI / 180; return (cx + Math.cos(t) * r).toFixed(1) + ' ' + (cy + Math.sin(t) * r).toFixed(1); };
      out += 'M' + cx + ' ' + cy + ' L' + p(a0) + ' L' + p(a1) + ' Z ';
    }
    return '<g class="a-spin"><path d="' + out + '" fill="' + col + '"/></g>';
  }
  var ART = {
    surg: function () {
      var stitches = '';
      [[126, 160], [160, 152], [194, 148], [228, 148], [262, 152], [294, 160]].forEach(function (p, i) {
        stitches += '<g class="a-stitch" style="--i:' + i + '"><path class="ink" stroke-width="4" d="M' + (p[0] - 7) + ' ' + (p[1] - 12) + ' L' + (p[0] + 7) + ' ' + (p[1] + 12) + ' M' + (p[0] + 7) + ' ' + (p[1] - 12) + ' L' + (p[0] - 7) + ' ' + (p[1] + 12) + '"/></g>';
      });
      return '<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        rays(330, 40, '#c93a22', 22) +
        '<g transform="rotate(-7 210 160)">' +
          '<rect x="54" y="92" width="300" height="146" rx="22" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="6"/>' +
          '<path d="M74 110 C120 100 160 98 200 100" class="ink" stroke-width="3" opacity=".35"/>' +
          '<path d="M100 166 C160 146 250 146 316 166" class="ink" stroke-width="3" stroke-dasharray="7 9" opacity=".45"/>' +
          '<path class="draw" pathLength="1" style="--d0:.12;--sp:1.5" d="M100 166 C160 146 250 146 316 166" fill="none" stroke="#b5321d" stroke-width="8" stroke-linecap="round"/>' +
          stitches +
        '</g>' +
        '<g class="a-scalpel"><g transform="translate(312 142) rotate(-28)">' +
          '<path d="M0 0 C10 -16 34 -24 58 -20 L58 -6 Z" fill="#d9d2c4" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<rect x="56" y="-16" width="120" height="14" rx="5" fill="' + INK + '"/>' +
          '<path d="M70 -12 H166" stroke="#e1452c" stroke-width="3"/>' +
        '</g></g>' +
        '</svg><span class="art-sfx">Slice!</span>';
    },
    child: function () {
      var block = function (x, y, s, col, letter, i) {
        return '<g class="a-block" style="--i:' + i + '">' +
          '<path d="M' + x + ' ' + y + ' l' + s * .3 + ' -' + s * .24 + ' h' + s + ' l-' + s * .3 + ' ' + s * .24 + ' Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<path d="M' + (x + s) + ' ' + y + ' l' + s * .3 + ' -' + s * .24 + ' v' + s + ' l-' + s * .3 + ' ' + s * .24 + ' Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + col + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<text x="' + (x + s / 2) + '" y="' + (y + s * .78) + '" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="' + s * .72 + '" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3" paint-order="stroke">' + letter + '</text></g>';
      };
      return '<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<circle cx="300" cy="96" r="70" fill="#7fd9c4"/>' +
        '<path d="M0 262 H400" stroke="' + INK + '" stroke-width="6"/>' +
        '<g class="a-balloon"><path d="M318 186 C312 210 326 230 318 262" class="ink" stroke-width="3"/>' +
          '<ellipse cx="318" cy="140" rx="38" ry="46" fill="#e1452c" stroke="' + INK + '" stroke-width="5"/>' +
          '<path d="M302 116 C306 106 314 102 322 102" stroke="' + CREAM + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
          '<path d="M312 186 h12 l-6 -8 Z" fill="' + INK + '"/></g>' +
        block(70, 186, 74, '#e9a823', 'A', 0) + block(150, 186, 74, '#d6336c', 'B', 1) + block(110, 104, 74, '#1d4e9e', 'C', 2) +
        '<path class="a-twinkle" style="--dl:.4s" d="M44 70 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>' +
        '</svg><span class="art-sfx">Boing!</span>';
    },
    med: function () {
      var grid = '';
      for (var x = 0; x <= 400; x += 25) grid += 'M' + x + ' 0 V300 ';
      for (var y = 0; y <= 300; y += 25) grid += 'M0 ' + y + ' H400 ';
      return '<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<path d="' + grid + '" stroke="#b57d0c" stroke-width="1.5" opacity=".45"/>' +
        '<g class="a-orbit">' +
          '<g transform="translate(66 66) rotate(-30)"><rect x="-22" y="-10" width="44" height="20" rx="10" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="4"/><path d="M0 -10 V10" stroke="' + INK + '" stroke-width="4"/><rect x="0" y="-10" width="22" height="20" rx="0" fill="#e1452c" opacity=".9"/></g>' +
          '<g transform="translate(234 234) rotate(20)"><rect x="-22" y="-10" width="44" height="20" rx="10" fill="#1d4e9e" stroke="' + INK + '" stroke-width="4"/><path d="M0 -10 V10" stroke="' + INK + '" stroke-width="4"/></g>' +
        '</g>' +
        '<g class="a-heart">' +
          '<path d="M134 70 C132 54 140 44 152 42 M164 70 C166 50 180 40 196 40" stroke="' + INK + '" stroke-width="16" fill="none" stroke-linecap="round"/>' +
          '<path d="M134 70 C132 54 140 44 152 42 M164 70 C166 50 180 40 196 40" stroke="#e1452c" stroke-width="8" fill="none" stroke-linecap="round"/>' +
          '<path d="M150 236 C78 194 62 132 92 100 C114 78 140 84 150 106 C160 84 188 78 210 100 C240 132 222 194 150 236 Z" fill="#e1452c" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>' +
          '<path d="M150 236 C196 206 222 168 214 126 C200 170 178 200 150 236 Z" fill="#b5321d"/>' +
          '<path d="M104 118 C112 104 126 100 136 104" stroke="' + CREAM + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
          '<path d="M150 108 C146 140 156 170 150 200" class="ink" stroke-width="4"/>' +
        '</g>' +
        '<path class="draw" pathLength="1" style="--d0:.08;--sp:1.4" d="M0 250 H120 L134 250 L146 222 L160 284 L176 196 L192 262 L204 250 H270 L282 240 L294 250 H400" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>' +
        '</svg><span class="art-sfx">Thump!</span>';
    },
    women: function () {
      var petals = '';
      for (var i = 0; i < 8; i++) {
        petals += '<g transform="rotate(' + i * 45 + ')"><ellipse class="a-petal" style="--i:' + i + '" cx="0" cy="-46" rx="22" ry="44" fill="' + (i % 2 ? '#f37aa0' : CREAM) + '" stroke="' + INK + '" stroke-width="5"/></g>';
      }
      return '<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<g class="a-float"><path d="M330 34 A58 58 0 1 0 352 140 A46 46 0 1 1 330 34 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="5"/></g>' +
        '<path class="draw" pathLength="1" style="--d0:.05;--sp:2" d="M160 300 C156 260 170 230 162 196" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/>' +
        '<path class="draw" pathLength="1" style="--d0:.05;--sp:2" d="M160 300 C156 260 170 230 162 196" fill="none" stroke="#1d4e9e" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="draw" pathLength="1" style="--d0:.2;--sp:2" d="M160 262 C126 252 104 236 96 214 C124 214 148 230 160 262 Z" fill="#1d4e9e" stroke="' + INK + '" stroke-width="5"/>' +
        '<g transform="translate(162 138)">' + petals + '<circle r="24" fill="#f5d54a" stroke="' + INK + '" stroke-width="5"/><circle r="9" fill="#e9a823"/></g>' +
        '<path class="a-twinkle" style="--dl:0s" d="M290 190 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 Z" fill="#f5d54a" stroke="' + INK + '" stroke-width="3"/>' +
        '<path class="a-twinkle" style="--dl:.8s" d="M60 60 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>' +
        '<path class="a-twinkle" style="--dl:1.5s" d="M250 64 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>' +
        '</svg><span class="art-sfx">Bloom!</span>';
    }
  };

  /* ===================================================================
     STORY ENGINE: native scroll drives three pinned scenes.
     Each scene's progress (0 → 1) is smoothed and turned into CSS
     variables; the SVG actors read them.
     =================================================================== */
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { var c = 1.9; return t <= 0 ? 0 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  var SVGNS = 'http://www.w3.org/2000/svg';

  function buildRays() {
    var g = $('#rays'); if (!g || g.childNodes.length) return;
    var rnd = seeded(11), a = 0, d = '', d2 = '';
    while (a < 360) {
      var w = 2.2 + rnd() * 7.5, gap = 1.2 + rnd() * 5.5, r0 = 70 + rnd() * 200, r1 = 1450;
      var pt = function (deg, r) { var t = deg * Math.PI / 180; return (Math.cos(t) * r).toFixed(0) + ' ' + (Math.sin(t) * r).toFixed(0); };
      var path = 'M' + pt(a + w * .46, r0) + ' L' + pt(a, r1) + ' L' + pt(a + w, r1) + ' L' + pt(a + w * .54, r0) + 'Z';
      if (rnd() < .56) d += path; else d2 += path;
      a += w + gap;
    }
    g.innerHTML = '<path d="' + d + '" fill="#e1452c"/><path d="' + d2 + '" fill="#2a1f8f"/>';
  }
  function buildSplat() {
    var g = $('#splat'); if (!g || g.childNodes.length) return;
    var rnd = seeded(29), html = '';
    for (var i = 0; i < 52; i++) {
      var ang = (rnd() < .72 ? 130 + rnd() * 120 : rnd() * 360) * Math.PI / 180;
      var dist = 170 + Math.pow(rnd(), .8) * 400;
      var x = Math.cos(ang) * dist, y = Math.sin(ang) * dist * .85;
      var r = rnd() < .18 ? 18 + rnd() * 26 : 3 + rnd() * 11;
      var col = rnd() < .66 ? '#3a2aa8' : '#ff3d9a';
      if (r > 16) {
        var d = '', n = 9 + Math.floor(rnd() * 5);
        for (var k = 0; k <= n; k++) {
          var t = k / n * Math.PI * 2, rr = r * (k % 2 ? .62 + rnd() * .25 : 1 + rnd() * .5);
          d += (k ? 'L' : 'M') + (x + Math.cos(t) * rr).toFixed(1) + ' ' + (y + Math.sin(t) * rr).toFixed(1);
        }
        html += '<path class="blob" style="--i:' + i + '" d="' + d + 'Z" fill="' + col + '"/>';
      } else {
        html += '<circle class="blob" style="--i:' + i + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + col + '"/>';
      }
    }
    g.innerHTML = html;
  }
  function buildCity() {
    var far = $('#skyFar'), mid = $('#skyMid'); if (!far || far.childNodes.length) return;
    var rnd = seeded(5);
    var row = function (g, y0, hMin, hMax, wMin, wMax, fill, skipFrom, skipTo, gapP) {
      var x = -40, html = '';
      while (x < 1640) {
        var w = wMin + rnd() * (wMax - wMin), h = hMin + rnd() * (hMax - hMin), top = y0 - h;
        if (!(x + w > skipFrom && x < skipTo)) {
          html += '<rect x="' + x.toFixed(0) + '" y="' + top.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (1000 - top).toFixed(0) + '" fill="' + fill + '"/>';
          if (rnd() < .35) html += '<rect x="' + (x + w * .4).toFixed(0) + '" y="' + (top - 26).toFixed(0) + '" width="4" height="26" fill="' + fill + '"/>';
          for (var wy = top + 18; wy < y0 + 120; wy += 26) {
            for (var wx = x + 10; wx < x + w - 16; wx += 20) {
              if (rnd() < gapP) html += '<rect class="win" data-r="' + rnd().toFixed(3) + '" x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="9" height="13"/>';
            }
          }
        }
        x += w + 4 + rnd() * 18;
      }
      g.innerHTML = html;
    };
    row(far, 820, 140, 420, 60, 130, '#123f3d', -1, -1, .32);
    row(mid, 900, 90, 280, 70, 150, '#1c1422', 560, 1040, .24);
  }
  function splitChars() {
    $$('.s1-word').forEach(function (el) {
      if (el.querySelector('.ch')) return;
      el.innerHTML = el.textContent.split('').map(function (c, i) { return '<span class="ch" style="--i:' + i + '">' + esc(c) + '</span>'; }).join('');
    });
  }

  var story = null;
  function initStory() {
    var root = $('#story'); if (!root) return;
    buildRays(); buildSplat(); buildCity(); splitChars();
    var s1 = $('.s1', root), s2 = $('.s2', root), s3 = $('.s3', root);
    var wins = $$('.win', root);
    if (reduceMotion.matches) {
      root.classList.remove('live');
      s1.setAttribute('data-mood', 'grit');
      s3.setAttribute('data-lamp', 'on');
      wins.forEach(function (w) { if (Number(w.getAttribute('data-r')) < .6) w.classList.add('on'); });
      $$('.caps .cap', root).forEach(function (c) { c.classList.add('on'); });
      return;
    }
    root.classList.add('live');
    var track = $('#track'), hero = $('#streakS1', s1), face1 = $('#s1Face', s1), runner = $('#s2Streak', s2), mission = $('.mission', s3), cam3 = $('.s3-cam', s3), win = $('#s3Window');
    var st = { vw: 0, vh: 0, dist: 0, panels: [], win: null };
    var scenes = [
      { el: s1, stage: $('.stage', s1), cur: 0, raw: 0, last: -1, vars: {} },
      { el: s2, stage: $('.stage', s2), cur: 0, raw: 0, last: -1, vars: {} },
      { el: s3, stage: $('.stage', s3), cur: 0, raw: 0, last: -1, vars: {} }
    ];
    function setVar(sc, el, k, v) {
      var key = k + (el === sc.stage ? '' : '@' + (el.__vid || (el.__vid = Math.random())));
      var str = typeof v === 'number' ? v.toFixed(4) : v;
      if (sc.vars[key] === str) return;
      sc.vars[key] = str; el.style.setProperty(k, str);
    }
    function layout() {
      st.vw = document.documentElement.clientWidth; st.vh = window.innerHeight;
      track.style.transform = 'none';
      st.dist = Math.max(0, track.scrollWidth - st.vw);
      s2.style.height = (st.dist + st.vh * 1.2) + 'px';
      st.panels = $$('.panel', track).map(function (p) { return { el: p, left: p.offsetLeft, w: p.offsetWidth, v: {} }; });
      // window position inside scene 3's stage, with the camera at rest
      var prev = cam3.style.transform; cam3.style.transform = 'none';
      var sr = scenes[2].stage.getBoundingClientRect(), wr = win.getBoundingClientRect();
      cam3.style.transform = prev;
      st.win = { l: wr.left - sr.left, t: wr.top - sr.top, r: wr.right - sr.left, b: wr.bottom - sr.top };
      setVar(scenes[2], scenes[2].stage, '--ox', ((st.win.l + st.win.r) / 2).toFixed(1) + 'px');
      setVar(scenes[2], scenes[2].stage, '--oy', ((st.win.t + st.win.b) / 2).toFixed(1) + 'px');
      scenes.forEach(function (sc) { sc.last = -1; });
    }

    var shaken = false, mood = 'calm', lamp = null, poseNow = 'heroic', faceNow = 'confident', runTimer = null;
    function drawS1(sc, p) {
      var S = sc.stage, push = easeIO(seg(p, .03, .34)), wind = seg(p, .3, .4), punch = seg(p, .4, .5), exit = seg(p, .5, .6);
      var out = easeIO(seg(p, .86, 1));
      setVar(sc, S, '--zoom', 1 + .1 * push + .08 * easeOut(punch) - .05 * exit);
      setVar(sc, S, '--rot', p * 46);
      setVar(sc, S, '--rs', 1 + .18 * easeOut(punch) - .1 * exit);
      setVar(sc, S, '--drift', push + .5 * exit);
      setVar(sc, S, '--fur', Math.min(1, push * 1.4));
      setVar(sc, S, '--tilt', -3.5 * push + 7 * wind - 4 * punch);
      setVar(sc, S, '--duck', wind - punch);
      setVar(sc, S, '--lean', wind * .6 - punch * 1.2 + exit * .6);
      setVar(sc, S, '--hit', easeOut(seg(p, .48, .62)));
      setVar(sc, S, '--flash', Math.max(0, 1 - Math.abs(p - .5) / .025) * .32);
      setVar(sc, S, '--cue', 1 - seg(p, 0, .04));
      setVar(sc, S, '--out', out);
      // pose-to-pose: STREAK stands, coils (dash), then throws the punch through the camera (leap)
      var pose = p < .3 ? 'heroic' : p < .4 ? 'dash' : 'leap';
      if (pose !== poseNow) { poseNow = pose; hero.setAttribute('data-pose', pose); }
      var ss, sy, sx, so;
      if (p < .3) { ss = 1 + .05 * push; sy = 0; sx = 0; so = 1; }
      else if (p < .4) { ss = 1.05 - .06 * wind; sy = 2 * wind; sx = -2 * wind; so = 1; }
      else { var e = easeIO(punch); ss = .99 + 1.9 * e + 3 * exit; sy = 2 - 9 * e - 4 * exit; sx = -2 + 2 * e; so = 1 - exit; }
      setVar(sc, S, '--ss', ss); setVar(sc, S, '--sy', sy); setVar(sc, S, '--sx', sx); setVar(sc, S, '--so', so);
      setVar(sc, S, '--fa', easeOut(seg(p, .6, .66)) * (1 - seg(p, .84, .9)));
      var fc = p < .7 ? 'confident' : p < .78 ? 'excited' : 'focused';
      if (fc !== faceNow) { faceNow = fc; face1.setAttribute('data-face', fc); }
      setVar(sc, S, '--hit', easeOut(seg(p, .48, .62)));
      setVar(sc, S, '--pop', backOut(seg(p, .47, .55)) * (1 - seg(p, .76, .84)));
      setVar(sc, S, '--bal', backOut(seg(p, .14, .21)) * (1 - seg(p, .34, .39)));
      var m = p < .12 ? 'calm' : p < .38 ? 'grit' : p < .7 ? 'shout' : 'grit';
      if (m !== mood) { mood = m; s1.setAttribute('data-mood', m); }
      if (p >= .49 && !shaken) { shaken = true; s1.classList.remove('shake'); void s1.offsetWidth; s1.classList.add('shake'); setTimeout(function () { s1.classList.remove('shake'); }, 480); }
      if (p < .44) shaken = false;
      var caps = $$('.caps .cap', S);
      [[0, .86], [.55, .86], [.63, .86], [.71, .86]].forEach(function (r, i) { if (caps[i]) caps[i].classList.toggle('on', p >= r[0] && p < r[1]); });
    }
    function drawS2(sc, p) {
      var tx = p * st.dist;
      track.style.transform = 'translate3d(' + (-tx).toFixed(1) + 'px,0,0)';
      setVar(sc, sc.stage, '--p', p);
      // STREAK runs while you scroll, then points at what is next
      var want = p > .9 ? 'encourage' : 'run';
      if (runner.getAttribute('data-pose') !== want) { runner.setAttribute('data-pose', want); runner.src = 'assets/pose-' + want + '.webp'; }
      clearTimeout(runTimer);
      runTimer = setTimeout(function () { if (p <= .9) { runner.setAttribute('data-pose', 'heroic'); runner.src = 'assets/pose-heroic.webp'; } }, 260);
      var vw = st.vw;
      st.panels.forEach(function (pn) {
        var x = pn.left - tx, cx = x + pn.w / 2;
        var f = clamp01(1 - Math.abs(cx - vw / 2) / (vw * .8));
        var a = easeOut(clamp01((vw - x) / (vw * .62)));
        var lp = clamp01((vw - x) / (vw + pn.w));
        setVar(sc, pn.el, '--f', +f.toFixed(3)); setVar(sc, pn.el, '--a', +a.toFixed(3)); setVar(sc, pn.el, '--lp', +lp.toFixed(3));
      });
    }
    function drawS3(sc, p) {
      var S = sc.stage;
      setVar(sc, S, '--p', p);
      setVar(sc, S, '--rise', easeOut(seg(p, 0, .3)));
      var lights = seg(p, .02, .42);
      wins.forEach(function (w) { var on = Number(w.getAttribute('data-r')) < lights * .62; if (on !== w.classList.contains('on')) w.classList.toggle('on', on); });
      var l = p > .3 ? 'on' : 'off';
      if (l !== lamp) { lamp = l; s3.setAttribute('data-lamp', l); }
      $$('.sfx-click', S).forEach(function (el) { el.style.setProperty('--pop', (backOut(seg(p, .3, .36)) * (1 - seg(p, .43, .49))).toFixed(3)); });
      var z = 1 + 2.3 * easeIO(seg(p, .38, .78));
      setVar(sc, S, '--z', z);
      var open = easeIO(seg(p, .64, .84));
      var w = st.win, ox = (w.l + w.r) / 2, oy = (w.t + w.b) / 2;
      var L = ox + (w.l - ox) * z, T = oy + (w.t - oy) * z, R = ox + (w.r - ox) * z, B = oy + (w.b - oy) * z;
      var inset = [T * (1 - open), (st.vw - R) * (1 - open), (st.vh - B) * (1 - open), L * (1 - open)].map(function (v) { return Math.max(0, v).toFixed(1) + 'px'; });
      setVar(sc, S, '--clip', 'inset(' + inset.join(' ') + ')');
      setVar(sc, S, '--vis', p > .6 ? 'visible' : 'hidden');
      setVar(sc, S, '--mi', easeOut(seg(p, .76, .9)));
      var caps = $$('.caps .cap', S);
      [[.03, .5], [.14, .5]].forEach(function (r, i) { if (caps[i]) caps[i].classList.toggle('on', p >= r[0] && p < r[1]); });
    }
    var draws = [drawS1, drawS2, drawS3];

    var running = false, lastTs = 0, calm = 0;
    function frame(ts) {
      var dt = lastTs ? Math.min(.06, (ts - lastTs) / 1000) : .016; lastTs = ts;
      var k = 1 - Math.exp(-dt * 9), busy = false;
      scenes.forEach(function (sc, i) {
        var r = sc.el.getBoundingClientRect(), span = r.height - st.vh;
        sc.raw = span > 0 ? clamp01(-r.top / span) : (r.top < 0 ? 1 : 0);
        var d = sc.raw - sc.cur;
        sc.cur = Math.abs(d) < .0004 ? sc.raw : sc.cur + d * k;
        if (sc.cur !== sc.raw) busy = true;
        var vis = r.bottom > -20 && r.top < st.vh + 20;
        if (vis && Math.abs(sc.cur - sc.last) > .00005) { sc.last = sc.cur; draws[i](sc, sc.cur); }
      });
      calm = busy ? 0 : calm + 1;
      if (calm > 20) { running = false; lastTs = 0; return; }
      requestAnimationFrame(frame);
    }
    function kick() { calm = 0; if (!running) { running = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true });
    var rz = null;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { layout(); kick(); }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); kick(); });
    // eyes follow the pointer
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', function (e) {
        if (scenes[0].el.getBoundingClientRect().bottom < 0) return;
        hero.style.setProperty('--ex', ((e.clientX / st.vw) * 2 - 1).toFixed(2));
        hero.style.setProperty('--ey', ((e.clientY / st.vh) * 2 - 1).toFixed(2));
      }, { passive: true });
    }
    layout();
    // first paint: start every scene at its true position
    scenes.forEach(function (sc, i) {
      var r = sc.el.getBoundingClientRect(), span = r.height - st.vh;
      sc.cur = sc.raw = span > 0 ? clamp01(-r.top / span) : (r.top < 0 ? 1 : 0);
      draws[i](sc, sc.cur); sc.last = sc.cur;
    });
    kick();
    story = { layout: layout, kick: kick, scenes: scenes };
  }

  /* ===================================================================
     COVER: next-round countdown, exam issue cards, stats
     =================================================================== */
  var nextKey = null;
  function renderCover(animate) {
    var t = today();
    $('#issueRow').innerHTML = CONFIG.modules.map(function (m, i) {
      var left = D.daysLeft(t, m.exams.theory);
      var theory = m.sessions.filter(function (s) { return s.date === m.exams.theory; });
      var first = theory.reduce(function (a, s) { return !a || s.start < a ? s.start : a; }, null);
      var num = left > 0 ? '<b class="issue-num" data-count="' + left + '">' + (animate ? 0 : left) + '</b><span class="issue-unit">day' + (left === 1 ? '' : 's') + '<br>to go</span>'
        : left === 0 ? '<b class="issue-num issue-word">Today</b><span class="issue-unit">Good<br>luck</span>'
        : '<b class="issue-num issue-word">Done</b><span class="issue-unit">Exam<br>passed</span>';
      return '<article class="panel issue' + (left < 0 ? ' is-past' : '') + '" style="' + moduleVars(m) + '">' +
        '<div class="issue-art">' + (ART[m.id] ? ART[m.id]() : '') + '</div>' +
        '<div class="issue-body"><div class="issue-head"><span class="issue-no">#0' + (i + 1) + '</span><span class="issue-kicker">Final exam</span>' + emblem(m, 'emblem-sm') + '</div>' +
        '<h3 class="issue-title">' + esc(m.short) + '</h3>' +
        '<p class="issue-codes">' + esc(m.codes) + '</p>' +
        '<div class="issue-count">' + num + '</div>' +
        '<dl class="issue-dates"><div><dt>Theory</dt><dd>' + D.format(m.exams.theory, { year: false }) + (first ? ' · ' + C.fmtTime(first) : '') + '</dd></div>' +
        '<div><dt>OSCE</dt><dd>' + m.exams.osce.map(function (o) { return D.format(o, { year: false }); }).join(' & ') + ' · 9:30</dd></div></dl></div>' +
        '</article>';
    }).join('');
    var tot = C.sessionTotals(CONFIG);
    $('#statStrip').innerHTML = [['rounds', tot.rounds, 'Rounds'], ['mcq', tot.MCQ, 'MCQ'], ['saq', tot.SAQ, 'SAQ'], ['osce', tot.OSCE, 'OSCE'], ['days', tot.days, 'Exam days']]
      .map(function (x) { return '<div class="stat stat-' + x[0] + '"><dd data-count="' + x[1] + '">' + (animate ? 0 : x[1]) + '</dd><dt>' + x[2] + '</dt></div>'; }).join('');
    nextKey = null;
    tickCover();
    if (animate) watchCounts($('#story'));
    if (story) story.layout();
  }

  function tickCover() {
    var now = nowMs();
    var nx = C.nextSession(CONFIG, now, state.myRounds);
    var key = nx ? nx.module.id + ':' + nx.index : 'none';
    var panel = $('#nextPanel');
    if (key !== nextKey) {
      nextKey = key;
      if (!nx) {
        panel.innerHTML = '<p class="np-label">All rounds complete</p><p class="np-done serif-accent">Semester Seven is done. Well played!</p>';
        return;
      }
      var m = nx.module, s = nx.s;
      var picked = state.myRounds[m.id] || {};
      var unsure = (s.type === 'MCQ' && typeof picked.MCQ !== 'number') || (s.type === 'OSCE' && typeof picked.OSCE !== 'number');
      panel.innerHTML = '<p class="np-label" data-np-label>Next exam round</p>' +
        '<div class="np-head">' + emblem(m, 'emblem-md') + '<div><p class="np-module">' + esc(m.short) + ' ' + typeChip(s.type) + '</p>' +
        '<p class="np-when">' + D.format(s.date, { long: true, year: false }) + ' · ' + timeRange(s) + '</p></div></div>' +
        '<div class="np-clock" role="timer">' + ['d', 'h', 'm', 's'].map(function (u) {
          return '<div class="np-cell"><b data-cd="' + u + '">00</b><span>' + { d: 'days', h: 'hours', m: 'min', s: 'sec' }[u] + '</span></div>';
        }).join('') + '</div>' +
        '<p class="np-meta">' + icon('i-users') + ' ' + esc(s.group) + (s.place ? ' &nbsp;' + icon('i-pin') + ' ' + esc(s.place) : '') + '</p>' +
        (unsure ? '<p class="np-hint">Showing the first ' + s.type + ' round. <a href="#exams" data-goto="exams">Pick your own round</a> to make this exact.</p>' : '');
    }
    if (!nx) return;
    var live = now >= nx.startMs;
    var ms = Math.max(0, (live ? (nx.endMs || nx.startMs) : nx.startMs) - now);
    var sec = Math.floor(ms / 1000);
    var vals = { d: Math.floor(sec / 86400), h: Math.floor(sec % 86400 / 3600), m: Math.floor(sec % 3600 / 60), s: sec % 60 };
    Object.keys(vals).forEach(function (u) {
      var el = $('[data-cd="' + u + '"]', panel);
      if (!el) return;
      var txt = (vals[u] < 10 ? '0' : '') + vals[u];
      if (el.textContent !== txt) {
        el.textContent = txt;
        if (!reduceMotion.matches) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      }
    });
    var label = $('[data-np-label]', panel);
    if (label) label.textContent = live ? 'Happening now · ends in' : 'Next exam round';
    panel.classList.toggle('is-live', live);
  }

  /* ===================================================================
     EXAMS view: every round from the official poster
     =================================================================== */
  function roundRow(m, s, index, opts) {
    opts = opts || {};
    var mine = C.isMine(state.myRounds, m.id, s, index);
    var past = C.sessionMs(s.date, s.end || s.start) < nowMs();
    var pickable = s.type === 'MCQ' || s.type === 'OSCE';
    return '<li class="round x-' + s.type.toLowerCase() + (mine === true && pickable ? ' is-mine' : '') + (mine === false ? ' is-other' : '') + (past ? ' is-past' : '') + '" style="' + moduleVars(m) + '">' +
      '<span class="r-dot" aria-hidden="true"></span>' +
      '<div class="r-main"><p class="r-date">' + (opts.compact ? '<span class="mtag" style="' + moduleVars(m) + '">' + esc(m.short) + '</span> ' : D.format(s.date, { year: false }) + ' · ') +
      '<span class="r-time">' + timeRange(s) + '</span></p>' +
      '<p class="r-meta">' + icon('i-users') + ' ' + esc(s.group) + (s.place ? ' · ' + esc(s.place) : ' · Place not listed') + '</p></div>' +
      typeChip(s.type) +
      (pickable ? '<button type="button" class="mine-btn" data-action="mine" data-mod="' + m.id + '" data-idx="' + index + '" aria-pressed="' + (mine === true) + '">' + (mine === true ? 'My round ✓' : 'Mine?') + '</button>'
        : '<span class="mine-all">Everyone</span>') +
      '</li>';
  }

  function renderExams(animate) {
    var el = $('#view-exams');
    var t = today();
    var tot = C.sessionTotals(CONFIG);
    el.innerHTML = '<div class="exams-wrap' + (animate ? ' stagger' : '') + '">' +
      '<section class="card exams-intro" style="--i:0"><p class="caption-box">Official schedule</p>' +
      '<h2 class="h2"><span class="hl">Every exam round</span></h2>' +
      '<p class="lead">' + tot.rounds + ' rounds over ' + tot.days + ' exam days: ' + tot.MCQ + ' MCQ, ' + tot.SAQ + ' SAQ and ' + tot.OSCE + ' OSCE. Tap <strong>Mine?</strong> on your MCQ round and your OSCE day; the countdown on the cover then follows your own rounds.</p>' +
      '<p class="legend">' + typeChip('MCQ') + ' Computer labs · ' + typeChip('SAQ') + ' Halls &amp; labs, everyone · ' + typeChip('OSCE') + ' 9:30</p></section>' +
      CONFIG.modules.map(function (m, i) {
        var left = D.daysLeft(t, m.exams.theory);
        return '<section class="card exam-module" style="' + moduleVars(m) + '--i:' + (i + 1) + '">' + badge(i + 1) +
          '<header class="em-head">' + emblem(m, 'emblem-md') + '<div><h3 class="em-title">' + esc(m.name) + '</h3>' +
          '<p class="em-codes">' + esc(m.codes) + '</p><p class="em-sub">' + esc(m.subtitle) + '</p></div>' +
          '<div class="em-left">' + (left > 0 ? '<b data-count="' + left + '">0</b><span>days</span>' : '<b class="em-word">' + (left === 0 ? 'Today' : 'Done') + '</b>') + '</div></header>' +
          '<ol class="rounds">' + m.sessions.map(function (s, idx) { return roundRow(m, s, idx); }).join('') + '</ol></section>';
      }).join('') +
      '<p class="source-note">Group = Semester 7 code · OLD groups excluded · OSCE place not listed in source</p>' +
      '</div>';
    runCountUps(el);
  }

  /* ===================================================================
     TIMER view
     =================================================================== */
  var RING_C = 2 * Math.PI * 48;
  var lastShownSecond = null;
  var audioCtx = null;

  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) { try { audioCtx = new AC(); } catch (e) { return null; } }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function chime(type) {
    if (!state.settings.sound) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    var notes = type === 'focus-end' ? [784, 988, 1319] : [1047, 784];
    notes.forEach(function (f, i) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      var t0 = ctx.currentTime + i * 0.17;
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.45);
    });
  }
  function notify(title, body) {
    if (!state.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification(title, { body: body, tag: 'study-timer' }); } catch (e) { /* some mobile browsers need a service worker */ }
  }

  function handleTimerEvents(events, silent) {
    events.forEach(function (ev) {
      var d = D.localToday(new Date(ev.at));
      if (ev.type === 'focus-end') {
        var s = state.stats[d] || { sessions: 0, minutes: 0 };
        s.sessions += 1;
        s.minutes += Math.round(ev.durationMs / 60000);
        state.stats[d] = s;
      }
      if (silent) return;
      if (ev.type === 'focus-end') {
        chime('focus-end');
        notify('Focus session complete!', 'Take a ' + state.timerSettings.breakMin + '-minute break.');
        toast('Focus session complete! Break time.', { type: 'good' });
      } else {
        chime('break-end');
        notify('Break is over', 'Ready for the next focus session?');
        toast('Break is over. Ready when you are!', { type: 'good' });
      }
    });
  }

  function timerTick() {
    var now = Date.now();
    var res = Timer.tick(state.timer, state.timerSettings, now);
    if (res.events.length) {
      state.timer = res.state;
      handleTimerEvents(res.events, false);
      save();
      renderTimer(true);
    } else {
      renderTimer(false);
    }
  }

  function renderTimer(force) {
    var t = state.timer;
    var now = Date.now();
    var rem = Timer.remaining(t, now);
    var sec = Math.ceil(rem / 1000);
    if (!force && sec === lastShownSecond) return;
    lastShownSecond = sec;
    var isBreak = t.phase === 'break';
    var view = $('#view-timer');
    view.classList.toggle('is-break', isBreak);
    $('#timeText').textContent = Timer.format(rem);
    var frac = t.durationMs ? rem / t.durationMs : 0;
    $('#ringProgress').style.strokeDashoffset = (RING_C * (1 - frac)).toFixed(2);
    $('#phasePill').textContent = isBreak ? 'Break' : 'Focus';
    $('#timeSub').textContent = t.status === 'running' ? (isBreak ? 'Recharge…' : 'Stay with it!') : t.status === 'paused' ? 'Paused' : (isBreak ? 'Break ready' : 'Ready to focus');
    var start = $('#btnStart');
    var label = t.status === 'running' ? 'Pause' : t.status === 'paused' ? 'Resume' : 'Start';
    $('span', start).textContent = label;
    $('use', start).setAttribute('href', t.status === 'running' ? '#i-pause' : '#i-play');
    $('span', $('#btnSkip')).textContent = isBreak ? 'Skip break' : 'Skip to break';
    document.title = t.status === 'running' ? Timer.format(rem) + ' · ' + (isBreak ? 'Break' : 'Focus') : 'Exam Study Planner';
    var st = state.stats[today()] || { sessions: 0, minutes: 0 };
    $('#timerStats').textContent = 'Today: ' + st.sessions + ' focus session' + (st.sessions === 1 ? '' : 's') + ' · ' + st.minutes + ' min';
  }

  function renderTimerSettings() {
    var ts = state.timerSettings;
    function mark(boxSel, val, customSel) {
      var matched = false;
      $$(boxSel + ' .chip').forEach(function (c) {
        var on = Number(c.getAttribute('data-min')) === val;
        if (on) matched = true;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', String(on));
      });
      var inp = $(customSel);
      if (document.activeElement !== inp) inp.value = matched ? '' : val;
      inp.classList.toggle('is-on', !matched);
    }
    mark('#focusPresets', ts.focusMin, '#focusCustom');
    mark('#breakPresets', ts.breakMin, '#breakCustom');
    $('#focusLabel').value = state.focusLabel || '';
  }

  function setLength(kind, val) {
    var v = C.clampMinutes(val, kind === 'focus' ? 240 : 120);
    if (!v) return;
    if (kind === 'focus') state.timerSettings.focusMin = v; else state.timerSettings.breakMin = v;
    state.timer = Timer.applySettings(state.timer, state.timerSettings);
    save();
    renderTimerSettings();
    renderTimer(true);
  }

  function bindTimer() {
    $('#btnStart').addEventListener('click', function () {
      ensureAudio(); // unlock sound on a user gesture
      var now = Date.now();
      state.timer = state.timer.status === 'running' ? Timer.pause(state.timer, now) : Timer.start(state.timer, now);
      save();
      renderTimer(true);
    });
    $('#btnReset').addEventListener('click', function () {
      state.timer = Timer.reset(state.timer, state.timerSettings);
      save();
      renderTimer(true);
    });
    $('#btnSkip').addEventListener('click', function () {
      ensureAudio();
      state.timer = Timer.skip(state.timer, state.timerSettings, Date.now());
      save();
      renderTimer(true);
    });
    $$('#focusPresets .chip').forEach(function (c) { c.addEventListener('click', function () { setLength('focus', c.getAttribute('data-min')); }); });
    $$('#breakPresets .chip').forEach(function (c) { c.addEventListener('click', function () { setLength('break', c.getAttribute('data-min')); }); });
    $('#focusCustom').addEventListener('change', function (e) { setLength('focus', e.target.value); });
    $('#breakCustom').addEventListener('change', function (e) { setLength('break', e.target.value); });
    $('#focusLabel').addEventListener('input', function (e) { state.focusLabel = e.target.value; saveSoon(); });
    $('#ringProgress').style.strokeDasharray = RING_C.toFixed(2);
  }

  /* ---------- notifications UI ---------- */
  function renderNotify() {
    var supported = 'Notification' in window;
    var perm = supported ? Notification.permission : 'unsupported';
    var on = state.settings.notify && perm === 'granted';
    $$('.notify-btn').forEach(function (b) {
      $('span', b).textContent = on ? 'Notifications on (turn off)' : 'Enable notifications';
      b.classList.toggle('is-on', on);
      b.disabled = !supported || perm === 'denied';
    });
    var msg = !supported ? 'This browser does not support notifications.'
      : perm === 'denied' ? 'Notifications are blocked. Allow them in your browser’s site settings.'
      : on ? 'You will be notified when a focus or break session ends.'
      : 'Off. You will still hear a sound and see a message on the page.';
    $$('.notify-status').forEach(function (p) { p.textContent = msg; });
  }
  function bindNotify() {
    $$('.notify-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!('Notification' in window)) return;
        if (state.settings.notify && Notification.permission === 'granted') {
          state.settings.notify = false; save(); renderNotify(); return;
        }
        var p = Notification.requestPermission(function (r) { finish(r); });
        if (p && p.then) p.then(finish);
        function finish(r) {
          state.settings.notify = r === 'granted';
          save();
          renderNotify();
          if (r === 'granted') { notify('Notifications are on', 'We will ping you when a session ends.'); toast('Notifications enabled.', { type: 'good' }); }
        }
      });
    });
  }

  /* In-page confirmation dialog (window.confirm is blocked in some embeds) */
  function askConfirm(title, text, okLabel) {
    return new Promise(function (resolve) {
      var dlg = $('#confirmDialog');
      if (!dlg || typeof dlg.showModal !== 'function') { resolve(window.confirm ? window.confirm(text) : true); return; }
      $('#confirmTitle').textContent = title;
      $('#confirmText').textContent = text;
      $('#confirmOk').textContent = okLabel || 'OK';
      $('#confirmOk').classList.toggle('btn-danger', okLabel === 'Delete everything');
      dlg.returnValue = '';
      dlg.addEventListener('close', function onClose() { dlg.removeEventListener('close', onClose); resolve(dlg.returnValue === 'ok'); });
      dlg.showModal();
    });
  }

  /* ===================================================================
     SETTINGS view
     =================================================================== */
  function renderSettings() {
    $('#examList').innerHTML = CONFIG.modules.map(function (m) {
      return '<li style="' + moduleVars(m) + '"><span class="mtag" style="' + moduleVars(m) + '">' + esc(m.short) + '</span>' +
        '<div><strong>' + esc(m.name) + (m.detail ? ' (' + esc(m.detail) + ')' : '') + '</strong>' +
        '<br>Theory: ' + D.format(m.exams.theory) + '<br>OSCE: ' + m.exams.osce.map(function (o) { return D.format(o); }).join(' and ') + '</div></li>';
    }).join('');
    $('#soundToggle').checked = !!state.settings.sound;
    renderWeights();
    renderNotify();
  }
  function bindSettings() {
    $('#soundToggle').addEventListener('change', function (e) { state.settings.sound = e.target.checked; save(); });
    $('#btnTestSound').addEventListener('click', function () { var s = state.settings.sound; state.settings.sound = true; chime('focus-end'); state.settings.sound = s; });
    $('#btnExport').addEventListener('click', function () {
      var data = JSON.stringify(C.buildExport(state), null, 2);
      var filename = 'a-five-focus-backup-' + today() + '.json';
      var fallback = function () {
        var blob = new Blob([data], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        toast('Backup downloaded. If nothing was saved, use “Copy backup”.', { type: 'good' });
      };
      var cl = window.claude;
      if (cl && cl.use) {
        cl.use('downloads').then(function (dl) {
          if (!dl) return fallback();
          return dl.save({ filename: filename, data: data }).then(function () { toast('Backup saved.', { type: 'good' }); },
            function () { toast('Saving was cancelled.', { type: 'warn' }); });
        }, fallback);
      } else fallback();
    });
    $('#btnCopy').addEventListener('click', function () {
      var data = JSON.stringify(C.buildExport(state), null, 2);
      var done = function () { toast('Backup copied. Paste it into a .json file to keep it.', { type: 'good' }); };
      var fail = function () { toast('Copy was blocked by the browser.', { type: 'warn' }); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data).then(done, fail);
        else fail();
      } catch (err) { fail(); }
    });
    $('#importFile').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var next = C.parseImport(String(reader.result), today());
          askConfirm('Import backup?', 'Replace your current progress with this backup?', 'Import').then(function (ok) {
            if (!ok) return;
            state = next;
            if (!state.timer) state.timer = Timer.initial(state.timerSettings);
            save();
            renderAll();
            toast('Backup imported.', { type: 'good' });
          });
        } catch (err) {
          toast('Import failed: ' + err.message, { type: 'warn' });
        } finally { e.target.value = ''; }
      };
      reader.readAsText(file);
    });
    bindWeights();
    $('#btnResetAll').addEventListener('click', function () {
      askConfirm('Reset everything?', 'This deletes all checkmarks (your progress goes back to the starting list), timer settings and suggestion weights. It cannot be undone.', 'Delete everything').then(function (ok) {
        if (!ok) return;
        state = C.createState(today());
        state.timer = Timer.initial(state.timerSettings);
        save();
        renderAll();
        toast('Everything was reset.');
      });
    });
  }

  /* ===================================================================
     Missions — hero, progress, Smart Suggestions, subjects
     =================================================================== */
  var hero = null, heroReady = false, pendingEvolve = null, lecFilter = { subject: 'all', q: '', hideDone: false };
  var heroLines = {
    start: ['Ready for your first mission?', 'Pick a lecture and we begin.'],
    mid: ['Every lecture is a win. Keep going!', 'Nice pace. One more?', 'Exams do not stand a chance.'],
    late: ['Almost a legend. Finish strong!', 'Look how far you came!']
  };
  function pickLine(p) {
    var a = p.done === 0 ? heroLines.start : p.pct >= 60 ? heroLines.late : heroLines.mid;
    return a[Math.floor(Math.random() * a.length)];
  }
  function subjColor(sj) { return mod(sj.module); }
  function subjChip(sj) { return '<span class="mtag" style="' + moduleVars(mod(sj.module)) + '">' + esc(sj.code) + '</span>'; }
  function lecTags(l) {
    return (l.mcq ? '<span class="tag tag-mcq">MCQ</span>' : '') + (l.osce ? '<span class="tag tag-osce">OSCE</span>' : '') + (l.review ? '<span class="tag tag-rev">Review</span>' : '');
  }

  function ensureMissions() {
    var v = $('#view-missions');
    if (v.firstChild) return;
    v.innerHTML =
      '<div class="m-grid">' +
      '<section class="card hero-card" aria-labelledby="heroTitle">' +
        '<h2 class="sr-only" id="heroTitle">Your hero, STREAK</h2>' +
        '<button type="button" class="hero-tap" id="heroTap" aria-label="Talk to STREAK"><div id="heroStage" role="img" aria-label="STREAK, your hero"></div></button>' +
        '<div class="hero-side">' +
          '<p class="stage-name" id="stageName"></p>' +
          '<p class="big-pct"><b id="pctNum">0</b><span>%</span></p>' +
          '<div class="stage-bar" id="stageBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Lectures completed"></div>' +
          '<p class="stage-meta" id="stageMeta"></p>' +
          '<ol class="stage-pips" id="stagePips" aria-label="Evolution stages"></ol>' +
        '</div>' +
      '</section>' +
      '<section class="card" aria-labelledby="sugTitle"><span class="num-badge">01</span>' +
        '<h2 class="h2" id="sugTitle"><span class="hl">Smart Suggestions</span></h2>' +
        '<p class="hint">Scored by exam urgency, lecture importance, remaining workload, subject priority and balance. <a href="#settings" data-goto="settings">Adjust the weights</a>.</p>' +
        '<ol class="sug-list" id="sugList"></ol></section>' +
      '<section class="card" aria-labelledby="subTitle"><span class="num-badge">02</span>' +
        '<h2 class="h2" id="subTitle"><span class="hl">Subjects</span></h2>' +
        '<ul class="subj-list" id="subjList"></ul></section>' +
      '</div>';
    hero = StreakMotion.create($('#heroStage'), { assets: 'assets/', stage: C.progress(state).stage.n });
    $('#heroTap').addEventListener('click', function () {
      var p = C.progress(state);
      if (hero.busy) return;
      hero.play('cheer', pickLine(p));
    });
    v.addEventListener('click', onMissionClick);
  }

  function renderMissions(opts) {
    opts = opts || {};
    ensureMissions();
    var p = C.progress(state), st = C.subjectStats(state);
    $('#stageName').textContent = 'Stage ' + p.stage.n + ' · ' + p.stage.name;
    var pct = Math.round(p.pct);
    var num = $('#pctNum');
    if (opts.animate && !reduceMotion.matches) countUp(num, pct, Number(num.textContent) || 0); else num.textContent = pct;
    var bar = $('#stageBar');
    bar.setAttribute('aria-valuenow', String(pct));
    bar.innerHTML = '<i style="width:' + p.pct.toFixed(1) + '%"></i>' + [20, 40, 60, 80].map(function (x) { return '<u style="left:' + x + '%"></u>'; }).join('');
    $('#stageMeta').textContent = p.done + ' of ' + p.total + ' lectures done' + (p.next ? ' · ' + p.toNext + ' more to reach ' + p.next.name : ' · top stage reached');
    $('#stagePips').innerHTML = C.STAGES.map(function (s) {
      return '<li class="' + (s.n < p.stage.n ? 'past' : s.n === p.stage.n ? 'now' : '') + '"><b>' + s.n + '</b><span>' + s.name + '</span></li>';
    }).join('');
    var list = C.suggest(state, today(), { limit: 5 });
    $('#sugList').innerHTML = list.length ? list.map(function (it, i) {
      var l = it.lecture, sj = C.SUBJECT_BY_KEY[it.subject];
      return '<li class="sug" style="' + moduleVars(mod(l.module)) + '" data-id="' + esc(l.id) + '">' +
        '<div class="sug-top">' + subjChip(sj) + '<span class="sug-code">L' + l.n + '</span>' + lecTags(l) +
        '<span class="sug-score" title="Match score">' + Math.round(it.score * 100) + '</span></div>' +
        '<p class="sug-title">' + esc(l.title) + '</p>' +
        '<ul class="why">' + it.reasons.map(function (r) { return '<li>' + esc(r.text) + '</li>'; }).join('') + '</ul>' +
        '<div class="sug-actions"><button type="button" class="btn btn-primary btn-sm" data-act="done" data-id="' + esc(l.id) + '">Complete mission</button>' +
        '<button type="button" class="btn btn-sm" data-act="focus" data-id="' + esc(l.id) + '">Focus on this</button></div></li>';
    }).join('') : '<li class="sug-empty">Every lecture is done. Legend status. Use the Timer for revision.</li>';
    $('#subjList').innerHTML = C.SUBJECTS.map(function (sj) {
      var s = st[sj.key], m = mod(sj.module), left = D.daysLeft(today(), m.exams.theory);
      var when = left > 0 ? left + ' d to exam' : left === 0 ? 'Exam today' : 'Exam passed';
      return '<li><button type="button" class="subj-row" data-act="subject" data-key="' + esc(sj.key) + '" style="' + moduleVars(m) + '">' +
        subjChip(sj) + '<span class="subj-name">' + esc(sj.name) + '</span><span class="subj-when">' + when + '</span>' +
        '<span class="subj-bar"><i style="width:' + (s.total ? s.done / s.total * 100 : 0).toFixed(1) + '%"></i></span>' +
        '<span class="subj-n">' + s.done + '/' + s.total + '</span></button></li>';
    }).join('');
    if (hero) hero.setStage(p.stage.n);
  }

  function onMissionClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    if (act === 'done') setLecture(id, true, { from: 'missions' });
    else if (act === 'focus') {
      var l = C.LECTURE_BY_ID[id];
      if (!l) return;
      state.focusLabel = (C.SUBJECT_BY_KEY[l.subject].code + ' L' + l.n + ' ' + l.title).slice(0, 80);
      save();
      showView('timer');
      toast('Timer label set to “' + state.focusLabel + '”.', { type: 'good' });
    } else if (act === 'subject') {
      lecFilter.subject = b.getAttribute('data-key');
      showView('lectures');
    }
  }

  function setLecture(id, on, opts) {
    opts = opts || {};
    var l = C.LECTURE_BY_ID[id];
    if (!l) return;
    var before = C.progress(state);
    if (on) state.lectureDone[id] = true; else delete state.lectureDone[id];
    save();
    var after = C.progress(state);
    var label = C.SUBJECT_BY_KEY[l.subject].code + ' L' + l.n;
    var evolved = on && after.stage.n > before.stage.n;
    renderLectures();
    var missionsVisible = currentView === 'missions';
    if (missionsVisible) {
      renderMissions({ animate: true });
      if (hero && !hero.busy && on) {
        var hs = $('#heroStage'), r = hs.getBoundingClientRect(), off = r.top < 70 || r.bottom > window.innerHeight - 20;
        if (off) hs.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        setTimeout(function () {
          if (evolved) hero.play('evolve', 'Stage ' + after.stage.n + ': ' + after.stage.name + '!');
          else hero.play('mission', label + ' cleared! ' + after.done + ' of ' + after.total + ' done.');
        }, off && !reduceMotion.matches ? 450 : 0);
      }
    } else {
      if (hero) hero.setStage(after.stage.n);
      if (evolved) pendingEvolve = after.stage;
    }
    if (opts.silent) return;
    toast(on ? 'Mission complete: ' + label + (evolved ? ' · STREAK evolved to ' + after.stage.name + '!' : '') : label + ' marked as not done.', {
      type: on ? 'good' : '', action: 'Undo', duration: 5000,
      onAction: function () { setLecture(id, !on, { silent: true }); }
    });
  }

  /* ===================================================================
     Lectures — by subject, with search
     =================================================================== */
  function ensureLectures() {
    var v = $('#view-lectures');
    if (v.firstChild) return;
    v.innerHTML =
      '<section class="card" data-noreveal><div class="lec-tools">' +
        '<div class="fchips" id="lecChips" role="group" aria-label="Filter by subject"></div>' +
        '<label class="field lec-search"><span class="sr-only">Search lectures</span><input type="search" id="lecSearch" placeholder="Search lectures" autocomplete="off"></label>' +
        '<label class="switch"><input type="checkbox" id="lecHide"><span class="switch-ui" aria-hidden="true"></span><span>Hide done</span></label>' +
      '</div><div id="lecList"></div></section>';
    $('#lecSearch').addEventListener('input', function (e) { lecFilter.q = e.target.value; renderLectures(); });
    $('#lecHide').addEventListener('change', function (e) { lecFilter.hideDone = e.target.checked; renderLectures(); });
    $('#lecChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-key]'); if (!b) return;
      lecFilter.subject = b.getAttribute('data-key'); renderLectures();
    });
    $('#lecList').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-lec]'); if (!cb) return;
      setLecture(cb.getAttribute('data-lec'), cb.checked);
    });
  }

  function renderLectures() {
    ensureLectures();
    var st = C.subjectStats(state);
    var chips = [{ key: 'all', label: 'All', n: C.progress(state).done + '/' + C.LECTURES.length }].concat(C.SUBJECTS.map(function (sj) {
      return { key: sj.key, label: sj.code, n: st[sj.key].done + '/' + st[sj.key].total, title: sj.name };
    }));
    $('#lecChips').innerHTML = chips.map(function (c) {
      return '<button type="button" class="fchip" data-key="' + esc(c.key) + '" aria-pressed="' + (lecFilter.subject === c.key) + '"' + (c.title ? ' title="' + esc(c.title) + '"' : '') + '>' + esc(c.label) + ' <small>' + c.n + '</small></button>';
    }).join('');
    $('#lecHide').checked = lecFilter.hideDone;
    var q = lecFilter.q.trim().toLowerCase();
    var html = '';
    C.SUBJECTS.forEach(function (sj) {
      if (lecFilter.subject !== 'all' && lecFilter.subject !== sj.key) return;
      var rows = C.LECTURES.filter(function (l) {
        if (l.subject !== sj.key) return false;
        if (lecFilter.hideDone && state.lectureDone[l.id]) return false;
        return !q || l.title.toLowerCase().indexOf(q) >= 0 || ('l' + l.n) === q || (sj.code + ' l' + l.n).toLowerCase() === q;
      });
      if (!rows.length) return;
      html += '<section class="subj" style="' + moduleVars(mod(sj.module)) + '"><h3 class="subj-h">' + subjChip(sj) + ' ' + esc(sj.name) +
        '<span class="subj-count">' + st[sj.key].done + '/' + st[sj.key].total + '</span></h3><ul class="lec-list">' +
        rows.map(function (l) {
          var d = !!state.lectureDone[l.id];
          return '<li class="lec' + (d ? ' is-done' : '') + '"><label class="lec-main"><input type="checkbox" data-lec="' + esc(l.id) + '"' + (d ? ' checked' : '') + '>' +
            '<span class="lec-code">L' + l.n + '</span><span class="lec-title">' + esc(l.title) + '</span>' + lecTags(l) + '</label>' +
            (l.takeaway && !d ? '<details class="lec-more"><summary>Key points</summary><p>' + C.renderMarkup(l.takeaway) + '</p></details>' : '') + '</li>';
        }).join('') + '</ul></section>';
    });
    $('#lecList').innerHTML = html || '<p class="sug-empty">No lectures match.</p>';
  }

  /* ===================================================================
     Smart Suggestions settings
     =================================================================== */
  var W_LABELS = { urgency: 'Exam urgency', importance: 'Lecture importance', workload: 'Remaining workload', subject: 'Subject priority', balance: 'Workload balance' };
  function renderWeights() {
    var w = state.suggest.weights, tot = 0;
    Object.keys(w).forEach(function (k) { tot += w[k]; });
    $('#weightBox').innerHTML = Object.keys(W_LABELS).map(function (k) {
      return '<label class="wrow"><span>' + W_LABELS[k] + '</span><input type="range" min="0" max="100" step="5" value="' + w[k] + '" data-w="' + k + '"><output>' + (tot ? Math.round(w[k] / tot * 100) : 0) + '%</output></label>';
    }).join('');
    $('#priorityBox').innerHTML = C.SUBJECTS.map(function (sj) {
      var v = state.suggest.importance[sj.key];
      return '<label class="wrow"><span>' + subjChip(sj) + ' ' + esc(sj.name) + '</span><input type="range" min="1" max="5" step="1" value="' + v + '" data-p="' + esc(sj.key) + '"><output>' + v + '</output></label>';
    }).join('');
  }
  function bindWeights() {
    $('#suggestCard').addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-w'), p = e.target.getAttribute('data-p');
      if (k) state.suggest.weights[k] = Number(e.target.value);
      else if (p) state.suggest.importance[p] = Number(e.target.value);
      else return;
      saveSoon();
      if (k) { var tot = 0; Object.keys(state.suggest.weights).forEach(function (x) { tot += state.suggest.weights[x]; }); $$('#weightBox .wrow').forEach(function (row) { var inp = $('input', row); $('output', row).textContent = (tot ? Math.round(state.suggest.weights[inp.getAttribute('data-w')] / tot * 100) : 0) + '%'; }); }
      else e.target.nextElementSibling.textContent = e.target.value;
      renderMissions();
    });
    $('#btnWeightsReset').addEventListener('click', function () {
      state.suggest = { weights: Object.assign({}, C.DEFAULT_WEIGHTS), importance: {} };
      C.SUBJECTS.forEach(function (sj) { state.suggest.importance[sj.key] = 3; });
      save(); renderWeights(); renderMissions();
      toast('Suggestion weights reset.');
    });
  }

  /* ===================================================================
     Tabs and view transitions
     =================================================================== */
  function moveInk() {
    var tab = $('.tab[aria-selected="true"]');
    var ink = $('.tab-ink');
    if (!tab || !ink) return;
    ink.style.width = tab.offsetWidth + 'px';
    ink.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
  }

  function showView(name, opts) {
    opts = opts || {};
    if (VIEWS.indexOf(name) < 0) name = 'missions';
    var prevIdx = VIEWS.indexOf(currentView);
    var idx = VIEWS.indexOf(name);
    currentView = name;
    VIEWS.forEach(function (v) {
      var tab = $('#tab-' + v);
      var on = v === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      $('#view-' + v).hidden = !on;
    });
    if (name === 'missions') {
      renderMissions({ animate: true });
      if (hero && !hero.busy) {
        var pr = C.progress(state);
        if (pendingEvolve) { var st0 = pendingEvolve; pendingEvolve = null; setTimeout(function () { hero.play('evolve', 'Stage ' + st0.n + ': ' + st0.name + '!'); }, 350); }
        else if (!heroReady) setTimeout(function () { hero.play('greet', pickLine(pr)); }, 250);
        heroReady = true;
      }
    }
    if (name === 'lectures') renderLectures();
    if (name === 'exams') renderExams(true);
    if (name === 'timer') { renderTimerSettings(); renderTimer(true); }
    if (name === 'settings') renderSettings();
    var panel = $('#view-' + name);
    panel.style.setProperty('--dir', (prevIdx < 0 ? 0 : (idx >= prevIdx ? 1 : -1)) * 24 + 'px');
    panel.classList.remove('view-enter');
    void panel.offsetWidth;
    panel.classList.add('view-enter');
    moveInk();
    if (!opts.initial) {
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search + '#' + name);
      var top = contentTop();
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'auto' });
    }
  }

  function bindTabs() {
    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () { showView(tab.getAttribute('data-view')); });
      tab.addEventListener('keydown', function (e) {
        var i = VIEWS.indexOf(tab.getAttribute('data-view'));
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? VIEWS.length - 1 : null;
        if (j === null) return;
        e.preventDefault();
        j = (j + VIEWS.length) % VIEWS.length;
        showView(VIEWS[j]);
        $('#tab-' + VIEWS[j]).focus();
      });
    });
    window.addEventListener('resize', moveInk);
    window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (h && h !== currentView) showView(h); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);
  }

  function renderAll() {
    renderCover(false);
    renderMissions();
    renderLectures();
    renderExams(false);
    renderTimerSettings();
    renderTimer(true);
    renderSettings();
  }

  /* ---------- motion: scroll reveals for the planner (the story has its own engine) ---------- */
  function initMotion() {
    if (reduceMotion.matches) return;
    document.body.classList.add('motion');
    // Scroll reveal: cards, week titles and the days-left strip rise into view, headings wipe in.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in'); io.unobserve(en.target);
            var vw = en.target.closest('.view'); if (vw) vw.setAttribute('data-seen', '1');
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });
      var arm = function () {
        $$('#main .card, #main .week-title, #main .daysleft, #main .source-note').forEach(function (el) {
          if (el.classList.contains('sr') || el.hasAttribute('data-noreveal')) return;
          el.classList.add('sr');
          var vw = el.closest('.view');
          if (vw && vw.getAttribute('data-seen') === '1') el.classList.add('in'); else io.observe(el);
        });
      };
      arm();
      if ('MutationObserver' in window) {
        var queued = false;
        new MutationObserver(function () {
          if (queued) return; queued = true;
          Promise.resolve().then(function () { queued = false; arm(); });
        }).observe($('#main'), { childList: true, subtree: true });
      }
    }
  }

  /* ---------- boot ---------- */
  function init() {
    initMotion();

    // A session may have ended while the page was closed: count it quietly.
    var res = Timer.tick(state.timer, state.timerSettings, Date.now());
    if (res.events.length) {
      state.timer = res.state;
      handleTimerEvents(res.events, true);
      if (res.events.some(function (e) { return e.type === 'focus-end'; })) setTimeout(function () { toast('A focus session finished while the page was closed. It was counted.'); }, 600);
    }
    save();
    bindTasksOnce();
    bindTimer();
    bindNotify();
    bindSettings();
    bindTabs();
    renderCover(true);
    renderExams(false);
    renderTimerSettings();
    renderTimer(true);
    renderSettings();
    var start = location.hash.slice(1);
    showView(VIEWS.indexOf(start) >= 0 ? start : 'missions', { initial: true });
    initStory();
    if (VIEWS.indexOf(start) >= 0) requestAnimationFrame(function () { window.scrollTo(0, contentTop()); });
    setInterval(timerTick, 250);
    setInterval(tickCover, 1000);
    // New day while the page stays open → refresh views
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      timerTick();
      if (today() !== lastToday) { lastToday = today(); renderAll(); }
    });
    setInterval(function () { if (today() !== lastToday) { lastToday = today(); renderAll(); } }, 60000);
    window.addEventListener('storage', function (e) {
      if (e.key === C.STORE_KEY) { state = C.loadState(storage, today()); if (!state.timer) state.timer = Timer.initial(state.timerSettings); renderAll(); }
    });
  }
  function bindTasksOnce() {
    // Cover buttons and links that open a tab
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (!g) return;
      e.preventDefault();
      showView(g.getAttribute('data-goto'));
      window.scrollTo({ top: contentTop(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
    // "Mine?" buttons on exam rounds (Exams tab and the exam-day panel)
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action="mine"]');
      if (!b) return;
      var mid = b.getAttribute('data-mod');
      var idx = Number(b.getAttribute('data-idx'));
      var m = mod(mid);
      if (!m || !m.sessions[idx]) return;
      var type = m.sessions[idx].type;
      var r = state.myRounds[mid] || (state.myRounds[mid] = {});
      var on = r[type] !== idx;
      if (on) r[type] = idx; else delete r[type];
      if (!Object.keys(r).length) delete state.myRounds[mid];
      save();
      renderExams(false);
      nextKey = null;
      tickCover();
      var again = $('#view-exams [data-action="mine"][data-mod="' + mid + '"][data-idx="' + idx + '"]');
      if (again && b.closest('#view-exams')) again.focus();
      toast(on ? 'Saved as your ' + m.short + ' ' + type + ' round.' : 'Round choice cleared.', { type: on ? 'good' : '' });
    });
  }
  // Top of the tab content (just under the sticky tab bar)
  function contentTop() {
    var nav = $('.tabs');
    return Math.max(0, $('#main').getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 8);
  }

  init();

  // Handy for debugging in the console
  window.StudyPlanner = { get state() { return state; }, today: today };
})(window.StudyCore);
