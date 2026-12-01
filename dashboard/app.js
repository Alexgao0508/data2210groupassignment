(function () {
  "use strict";

  const DATA = window.DROPOUT_DATA;
  if (!DATA || !DATA.columns || !DATA.meta) {
    document.body.innerHTML = "<h2 style='padding:40px;font-family:sans-serif'>Error: data.js not loaded. Run python scripts/build_dashboard_data.py first.</h2>";
    return;
  }

  const N = DATA.meta.n;
  const GLOBAL_RATE = DATA.meta.dropout_rate;

  // Decode Base64 Uint8 columns once at startup
  function decodeB64(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  }

  const COLS = {};
  for (const [k, v] of Object.entries(DATA.columns)) {
    COLS[k] = decodeB64(v);
  }

  // Feature catalog: metadata, domain, bilingual labels, scaling, and binning
  const FEATURES = [
    {
      key: "gpa_semester_1", col: "gpa1", scale: 50, domain: "academic", type: "num",
      zh: "第一学期 GPA", en: "Semester 1 GPA", unit: "",
      bins: [
        { labelZh: "< 1.5", labelEn: "< 1.5", test: (v) => v < 1.5 },
        { labelZh: "1.5–2.0", labelEn: "1.5–2.0", test: (v) => v >= 1.5 && v < 2.0 },
        { labelZh: "2.0–2.5", labelEn: "2.0–2.5", test: (v) => v >= 2.0 && v < 2.5 },
        { labelZh: "2.5–3.0", labelEn: "2.5–3.0", test: (v) => v >= 2.5 && v < 3.0 },
        { labelZh: "3.0–3.5", labelEn: "3.0–3.5", test: (v) => v >= 3.0 && v < 3.5 },
        { labelZh: "3.5–4.0", labelEn: "3.5–4.0", test: (v) => v >= 3.5 },
      ]
    },
    {
      key: "gpa_semester_2", col: "gpa2", scale: 50, domain: "academic", type: "num",
      zh: "第二学期 GPA", en: "Semester 2 GPA", unit: "",
      bins: [
        { labelZh: "< 1.5", labelEn: "< 1.5", test: (v) => v < 1.5 },
        { labelZh: "1.5–2.0", labelEn: "1.5–2.0", test: (v) => v >= 1.5 && v < 2.0 },
        { labelZh: "2.0–2.5", labelEn: "2.0–2.5", test: (v) => v >= 2.0 && v < 2.5 },
        { labelZh: "2.5–3.0", labelEn: "2.5–3.0", test: (v) => v >= 2.5 && v < 3.0 },
        { labelZh: "3.0–3.5", labelEn: "3.0–3.5", test: (v) => v >= 3.0 && v < 3.5 },
        { labelZh: "3.5–4.0", labelEn: "3.5–4.0", test: (v) => v >= 3.5 },
      ]
    },
    {
      key: "units_failed", col: "units_failed", scale: 1, domain: "academic", type: "num",
      zh: "挂科门数", en: "Courses Failed", unit: "",
      bins: [
        { labelZh: "0 门", labelEn: "0", test: (v) => v === 0 },
        { labelZh: "1 门", labelEn: "1", test: (v) => v === 1 },
        { labelZh: "2 门", labelEn: "2", test: (v) => v === 2 },
        { labelZh: "3 门", labelEn: "3", test: (v) => v === 3 },
        { labelZh: "4 门", labelEn: "4", test: (v) => v === 4 },
        { labelZh: "5 门", labelEn: "5", test: (v) => v === 5 },
        { labelZh: "6 门", labelEn: "6", test: (v) => v === 6 },
        { labelZh: "7+ 门", labelEn: "7+", test: (v) => v >= 7 },
      ]
    },
    {
      key: "attendance_rate", col: "attendance", scale: 1, domain: "habits", type: "num",
      zh: "课堂出勤率 (%)", en: "Attendance Rate (%)", unit: "%",
      bins: [
        { labelZh: "< 50%", labelEn: "< 50%", test: (v) => v < 50 },
        { labelZh: "50–65%", labelEn: "50–65%", test: (v) => v >= 50 && v < 65 },
        { labelZh: "65–80%", labelEn: "65–80%", test: (v) => v >= 65 && v < 80 },
        { labelZh: "80–90%", labelEn: "80–90%", test: (v) => v >= 80 && v < 90 },
        { labelZh: "90–100%", labelEn: "90–100%", test: (v) => v >= 90 },
      ]
    },
    {
      key: "missed_deadlines", col: "missed_deadlines", scale: 1, domain: "habits", type: "num",
      zh: "错过截止日期次数", en: "Missed Deadlines", unit: "",
      bins: [
        { labelZh: "0 次", labelEn: "0", test: (v) => v === 0 },
        { labelZh: "1–2 次", labelEn: "1–2", test: (v) => v >= 1 && v <= 2 },
        { labelZh: "3–4 次", labelEn: "3–4", test: (v) => v >= 3 && v <= 4 },
        { labelZh: "5–6 次", labelEn: "5–6", test: (v) => v >= 5 && v <= 6 },
        { labelZh: "7+ 次", labelEn: "7+", test: (v) => v >= 7 },
      ]
    },
    {
      key: "assignments_submitted_rate", col: "assignments", scale: 1, domain: "habits", type: "num",
      zh: "作业按时提交率 (%)", en: "Assignments Submitted (%)", unit: "%",
      bins: [
        { labelZh: "< 60%", labelEn: "< 60%", test: (v) => v < 60 },
        { labelZh: "60–75%", labelEn: "60–75%", test: (v) => v >= 60 && v < 75 },
        { labelZh: "75–85%", labelEn: "75–85%", test: (v) => v >= 75 && v < 85 },
        { labelZh: "85–95%", labelEn: "85–95%", test: (v) => v >= 85 && v < 95 },
        { labelZh: "95–100%", labelEn: "95–100%", test: (v) => v >= 95 },
      ]
    },
    {
      key: "units_passed", col: "units_passed", scale: 1, domain: "academic", type: "num",
      zh: "通过学分/课程数", en: "Courses Passed", unit: "",
      bins: [
        { labelZh: "1–6", labelEn: "1–6", test: (v) => v <= 6 },
        { labelZh: "7–10", labelEn: "7–10", test: (v) => v >= 7 && v <= 10 },
        { labelZh: "11–14", labelEn: "11–14", test: (v) => v >= 11 && v <= 14 },
        { labelZh: "15–18", labelEn: "15–18", test: (v) => v >= 15 && v <= 18 },
        { labelZh: "19+", labelEn: "19+", test: (v) => v >= 19 },
      ]
    },
    {
      key: "library_visits_per_month", col: "library", scale: 1, domain: "habits", type: "num",
      zh: "每月去图书馆次数", en: "Library Visits / Month", unit: "",
      bins: [
        { labelZh: "0–1 次", labelEn: "0–1", test: (v) => v <= 1 },
        { labelZh: "2–3 次", labelEn: "2–3", test: (v) => v >= 2 && v <= 3 },
        { labelZh: "4–6 次", labelEn: "4–6", test: (v) => v >= 4 && v <= 6 },
        { labelZh: "7–10 次", labelEn: "7–10", test: (v) => v >= 7 && v <= 10 },
        { labelZh: "11+ 次", labelEn: "11+", test: (v) => v >= 11 },
      ]
    },
    {
      key: "lms_logins_per_week", col: "lms", scale: 5, domain: "habits", type: "num",
      zh: "每周学习系统登录", en: "LMS Logins / Week", unit: "",
      bins: [
        { labelZh: "< 5 次", labelEn: "< 5", test: (v) => v < 5 },
        { labelZh: "5–10 次", labelEn: "5–10", test: (v) => v >= 5 && v < 10 },
        { labelZh: "10–15 次", labelEn: "10–15", test: (v) => v >= 10 && v < 15 },
        { labelZh: "15–20 次", labelEn: "15–20", test: (v) => v >= 15 && v < 20 },
        { labelZh: "20+ 次", labelEn: "20+", test: (v) => v >= 20 },
      ]
    },
    {
      key: "family_income_ordinal", col: "income", scale: 1, domain: "money", type: "ord",
      zh: "家庭收入水平 (低→高)", en: "Family Income (Low→High)", unit: "",
      bins: [
        { labelZh: "低收入 (Low)", labelEn: "Low", test: (v) => v === 0 },
        { labelZh: "中等收入 (Middle)", labelEn: "Middle", test: (v) => v === 1 },
        { labelZh: "高收入 (High)", labelEn: "High", test: (v) => v === 2 },
      ]
    },
    {
      key: "weekly_work_hours", col: "work_hours", scale: 1, domain: "money", type: "num",
      zh: "每周打工时长 (小时)", en: "Weekly Work Hours", unit: "h",
      bins: [
        { labelZh: "0h (不打工)", labelEn: "0h", test: (v) => v === 0 },
        { labelZh: "1–10h", labelEn: "1–10h", test: (v) => v > 0 && v <= 10 },
        { labelZh: "11–20h", labelEn: "11–20h", test: (v) => v > 10 && v <= 20 },
        { labelZh: "21–30h", labelEn: "21–30h", test: (v) => v > 20 && v <= 30 },
        { labelZh: "31–40h", labelEn: "31–40h", test: (v) => v > 30 },
      ]
    },
    {
      key: "part_time_job", col: "part_time_job", scale: 1, domain: "money", type: "bin",
      zh: "是否有兼职打工", en: "Has Part-Time Job", unit: "",
      bins: [
        { labelZh: "无兼职 (No)", labelEn: "No Job", test: (v) => v === 0 },
        { labelZh: "有兼职 (Yes)", labelEn: "Has Job", test: (v) => v === 1 },
      ]
    },
    {
      key: "tuition_up_to_date", col: "tuition", scale: 1, domain: "money", type: "bin",
      zh: "学费是否按时缴清", en: "Tuition Up to Date", unit: "",
      bins: [
        { labelZh: "欠费 (Overdue)", labelEn: "Overdue", test: (v) => v === 0 },
        { labelZh: "已缴清 (Paid)", labelEn: "Up to Date", test: (v) => v === 1 },
      ]
    },
    {
      key: "stress_level", col: "stress", scale: 1, domain: "wellbeing", type: "num",
      zh: "心理压力等级 (1–10)", en: "Stress Level (1–10)", unit: "",
      bins: [
        { labelZh: "低 (1–3)", labelEn: "Low (1–3)", test: (v) => v <= 3 },
        { labelZh: "中 (4–5)", labelEn: "Mid (4–5)", test: (v) => v >= 4 && v <= 5 },
        { labelZh: "偏高 (6–7)", labelEn: "Elevated (6–7)", test: (v) => v >= 6 && v <= 7 },
        { labelZh: "极高 (8–10)", labelEn: "High (8–10)", test: (v) => v >= 8 },
      ]
    },
    {
      key: "admission_grade", col: "admission", scale: 1, domain: "academic", type: "num",
      zh: "入学成绩", en: "Admission Grade", unit: "",
      bins: [
        { labelZh: "< 130", labelEn: "< 130", test: (v) => v < 130 },
        { labelZh: "130–145", labelEn: "130–145", test: (v) => v >= 130 && v < 145 },
        { labelZh: "145–160", labelEn: "145–160", test: (v) => v >= 145 && v < 160 },
        { labelZh: "160–175", labelEn: "160–175", test: (v) => v >= 160 && v < 175 },
        { labelZh: "175+", labelEn: "175+", test: (v) => v >= 175 },
      ]
    },
    {
      key: "first_generation", col: "first_gen", scale: 1, domain: "demographics", type: "bin",
      zh: "第一代大学生", en: "First-Gen Student", unit: "",
      bins: [
        { labelZh: "非初代 (No)", labelEn: "No", test: (v) => v === 0 },
        { labelZh: "初代大学生 (Yes)", labelEn: "First-Gen", test: (v) => v === 1 },
      ]
    },
    {
      key: "satisfaction_score", col: "satisfaction", scale: 1, domain: "wellbeing", type: "num",
      zh: "校园满意度 (1–10)", en: "Satisfaction Score (1–10)", unit: "",
      bins: [
        { labelZh: "1–3 (低)", labelEn: "1–3 (Low)", test: (v) => v <= 3 },
        { labelZh: "4–5", labelEn: "4–5", test: (v) => v >= 4 && v <= 5 },
        { labelZh: "6–7", labelEn: "6–7", test: (v) => v >= 6 && v <= 7 },
        { labelZh: "8–10 (高)", labelEn: "8–10 (High)", test: (v) => v >= 8 },
      ]
    },
    {
      key: "extracurricular_activities", col: "extracurricular", scale: 1, domain: "habits", type: "bin",
      zh: "参加课外社团活动", en: "Extracurricular Activities", unit: "",
      bins: [
        { labelZh: "未参加 (No)", labelEn: "No", test: (v) => v === 0 },
        { labelZh: "有参加 (Yes)", labelEn: "Yes", test: (v) => v === 1 },
      ]
    },
    {
      key: "sleep_hours", col: "sleep", scale: 10, domain: "wellbeing", type: "num",
      zh: "每日睡眠时长 (小时)", en: "Sleep Hours / Night", unit: "h",
      bins: [
        { labelZh: "< 5.5h", labelEn: "< 5.5h", test: (v) => v < 5.5 },
        { labelZh: "5.5–6.5h", labelEn: "5.5–6.5h", test: (v) => v >= 5.5 && v < 6.5 },
        { labelZh: "6.5–7.5h", labelEn: "6.5–7.5h", test: (v) => v >= 6.5 && v < 7.5 },
        { labelZh: "7.5h+", labelEn: "7.5h+", test: (v) => v >= 7.5 },
      ]
    },
    {
      key: "disability_status", col: "disability", scale: 1, domain: "demographics", type: "bin",
      zh: "残障支持需求", en: "Disability Status", unit: "",
      bins: [
        { labelZh: "无 (No)", labelEn: "No", test: (v) => v === 0 },
        { labelZh: "有 (Yes)", labelEn: "Yes", test: (v) => v === 1 },
      ]
    },
    {
      key: "previous_qualification_grade", col: "prev_grade", scale: 1, domain: "academic", type: "num",
      zh: "前置学历成绩", en: "Previous Qual. Grade", unit: "",
      bins: [
        { labelZh: "< 130", labelEn: "< 130", test: (v) => v < 130 },
        { labelZh: "130–145", labelEn: "130–145", test: (v) => v >= 130 && v < 145 },
        { labelZh: "145–160", labelEn: "145–160", test: (v) => v >= 145 && v < 160 },
        { labelZh: "160–175", labelEn: "160–175", test: (v) => v >= 160 && v < 175 },
        { labelZh: "175+", labelEn: "175+", test: (v) => v >= 175 },
      ]
    },
    {
      key: "semester", col: "semester", scale: 1, domain: "academic", type: "num",
      zh: "当前所在学期 (1–8)", en: "Current Semester (1–8)", unit: "",
      bins: [
        { labelZh: "第 1–2 学期", labelEn: "Sem 1–2", test: (v) => v <= 2 },
        { labelZh: "第 3–4 学期", labelEn: "Sem 3–4", test: (v) => v >= 3 && v <= 4 },
        { labelZh: "第 5–6 学期", labelEn: "Sem 5–6", test: (v) => v >= 5 && v <= 6 },
        { labelZh: "第 7–8 学期", labelEn: "Sem 7–8", test: (v) => v >= 7 },
      ]
    },
    {
      key: "mental_health_support", col: "mh_support", scale: 1, domain: "wellbeing", type: "bin",
      zh: "使用心理健康支持", en: "Mental Health Support", unit: "",
      bins: [
        { labelZh: "未使用 (No)", labelEn: "No", test: (v) => v === 0 },
        { labelZh: "有使用 (Yes)", labelEn: "Yes", test: (v) => v === 1 },
      ]
    },
    {
      key: "scholarship_holder", col: "scholarship", scale: 1, domain: "money", type: "bin",
      zh: "奖学金获得者", en: "Scholarship Holder", unit: "",
      bins: [
        { labelZh: "无奖学金 (No)", labelEn: "No", test: (v) => v === 0 },
        { labelZh: "有奖学金 (Yes)", labelEn: "Yes", test: (v) => v === 1 },
      ]
    },
    {
      key: "units_enrolled", col: "units_enrolled", scale: 1, domain: "academic", type: "num",
      zh: "选修总课程/学分数", en: "Units Enrolled", unit: "",
      bins: [
        { labelZh: "1–10", labelEn: "1–10", test: (v) => v <= 10 },
        { labelZh: "11–14", labelEn: "11–14", test: (v) => v >= 11 && v <= 14 },
        { labelZh: "15–18", labelEn: "15–18", test: (v) => v >= 15 && v <= 18 },
        { labelZh: "19+", labelEn: "19+", test: (v) => v >= 19 },
      ]
    },
    {
      key: "commute_time_mins", col: "commute", scale: 1, domain: "wellbeing", type: "num",
      zh: "单程通勤时间 (分钟)", en: "Commute Time (mins)", unit: "m",
      bins: [
        { labelZh: "0–15 分", labelEn: "0–15m", test: (v) => v <= 15 },
        { labelZh: "16–30 分", labelEn: "16–30m", test: (v) => v > 15 && v <= 30 },
        { labelZh: "31–45 分", labelEn: "31–45m", test: (v) => v > 30 && v <= 45 },
        { labelZh: "46+ 分", labelEn: "46m+", test: (v) => v > 45 },
      ]
    },
    {
      key: "age", col: "age", scale: 1, domain: "demographics", type: "num",
      zh: "学生年龄", en: "Age", unit: "",
      bins: [
        { labelZh: "15–18 岁", labelEn: "15–18", test: (v) => v <= 18 },
        { labelZh: "19–20 岁", labelEn: "19–20", test: (v) => v >= 19 && v <= 20 },
        { labelZh: "21–22 岁", labelEn: "21–22", test: (v) => v >= 21 && v <= 22 },
        { labelZh: "23–25 岁", labelEn: "23–25", test: (v) => v >= 23 && v <= 25 },
        { labelZh: "26–30 岁", labelEn: "26–30", test: (v) => v >= 26 },
      ]
    },
    {
      key: "international_student", col: "intl", scale: 1, domain: "demographics", type: "bin",
      zh: "国际学生标记", en: "International Student", unit: "",
      bins: [
        { labelZh: "否 (0)", labelEn: "No (0)", test: (v) => v === 0 },
        { labelZh: "是 (1)", labelEn: "Yes (1)", test: (v) => v === 1 },
      ]
    }
  ];

  // Categorical explorer extras
  const EXTRA_CAT_FEATURES = [
    {
      key: "study_mode", col: "study_mode", scale: 1, domain: "demographics", type: "cat",
      zh: "学习模式 (Study Mode)", en: "Study Mode",
      bins: [
        { labelZh: "Full-time (全日制)", labelEn: "Full-time", test: (v) => v === 0 },
        { labelZh: "Part-time (半日制)", labelEn: "Part-time", test: (v) => v === 1 },
        { labelZh: "Online (线上)", labelEn: "Online", test: (v) => v === 2 },
      ]
    },
    {
      key: "course_type", col: "course_type", scale: 1, domain: "demographics", type: "cat",
      zh: "专业大类 (Course Type)", en: "Course Type",
      bins: DATA.meta.course_type_labels.map((lbl, idx) => ({
        labelZh: lbl, labelEn: lbl, test: (v) => v === idx
      }))
    },
    {
      key: "gender", col: "gender", scale: 1, domain: "demographics", type: "cat",
      zh: "性别 (Gender)", en: "Gender",
      bins: [
        { labelZh: "Female (女)", labelEn: "Female", test: (v) => v === 0 },
        { labelZh: "Male (男)", labelEn: "Male", test: (v) => v === 1 },
        { labelZh: "Other (其他)", labelEn: "Other", test: (v) => v === 2 },
      ]
    }
  ];

  const ALL_EXPLORER_FEATURES = FEATURES.concat(EXTRA_CAT_FEATURES);
  const FEATURE_BY_KEY = {};
  for (const f of ALL_EXPLORER_FEATURES) FEATURE_BY_KEY[f.key] = f;

  // Bilingual UI dictionary
  const I18N = {
    zh: {
      brandBadge: "DATA 2210 · VISUAL ANALYTICS",
      pageTitle: "大学生退学风险全景看板：究竟什么在真正推高退学率？",
      pageSubtitle: "基于 100,000 名大学生真实数据集的交互式探索 · 点击筛选器或任意柱状图即可实时联动全部图表",
      slicerBarTitle: "全局切片器 (点击即时筛选全部 100,000 名学生)",
      resetFiltersBtn: "重置筛选",
      lblFilterIncome: "家庭收入",
      lblFilterStudyMode: "学习模式",
      lblFilterCourseType: "专业大类",
      lblFilterRegion: "地区范围",
      lblFilterTuition: "学费缴纳",
      lblFilterPartTime: "兼职打工",
      optAllIncome: "全部收入",
      optAllMode: "全部模式",
      optAllCourse: "全部专业",
      optAllRegion: "全部国家 (100,000)",
      optUsaOnly: "仅美国 USA (29,979)",
      optNonUsa: "非美国 (70,021)",
      optAllTuition: "全部状态",
      optPaidTuition: "按时缴清 (Up to Date)",
      optOverdueTuition: "存在欠费 (Overdue)",
      optAllJob: "全部",
      optHasJob: "有兼职 (Has Job)",
      optNoJob: "无兼职 (No Job)",
      emptyBannerTitle: "当前筛选条件下没有匹配的学生记录 (0 人)",
      emptyBannerDesc: "请放宽部分筛选条件，或点击“重置筛选”恢复全部 100,000 名学生。",
      emptyResetBtn: "恢复全部数据",
      kpi1Label: "当前群体整体退学率",
      kpi2Label: "#1 最强预警信号：第一学期 GPA",
      kpi3Label: "最大经济鸿沟：低收入 vs 高收入",
      kpi4Label: "红色高危区 (GPA < 2.0 或挂科 ≥ 4 门)",
      ch1Title: "全局一图看懂：哪些因素和退学率强相关？",
      ch1Desc: "条越长代表相关性越强。绿色向左 = 保护因素（越高越不容易退学）；红色向右 = 风险因素（越高越容易退学）；灰色 = 几乎无影响。点击任意条柱可在下方第 2 章查看它的详细曲线。",
      tabTop15: "Top 15 最强因素",
      tabAllFactors: "全部 28 项因素",
      domAll: "全部领域",
      domAcademic: "学业成绩",
      domHabits: "学习习惯",
      domMoney: "经济与打工",
      domWellbeing: "心理与状态",
      domDemo: "背景特征",
      legTeal: "保护因素 (越高越安全, r < 0)",
      legCoral: "推高风险因素 (越高越危险, r > 0)",
      legGray: "几乎无关 (|r| < 0.05)",
      storyBadge: "30 秒看懂核心结论",
      storyCardTitle: "退学不是随机事件，而是由三大“多米诺骨牌”驱动",
      ch2Title: "危险拐点在哪里？从“安全区”到“悬崖区”的真实曲线",
      ch2Desc: "相关性不只是数字，它表现为肉眼可见的“风险悬崖”。虚线为 32.0% 全局平均退学率。",
      card2aTitle: "学业悬崖：成绩与挂科",
      card2aSub: "第一学期 GPA 跌破 2.0 或挂科超过 3 门后风险急剧飙升",
      btn2aGpa: "第一学期 GPA",
      btn2aFail: "挂科门数",
      card2bTitle: "日常学习习惯与参与度",
      card2bSub: "出勤率、拖延交作业和登录学习系统次数稳定预示退学风险",
      btn2bAtt: "出勤率",
      btn2bDead: "错过截止日期",
      btn2bAsgn: "作业提交率",
      btn2bLms: "每周 LMS 登录",
      btn2bLib: "每月去图书馆",
      card2cTitle: "经济压力与打工挤压",
      card2cSub: "低家庭收入 + 欠缴学费 / 超长打工时间形成双重挤压",
      btn2cInc: "收入 × 学费",
      btn2cWork: "每周打工时长",
      card2dTitle: "任意指标深挖器",
      card2dSub: "点击第 1 章任意柱状图，或从下方下拉框选择任意特征查看分段退学率",
      lblExplorerSelect: "当前查看指标：",
      ch3Title: "当两个问题叠加碰撞：双因素风险热力图",
      ch3Desc: "单一问题或许还能勉强应付，但两个不利条件叠加时退学率会呈倍数放大；第 3 个标签还将揭开一个著名的“反直觉陷阱”。",
      hmTab1: "GPA × 出勤率",
      hmTab2: "家庭收入 × 打工时长",
      hmTab3: "压力等级 × 心理健康支持 (揭秘反转)",
      ch4Title: "打破刻板印象：哪些“以为很重要”的因素其实几乎无关？",
      ch4Desc: "无论性别、所选专业、年龄还是国籍，各组退学率都几乎水平贴合在 32.0% 基准线附近——真正拉开差距的是成绩、习惯和经济条件。",
      myth1Title: "性别 (Gender)",
      myth2Title: "专业大类 (Course Type)",
      myth3Title: "年龄段 (Age Group)",
      myth4Title: "主要国籍分布 (Top Nationalities)",
      transTitle: "数据透明度提示：关于国籍与样本构成",
      transDesc: "本数据集包含 15 个国籍的学生（其中美国 USA 占 29,979 人，约 30%），且美国学生与非美国学生的退学规律高度一致。你可以点击右侧按钮一键切换至“仅看 USA 学生”进行现场验证。",
      ch5Title: "亲手试一试：学生退学风险实时模拟器",
      ch5Desc: "基于全量 100,000 条数据训练的 8 因素校准模型（测试集 ROC-AUC = 0.895）。拖动滑块改变学生状态，实时查看退学概率以及每个因素把风险“推高”或“拉低”了多少。",
      personaLabel: "一键体验典型学生画像：",
      personaHigh: "高危打工学生",
      personaMid: "边缘预警学生",
      personaSafe: "稳健高分学生",
      simWaterfallTitle: "为什么是这个风险值？各因素贡献拆解（相对平均水平）",
      baselineText: "基准 32.0%",
      tierStrong: "强相关",
      tierModerate: "中等相关",
      tierWeak: "弱相关",
      tierNegligible: "几乎无关",
      tierFixed: "已被筛选固定",
    },
    en: {
      brandBadge: "DATA 2210 · VISUAL ANALYTICS",
      pageTitle: "College Student Dropout Risk Explorer: What Truly Drives Dropout?",
      pageSubtitle: "Interactive visual story across 100,000 college students · Filter above or click any bar to cross-filter every chart live",
      slicerBarTitle: "Global Slicers (Filter all 100,000 students instantaneously)",
      resetFiltersBtn: "Reset Filters",
      lblFilterIncome: "Family Income",
      lblFilterStudyMode: "Study Mode",
      lblFilterCourseType: "Course Type",
      lblFilterRegion: "Region Scope",
      lblFilterTuition: "Tuition Status",
      lblFilterPartTime: "Part-Time Job",
      optAllIncome: "All Incomes",
      optAllMode: "All Modes",
      optAllCourse: "All Majors",
      optAllRegion: "All Countries (100,000)",
      optUsaOnly: "USA Only (29,979)",
      optNonUsa: "Non-USA (70,021)",
      optAllTuition: "All Statuses",
      optPaidTuition: "Up to Date",
      optOverdueTuition: "Overdue / Unpaid",
      optAllJob: "All",
      optHasJob: "Has Part-Time Job",
      optNoJob: "No Part-Time Job",
      emptyBannerTitle: "No students match the current filter combination (0 records)",
      emptyBannerDesc: "Relax one or more slicers, or click Reset Filters to restore all 100,000 students.",
      emptyResetBtn: "Restore All Data",
      kpi1Label: "Cohort Dropout Rate",
      kpi2Label: "#1 Strongest Warning Sign: Sem 1 GPA",
      kpi3Label: "Largest Economic Gap: Low vs High Income",
      kpi4Label: "Red-Zone Cohort (GPA < 2.0 or Failed ≥ 4)",
      ch1Title: "The Big Picture: Which Factors Strongly Correlate with Dropout?",
      ch1Desc: "Longer bars = stronger correlation. Teal left = Protective (higher reduces dropout); Coral right = Risk Driver (higher increases dropout); Gray = Barely matters. Click any bar to inspect its curve in Chapter 2.",
      tabTop15: "Top 15 Strongest",
      tabAllFactors: "All 28 Factors",
      domAll: "All Domains",
      domAcademic: "Academic",
      domHabits: "Study Habits",
      domMoney: "Money & Work",
      domWellbeing: "Wellbeing",
      domDemo: "Demographics",
      legTeal: "Protective (Higher = Safer, r < 0)",
      legCoral: "Risk Driver (Higher = Riskier, r > 0)",
      legGray: "Barely Matters (|r| < 0.05)",
      storyBadge: "30-Second Executive Story",
      storyCardTitle: "Dropout isn't random — three clear dominoes drive almost all the risk",
      ch2Title: "Where Are the Danger Zones? From Safe Zone to Risk Cliff",
      ch2Desc: "Correlations translate into dramatic real-world tipping points. The dashed line marks the 32.0% global baseline.",
      card2aTitle: "The Academic Cliff: GPA & Failed Courses",
      card2aSub: "Risk skyrockets once Sem 1 GPA drops below 2.0 or failed courses reach 3+",
      btn2aGpa: "Semester 1 GPA",
      btn2aFail: "Courses Failed",
      card2bTitle: "Daily Habits & Classroom Engagement",
      card2bSub: "Attendance, missed deadlines, and LMS activity consistently signal risk early",
      btn2bAtt: "Attendance",
      btn2bDead: "Missed Deadlines",
      btn2bAsgn: "Assignments",
      btn2bLms: "LMS Logins",
      btn2bLib: "Library Visits",
      card2cTitle: "The Financial Squeeze & Work Burden",
      card2cSub: "Low income combined with overdue tuition or heavy work hours compounds risk",
      btn2cInc: "Income × Tuition",
      btn2cWork: "Weekly Work Hours",
      card2dTitle: "Interactive Any-Factor Explorer",
      card2dSub: "Click any bar in Chapter 1 or pick a feature below to inspect its exact risk curve",
      lblExplorerSelect: "Inspecting Feature:",
      ch3Title: "When Two Problems Collide: 2D Risk Heatmaps",
      ch3Desc: "One setback is manageable, but overlapping disadvantages multiply dropout risk — and Tab 3 uncovers a classic Simpson's Paradox.",
      hmTab1: "GPA × Attendance Rate",
      hmTab2: "Family Income × Work Hours",
      hmTab3: "Stress × Mental Health Support (Plot Twist)",
      ch4Title: "Myth Busters: Factors People Expect to Matter — That Barely Do",
      ch4Desc: "Across gender, academic major, age, and nationality, dropout rates stay remarkably flat right around the 32.0% average.",
      myth1Title: "Gender",
      myth2Title: "Course Type (Major)",
      myth3Title: "Age Group",
      myth4Title: "Top Nationalities",
      transTitle: "Data Transparency Note: Nationality & Sample Scope",
      transDesc: "This dataset spans 15 nationalities (USA = 29,979 rows, ~30%), and U.S. vs non-U.S. students follow virtually identical dropout patterns. Click the button to verify USA-only live.",
      ch5Title: "Try It Yourself: Interactive Student Risk Simulator",
      ch5Desc: "Powered by a calibrated 8-factor logistic model trained on all 100,000 students (held-out ROC-AUC = 0.895). Drag sliders to see predicted risk and what drives it.",
      personaLabel: "Load a Student Persona:",
      personaHigh: "High-Risk Working Student",
      personaMid: "Borderline At-Risk Student",
      personaSafe: "Thriving Engaged Student",
      simWaterfallTitle: "Why this score? Factor-by-factor push vs. average student",
      baselineText: "32.0% avg",
      tierStrong: "Strong",
      tierModerate: "Moderate",
      tierWeak: "Weak",
      tierNegligible: "Negligible",
      tierFixed: "Fixed by Filter",
    }
  };

  // Application state
  const state = {
    lang: "zh",
    filters: {
      income: "all",
      studyMode: "all",
      courseType: "all",
      region: "all",
      tuition: "all",
      partTime: "all",
    },
    rankView: "top15",
    domain: "all",
    tab2a: "gpa1",
    tab2b: "attendance",
    tab2c: "income_tuition",
    explorerKey: "gpa_semester_1",
    heatmapTab: "gpa_att",
    sim: {
      gpa1: 2.3,
      units_failed: 2,
      attendance: 72,
      missed_deadlines: 3,
      income: 1,
      work_hours: 15,
      tuition: 1,
      stress: 6,
    }
  };

  // Reusable index buffer for filtered subset
  let filteredIdx = new Int32Array(N);
  let filteredCount = N;

  function applyFilters() {
    const f = state.filters;
    const incF = f.income === "all" ? -1 : Number(f.income);
    const smF = f.studyMode === "all" ? -1 : Number(f.studyMode);
    const ctF = f.courseType === "all" ? -1 : Number(f.courseType);
    const regF = f.region;
    const tuitF = f.tuition === "all" ? -1 : Number(f.tuition);
    const ptjF = f.partTime === "all" ? -1 : Number(f.partTime);

    const cInc = COLS.income;
    const cSm = COLS.study_mode;
    const cCt = COLS.course_type;
    const cUsa = COLS.is_usa;
    const cTuit = COLS.tuition;
    const cPtj = COLS.part_time_job;

    let k = 0;
    for (let i = 0; i < N; i++) {
      if (incF !== -1 && cInc[i] !== incF) continue;
      if (smF !== -1 && cSm[i] !== smF) continue;
      if (ctF !== -1 && cCt[i] !== ctF) continue;
      if (regF === "usa" && cUsa[i] !== 1) continue;
      if (regF === "nonusa" && cUsa[i] !== 0) continue;
      if (tuitF !== -1 && cTuit[i] !== tuitF) continue;
      if (ptjF !== -1 && cPtj[i] !== ptjF) continue;
      filteredIdx[k++] = i;
    }
    filteredCount = k;
  }

  function isUnfiltered() {
    const f = state.filters;
    return (
      f.income === "all" &&
      f.studyMode === "all" &&
      f.courseType === "all" &&
      f.region === "all" &&
      f.tuition === "all" &&
      f.partTime === "all"
    );
  }

  function fmtPct(rate, digits = 1) {
    return (rate * 100).toFixed(digits) + "%";
  }

  function fmtNum(num) {
    return num.toLocaleString("en-US");
  }

  function t(key) {
    return I18N[state.lang][key] || key;
  }

  function fname(feat) {
    return state.lang === "zh" ? feat.zh : feat.en;
  }

  function binLabel(b) {
    return state.lang === "zh" ? b.labelZh : b.labelEn;
  }

  // Compute live Pearson r on filteredIdx for a feature
  function computeFilteredPearson(feat) {
    if (isUnfiltered() && DATA.exact_stats.numeric[feat.key]) {
      return { r: DATA.exact_stats.numeric[feat.key].pearson_r, constant: false };
    }
    const n = filteredCount;
    if (n < 3) return { r: 0, constant: true };
    const arr = COLS[feat.col];
    const y = COLS.dropout;
    const scale = feat.scale;
    let sx = 0, sy = 0;
    for (let k = 0; k < n; k++) {
      const idx = filteredIdx[k];
      sx += arr[idx];
      sy += y[idx];
    }
    const mx = sx / n;
    const my = sy / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let k = 0; k < n; k++) {
      const idx = filteredIdx[k];
      const dx = arr[idx] - mx;
      const dy = y[idx] - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx <= 1e-9 || syy <= 1e-9) {
      return { r: 0, constant: true };
    }
    // Scale cancels out in Pearson r!
    void scale;
    return { r: sxy / Math.sqrt(sxx * syy), constant: false };
  }

  // Compute binned dropout stats on filteredIdx
  function computeBins(feat) {
    const bins = feat.bins.map((b) => ({
      label: binLabel(b),
      n: 0,
      dropouts: 0,
      rate: 0,
    }));
    const arr = COLS[feat.col];
    const y = COLS.dropout;
    const scale = feat.scale;
    const tests = feat.bins.map((b) => b.test);

    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      const val = scale === 1 ? arr[idx] : arr[idx] / scale;
      for (let b = 0; b < tests.length; b++) {
        if (tests[b](val)) {
          bins[b].n++;
          bins[b].dropouts += y[idx];
          break;
        }
      }
    }
    for (const b of bins) {
      b.rate = b.n > 0 ? b.dropouts / b.n : 0;
    }
    return bins;
  }

  // Tooltip manager
  const tooltipEl = document.getElementById("floatingTooltip");

  function showTooltip(evt, html) {
    tooltipEl.innerHTML = html;
    tooltipEl.classList.remove("hidden");
    positionTooltip(evt);
  }

  function positionTooltip(evt) {
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY + pad;
    if (x + rect.width > window.innerWidth - 10) {
      x = Math.max(10, evt.clientX - rect.width - pad);
    }
    if (y + rect.height > window.innerHeight - 10) {
      y = Math.max(10, evt.clientY - rect.height - pad);
    }
    tooltipEl.style.left = x + "px";
    tooltipEl.style.top = y + "px";
  }

  function hideTooltip() {
    tooltipEl.classList.add("hidden");
  }

  function bindTooltip(el, htmlBuilder) {
    el.addEventListener("mouseenter", (e) => showTooltip(e, htmlBuilder()));
    el.addEventListener("mousemove", positionTooltip);
    el.addEventListener("mouseleave", hideTooltip);
  }

  // SVG helper
  const SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (text !== null) el.textContent = text;
    return el;
  }

  // Render language labels for static DOM
  function applyStaticI18n() {
    const keys = [
      "brandBadge", "pageTitle", "pageSubtitle", "slicerBarTitle", "resetFiltersBtn",
      "lblFilterIncome", "lblFilterStudyMode", "lblFilterCourseType", "lblFilterRegion",
      "lblFilterTuition", "lblFilterPartTime", "emptyBannerTitle", "emptyBannerDesc", "emptyResetBtn",
      "kpi1Label", "kpi2Label", "kpi3Label", "kpi4Label",
      "ch1Title", "ch1Desc", "tabTop15", "tabAllFactors",
      "domAll", "domAcademic", "domHabits", "domMoney", "domWellbeing", "domDemo",
      "legTeal", "legCoral", "legGray", "storyBadge", "storyCardTitle",
      "ch2Title", "ch2Desc", "card2aTitle", "card2aSub", "btn2aGpa", "btn2aFail",
      "card2bTitle", "card2bSub", "btn2bAtt", "btn2bDead", "btn2bAsgn", "btn2bLms", "btn2bLib",
      "card2cTitle", "card2cSub", "btn2cInc", "btn2cWork",
      "card2dTitle", "card2dSub", "lblExplorerSelect",
      "ch3Title", "ch3Desc", "hmTab1", "hmTab2", "hmTab3",
      "ch4Title", "ch4Desc", "myth1Title", "myth2Title", "myth3Title", "myth4Title",
      "transTitle", "transDesc",
      "ch5Title", "ch5Desc", "personaLabel", "personaHigh", "personaMid", "personaSafe",
      "simWaterfallTitle"
    ];
    for (const id of keys) {
      const node = document.getElementById(id);
      if (node) node.textContent = t(id);
    }

    // Select option translations
    const setOpt = (selId, idx, text) => {
      const sel = document.getElementById(selId);
      if (sel && sel.options[idx]) sel.options[idx].textContent = text;
    };
    setOpt("filterIncome", 0, t("optAllIncome"));
    setOpt("filterStudyMode", 0, t("optAllMode"));
    setOpt("filterCourseType", 0, t("optAllCourse"));
    setOpt("filterRegion", 0, t("optAllRegion"));
    setOpt("filterRegion", 1, t("optUsaOnly"));
    setOpt("filterRegion", 2, t("optNonUsa"));
    setOpt("filterTuition", 0, t("optAllTuition"));
    setOpt("filterTuition", 1, t("optPaidTuition"));
    setOpt("filterTuition", 2, t("optOverdueTuition"));
    setOpt("filterPartTime", 0, t("optAllJob"));
    setOpt("filterPartTime", 1, t("optHasJob"));
    setOpt("filterPartTime", 2, t("optNoJob"));

    // Toggle indicator
    document.getElementById("langZhLabel").classList.toggle("lang-active", state.lang === "zh");
    document.getElementById("langEnLabel").classList.toggle("lang-active", state.lang === "en");

    populateExplorerDropdown();
  }

  function populateExplorerDropdown() {
    const sel = document.getElementById("explorerSelect");
    const prev = state.explorerKey;
    sel.innerHTML = "";
    for (const f of ALL_EXPLORER_FEATURES) {
      const opt = document.createElement("option");
      opt.value = f.key;
      opt.textContent = fname(f);
      sel.appendChild(opt);
    }
    sel.value = prev;
  }

  // Render Row 1: KPI Cards
  function renderKPIs() {
    const n = filteredCount;
    const pillText = document.getElementById("cohortPillText");
    pillText.textContent = state.lang === "zh"
      ? `当前样本：${fmtNum(n)} / ${fmtNum(N)} 人`
      : `Showing ${fmtNum(n)} / ${fmtNum(N)} students`;

    const emptyBanner = document.getElementById("emptyBanner");
    emptyBanner.classList.toggle("hidden", n > 0);

    const usaBtn = document.getElementById("toggleUsaQuickBtn");
    const isUsaOnly = state.filters.region === "usa";
    usaBtn.classList.toggle("active", isUsaOnly);
    usaBtn.textContent = isUsaOnly
      ? (state.lang === "zh" ? "✓ 已切换为仅 USA 学生 (点击恢复全部)" : "✓ Viewing USA Only (Click to show all 100k)")
      : (state.lang === "zh" ? "仅看美国 USA 学生 (29,979)" : "Filter to USA Only (29,979)");

    if (n === 0) {
      document.getElementById("kpi1Value").textContent = "—";
      document.getElementById("kpi1Sub").textContent = state.lang === "zh" ? "无匹配样本" : "No matching rows";
      document.getElementById("kpi1Gauge").innerHTML = "";
      document.getElementById("kpi2Value").textContent = "—";
      document.getElementById("kpi3Value").textContent = "—";
      document.getElementById("kpi4Value").textContent = "—";
      return;
    }

    const y = COLS.dropout;
    const gpa1 = COLS.gpa1;
    const uf = COLS.units_failed;
    const inc = COLS.income;

    let drops = 0;
    let gpaLowN = 0, gpaLowD = 0;
    let gpaHighN = 0, gpaHighD = 0;
    let incLowN = 0, incLowD = 0;
    let incHighN = 0, incHighD = 0;
    let redN = 0, redD = 0;

    for (let k = 0; k < n; k++) {
      const idx = filteredIdx[k];
      const d = y[idx];
      drops += d;
      const g = gpa1[idx]; // scaled * 50
      if (g < 75) { gpaLowN++; gpaLowD += d; } // < 1.5
      if (g >= 175) { gpaHighN++; gpaHighD += d; } // >= 3.5
      if (inc[idx] === 0) { incLowN++; incLowD += d; }
      if (inc[idx] === 2) { incHighN++; incHighD += d; }
      if (g < 100 || uf[idx] >= 4) { redN++; redD += d; }
    }

    const rate = drops / n;
    const diffPp = (rate - GLOBAL_RATE) * 100;
    const diffStr = (diffPp >= 0 ? "+" : "") + diffPp.toFixed(1) + (state.lang === "zh" ? " 个百分点" : " pp");

    document.getElementById("kpi1Value").textContent = fmtPct(rate, 1);
    document.getElementById("kpi1Sub").textContent = state.lang === "zh"
      ? `${fmtNum(drops)} / ${fmtNum(n)} 人退学 · 较全局 (${diffStr})`
      : `${fmtNum(drops)} / ${fmtNum(n)} dropped out · vs global (${diffStr})`;

    // Donut gauge
    const wrap = document.getElementById("kpi1Gauge");
    wrap.innerHTML = "";
    const svg = svgEl("svg", { viewBox: "0 0 74 74" });
    const r = 28, c = 2 * Math.PI * r;
    const color = rate > 0.36 ? "#e11d48" : (rate < 0.27 ? "#0d9488" : "#2563eb");
    svg.appendChild(svgEl("circle", { cx: 37, cy: 37, r, fill: "none", stroke: "#e2e8f0", "stroke-width": 8 }));
    svg.appendChild(svgEl("circle", {
      cx: 37, cy: 37, r, fill: "none", stroke: color, "stroke-width": 8,
      "stroke-dasharray": `${(rate * c).toFixed(1)} ${c.toFixed(1)}`,
      "stroke-linecap": "round",
      transform: "rotate(-90 37 37)"
    }));
    svg.appendChild(svgEl("text", {
      x: 37, y: 41, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a"
    }, fmtPct(rate, 0)));
    wrap.appendChild(svg);

    // KPI 2: Sem 1 GPA
    const gpaFeat = FEATURE_BY_KEY["gpa_semester_1"];
    const gpaStats = computeFilteredPearson(gpaFeat);
    document.getElementById("kpi2Value").textContent = `r = ${gpaStats.r.toFixed(2)}`;
    const lowGpaStr = gpaLowN > 0 ? fmtPct(gpaLowD / gpaLowN, 1) : "—";
    const highGpaStr = gpaHighN > 0 ? fmtPct(gpaHighD / gpaHighN, 1) : "—";
    document.getElementById("kpi2Sub").textContent = state.lang === "zh"
      ? `GPA < 1.5 退学率 ${lowGpaStr} vs 3.5+ 仅 ${highGpaStr}`
      : `GPA < 1.5: ${lowGpaStr} dropout vs 3.5+: ${highGpaStr}`;

    // KPI 3: Income gap
    if (incLowN > 0 && incHighN > 0) {
      const rL = incLowD / incLowN;
      const rH = incHighD / incHighN;
      const mult = rH > 0 ? (rL / rH).toFixed(2) + "×" : "—";
      const gapPp = ((rL - rH) * 100).toFixed(1);
      document.getElementById("kpi3Value").textContent = mult;
      document.getElementById("kpi3Sub").textContent = state.lang === "zh"
        ? `低收入 ${fmtPct(rL, 1)} vs 高收入 ${fmtPct(rH, 1)}（高出 ${gapPp} 个百分点）`
        : `Low ${fmtPct(rL, 1)} vs High ${fmtPct(rH, 1)} (+${gapPp} pp gap)`;
    } else {
      const onlyRate = incLowN > 0 ? fmtPct(incLowD / incLowN, 1) : (incHighN > 0 ? fmtPct(incHighD / incHighN, 1) : fmtPct(rate, 1));
      document.getElementById("kpi3Value").textContent = onlyRate;
      document.getElementById("kpi3Sub").textContent = state.lang === "zh"
        ? "当前筛选仅包含单一收入层级，重置筛选可对比差距"
        : "Single income tier active — reset Income filter to compare";
    }

    // KPI 4: Red-zone cohort
    const redRate = redN > 0 ? redD / redN : 0;
    const redShare = redN / n;
    const dropShare = drops > 0 ? redD / drops : 0;
    document.getElementById("kpi4Value").textContent = fmtPct(redRate, 1);
    document.getElementById("kpi4Sub").textContent = state.lang === "zh"
      ? `占当前学生 ${fmtPct(redShare, 1)}，却占全部退学人数的 ${fmtPct(dropShare, 1)}`
      : `${fmtPct(redShare, 1)} of cohort, yet accounts for ${fmtPct(dropShare, 1)} of all dropouts`;
  }

  // Chapter 1: Tornado Ranking Chart + Story Summary
  function renderChapter1() {
    const wrap = document.getElementById("tornadoChartWrap");
    wrap.innerHTML = "";

    if (filteredCount === 0) return;

    let items = FEATURES.map((f) => {
      const st = computeFilteredPearson(f);
      return { feat: f, r: st.r, absR: Math.abs(st.r), constant: st.constant };
    });

    if (state.domain !== "all") {
      items = items.filter((d) => d.feat.domain === state.domain);
    }
    items.sort((a, b) => b.absR - a.absR);

    if (state.rankView === "top15" && state.domain === "all") {
      items = items.slice(0, 15);
    }

    const rowH = 30;
    const topPad = 24;
    const botPad = 26;
    const leftPad = 195;
    const rightPad = 75;
    const width = 760;
    const plotW = width - leftPad - rightPad;
    const height = topPad + items.length * rowH + botPad;
    const zeroX = leftPad + plotW / 2;
    const maxR = 0.65;
    const xOf = (val) => zeroX + (Math.max(-maxR, Math.min(maxR, val)) / maxR) * (plotW / 2);

    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });

    // Negligible band |r| < 0.05
    const bandL = xOf(-0.05);
    const bandR = xOf(0.05);
    svg.appendChild(svgEl("rect", {
      x: bandL, y: topPad - 6, width: bandR - bandL, height: items.length * rowH + 8,
      fill: "#f1f5f9", rx: 4
    }));

    // Grid lines
    for (const tick of [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]) {
      const tx = xOf(tick);
      svg.appendChild(svgEl("line", {
        x1: tx, y1: topPad - 6, x2: tx, y2: topPad + items.length * rowH,
        stroke: tick === 0 ? "#475569" : "#e2e8f0",
        "stroke-width": tick === 0 ? 1.5 : 1,
        "stroke-dasharray": tick === 0 ? "none" : "3 3"
      }));
      svg.appendChild(svgEl("text", {
        x: tx, y: topPad + items.length * rowH + 16,
        "text-anchor": "middle", "font-size": 10.5, fill: "#64748b", "font-weight": 600
      }, tick === 0 ? "0" : (tick > 0 ? `+${tick.toFixed(1)}` : tick.toFixed(1))));
    }

    // Header direction annotations
    svg.appendChild(svgEl("text", {
      x: leftPad + plotW * 0.22, y: 14, "text-anchor": "middle",
      "font-size": 10.5, "font-weight": 700, fill: "#0f766e"
    }, state.lang === "zh" ? "← 降低退学风险 (保护)" : "← Lower Dropout Risk"));
    svg.appendChild(svgEl("text", {
      x: leftPad + plotW * 0.78, y: 14, "text-anchor": "middle",
      "font-size": 10.5, "font-weight": 700, fill: "#be123c"
    }, state.lang === "zh" ? "推高退学风险 (危险) →" : "Higher Dropout Risk →"));

    items.forEach((d, idx) => {
      const cy = topPad + idx * rowH;
      const isSelected = state.explorerKey === d.feat.key;

      // Alternating row tint or selection tint
      const bg = svgEl("rect", {
        x: 4, y: cy + 1, width: width - 8, height: rowH - 2, rx: 6,
        fill: isSelected ? "#eff6ff" : (idx % 2 === 0 ? "#ffffff" : "#f8fafc"),
        stroke: isSelected ? "#3b82f6" : "none",
        "stroke-width": isSelected ? 1.2 : 0,
        class: "interactive-bar"
      });
      svg.appendChild(bg);

      // Feature label
      const lbl = svgEl("text", {
        x: leftPad - 12, y: cy + 19, "text-anchor": "end",
        "font-size": 12, "font-weight": isSelected ? 800 : 600,
        fill: isSelected ? "#1d4ed8" : "#1e293b",
        class: "interactive-bar"
      }, fname(d.feat));
      svg.appendChild(lbl);

      let barColor = "#94a3b8";
      if (!d.constant && d.absR >= 0.05) {
        barColor = d.r < 0 ? "#0d9488" : "#e11d48";
      }

      const xStart = d.r >= 0 ? zeroX : xOf(d.r);
      const barW = Math.max(2, Math.abs(xOf(d.r) - zeroX));

      const bar = svgEl("rect", {
        x: xStart, y: cy + 6, width: barW, height: rowH - 12, rx: 4,
        fill: barColor,
        class: "interactive-bar"
      });
      svg.appendChild(bar);

      // Value label
      const valText = d.constant ? t("tierFixed") : (d.r >= 0 ? `+${d.r.toFixed(3)}` : d.r.toFixed(3));
      const valX = d.r >= 0 ? xStart + barW + 6 : xStart - 6;
      const valAnchor = d.r >= 0 ? "start" : "end";
      const valNode = svgEl("text", {
        x: valX, y: cy + 19, "text-anchor": valAnchor,
        "font-size": 11, "font-weight": 700,
        fill: d.constant ? "#64748b" : (d.absR >= 0.05 ? barColor : "#64748b"),
        class: "interactive-bar"
      }, valText);
      svg.appendChild(valNode);

      // Interaction handler on a transparent overlay per row for snappy hover/click
      const hit = svgEl("rect", {
        x: 4, y: cy + 1, width: width - 8, height: rowH - 2,
        fill: "transparent", class: "interactive-bar"
      });
      hit.addEventListener("click", () => {
        state.explorerKey = d.feat.key;
        document.getElementById("explorerSelect").value = d.feat.key;
        renderChapter1();
        renderCard2D();
      });
      bindTooltip(hit, () => {
        const tier = d.constant
          ? t("tierFixed")
          : (d.absR >= 0.25 ? t("tierStrong") : (d.absR >= 0.12 ? t("tierModerate") : (d.absR >= 0.05 ? t("tierWeak") : t("tierNegligible"))));
        const bins = computeBins(d.feat).filter((b) => b.n > 0);
        const lowB = bins[0];
        const highB = bins[bins.length - 1];
        const compareLine = (lowB && highB && bins.length >= 2)
          ? `<div class="tt-muted">${lowB.label}: <b>${fmtPct(lowB.rate, 1)}</b> vs ${highB.label}: <b>${fmtPct(highB.rate, 1)}</b></div>`
          : "";
        return `
          <div class="tt-title">${fname(d.feat)}</div>
          <div class="tt-row"><span>Pearson r:</span><b>${d.constant ? "N/A" : (d.r >= 0 ? "+" : "") + d.r.toFixed(4)}</b></div>
          <div class="tt-row"><span>${state.lang === "zh" ? "相关强度:" : "Strength:"}</span><b>${tier}</b></div>
          ${compareLine}
          <div class="tt-muted">${state.lang === "zh" ? "点击在下方第 2 章查看详细分段曲线" : "Click to inspect binned curve in Chapter 2"}</div>
        `;
      });
      svg.appendChild(hit);
    });

    wrap.appendChild(svg);

    // Update 30-Second Executive Story Card
    renderStoryPillars();
  }

  function renderStoryPillars() {
    const container = document.getElementById("storyPillars");
    const gpaR = computeFilteredPearson(FEATURE_BY_KEY["gpa_semester_1"]).r;
    const failR = computeFilteredPearson(FEATURE_BY_KEY["units_failed"]).r;
    const attR = computeFilteredPearson(FEATURE_BY_KEY["attendance_rate"]).r;
    const incBins = computeBins(FEATURE_BY_KEY["family_income_ordinal"]);
    const lowInc = incBins[0] && incBins[0].n > 0 ? fmtPct(incBins[0].rate, 1) : "—";
    const highInc = incBins[2] && incBins[2].n > 0 ? fmtPct(incBins[2].rate, 1) : "—";

    const pillars = state.lang === "zh" ? [
      {
        cls: "p-red",
        title: `1. 学业成绩是绝对第一信号 (r = ${gpaR.toFixed(2)} / +${failR.toFixed(2)})`,
        desc: "第一学期 GPA 与挂科门数决定力最强。GPA 低于 1.5 时几乎 9 成退学，而高于 3.5 几乎不会退学。"
      },
      {
        cls: "p-teal",
        title: `2. 日常学习习惯紧随其后 (出勤 r = ${attR.toFixed(2)})`,
        desc: "出勤率低于 50%、频繁错过作业截止日期、很少登录系统或去图书馆，都是成绩滑坡前的早期信号。"
      },
      {
        cls: "p-amber",
        title: `3. 家庭经济与打工形成持续挤压 (${lowInc} vs ${highInc})`,
        desc: "低收入学生退学率高达高收入学生的 2 倍以上；如果再叠加欠缴学费或每周打工超过 20 小时，风险进一步翻倍。"
      },
      {
        cls: "p-gray",
        title: "4. 性别、专业、年龄与国籍几乎不影响退学",
        desc: "所有性别、专业大类、年龄段和国家的退学率都贴近 32% 平均线——真正决定去留的是成绩、投入度与经济支持。"
      }
    ] : [
      {
        cls: "p-red",
        title: `1. Early Academic Performance Dominates (r = ${gpaR.toFixed(2)} / +${failR.toFixed(2)})`,
        desc: "Semester 1 GPA and courses failed are the #1 predictors. Below 1.5 GPA, dropout nears 90%; above 3.5, it drops near 2%."
      },
      {
        cls: "p-teal",
        title: `2. Daily Engagement Habits Signal Trouble Early (r = ${attR.toFixed(2)})`,
        desc: "Low attendance (<50%), missed deadlines, low assignment submission, and low LMS/library activity track dropout steadily."
      },
      {
        cls: "p-amber",
        title: `3. The Financial & Work Squeeze (${lowInc} vs ${highInc})`,
        desc: "Low-income students drop out at over 2× the rate of high-income peers — worsened sharply by overdue tuition or 20+ work hours/week."
      },
      {
        cls: "p-gray",
        title: "4. Gender, Major, Age & Nationality Barely Matter",
        desc: "Dropout stays flat near ~32% across demographics and majors. Actionable academic and financial support matters far more."
      }
    ];

    container.innerHTML = pillars.map((p) => `
      <div class="pillar-box ${p.cls}">
        <div class="pillar-title">${p.title}</div>
        <div class="pillar-desc">${p.desc}</div>
      </div>
    `).join("");
  }

  // Shared Binned Bar + Trend Line Chart (with 32% baseline & danger threshold coloring)
  function renderBinnedChart(containerId, feat, options = {}) {
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = "";
    if (filteredCount === 0) return null;

    const bins = computeBins(feat);
    const width = 580;
    const height = 275;
    const padL = 48, padR = 20, padT = 26, padB = 56;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxRate = Math.max(0.55, ...bins.map((b) => b.rate * 1.15));
    const yMax = Math.min(1.0, Math.ceil(maxRate * 10) / 10);
    const yOf = (r) => padT + plotH - (r / yMax) * plotH;

    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });

    // Horizontal gridlines
    const step = yMax > 0.6 ? 0.2 : 0.1;
    for (let v = 0; v <= yMax + 0.001; v += step) {
      const y = yOf(v);
      svg.appendChild(svgEl("line", {
        x1: padL, y1: y, x2: width - padR, y2: y,
        stroke: "#e2e8f0", "stroke-width": 1
      }));
      svg.appendChild(svgEl("text", {
        x: padL - 8, y: y + 4, "text-anchor": "end",
        "font-size": 10.5, fill: "#64748b", "font-weight": 600
      }, Math.round(v * 100) + "%"));
    }

    // 32% global baseline
    const baseY = yOf(GLOBAL_RATE);
    svg.appendChild(svgEl("line", {
      x1: padL, y1: baseY, x2: width - padR, y2: baseY,
      stroke: "#475569", "stroke-width": 1.4, "stroke-dasharray": "5 4"
    }));
    svg.appendChild(svgEl("text", {
      x: width - padR - 2, y: baseY - 5, "text-anchor": "end",
      "font-size": 10, "font-weight": 700, fill: "#475569"
    }, t("baselineText")));

    const slotW = plotW / bins.length;
    const barW = Math.min(54, slotW * 0.56);
    const pts = [];

    bins.forEach((b, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const by = yOf(b.rate);
      const bh = Math.max(0, yOf(0) - by);
      pts.push({ x: cx, y: by, b });

      // Semantic color based on rate relative to baseline
      let fill = "#3b82f6";
      if (b.n === 0) fill = "#cbd5e1";
      else if (b.rate >= 0.45) fill = "#e11d48";
      else if (b.rate >= 0.34) fill = "#f59e0b";
      else if (b.rate <= 0.22) fill = "#0d9488";
      else fill = "#64748b";

      // Subtle background sample-share bar at bottom if requested
      if (options.showShare && filteredCount > 0) {
        const shareH = (b.n / filteredCount) * plotH * 0.65;
        svg.appendChild(svgEl("rect", {
          x: cx - barW / 2 - 4, y: yOf(0) - shareH, width: barW + 8, height: shareH,
          fill: "#e2e8f0", opacity: 0.45, rx: 3
        }));
      }

      const rect = svgEl("rect", {
        x: cx - barW / 2, y: by, width: barW, height: bh,
        fill, rx: 5, class: "interactive-bar"
      });
      bindTooltip(rect, () => `
        <div class="tt-title">${fname(feat)}: ${b.label}</div>
        <div class="tt-row"><span>${state.lang === "zh" ? "退学率:" : "Dropout Rate:"}</span><b>${b.n > 0 ? fmtPct(b.rate, 1) : "—"}</b></div>
        <div class="tt-row"><span>${state.lang === "zh" ? "样本人数:" : "Students:"}</span><b>${fmtNum(b.n)} (${filteredCount > 0 ? fmtPct(b.n / filteredCount, 1) : "0%"})</b></div>
        <div class="tt-row"><span>${state.lang === "zh" ? "退学人数:" : "Dropouts:"}</span><b>${fmtNum(b.dropouts)}</b></div>
      `);
      svg.appendChild(rect);

      // Value label above bar
      if (b.n > 0) {
        svg.appendChild(svgEl("text", {
          x: cx, y: Math.max(padT + 10, by - 7), "text-anchor": "middle",
          "font-size": 11.5, "font-weight": 800, fill: "#0f172a"
        }, fmtPct(b.rate, 1)));
      }

      // X-axis label
      svg.appendChild(svgEl("text", {
        x: cx, y: height - padB + 18, "text-anchor": "middle",
        "font-size": 11, "font-weight": 600, fill: "#334155"
      }, b.label));
      svg.appendChild(svgEl("text", {
        x: cx, y: height - padB + 33, "text-anchor": "middle",
        "font-size": 9.5, fill: "#64748b"
      }, `n=${fmtNum(b.n)}`));
    });

    // Connecting trend line across populated bins
    const validPts = pts.filter((p) => p.b.n > 0);
    if (validPts.length >= 2) {
      const dPath = validPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
      svg.appendChild(svgEl("path", {
        d: dPath, fill: "none", stroke: "#0f172a", "stroke-width": 2, opacity: 0.7
      }));
      for (const p of validPts) {
        svg.appendChild(svgEl("circle", {
          cx: p.x, cy: p.y, r: 3.5, fill: "#ffffff", stroke: "#0f172a", "stroke-width": 2
        }));
      }
    }

    wrap.appendChild(svg);
    return bins;
  }

  // Card 2A
  function renderCard2A() {
    const feat = FEATURE_BY_KEY[state.tab2a === "gpa1" ? "gpa_semester_1" : "units_failed"];
    const bins = renderBinnedChart("chart2a", feat);
    const callout = document.getElementById("callout2a");
    if (!bins) { callout.textContent = ""; return; }
    const valid = bins.filter((b) => b.n > 0);
    if (valid.length >= 2) {
      const b0 = valid[0];
      const bLast = valid[valid.length - 1];
      callout.textContent = state.tab2a === "gpa1"
        ? (state.lang === "zh"
          ? `关键发现：GPA 在 ${b0.label} 区间退学率高达 ${fmtPct(b0.rate, 1)}，而 ${bLast.label} 仅 ${fmtPct(bLast.rate, 1)}，相差超过 ${((b0.rate - bLast.rate) * 100).toFixed(0)} 个百分点。`
          : `Takeaway: Students with GPA ${b0.label} drop out at ${fmtPct(b0.rate, 1)} vs just ${fmtPct(bLast.rate, 1)} at ${bLast.label}.`)
        : (state.lang === "zh"
          ? `关键发现：零挂科学生退学率仅 ${fmtPct(b0.rate, 1)}，每多挂 1 门课退学率平均上升约 10 个百分点，${bLast.label} 达到 ${fmtPct(bLast.rate, 1)}。`
          : `Takeaway: 0 failed courses = ${fmtPct(b0.rate, 1)} dropout; each failed course adds ~10 pp, reaching ${fmtPct(bLast.rate, 1)} at ${bLast.label}.`);
    }
  }

  // Card 2B
  function renderCard2B() {
    const map = {
      attendance: "attendance_rate",
      missed_deadlines: "missed_deadlines",
      assignments: "assignments_submitted_rate",
      lms: "lms_logins_per_week",
      library: "library_visits_per_month"
    };
    const feat = FEATURE_BY_KEY[map[state.tab2b]];
    const bins = renderBinnedChart("chart2b", feat);
    const callout = document.getElementById("callout2b");
    if (!bins) { callout.textContent = ""; return; }
    const valid = bins.filter((b) => b.n > 0);
    if (valid.length >= 2) {
      const first = valid[0], last = valid[valid.length - 1];
      const maxB = valid.reduce((a, b) => (b.rate > a.rate ? b : a));
      const minB = valid.reduce((a, b) => (b.rate < a.rate ? b : a));
      callout.textContent = state.lang === "zh"
        ? `习惯对比：${maxB.label} 组退学率 ${fmtPct(maxB.rate, 1)} vs ${minB.label} 组 ${fmtPct(minB.rate, 1)}（极差 ${((maxB.rate - minB.rate) * 100).toFixed(1)} 个百分点）。`
        : `Contrast: ${maxB.label} has ${fmtPct(maxB.rate, 1)} dropout vs ${minB.label} at ${fmtPct(minB.rate, 1)} (${((maxB.rate - minB.rate) * 100).toFixed(1)} pp gap).`;
      void first; void last;
    }
  }

  // Card 2C: Income x Tuition grouped bars OR Weekly Work Hours
  function renderCard2C() {
    const callout = document.getElementById("callout2c");
    if (state.tab2c === "work_hours") {
      const bins = renderBinnedChart("chart2c", FEATURE_BY_KEY["weekly_work_hours"]);
      if (bins) {
        const valid = bins.filter((b) => b.n > 0);
        if (valid.length >= 2) {
          const b0 = valid[0], bLast = valid[valid.length - 1];
          callout.textContent = state.lang === "zh"
            ? `打工挤压：${b0.label} 退学率 ${fmtPct(b0.rate, 1)}，随着每周打工增至 ${bLast.label}，退学率升至 ${fmtPct(bLast.rate, 1)}。`
            : `Work Load: ${b0.label} dropout is ${fmtPct(b0.rate, 1)}, rising steadily to ${fmtPct(bLast.rate, 1)} at ${bLast.label}.`;
        }
      }
      return;
    }

    // Grouped bars: Income (Low, Middle, High) x Tuition (Paid vs Overdue)
    const wrap = document.getElementById("chart2c");
    wrap.innerHTML = "";
    if (filteredCount === 0) { callout.textContent = ""; return; }

    const groups = [0, 1, 2].map((incVal) => ({
      incVal,
      label: state.lang === "zh"
        ? ["低收入 (Low)", "中等收入 (Mid)", "高收入 (High)"][incVal]
        : ["Low Income", "Middle Income", "High Income"][incVal],
      paid: { n: 0, d: 0 },
      overdue: { n: 0, d: 0 }
    }));

    const cInc = COLS.income;
    const cTuit = COLS.tuition;
    const y = COLS.dropout;
    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      const g = groups[cInc[idx]];
      const target = cTuit[idx] === 1 ? g.paid : g.overdue;
      target.n++;
      target.d += y[idx];
    }

    const width = 580, height = 275;
    const padL = 48, padR = 20, padT = 34, padB = 46;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yMax = 0.65;
    const yOf = (r) => padT + plotH - (r / yMax) * plotH;

    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });

    // Legend at top
    svg.appendChild(svgEl("rect", { x: padL, y: 6, width: 12, height: 12, rx: 3, fill: "#0d9488" }));
    svg.appendChild(svgEl("text", { x: padL + 18, y: 16, "font-size": 11, "font-weight": 700, fill: "#334155" },
      state.lang === "zh" ? "学费按时缴清" : "Tuition Up to Date"));
    svg.appendChild(svgEl("rect", { x: padL + 150, y: 6, width: 12, height: 12, rx: 3, fill: "#e11d48" }));
    svg.appendChild(svgEl("text", { x: padL + 168, y: 16, "font-size": 11, "font-weight": 700, fill: "#334155" },
      state.lang === "zh" ? "学费存在欠费" : "Tuition Overdue"));

    for (let v = 0; v <= 0.61; v += 0.15) {
      const py = yOf(v);
      svg.appendChild(svgEl("line", { x1: padL, y1: py, x2: width - padR, y2: py, stroke: "#e2e8f0" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: py + 4, "text-anchor": "end", "font-size": 10.5, fill: "#64748b", "font-weight": 600 }, Math.round(v * 100) + "%"));
    }

    const baseY = yOf(GLOBAL_RATE);
    svg.appendChild(svgEl("line", { x1: padL, y1: baseY, x2: width - padR, y2: baseY, stroke: "#475569", "stroke-width": 1.3, "stroke-dasharray": "5 4" }));
    svg.appendChild(svgEl("text", { x: width - padR, y: baseY - 5, "text-anchor": "end", "font-size": 10, "font-weight": 700, fill: "#475569" }, t("baselineText")));

    const slotW = plotW / 3;
    const barW = 46;
    groups.forEach((g, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const rPaid = g.paid.n > 0 ? g.paid.d / g.paid.n : 0;
      const rOver = g.overdue.n > 0 ? g.overdue.d / g.overdue.n : 0;

      const drawSubBar = (xCenter, stat, rate, color, statusLabel) => {
        const by = yOf(rate);
        const bh = Math.max(0, yOf(0) - by);
        const rect = svgEl("rect", {
          x: xCenter - barW / 2, y: by, width: barW, height: bh,
          fill: stat.n > 0 ? color : "#cbd5e1", rx: 5, class: "interactive-bar"
        });
        bindTooltip(rect, () => `
          <div class="tt-title">${g.label} · ${statusLabel}</div>
          <div class="tt-row"><span>${state.lang === "zh" ? "退学率:" : "Dropout:"}</span><b>${stat.n > 0 ? fmtPct(rate, 1) : "—"}</b></div>
          <div class="tt-row"><span>${state.lang === "zh" ? "人数:" : "Students:"}</span><b>${fmtNum(stat.n)}</b></div>
        `);
        svg.appendChild(rect);
        if (stat.n > 0) {
          svg.appendChild(svgEl("text", {
            x: xCenter, y: by - 6, "text-anchor": "middle",
            "font-size": 11.5, "font-weight": 800, fill: "#0f172a"
          }, fmtPct(rate, 1)));
        }
      };

      drawSubBar(cx - barW / 2 - 5, g.paid, rPaid, "#0d9488", state.lang === "zh" ? "学费已缴清" : "Tuition Paid");
      drawSubBar(cx + barW / 2 + 5, g.overdue, rOver, "#e11d48", state.lang === "zh" ? "学费欠费" : "Tuition Overdue");

      svg.appendChild(svgEl("text", {
        x: cx, y: height - 16, "text-anchor": "middle",
        "font-size": 11.5, "font-weight": 700, fill: "#1e293b"
      }, g.label));
    });

    wrap.appendChild(svg);

    const lowOver = groups[0].overdue.n > 0 ? fmtPct(groups[0].overdue.d / groups[0].overdue.n, 1) : "—";
    const highPaid = groups[2].paid.n > 0 ? fmtPct(groups[2].paid.d / groups[2].paid.n, 1) : "—";
    callout.textContent = state.lang === "zh"
      ? `双重挤压：低收入且学费欠费的学生退学率高达 ${lowOver}，是高收入且缴清学费学生 (${highPaid}) 的近 3 倍！`
      : `Double Squeeze: Low-income students with overdue tuition drop out at ${lowOver} vs ${highPaid} for high-income paid students.`;
  }

  // Card 2D: Any-Factor Explorer
  function renderCard2D() {
    const feat = FEATURE_BY_KEY[state.explorerKey] || FEATURES[0];
    const bins = renderBinnedChart("chart2d", feat, { showShare: true });
    const callout = document.getElementById("callout2d");
    if (!bins) { callout.textContent = ""; return; }
    const valid = bins.filter((b) => b.n > 0);
    if (valid.length >= 2) {
      const maxB = valid.reduce((a, b) => (b.rate > a.rate ? b : a));
      const minB = valid.reduce((a, b) => (b.rate < a.rate ? b : a));
      const spreadPp = ((maxB.rate - minB.rate) * 100).toFixed(1);
      const rInfo = feat.type !== "cat" ? ` · r = ${computeFilteredPearson(feat).r.toFixed(3)}` : "";
      callout.textContent = state.lang === "zh"
        ? `【${fname(feat)}】最高风险段 (${maxB.label}: ${fmtPct(maxB.rate, 1)}) 与最低段 (${minB.label}: ${fmtPct(minB.rate, 1)}) 相差 ${spreadPp} 个百分点${rInfo}。`
        : `[${fname(feat)}] Highest group (${maxB.label}: ${fmtPct(maxB.rate, 1)}) vs lowest (${minB.label}: ${fmtPct(minB.rate, 1)}) = ${spreadPp} pp spread${rInfo}.`;
    }
  }

  // Chapter 3: 2D Heatmaps
  function renderHeatmaps() {
    const container = document.getElementById("heatmapContainer");
    const story = document.getElementById("heatmapStory");
    container.innerHTML = "";
    if (filteredCount === 0) {
      story.innerHTML = "";
      return;
    }

    let rowDef, colDef, rowTitle, colTitle;
    if (state.heatmapTab === "gpa_att") {
      rowTitle = state.lang === "zh" ? "第一学期 GPA (纵轴)" : "Semester 1 GPA";
      colTitle = state.lang === "zh" ? "课堂出勤率 (横轴)" : "Attendance Rate";
      rowDef = [
        { label: "< 1.5", col: "gpa1", scale: 50, test: (v) => v < 1.5 },
        { label: "1.5–2.0", col: "gpa1", scale: 50, test: (v) => v >= 1.5 && v < 2.0 },
        { label: "2.0–2.5", col: "gpa1", scale: 50, test: (v) => v >= 2.0 && v < 2.5 },
        { label: "2.5–3.0", col: "gpa1", scale: 50, test: (v) => v >= 2.5 && v < 3.0 },
        { label: "3.0+", col: "gpa1", scale: 50, test: (v) => v >= 3.0 },
      ];
      colDef = [
        { label: "< 50%", col: "attendance", scale: 1, test: (v) => v < 50 },
        { label: "50–65%", col: "attendance", scale: 1, test: (v) => v >= 50 && v < 65 },
        { label: "65–80%", col: "attendance", scale: 1, test: (v) => v >= 65 && v < 80 },
        { label: "80–90%", col: "attendance", scale: 1, test: (v) => v >= 80 && v < 90 },
        { label: "90%+", col: "attendance", scale: 1, test: (v) => v >= 90 },
      ];
    } else if (state.heatmapTab === "inc_work") {
      rowTitle = state.lang === "zh" ? "家庭收入 (纵轴)" : "Family Income";
      colTitle = state.lang === "zh" ? "每周打工时长 (横轴)" : "Weekly Work Hours";
      rowDef = [
        { label: state.lang === "zh" ? "低收入 (Low)" : "Low Income", col: "income", scale: 1, test: (v) => v === 0 },
        { label: state.lang === "zh" ? "中等收入 (Mid)" : "Middle Income", col: "income", scale: 1, test: (v) => v === 1 },
        { label: state.lang === "zh" ? "高收入 (High)" : "High Income", col: "income", scale: 1, test: (v) => v === 2 },
      ];
      colDef = [
        { label: "0h", col: "work_hours", scale: 1, test: (v) => v === 0 },
        { label: "1–10h", col: "work_hours", scale: 1, test: (v) => v > 0 && v <= 10 },
        { label: "11–20h", col: "work_hours", scale: 1, test: (v) => v > 10 && v <= 20 },
        { label: "21–30h", col: "work_hours", scale: 1, test: (v) => v > 20 && v <= 30 },
        { label: "31–40h", col: "work_hours", scale: 1, test: (v) => v > 30 },
      ];
    } else {
      rowTitle = state.lang === "zh" ? "压力等级 (纵轴)" : "Stress Level";
      colTitle = state.lang === "zh" ? "是否使用心理支持 (横轴)" : "Mental Health Support";
      rowDef = [
        { label: state.lang === "zh" ? "低压力 (1–3)" : "Low Stress (1–3)", col: "stress", scale: 1, test: (v) => v <= 3 },
        { label: state.lang === "zh" ? "中等压力 (4–7)" : "Mid Stress (4–7)", col: "stress", scale: 1, test: (v) => v >= 4 && v <= 7 },
        { label: state.lang === "zh" ? "高压力 (8–10)" : "High Stress (8–10)", col: "stress", scale: 1, test: (v) => v >= 8 },
      ];
      colDef = [
        { label: state.lang === "zh" ? "未使用心理支持 (No)" : "No Support (0)", col: "mh_support", scale: 1, test: (v) => v === 0 },
        { label: state.lang === "zh" ? "有使用心理支持 (Yes)" : "Uses Support (1)", col: "mh_support", scale: 1, test: (v) => v === 1 },
      ];
    }

    const R = rowDef.length, C = colDef.length;
    const grid = Array.from({ length: R }, () =>
      Array.from({ length: C }, () => ({ n: 0, d: 0 }))
    );

    const rArr = COLS[rowDef[0].col];
    const cArr = COLS[colDef[0].col];
    const rScale = rowDef[0].scale;
    const cScale = colDef[0].scale;
    const y = COLS.dropout;

    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      const rv = rScale === 1 ? rArr[idx] : rArr[idx] / rScale;
      const cv = cScale === 1 ? cArr[idx] : cArr[idx] / cScale;
      let ri = -1, ci = -1;
      for (let r = 0; r < R; r++) if (rowDef[r].test(rv)) { ri = r; break; }
      for (let c = 0; c < C; c++) if (colDef[c].test(cv)) { ci = c; break; }
      if (ri !== -1 && ci !== -1) {
        grid[ri][ci].n++;
        grid[ri][ci].d += y[idx];
      }
    }

    // Color scale from teal (0.05) -> amber (0.35) -> deep crimson (0.85)
    function heatColor(rate) {
      const tNorm = Math.max(0, Math.min(1, (rate - 0.05) / 0.80));
      let r, g, b;
      if (tNorm < 0.45) {
        const u = tNorm / 0.45;
        r = Math.round(20 + u * (251 - 20));
        g = Math.round(184 + u * (191 - 184));
        b = Math.round(166 + u * (36 - 166));
      } else {
        const u = (tNorm - 0.45) / 0.55;
        r = Math.round(251 + u * (225 - 251));
        g = Math.round(191 + u * (29 - 191));
        b = Math.round(36 + u * (72 - 36));
      }
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return { bg: `rgb(${r},${g},${b})`, fg: lum < 0.56 ? "#ffffff" : "#0f172a" };
    }

    const leftPad = 145, topPad = 48, cellW = C === 2 ? 165 : 96, cellH = 54;
    const rightPad = state.heatmapTab === "stress_mh" ? 115 : 20;
    const width = leftPad + C * cellW + rightPad;
    const height = topPad + R * cellH + 24;

    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });

    svg.appendChild(svgEl("text", {
      x: leftPad + (C * cellW) / 2, y: 16, "text-anchor": "middle",
      "font-size": 11.5, "font-weight": 800, fill: "#475569"
    }, colTitle));
    svg.appendChild(svgEl("text", {
      x: leftPad - 10, y: 20, "text-anchor": "end",
      "font-size": 11, "font-weight": 800, fill: "#475569"
    }, rowTitle));

    for (let c = 0; c < C; c++) {
      svg.appendChild(svgEl("text", {
        x: leftPad + c * cellW + cellW / 2, y: topPad - 10,
        "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#1e293b"
      }, colDef[c].label));
    }

    if (state.heatmapTab === "stress_mh") {
      svg.appendChild(svgEl("text", {
        x: leftPad + C * cellW + 58, y: topPad - 10,
        "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#2563eb"
      }, state.lang === "zh" ? "支持使用率" : "Support Rate"));
    }

    for (let r = 0; r < R; r++) {
      const cy = topPad + r * cellH;
      svg.appendChild(svgEl("text", {
        x: leftPad - 10, y: cy + cellH / 2 + 4,
        "text-anchor": "end", "font-size": 11.5, "font-weight": 700, fill: "#1e293b"
      }, rowDef[r].label));

      for (let c = 0; c < C; c++) {
        const cell = grid[r][c];
        const rate = cell.n > 0 ? cell.d / cell.n : 0;
        const colors = cell.n > 0 ? heatColor(rate) : { bg: "#e2e8f0", fg: "#64748b" };
        const cx = leftPad + c * cellW;

        const rect = svgEl("rect", {
          x: cx + 3, y: cy + 3, width: cellW - 6, height: cellH - 6, rx: 8,
          fill: colors.bg, class: "interactive-bar"
        });
        bindTooltip(rect, () => `
          <div class="tt-title">${rowDef[r].label} × ${colDef[c].label}</div>
          <div class="tt-row"><span>${state.lang === "zh" ? "退学率:" : "Dropout Rate:"}</span><b>${cell.n > 0 ? fmtPct(rate, 1) : "—"}</b></div>
          <div class="tt-row"><span>${state.lang === "zh" ? "人数:" : "Students:"}</span><b>${fmtNum(cell.n)}</b></div>
          <div class="tt-row"><span>${state.lang === "zh" ? "退学人数:" : "Dropouts:"}</span><b>${fmtNum(cell.d)}</b></div>
        `);
        svg.appendChild(rect);

        svg.appendChild(svgEl("text", {
          x: cx + cellW / 2, y: cy + cellH / 2 + 2,
          "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: colors.fg,
          "pointer-events": "none"
        }, cell.n > 0 ? fmtPct(rate, 1) : "—"));

        svg.appendChild(svgEl("text", {
          x: cx + cellW / 2, y: cy + cellH / 2 + 17,
          "text-anchor": "middle", "font-size": 9.5, "font-weight": 600, fill: colors.fg, opacity: 0.85,
          "pointer-events": "none"
        }, `n=${fmtNum(cell.n)}`));
      }

      // Show support utilization % per stress tier on tab 3
      if (state.heatmapTab === "stress_mh") {
        const rowTot = grid[r][0].n + grid[r][1].n;
        const supPct = rowTot > 0 ? grid[r][1].n / rowTot : 0;
        svg.appendChild(svgEl("rect", {
          x: leftPad + C * cellW + 10, y: cy + 11, width: 96, height: 32, rx: 8,
          fill: "#dbeafe"
        }));
        svg.appendChild(svgEl("text", {
          x: leftPad + C * cellW + 58, y: cy + 31, "text-anchor": "middle",
          "font-size": 12.5, "font-weight": 800, fill: "#1d4ed8"
        }, rowTot > 0 ? fmtPct(supPct, 1) : "—"));
      }
    }

    container.appendChild(svg);

    // Contextual story box
    if (state.heatmapTab === "gpa_att") {
      const topLeft = grid[0][0].n > 0 ? fmtPct(grid[0][0].d / grid[0][0].n, 1) : "—";
      const botRight = grid[R - 1][C - 1].n > 0 ? fmtPct(grid[R - 1][C - 1].d / grid[R - 1][C - 1].n, 1) : "—";
      story.innerHTML = state.lang === "zh" ? `
        <h4>双因素叠加效应：学业 + 出勤</h4>
        <p>当 <b>GPA 低于 1.5 且出勤率低于 50%</b>（左上角最深红区域）时，退学率飙升至 <b>${topLeft}</b>；而只要 GPA ≥ 3.0 且保持 90%+ 出勤（右下角深绿区），退学率仅为 <b>${botRight}</b>。</p>
        <p>更重要的是，即使在中等 GPA (2.0–2.5) 群体中，保持高出勤率也能显著把风险压回到安全线以下。</p>
      ` : `
        <h4>Compounding Academic + Attendance Risk</h4>
        <p>Students in the top-left corner (<b>GPA &lt; 1.5 &amp; Attendance &lt; 50%</b>) face a staggering <b>${topLeft}</b> dropout rate, vs only <b>${botRight}</b> in the bottom-right corner.</p>
        <p>Notice that within every GPA band, higher attendance consistently pulls dropout risk down.</p>
      `;
    } else if (state.heatmapTab === "inc_work") {
      const lowHeavy = grid[0][C - 1].n > 0 ? fmtPct(grid[0][C - 1].d / grid[0][C - 1].n, 1) : "—";
      const highZero = grid[R - 1][0].n > 0 ? fmtPct(grid[R - 1][0].d / grid[R - 1][0].n, 1) : "—";
      story.innerHTML = state.lang === "zh" ? `
        <h4>阶梯式经济风险矩阵</h4>
        <p>从右上到左下呈现出非常规则的风险对角线：<b>高收入且不打工</b>的学生退学率仅 <b>${highZero}</b>，而<b>低收入且每周打工 31–40 小时</b>的学生退学率达到 <b>${lowHeavy}</b>。</p>
        <p>提示：即使同样每周打工 21–30 小时，低收入学生的退学率依然远高于高收入学生，说明家庭缓冲垫起到巨大保护作用。</p>
      ` : `
        <h4>The Financial-Work Diagonal</h4>
        <p>Risk rises smoothly from high-income non-working students (<b>${highZero}</b>) to low-income students working 31–40h/week (<b>${lowHeavy}</b>).</p>
        <p>Across every work-hour bracket, family income creates a ~20+ percentage point buffer.</p>
      `;
    } else {
      const lowTot = grid[0][0].n + grid[0][1].n;
      const highTot = grid[2][0].n + grid[2][1].n;
      const lowSup = lowTot > 0 ? fmtPct(grid[0][1].n / lowTot, 1) : "—";
      const highSup = highTot > 0 ? fmtPct(grid[2][1].n / highTot, 1) : "—";
      story.innerHTML = state.lang === "zh" ? `
        <h4>揭秘“反直觉陷阱” (辛普森悖论)</h4>
        <p>在全局单变量相关性里，“使用心理健康支持”与退学率呈微弱<b>正相关</b> (r = +0.024)，难道心理咨询反而害人退学？<b>绝对不是！</b></p>
        <p>看右侧蓝色列：低压力学生只有 <b>${lowSup}</b> 去寻求心理支持，而高压力学生有高达 <b>${highSup}</b> 寻求支持——是<b>“高压人群更积极求助”</b>造成了表面正相关。</p>
        <p>按同一压力层级横向对比：在低、中、高压力各层内部，使用心理支持并没有推高退学率（高压力组内两者几乎持平）。</p>
      ` : `
        <h4>Plot Twist: Simpson's Paradox Revealed!</h4>
        <p>In raw correlations, Mental Health Support looks slightly <i>positively</i> correlated with dropout (r = +0.024). Does counseling cause dropout? <b>No!</b></p>
        <p>Look at the blue column: only <b>${lowSup}</b> of low-stress students seek support, compared to <b>${highSup}</b> of high-stress students. High-stress students naturally seek help much more often.</p>
        <p>Once you compare within the same stress level (row by row), support does NOT raise dropout risk at all.</p>
      `;
    }
  }

  // Chapter 4: Myth Busters (Flat bars near 32%)
  function renderMiniFlatChart(containerId, groups) {
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = "";
    if (filteredCount === 0) return;

    const width = 320, height = 205;
    const padL = 38, padR = 12, padT = 18, padB = 46;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yMax = 0.55;
    const yOf = (r) => padT + plotH - (r / yMax) * plotH;

    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });

    for (const v of [0, 0.25, 0.50]) {
      const py = yOf(v);
      svg.appendChild(svgEl("line", { x1: padL, y1: py, x2: width - padR, y2: py, stroke: "#e2e8f0" }));
      svg.appendChild(svgEl("text", { x: padL - 6, y: py + 3.5, "text-anchor": "end", "font-size": 9.5, fill: "#64748b" }, Math.round(v * 100) + "%"));
    }

    const baseY = yOf(GLOBAL_RATE);
    svg.appendChild(svgEl("line", { x1: padL, y1: baseY, x2: width - padR, y2: baseY, stroke: "#e11d48", "stroke-width": 1.4, "stroke-dasharray": "4 3" }));

    const slotW = plotW / groups.length;
    const barW = Math.min(34, slotW * 0.6);

    groups.forEach((g, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const rate = g.n > 0 ? g.d / g.n : 0;
      const by = yOf(rate);
      const bh = Math.max(0, yOf(0) - by);

      const rect = svgEl("rect", {
        x: cx - barW / 2, y: by, width: barW, height: bh,
        fill: g.n > 0 ? "#94a3b8" : "#e2e8f0", rx: 4, class: "interactive-bar"
      });
      bindTooltip(rect, () => `
        <div class="tt-title">${g.fullLabel || g.label}</div>
        <div class="tt-row"><span>${state.lang === "zh" ? "退学率:" : "Dropout:"}</span><b>${g.n > 0 ? fmtPct(rate, 1) : "—"}</b></div>
        <div class="tt-row"><span>${state.lang === "zh" ? "人数:" : "Students:"}</span><b>${fmtNum(g.n)}</b></div>
      `);
      svg.appendChild(rect);

      if (g.n > 0) {
        svg.appendChild(svgEl("text", {
          x: cx, y: by - 5, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "#334155"
        }, fmtPct(rate, 1)));
      }
      svg.appendChild(svgEl("text", {
        x: cx, y: height - padB + 16, "text-anchor": "middle", "font-size": 9.5, "font-weight": 600, fill: "#475569"
      }, g.label));
    });

    wrap.appendChild(svg);
  }

  function renderMythBusters() {
    if (filteredCount === 0) {
      ["mythGender", "mythCourse", "mythAge", "mythNationality"].forEach((id) => {
        document.getElementById(id).innerHTML = "";
      });
      return;
    }

    const y = COLS.dropout;

    // 1. Gender
    const gGroups = [0, 1, 2].map((i) => ({ label: DATA.meta.gender_labels[i], n: 0, d: 0 }));
    const cGen = COLS.gender;
    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      gGroups[cGen[idx]].n++;
      gGroups[cGen[idx]].d += y[idx];
    }
    renderMiniFlatChart("mythGender", gGroups);

    // 2. Course Type (short labels)
    const shortCourses = ["STEM", "Biz", "Arts", "Health", "Law"];
    const cGroups = DATA.meta.course_type_labels.map((lbl, i) => ({
      label: shortCourses[i], fullLabel: lbl, n: 0, d: 0
    }));
    const cCt = COLS.course_type;
    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      cGroups[cCt[idx]].n++;
      cGroups[cCt[idx]].d += y[idx];
    }
    renderMiniFlatChart("mythCourse", cGroups);

    // 3. Age
    const aGroups = [
      { label: "15–18", n: 0, d: 0 },
      { label: "19–20", n: 0, d: 0 },
      { label: "21–22", n: 0, d: 0 },
      { label: "23–25", n: 0, d: 0 },
      { label: "26–30", n: 0, d: 0 },
    ];
    const cAge = COLS.age;
    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      const a = cAge[idx];
      const bi = a <= 18 ? 0 : (a <= 20 ? 1 : (a <= 22 ? 2 : (a <= 25 ? 3 : 4)));
      aGroups[bi].n++;
      aGroups[bi].d += y[idx];
    }
    renderMiniFlatChart("mythAge", aGroups);

    // 4. Top 6 Nationalities (indices 0..5)
    const nGroups = DATA.meta.nationality_labels.slice(0, 6).map((lbl) => ({
      label: lbl === "South Korea" ? "Korea" : lbl, fullLabel: lbl, n: 0, d: 0
    }));
    const cNat = COLS.nationality;
    for (let k = 0; k < filteredCount; k++) {
      const idx = filteredIdx[k];
      const ni = cNat[idx];
      if (ni < 6) {
        nGroups[ni].n++;
        nGroups[ni].d += y[idx];
      }
    }
    renderMiniFlatChart("mythNationality", nGroups);
  }

  // Chapter 5: Interactive Student Risk Simulator
  const PERSONAS = {
    high_risk: { gpa1: 1.45, units_failed: 5, attendance: 52, missed_deadlines: 8, income: 0, work_hours: 32, tuition: 0, stress: 9 },
    borderline: { gpa1: 2.35, units_failed: 2, attendance: 74, missed_deadlines: 3, income: 1, work_hours: 16, tuition: 1, stress: 6 },
    thriving: { gpa1: 3.55, units_failed: 0, attendance: 94, missed_deadlines: 0, income: 2, work_hours: 0, tuition: 1, stress: 3 },
  };

  function renderSimulatorControls() {
    const wrap = document.getElementById("simControls");
    const s = state.sim;
    const isZh = state.lang === "zh";

    wrap.innerHTML = `
      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simGpa1">${isZh ? "第一学期 GPA" : "Semester 1 GPA"}</label>
          <span class="sim-val-badge" id="valSimGpa1">${s.gpa1.toFixed(2)}</span>
        </div>
        <input type="range" id="simGpa1" min="0.5" max="4.0" step="0.05" value="${s.gpa1}" />
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simFailed">${isZh ? "挂科门数" : "Courses Failed"}</label>
          <span class="sim-val-badge" id="valSimFailed">${s.units_failed}</span>
        </div>
        <input type="range" id="simFailed" min="0" max="10" step="1" value="${s.units_failed}" />
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simAtt">${isZh ? "课堂出勤率" : "Attendance Rate"}</label>
          <span class="sim-val-badge" id="valSimAtt">${s.attendance}%</span>
        </div>
        <input type="range" id="simAtt" min="30" max="100" step="1" value="${s.attendance}" />
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simDead">${isZh ? "错过截止日期" : "Missed Deadlines"}</label>
          <span class="sim-val-badge" id="valSimDead">${s.missed_deadlines}</span>
        </div>
        <input type="range" id="simDead" min="0" max="12" step="1" value="${s.missed_deadlines}" />
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simIncome">${isZh ? "家庭收入水平" : "Family Income"}</label>
        </div>
        <select id="simIncome">
          <option value="0" ${s.income === 0 ? "selected" : ""}>${isZh ? "Low (低收入)" : "Low"}</option>
          <option value="1" ${s.income === 1 ? "selected" : ""}>${isZh ? "Middle (中等收入)" : "Middle"}</option>
          <option value="2" ${s.income === 2 ? "selected" : ""}>${isZh ? "High (高收入)" : "High"}</option>
        </select>
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simWork">${isZh ? "每周打工时长" : "Weekly Work Hours"}</label>
          <span class="sim-val-badge" id="valSimWork">${s.work_hours}h</span>
        </div>
        <input type="range" id="simWork" min="0" max="40" step="1" value="${s.work_hours}" />
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simTuition">${isZh ? "学费按时缴清" : "Tuition Status"}</label>
        </div>
        <select id="simTuition">
          <option value="1" ${s.tuition === 1 ? "selected" : ""}>${isZh ? "是 - 按时缴清" : "Up to Date"}</option>
          <option value="0" ${s.tuition === 0 ? "selected" : ""}>${isZh ? "否 - 存在欠费" : "Overdue / Unpaid"}</option>
        </select>
      </div>

      <div class="sim-field">
        <div class="sim-field-head">
          <label for="simStress">${isZh ? "压力等级 (1–10)" : "Stress Level (1–10)"}</label>
          <span class="sim-val-badge" id="valSimStress">${s.stress}</span>
        </div>
        <input type="range" id="simStress" min="1" max="10" step="1" value="${s.stress}" />
      </div>
    `;

    const bindRange = (id, key, badgeId, fmt) => {
      document.getElementById(id).addEventListener("input", (e) => {
        const val = Number(e.target.value);
        state.sim[key] = val;
        document.getElementById(badgeId).textContent = fmt(val);
        renderSimulatorOutput();
      });
    };
    bindRange("simGpa1", "gpa1", "valSimGpa1", (v) => v.toFixed(2));
    bindRange("simFailed", "units_failed", "valSimFailed", (v) => String(v));
    bindRange("simAtt", "attendance", "valSimAtt", (v) => v + "%");
    bindRange("simDead", "missed_deadlines", "valSimDead", (v) => String(v));
    bindRange("simWork", "work_hours", "valSimWork", (v) => v + "h");
    bindRange("simStress", "stress", "valSimStress", (v) => String(v));

    document.getElementById("simIncome").addEventListener("change", (e) => {
      state.sim.income = Number(e.target.value);
      renderSimulatorOutput();
    });
    document.getElementById("simTuition").addEventListener("change", (e) => {
      state.sim.tuition = Number(e.target.value);
      renderSimulatorOutput();
    });
  }

  function renderSimulatorOutput() {
    const model = DATA.simulator;
    const s = state.sim;
    const x = [s.gpa1, s.units_failed, s.attendance, s.missed_deadlines, s.income, s.work_hours, s.tuition, s.stress];

    const labelsZh = ["第一学期 GPA", "挂科门数", "课堂出勤率", "错过截止日期", "家庭收入", "每周打工时长", "学费缴纳状态", "心理压力"];
    const labelsEn = ["Sem 1 GPA", "Courses Failed", "Attendance %", "Missed Deadlines", "Family Income", "Work Hours/Wk", "Tuition Status", "Stress Level"];

    let z = model.intercept_std;
    const contribs = [];
    for (let j = 0; j < x.length; j++) {
      const zj = (x[j] - model.means[j]) / model.stds[j];
      const deltaLogOdds = model.weights_std[j] * zj;
      z += deltaLogOdds;
      contribs.push({
        label: state.lang === "zh" ? labelsZh[j] : labelsEn[j],
        delta: deltaLogOdds
      });
    }

    const prob = 1 / (1 + Math.exp(-z));

    // Semicircle gauge SVG
    const gaugeWrap = document.getElementById("simGaugeWrap");
    gaugeWrap.innerHTML = "";
    const gSvg = svgEl("svg", { viewBox: "0 0 200 118", style: "width:190px;height:auto" });
    const cx = 100, cy = 102, rad = 76;
    const arcLen = Math.PI * rad;
    const arcColor = prob >= 0.65 ? "#e11d48" : (prob >= 0.40 ? "#d97706" : (prob >= 0.22 ? "#2563eb" : "#0d9488"));

    gSvg.appendChild(svgEl("path", {
      d: `M ${cx - rad} ${cy} A ${rad} ${rad} 0 0 1 ${cx + rad} ${cy}`,
      fill: "none", stroke: "#e2e8f0", "stroke-width": 16, "stroke-linecap": "round"
    }));
    gSvg.appendChild(svgEl("path", {
      d: `M ${cx - rad} ${cy} A ${rad} ${rad} 0 0 1 ${cx + rad} ${cy}`,
      fill: "none", stroke: arcColor, "stroke-width": 16, "stroke-linecap": "round",
      "stroke-dasharray": `${(prob * arcLen).toFixed(1)} ${arcLen.toFixed(1)}`
    }));
    gSvg.appendChild(svgEl("text", {
      x: cx, y: cy - 16, "text-anchor": "middle", "font-size": 30, "font-weight": 800, fill: "#0f172a"
    }, fmtPct(prob, 1)));
    gSvg.appendChild(svgEl("text", {
      x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: "#64748b"
    }, state.lang === "zh" ? "预测退学概率" : "Predicted Dropout Risk"));
    gaugeWrap.appendChild(gSvg);

    // Risk badge
    const badge = document.getElementById("simRiskBadge");
    let badgeText, badgeBg, badgeFg;
    if (prob >= 0.65) {
      badgeText = state.lang === "zh" ? "极高风险 (CRITICAL)" : "CRITICAL RISK";
      badgeBg = "#ffe4e6"; badgeFg = "#be123c";
    } else if (prob >= 0.40) {
      badgeText = state.lang === "zh" ? "高风险预警 (HIGH)" : "HIGH RISK";
      badgeBg = "#fef3c7"; badgeFg = "#92400e";
    } else if (prob >= 0.22) {
      badgeText = state.lang === "zh" ? "中等风险 (MODERATE)" : "MODERATE RISK";
      badgeBg = "#dbeafe"; badgeFg = "#1d4ed8";
    } else {
      badgeText = state.lang === "zh" ? "低风险安全区 (LOW)" : "LOW RISK";
      badgeBg = "#ccfbf1"; badgeFg = "#0f766e";
    }
    badge.textContent = badgeText;
    badge.style.background = badgeBg;
    badge.style.color = badgeFg;

    document.getElementById("simModelMeta").textContent = state.lang === "zh"
      ? `模型校准精度：测试集 AUC = ${model.heldout_roc_auc.toFixed(3)} · 准确率 ${fmtPct(model.heldout_accuracy, 1)}`
      : `Calibrated on 100k rows · Held-out AUC = ${model.heldout_roc_auc.toFixed(3)}`;

    // Contribution waterfall bars
    contribs.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const wfWrap = document.getElementById("simWaterfallWrap");
    wfWrap.innerHTML = "";
    const width = 460, rowH = 29, padL = 128, padR = 62, padT = 10, padB = 18;
    const plotW = width - padL - padR;
    const height = padT + contribs.length * rowH + padB;
    const zeroX = padL + plotW / 2;
    const maxAbs = Math.max(1.8, ...contribs.map((c) => Math.abs(c.delta) * 1.1));
    const xOf = (d) => zeroX + (d / maxAbs) * (plotW / 2);

    const wSvg = svgEl("svg", { viewBox: `0 0 ${width} ${height}` });
    wSvg.appendChild(svgEl("line", {
      x1: zeroX, y1: padT, x2: zeroX, y2: padT + contribs.length * rowH,
      stroke: "#64748b", "stroke-width": 1.3
    }));

    contribs.forEach((c, idx) => {
      const cy = padT + idx * rowH;
      wSvg.appendChild(svgEl("text", {
        x: padL - 8, y: cy + 18, "text-anchor": "end", "font-size": 11.5, "font-weight": 600, fill: "#1e293b"
      }, c.label));

      const isRisk = c.delta > 0;
      const color = Math.abs(c.delta) < 0.03 ? "#94a3b8" : (isRisk ? "#e11d48" : "#0d9488");
      const bx = isRisk ? zeroX : xOf(c.delta);
      const bw = Math.max(2, Math.abs(xOf(c.delta) - zeroX));

      wSvg.appendChild(svgEl("rect", {
        x: bx, y: cy + 5, width: bw, height: rowH - 10, rx: 4, fill: color
      }));

      const valLabel = (c.delta >= 0 ? "+" : "") + c.delta.toFixed(2);
      wSvg.appendChild(svgEl("text", {
        x: isRisk ? bx + bw + 5 : bx - 5,
        y: cy + 18,
        "text-anchor": isRisk ? "start" : "end",
        "font-size": 10.5, "font-weight": 700, fill: color
      }, valLabel));
    });

    wfWrap.appendChild(wSvg);
  }

  function renderAllCharts() {
    applyFilters();
    renderKPIs();
    renderChapter1();
    renderCard2A();
    renderCard2B();
    renderCard2C();
    renderCard2D();
    renderHeatmaps();
    renderMythBusters();
  }

  // Event wiring
  function wireEvents() {
    const bindSelect = (id, key) => {
      document.getElementById(id).addEventListener("change", (e) => {
        state.filters[key] = e.target.value;
        renderAllCharts();
      });
    };
    bindSelect("filterIncome", "income");
    bindSelect("filterStudyMode", "studyMode");
    bindSelect("filterCourseType", "courseType");
    bindSelect("filterRegion", "region");
    bindSelect("filterTuition", "tuition");
    bindSelect("filterPartTime", "partTime");

    const resetAll = () => {
      state.filters = { income: "all", studyMode: "all", courseType: "all", region: "all", tuition: "all", partTime: "all" };
      document.getElementById("filterIncome").value = "all";
      document.getElementById("filterStudyMode").value = "all";
      document.getElementById("filterCourseType").value = "all";
      document.getElementById("filterRegion").value = "all";
      document.getElementById("filterTuition").value = "all";
      document.getElementById("filterPartTime").value = "all";
      renderAllCharts();
    };
    document.getElementById("resetFiltersBtn").addEventListener("click", resetAll);
    document.getElementById("emptyResetBtn").addEventListener("click", resetAll);

    document.getElementById("toggleUsaQuickBtn").addEventListener("click", () => {
      const next = state.filters.region === "usa" ? "all" : "usa";
      state.filters.region = next;
      document.getElementById("filterRegion").value = next;
      renderAllCharts();
    });

    document.getElementById("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "zh" ? "en" : "zh";
      applyStaticI18n();
      renderAllCharts();
      renderSimulatorControls();
      renderSimulatorOutput();
    });

    // Chapter 1 view & domain tabs
    document.querySelectorAll("#rankViewTabs .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#rankViewTabs .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.rankView = btn.dataset.view;
        renderChapter1();
      });
    });

    document.querySelectorAll("#domainPills .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#domainPills .pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.domain = btn.dataset.domain;
        renderChapter1();
      });
    });

    // Chapter 2 tabs
    document.querySelectorAll("[data-2a]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-2a]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.tab2a = btn.dataset["2a"];
        renderCard2A();
      });
    });

    document.querySelectorAll("[data-2b]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-2b]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.tab2b = btn.dataset["2b"];
        renderCard2B();
      });
    });

    document.querySelectorAll("[data-2c]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-2c]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.tab2c = btn.dataset["2c"];
        renderCard2C();
      });
    });

    document.getElementById("explorerSelect").addEventListener("change", (e) => {
      state.explorerKey = e.target.value;
      renderChapter1();
      renderCard2D();
    });

    // Chapter 3 heatmap tabs
    document.querySelectorAll("[data-hm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-hm]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.heatmapTab = btn.dataset.hm;
        renderHeatmaps();
      });
    });

    // Chapter 5 personas
    document.querySelectorAll("[data-persona]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = PERSONAS[btn.dataset.persona];
        if (!p) return;
        state.sim = { ...p };
        renderSimulatorControls();
        renderSimulatorOutput();
      });
    });
  }

  // Initialize dashboard
  applyStaticI18n();
  wireEvents();
  renderAllCharts();
  renderSimulatorControls();
  renderSimulatorOutput();
})();
