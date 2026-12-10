/**
 * Internationalization (i18n) Engine for Hazard Atlas 3D
 * Supports: Arabic (ar - RTL), English (en - LTR), Simplified Chinese (zh - LTR), Japanese (ja - LTR)
 * Rigorously vetted geophysical, meteorological, and disaster management terminology.
 */

export const I18N = {
  ar: {
    // Topbar & Branding
    brand_sub: 'أنظمة الأرض · مختبر المحاكاة العلمية',
    local_workspace: 'مساحة العمل المحلية',
    status_ready: 'جاهز للمحاكاة',
    status_computing: 'جاري الحساب والنمذجة...',
    status_changed: 'تم تعديل المتغيرات',
    model_notes_btn: 'الملاحظات العلمية ↗',
    export_btn: '↓ تصدير الحزمة البحثية',

    // Sidebar Headings
    section_experiment: '01 / التجربة العلمية',
    main_title: 'محاكاة قوى الطبيعة الفيزيائية',
    main_intro: 'خمس كوارث طبيعية. محركات فيزيائية مستقلة. كوكب واحد.',

    // Hazards
    hazard_tsunami_title: 'تسونامي',
    hazard_tsunami_desc: 'انتشار أمواج المحيط الضحلة',
    hazard_dust_title: 'عاصفة رملية',
    hazard_dust_desc: 'انتقال الغبار وترسيب ستوكس',
    hazard_cyclone_title: 'إعصار مداري',
    hazard_cyclone_desc: 'دوامة هولاند والمد العاصفي',
    hazard_tornado_title: 'إعصار قمعي (تورنيدو)',
    hazard_tornado_desc: 'دوامة ضغط ومسار دمار EF',
    hazard_earthquake_title: 'زلزال بري (يابسة)',
    hazard_earthquake_desc: 'انتشار موجي سيزمي وتسارع PGA',

    // Settings
    scenario_settings: 'إعدادات السيناريو',
    reset_btn: 'إعادة ضبط',
    historical_benchmark: 'أحداث تاريخية مرجعية (USGS / NOAA / NCM / SGS)',
    benchmark_custom: 'استكشاف حر وتخصيص المتغيرات',
    benchmark_sumatra: 'تسونامي سومطرة 2004 (Mw 9.1 · USGS)',
    benchmark_tohoku: 'تسونامي توهوكو 2011 (Mw 9.0 · DART 21418)',
    benchmark_riyadh: 'عاصفة الرياض الترابية 2018 (WMO 40438 / OERK)',
    benchmark_gonu: 'إعصار جونو 2007 (بحر العرب · Cat 5)',
    benchmark_qassim: 'إعصار القصيم القمعي 2020 (EF2 · NCM Radar)',
    benchmark_alays: 'زلزال العيص 2009 (Mw 5.7 · هيئة المساحة SGS)',

    // Geography & Inputs
    geo_location: 'الموقع الجغرافي والإحداثيات',
    geo_custom: '📍 إحداثيات مخصصة (تحديد يدوي / خريطة)',
    pick_on_map: '🗺️ حدد على الخريطة',
    manual_coord: '⌨️ إدخال يدوي',
    my_location: '🎯 موقعي الحالي',
    coord_picker_hint: 'انقر في أي مكان على الكرة الأرضية لتحديد الإحداثيات مباشرة',
    coord_picked_toast: 'تم التقاط الإحداثيات بنجاح! اضغط تشغيل المحاكاة لتحميل التضاريس والنمذجة',
    lat_label: 'خط العرض (°شمال/جنوب)',
    lon_label: 'خط الطول (°شرق/غرب)',
    spatial_res: 'دقة الشبكة المكانية',
    res_fast: 'سريع · 61 × 61',
    res_balanced: 'متوازن · 81 × 81',
    res_fine: 'دقيق · 121 × 121',
    run_btn: 'تشغيل المحاكاة العلمية ↗',
    scenario_real_flag: 'تضاريس حقيقية WGS84 · نماذج فيزيائية مبسطة',

    // Viewport & Header Controls
    section_scene: '02 / المشهد ثلاثي الأبعاد',
    view_regional: 'مجسم ثلاثي الأبعاد',
    view_globe: 'الكرة الأرضية',
    basemap_sat: '🛰️ قمر صناعي (واقعي)',
    basemap_relief: '🗺️ تضاريس وأعماق',
    loading_text: 'جاري استدعاء التضاريس والحل العددي للمصفوفات',
    loading_sub: 'يتم استرجاع مصفوفات ETOPO والأقمار الصناعية بنظام WGS84.',
    scene_caption: 'اسحب للتدوير · حرك العجلة للتقريب · انقر لفحص أي نقطة',

    // Metrics
    metric_peak: 'ذروة القيمة الفيزيائية',
    metric_speed_depth: 'السرعة / العمق الحرج',
    metric_time: 'زمن المحاكاة',
    metric_grid: 'تباعد الشبكة المكانية',
    alert_badge_title: 'مستوى الإنذار المبكر',

    // Observations / Inspector
    section_obs: '03 / محطات الرصد والقياس',
    obs_title: 'قراءات الحقل الفيزيائي',
    obs_intro: 'اختر أو انقر أي نقطة في المشهد لمتابعة تغيرها عبر الزمن.',
    chart_time_axis: 'الزمن المنقضي →',
    obs_points_label: 'نقاط المراقبة والتحقق',
    impact_forecast_title: 'نطاق التأثير الجغرافي والإنذار المبكر',
    impact_col_name: 'المدينة / المنطقة',
    impact_col_coords: 'الإحداثيات WGS84',
    impact_col_dist: 'المسافة',
    impact_col_eta: 'الوصول المتوقع (ETA)',
    impact_col_threat: 'التهديد المتوقع',
    impact_col_kind: 'نوع المنشأة / الدور',
    impact_col_detail: 'التأثير الفيزيائي المتوقع',
    download_table_short: 'تنزيل',
    expand_table_short: 'تكبير',
    impact_modal_title: 'نطاق التأثير الجغرافي الشامل ومصفوفة الإنذار المبكر',
    impact_modal_eyebrow: 'GEOGRAPHIC IMPACT & EARLY WARNING MATRIX',
    download_csv_btn: 'تنزيل كـ CSV',
    download_excel_btn: 'تنزيل Excel',
    print_table_btn: 'طباعة الجدول',
    model_context_title: 'السياق الفيزيائي والنموذج',
    equations_btn: 'المعادلات والافتراضات ↗',

    // Controls
    gain_wave: 'مضاعفة ارتفاع الموجة × ',
    gain_dust: 'مضاعفة ارتفاع السحابة × ',
    gain_tornado: 'مضاعفة شدة الدوامة × ',
    gain_earthquake: 'مضاعفة سعة الاهتزاز السيزمي × ',
    time_evolution: 'التطور الزمني للظاهرة',

    // Alert Levels
    alert_normal: 'عادي / مستقر',
    alert_advisory: 'تنبيه أرصادي',
    alert_watch: 'تحذير وتأهب',
    alert_warning: 'خطر داهم (إخلاء فوري)',

    // Fields
    param_mw: 'قوة الزلزال اللحظية (Mw)',
    param_focal_depth: 'العمق البؤري للزلزال (كم)',
    param_focal_depth_km: 'العمق البؤري للزلزال (كم)',
    param_fault_strike: 'اتجاه الصدع (°)',
    param_fault_strike_deg: 'اتجاه الصدع (°)',
    param_amplitude: 'إزاحة القاع الافتراضية',
    param_amplitude_m: 'إزاحة القاع الافتراضية (م)',
    param_wind_speed: 'سرعة الرياح',
    param_wind_m_s: 'سرعة الرياح (م/ث)',
    param_wind_dir: 'اتجاه هبوب الرياح (نحو)',
    param_direction_deg: 'اتجاه هبوب الرياح (°)',
    param_diffusivity: 'الانتشار المضطرب الأفقي',
    param_diffusivity_m2_s: 'الانتشار المضطرب الأفقي (م²/ث)',
    param_mass: 'كتلة الغبار المنبعثة',
    param_mass_kg: 'كتلة الغبار المنبعثة (كجم)',
    param_particle: 'قطر الحبيبات (PM)',
    param_particle_um: 'قطر الحبيبات (ميكرومتر)',
    param_removal: 'معدل الترسيب والتحلل',
    param_removal_h: 'معدل الترسيب والتحلل (ساعة⁻¹)',
    param_radius: 'نصف قطر أقصى رياح',
    param_radius_km: 'نصف قطر أقصى رياح (كم)',
    param_core_radius: 'نصف قطر قمع الإعصار',
    param_core_radius_m: 'نصف قطر قمع الإعصار (م)',
    param_forward_speed: 'سرعة تقدم الإعصار على الأرض',
    param_forward_speed_m_s: 'سرعة تقدم الإعصار (م/ث)',
    param_heading: 'مسار تقدم الإعصار (درجة)',
    param_heading_deg: 'مسار تقدم الإعصار (°)',
    param_duration: 'مدة المحاكاة',
    param_duration_min: 'مدة المحاكاة (دقيقة)',

    // Status & Actions
    status_terrain_preview: 'معاينة التضاريس',
    status_terrain_preview_note: 'وضع معاينة التضاريس الحقيقية — اختر الإعدادات واضغط "تطبيق وبدء المحاكاة" لحساب نطاق التأثير والإنذار المبكر.',
    status_failed: 'فشل التشغيل',
    run_btn_dirty: 'تطبيق وبدء المحاكاة ↗',
    run_btn_preview: 'تحميل التضاريس والبدء ↗',
    auto_switched_to: 'تم التبديل التلقائي إلى',
    choose_water_point: 'يرجى اختيار نقطة فوق سطح الماء لهذا النموذج.',
    switch_to_tsunami: 'تسونامي ↗',
    switch_to_cyclone: 'إعصار مداري ↗',
    switch_to_dust: 'عاصفة رملية ↗',
    switch_to_tornado: 'إعصار قمعي (تورنيدو) ↗',
    switch_to_earthquake: 'زلزال قاري ↗',
    switch_to_inland: 'الانتقال إلى موقع قاري (العيص) ↗',

    // Notes
    region_note_ready: 'تم تحميل التضاريس الحقيقية بنجاح. عدّل المتغيرات وشغّل للتحديث.',
    region_note_preview: 'تم تحميل تضاريس اليابسة في الإحداثيات المختارة.',
    region_note_coord_selected: 'تم التقاط الإحداثيات. اضغط تشغيل لتحميل التضاريس.',

    // Regions
    region_sumatra: 'سومطرة · المحيط الهندي (مرجع تسونامي)',
    region_riyadh: 'الرياض · شبه الجزيرة العربية',
    region_rubalkhali: 'الربع الخالي (مرجع العواصف الرملية)',
    region_arabian: 'بحر العرب · حوض الأعاصير المدارية',
    region_redsea: 'البحر الأحمر · أخدود الصدع الساحلي',
    region_japan: 'اليابان · ساحل توهوكو (مرجع المحيط الهادئ)',
    region_china: 'الصين · هضبة قايدام (38.56°N, 93.87°E)',
    region_qassim: 'القصيم · السهول الوسطى (مرجع التورنيدو)',
    region_alays: 'العيص · حرة لونير (مرجع الزلازل SGS)',

    // Additional Metrics & Legends
    ground_truth_heading: 'بيانات التحقق والقياس الميداني (GROUND TRUTH)',
    metric_tornado_wind: 'أقصى سرعة رياح سطحية',
    metric_tornado_pressure: 'عجز الضغط الدوامي',
    metric_dust_conc: 'تركيز الغبار السطحي',
    metric_wind_speed: 'سرعة الرياح',
    metric_eq_pga: 'ذروة تسارع الأرض (PGA)',
    metric_eq_mmi: 'شدة ميركالي المعدلة',
    metric_peak_level: 'ذروة اضطراب سطح البحر',
    legend_ground_wind: 'سرعة الرياح السطحية · م/ث',
    legend_dust_conc: 'تركيز الغبار السطحي · ميكروغرام/م³',
    legend_eq_disp: 'الإزاحة السيزمية السطحية · م',
    legend_sea_disp: 'إزاحة سطح البحر · م',
    // Export Modal & Formats
    export_btn: '↓ تصدير المحاكاة والبيانات',
    export_modal_title: 'تصدير نتائج المحاكاة العلمية والوسائط',
    export_modal_subtitle: 'اختر الصيغة المناسبة لتوثيق نتائج المحاكاة وحفظ البيانات والوسائط العلمية:',
    export_card_pdf_title: 'تقرير المحاكاة الأكاديمي الشامل (PDF)',
    export_card_pdf_desc: 'وثيقة بحثية رسمية موثقة تتضمن إعدادات السيناريو، مصفوفات التحقق الفيزيائي، وسجلات الإنذار المبكر والمدن المتأثرة.',
    export_card_pdf_btn: 'تحميل تقرير PDF ↓',
    export_card_video_title: 'مقطع فيديو المحاكاة ثلاثية الأبعاد (Simulation Video Clip)',
    export_card_video_desc: 'تسجيل متحرك مباشر لكافة أطوار المحاكاة (60 إطاراً) بدقة عالية من المشهد ثلاثي الأبعاد مباشرة.',
    export_card_video_btn: 'تسجيل وتحميل مقطع الفيديو ↓',
    export_card_exl_title: 'مصنف إكسل المنسق المتقدم (EXL / Excel)',
    export_card_exl_desc: 'جداول بيانات Microsoft Excel منسقة باحترافية وملونة تضم ملخص السيناريو، سلاسل المحطات، وجدول المدن المتأثرة.',
    export_card_exl_btn: 'تحميل مصنف إكسل (EXL) ↓',
    export_card_mp3_title: 'التجسيد الصوتي والإنذار الجيوفيزيائي (MP3 Audio)',
    export_card_mp3_desc: 'تجسيد صوتي فيزيائي للترددات الجيوفيزيائية المحاكية (الأمواج السيزمية/صخب العواصف) مع صافرة الإنذار المبكر.',
    export_card_mp3_btn: 'تحميل الملف الصوتي (MP3) ↓',
    export_card_csv_title: 'جدول البيانات النصي القياسي (CSV Data)',
    export_card_csv_desc: 'بيانات جدولية قياسية بترميز UTF-8 مع BOM لضمان قراءة اللغة العربية وتوافق كامل مع برامج التحليل وإكسل.',
    export_card_csv_btn: 'تحميل ملف CSV ↓',
    export_modal_note: 'ملاحظة: تم إلغاء تصدير ملفات الأكواد الخام واستبدالها بمخرجات وسائط وبيانات منسقة جاهزة للمناقشة الأكاديمية والعرض المباشر.',
    export_modal_close: 'إغلاق',
    export_recording_progress: 'جاري تسجيل مقطع المحاكاة من الكانفاس... ',
    export_generating: 'جاري تجهيز وتحميل الملف... يرجى الانتظار',
    export_success: 'تم تجهيز وتحميل الملف بنجاح!'
  },

  en: {
    // Topbar & Branding
    brand_sub: 'EARTH SYSTEMS · SIMULATION LAB',
    local_workspace: 'LOCAL WORKSPACE',
    status_ready: 'READY',
    status_computing: 'COMPUTING...',
    status_changed: 'SETTINGS CHANGED',
    model_notes_btn: 'Model notes ↗',
    export_btn: '↓ Export run',

    // Sidebar Headings
    section_experiment: '01 / EXPERIMENT',
    main_title: 'Explore the forces of nature.',
    main_intro: 'Five hazards. Independent physics engines. One world.',

    // Hazards
    hazard_tsunami_title: 'Tsunami',
    hazard_tsunami_desc: 'Shallow water wave propagation',
    hazard_dust_title: 'Dust storm',
    hazard_dust_desc: 'Atmospheric transport & settling',
    hazard_cyclone_title: 'Cyclone',
    hazard_cyclone_desc: 'Holland vortex & storm surge',
    hazard_tornado_title: 'Tornado',
    hazard_tornado_desc: 'Vortex dynamics & damage swath',
    hazard_earthquake_title: 'Continental Earthquake',
    hazard_earthquake_desc: 'Inland seismic waves & GMPE',

    // Settings
    scenario_settings: 'SCENARIO SETTINGS',
    reset_btn: 'Reset',
    historical_benchmark: 'Historical benchmark (USGS / NOAA / NCM / SGS)',
    benchmark_custom: 'Custom Parameter Exploration',
    benchmark_sumatra: '2004 Sumatra Tsunami (Mw 9.1 · USGS)',
    benchmark_tohoku: '2011 Tohoku Tsunami (Mw 9.0 · DART 21418)',
    benchmark_riyadh: 'April 2018 Shamal Dust (WMO 40438 / OERK)',
    benchmark_gonu: 'June 2007 Cyclone Gonu (IBTrACS Cat 5)',
    benchmark_qassim: '2020 Al-Qassim Tornado (EF2 · NCM Radar)',
    benchmark_alays: '2009 Al-Ays Earthquake (Mw 5.7 · SGS SNSN)',

    // Geography & Inputs
    geo_location: 'Geographic location',
    geo_custom: '📍 Custom (Manual / Map)',
    pick_on_map: '🗺️ Pick on Map',
    manual_coord: '⌨️ Manual Entry',
    my_location: '🎯 My Location',
    coord_picker_hint: 'Click anywhere on the 3D Earth globe to select coordinates directly',
    coord_picked_toast: 'Coordinates captured! Click Run simulation to load terrain and solve',
    lat_label: 'Latitude (°N/S)',
    lon_label: 'Longitude (°E/W)',
    spatial_res: 'Spatial resolution',
    res_fast: 'Fast · 61 × 61',
    res_balanced: 'Balanced · 81 × 81',
    res_fine: 'Fine · 121 × 121',
    run_btn: 'Run simulation ↗',
    scenario_real_flag: 'REAL TERRAIN WGS84 · IDEALIZED PHYSICS',

    // Viewport & Header Controls
    section_scene: '02 / LIVE SCENE',
    view_regional: 'Regional 3D',
    view_globe: 'Earth',
    basemap_sat: '🛰️ Satellite',
    basemap_relief: '🗺️ Topo/Relief',
    loading_text: 'Loading terrain & solving equations',
    loading_sub: 'Retrieving NOAA ETOPO grids and WGS84 satellite imagery.',
    scene_caption: 'Drag to orbit · Scroll to zoom · Click the surface to inspect',

    // Metrics
    metric_peak: 'PEAK VALUE',
    metric_speed_depth: 'WAVE SPEED / DEPTH',
    metric_time: 'SIMULATION TIME',
    metric_grid: 'GRID SPACING',
    alert_badge_title: 'EARLY WARNING ALERT',

    // Observations / Inspector
    section_obs: '03 / OBSERVATIONS',
    obs_title: 'Read the field.',
    obs_intro: 'Inspect a point in the scene to follow its value through time.',
    chart_time_axis: 'Time →',
    obs_points_label: 'OBSERVATION POINTS',
    impact_forecast_title: 'Geographic Impact & Early Warning',
    impact_col_name: 'Settlement / Hub',
    impact_col_coords: 'Coordinates WGS84',
    impact_col_dist: 'Distance',
    impact_col_eta: 'Est. Arrival (ETA)',
    impact_col_threat: 'Forecast Threat',
    impact_col_kind: 'Facility Type / Role',
    impact_col_detail: 'Expected Physical Impact',
    download_table_short: 'Download',
    expand_table_short: 'Expand',
    impact_modal_title: 'Comprehensive Geographic Impact & Early Warning Matrix',
    impact_modal_eyebrow: 'GEOGRAPHIC IMPACT & EARLY WARNING MATRIX',
    download_csv_btn: 'Download CSV',
    download_excel_btn: 'Download Excel',
    print_table_btn: 'Print Table',
    model_context_title: 'MODEL CONTEXT',
    equations_btn: 'Equations & assumptions ↗',

    // Controls
    gain_wave: 'WAVE HEIGHT × ',
    gain_dust: 'CLOUD HEIGHT × ',
    gain_tornado: 'VORTEX INTENSITY × ',
    gain_earthquake: 'SEISMIC MOTION × ',
    time_evolution: 'TIME EVOLUTION',

    // Alert Levels
    alert_normal: 'Normal / Monitor',
    alert_advisory: 'Advisory',
    alert_watch: 'Watch / Prepare',
    alert_warning: 'Warning (Evacuate)',

    // Fields
    param_mw: 'Earthquake magnitude (Mw)',
    param_focal_depth: 'Focal depth (km)',
    param_focal_depth_km: 'Focal depth (km)',
    param_fault_strike: 'Fault strike angle (°)',
    param_fault_strike_deg: 'Fault strike angle (°)',
    param_amplitude: 'Prescribed bump (fallback)',
    param_amplitude_m: 'Prescribed bump (m)',
    param_wind_speed: 'Wind speed',
    param_wind_m_s: 'Wind speed (m/s)',
    param_wind_dir: 'Wind heading (to)',
    param_direction_deg: 'Wind heading (to °)',
    param_diffusivity: 'Horizontal diffusion',
    param_diffusivity_m2_s: 'Horizontal diffusion (m²/s)',
    param_mass: 'Released mass',
    param_mass_kg: 'Released mass (kg)',
    param_particle: 'Particle size (PM)',
    param_particle_um: 'Particle size (µm)',
    param_removal: 'Bulk removal rate',
    param_removal_h: 'Bulk removal rate (h⁻¹)',
    param_radius: 'Radius of max wind',
    param_radius_km: 'Radius of max wind (km)',
    param_core_radius: 'Tornado core radius',
    param_core_radius_m: 'Tornado core radius (m)',
    param_forward_speed: 'Translation speed',
    param_forward_speed_m_s: 'Translation speed (m/s)',
    param_heading: 'Track heading (to)',
    param_heading_deg: 'Track heading (to °)',
    param_duration: 'Duration',
    param_duration_min: 'Duration (min)',

    // Status & Actions
    status_terrain_preview: 'TERRAIN PREVIEW',
    status_terrain_preview_note: 'Real terrain preview mode — Adjust settings and click "Apply & simulate" to calculate impact reach and early warnings.',
    status_failed: 'RUN FAILED',
    run_btn_dirty: 'Apply & simulate ↗',
    run_btn_preview: 'Load & simulate ↗',
    auto_switched_to: 'Auto-switched to',
    choose_water_point: 'Please choose a point on the water surface for this model.',
    switch_to_tsunami: 'Tsunami ↗',
    switch_to_cyclone: 'Cyclone ↗',
    switch_to_dust: 'Dust storm ↗',
    switch_to_tornado: 'Tornado ↗',
    switch_to_earthquake: 'Continental Earthquake ↗',
    switch_to_inland: 'Switch to inland location (Al-Ays) ↗',

    // Notes
    region_note_ready: 'Real terrain loaded. Adjust settings and run to update.',
    region_note_preview: 'Land terrain loaded at the selected coordinates.',
    region_note_coord_selected: 'Coordinates selected. Run to load real terrain here.',

    // Regions
    region_sumatra: 'Sumatra · Indian Ocean (Tsunami Benchmark)',
    region_riyadh: 'Riyadh · Arabian Peninsula',
    region_rubalkhali: 'Rub\' al Khali · Empty Quarter (Desert Benchmark)',
    region_arabian: 'Arabian Sea · Cyclone Basin',
    region_redsea: 'Red Sea · Coastal Rift Basin',
    region_japan: 'Japan · Tohoku Coastline (Pacific Benchmark)',
    region_china: 'China · Qaidam Plateau (38.56° N, 93.87° E)',
    region_qassim: 'Al-Qassim · Central Plains (Tornado Benchmark)',
    region_alays: 'Al-Ays · Harrat Lunayyir (Seismic Benchmark SGS)',

    // Additional Metrics & Legends
    ground_truth_heading: 'OBSERVATIONAL GROUND TRUTH',
    metric_tornado_wind: 'MAX GROUND WIND',
    metric_tornado_pressure: 'CYCLOSTROPHIC DEFICIT',
    metric_dust_conc: 'GROUND CONCENTRATION',
    metric_wind_speed: 'WIND SPEED',
    metric_eq_pga: 'PEAK GROUND ACCEL (PGA)',
    metric_eq_mmi: 'MERCALLI INTENSITY',
    metric_peak_level: 'PEAK SEA LEVEL DISP',
    legend_ground_wind: 'Ground wind speed · m/s',
    legend_dust_conc: 'Ground concentration · µg/m³',
    legend_eq_disp: 'Surface displacement · m',
    legend_sea_disp: 'Sea-surface displacement · m',
    // Export Modal & Formats
    export_btn: '↓ Export Simulation & Data',
    export_modal_title: 'Export Scientific Simulation Results & Media',
    export_modal_subtitle: 'Select the desired format for scientific documentation, data analysis, and media briefing:',
    export_card_pdf_title: 'Scientific Simulation Dossier (PDF)',
    export_card_pdf_desc: 'Comprehensive academic research dossier containing scenario parameters, physics validation, early warnings, and settlement impact table.',
    export_card_pdf_btn: 'Download PDF Report ↓',
    export_card_video_title: '3D Simulation Video Clip (WebM / MP4)',
    export_card_video_desc: 'High-definition animated recording across all 60 frames captured directly from the 3D WebGL canvas.',
    export_card_video_btn: 'Record & Download Video ↓',
    export_card_exl_title: 'Advanced Formatted Spreadsheet (EXL / Excel)',
    export_card_exl_desc: 'Multi-tab styled Microsoft Excel workbook with colored headers, scenario metadata, station time series, and impact reach.',
    export_card_exl_btn: 'Download Excel (.xlsx) ↓',
    export_card_mp3_title: 'Geophysical Acoustic Sonification (MP3 Audio)',
    export_card_mp3_desc: 'Scientific physical sonification translating wavefield and vortex dynamics into audible sound, finished with early warning alert tone.',
    export_card_mp3_btn: 'Download Audio (MP3) ↓',
    export_card_csv_title: 'Standard Tabular Dataset (CSV Data)',
    export_card_csv_desc: 'UTF-8 BOM CSV table containing station coordinates, time histories, and affected settlements for Python, R, and MATLAB analysis.',
    export_card_csv_btn: 'Download CSV Data ↓',
    export_modal_note: 'Note: Raw developer code archives have been removed. All exports provide clean, presentation-ready media and tabular datasets.',
    export_modal_close: 'Close',
    export_recording_progress: 'Recording simulation clip from WebGL canvas... ',
    export_generating: 'Generating and downloading file... Please wait',
    export_success: 'File successfully generated and downloaded!'
  },

  zh: {
    // Topbar & Branding
    brand_sub: '地球系统 · 科学仿真实验室',
    local_workspace: '本地科研工作区',
    status_ready: '就绪',
    status_computing: '正在计算与数值求解...',
    status_changed: '参数已变更',
    model_notes_btn: '科学模型说明 ↗',
    export_btn: '↓ 导出科研数据包',

    // Sidebar Headings
    section_experiment: '01 / 科学实验',
    main_title: '探索自然物理动力学',
    main_intro: '五大自然灾害 · 独立物理引擎 · 统一地球系统',

    // Hazards
    hazard_tsunami_title: '海啸',
    hazard_tsunami_desc: '浅水长波动力学传播',
    hazard_dust_title: '沙尘暴',
    hazard_dust_desc: '三维传输与斯托克斯沉降',
    hazard_cyclone_title: '热带气旋',
    hazard_cyclone_desc: '荷兰涡旋与风暴潮增水',
    hazard_tornado_title: '龙卷风',
    hazard_tornado_desc: '涡旋动力学与破坏带',
    hazard_earthquake_title: '陆地大陆地震',
    hazard_earthquake_desc: '内陆弹性波场辐射与烈度预测',

    // Settings
    scenario_settings: '情景参数配置',
    reset_btn: '重置默认',
    historical_benchmark: '历史基准事件 (USGS / NOAA / NCM / SGS)',
    benchmark_custom: '自由参数探索与自定义',
    benchmark_sumatra: '2004年苏门答腊海啸 (Mw 9.1 · USGS)',
    benchmark_tohoku: '2011年日本东北海啸 (Mw 9.0 · DART 21418)',
    benchmark_riyadh: '2018年利雅得特大沙尘暴 (WMO 40438)',
    benchmark_gonu: '2007年古努超级气旋 (五级风暴潮)',
    benchmark_qassim: '2020年盖西姆超单体龙卷 (EF2级)',
    benchmark_alays: '2009年阿尔艾斯地震 (Mw 5.7 · 沙特地调局)',

    // Geography & Inputs
    geo_location: '地理位置与经纬度',
    geo_custom: '📍 自定义坐标（手动/地图）',
    pick_on_map: '🗺️ 在地图上选点',
    manual_coord: '⌨️ 手动输入',
    my_location: '🎯 我的当前位置',
    coord_picker_hint: '点击3D地球上的任意位置直接拾取坐标',
    coord_picked_toast: '已成功拾取地理坐标！点击运行仿真即可计算',
    lat_label: '纬度 (°N/S)',
    lon_label: '经度 (°E/W)',
    spatial_res: '空间网格分辨率',
    res_fast: '快速 · 61 × 61',
    res_balanced: '均衡 · 81 × 81',
    res_fine: '精细 · 121 × 121',
    run_btn: '运行地球物理仿真 ↗',
    scenario_real_flag: 'WGS84真实地形 · 理想化物理模型',

    // Viewport & Header Controls
    section_scene: '02 / 三维科学视景',
    view_regional: '区域三维',
    view_globe: '全球地球仪',
    basemap_sat: '🛰️ 卫星实景 (高精度)',
    basemap_relief: '🗺️ 地形与水深',
    loading_text: '正在加载地形数据并执行数值积分',
    loading_sub: '正在检索NOAA ETOPO网格与WGS84正射卫星影像。',
    scene_caption: '拖动旋转 · 滚轮缩放 · 点击地表实时探测',

    // Metrics
    metric_peak: '物理场峰值',
    metric_speed_depth: '波速 / 临界水深',
    metric_time: '仿真模拟时间',
    metric_grid: '空间网格步长',
    alert_badge_title: '早期预警等级',

    // Observations / Inspector
    section_obs: '03 / 科学观测与探测',
    obs_title: '物理场多维探测',
    obs_intro: '选择或点击三维场景中的任意点以跟踪其时间序列变化。',
    chart_time_axis: '时间序列 →',
    obs_points_label: '固定科学观测站点',
    impact_forecast_title: '地理影响范围与早期预警预测',
    impact_col_name: '受影响城市/要地',
    impact_col_coords: '经纬度坐标 (WGS84)',
    impact_col_dist: '距离',
    impact_col_eta: '预计到达时间 (ETA)',
    impact_col_threat: '预测灾害等级',
    model_context_title: '物理模型与理论基础',
    equations_btn: '微分方程与理论假设 ↗',

    // Controls
    gain_wave: '波高视觉增益 × ',
    gain_dust: '沙尘高度增益 × ',
    gain_tornado: '涡旋视觉强度 × ',
    gain_earthquake: '地震动波幅增益 × ',
    time_evolution: '时间演化历程',

    // Alert Levels
    alert_normal: '正常 / 监视',
    alert_advisory: '灾害注意报',
    alert_watch: '防灾警报 (准备)',
    alert_warning: '严重警告 (立即疏散)',

    // Fields
    param_mw: '地震矩震级 (Mw)',
    param_focal_depth: '震源深度 (公里)',
    param_focal_depth_km: '震源深度 (km)',
    param_fault_strike: '断层走向方位角 (°)',
    param_fault_strike_deg: '断层走向方位角 (°)',
    param_amplitude: '指定初始隆起高度',
    param_amplitude_m: '指定初始隆起 (米)',
    param_wind_speed: '最大风速',
    param_wind_m_s: '风速 (米/秒)',
    param_wind_dir: '风向方位角 (朝向)',
    param_direction_deg: '风向方位角 (°)',
    param_diffusivity: '水平湍流扩散系数',
    param_diffusivity_m2_s: '水平湍流扩散系数 (m²/s)',
    param_mass: '释放沙尘总质量',
    param_mass_kg: '释放沙尘总质量 (kg)',
    param_particle: '颗粒物粒径 (PM)',
    param_particle_um: '颗粒物粒径 (µm)',
    param_removal: '大气沉降清除率',
    param_removal_h: '大气沉降清除率 (h⁻¹)',
    param_radius: '最大风速半径',
    param_radius_km: '最大风速半径 (km)',
    param_core_radius: '龙卷风漏斗核心半径',
    param_core_radius_m: '龙卷风漏斗核心半径 (m)',
    param_forward_speed: '龙卷风地面移动速度',
    param_forward_speed_m_s: '地面移动速度 (m/s)',
    param_heading: '移动路径朝向角',
    param_heading_deg: '移动路径朝向角 (°)',
    param_duration: '模拟持续时间',
    param_duration_min: '模拟持续时间 (分钟)',

    // Status & Actions
    status_terrain_preview: '地形预览',
    status_terrain_preview_note: '真实地形预览模式 — 调整设置并点击“应用并模拟”以计算影响范围和早期预警。',
    status_failed: '运行失败',
    run_btn_dirty: '应用并模拟 ↗',
    run_btn_preview: '加载并模拟 ↗',
    auto_switched_to: '已自动切换至',
    choose_water_point: '请为此模型选择水面上的点。',
    switch_to_tsunami: '海啸 ↗',
    switch_to_cyclone: '气旋 ↗',
    switch_to_dust: '沙尘暴 ↗',
    switch_to_tornado: '龙卷风 ↗',
    switch_to_earthquake: '大陆地震 ↗',
    switch_to_inland: '切换至内陆位置 (Al-Ays) ↗',

    // Notes
    region_note_ready: '真实地形已加载。调整设置后运行以更新。',
    region_note_preview: '已在所选坐标加载陆地地形。',
    region_note_coord_selected: '已选择坐标。运行以在此加载真实地形。',

    // Regions
    region_sumatra: '苏门答腊 · 印度洋（海啸基准）',
    region_riyadh: '利雅得 · 阿拉伯半岛',
    region_rubalkhali: '鲁卜哈利沙漠（沙尘暴基准）',
    region_arabian: '阿拉伯海 · 气旋盆地',
    region_redsea: '红海 · 沿海裂谷盆地',
    region_japan: '日本 · 东北海岸（太平洋基准）',
    region_china: '中国 · 柴达木盆地（38.56° N, 93.87° E）',
    region_qassim: '盖西姆 · 中部平原（龙卷风基准）',
    region_alays: '阿尔艾斯 · 卢纳伊尔熔岩田（地震基准）',

    // Additional Metrics & Legends
    ground_truth_heading: '实测观测基准验证 (GROUND TRUTH)',
    metric_tornado_wind: '最大地面风速',
    metric_tornado_pressure: '旋衡气压差',
    metric_dust_conc: '地面粉尘浓度',
    metric_wind_speed: '环境风速',
    metric_eq_pga: '峰值地面加速度 (PGA)',
    metric_eq_mmi: '麦加利地震烈度',
    metric_peak_level: '海平面最大变位',
    legend_ground_wind: '地面风速 · 米/秒',
    legend_dust_conc: '地面粉尘浓度 · 微克/立方米',
    legend_eq_disp: '地表地震位移 · 米',
    legend_sea_disp: '海表位移 · 米',
    // Export Modal & Formats
    export_btn: '↓ 导出模拟与数据',
    export_modal_title: '导出科学模拟结果与媒体',
    export_modal_subtitle: '选择用于学术归档、数据分析与媒体展示的文件格式：',
    export_card_pdf_title: '综合科学模拟报告 (PDF)',
    export_card_pdf_desc: '正式学术研究报告，包含情景设置、物理模型检验、早期预警与受影响城镇清单。',
    export_card_pdf_btn: '下载 PDF 报告 ↓',
    export_card_video_title: '三维模拟动态视频片段 (Video Clip)',
    export_card_video_desc: '直接从三维视口录制全过程（60帧）高帧率动态演示片段。',
    export_card_video_btn: '录制并下载视频 ↓',
    export_card_exl_title: '多表格式化电子表格 (EXL / Excel)',
    export_card_exl_desc: '专业美化 Microsoft Excel 工作簿，含情景总览、台站时间序列与灾害影响范围。',
    export_card_exl_btn: '下载 Excel 工作簿 ↓',
    export_card_mp3_title: '地球物理声学模拟与警报 (MP3 Audio)',
    export_card_mp3_desc: '物理波动与涡旋频率的声学化（Sonification），附带早期预警提示音。',
    export_card_mp3_btn: '下载音频 (MP3) ↓',
    export_card_csv_title: '标准文本数据表 (CSV Data)',
    export_card_csv_desc: '采用 UTF-8 BOM 编码的台站监测数据，可直接在 Excel、MATLAB 或 Python 中处理。',
    export_card_csv_btn: '下载 CSV 数据 ↓',
    export_modal_note: '注意：已移除原始代码压缩包，所有输出均为可直接用于学术答辩与汇报的媒体与数据文件。',
    export_modal_close: '关闭',
    export_recording_progress: '正在录制三维模拟视频... ',
    export_generating: '正在生成并下载文件... 请稍候',
    export_success: '文件生成并下载成功！'
  },

  ja: {
    // Topbar & Branding
    brand_sub: '地球システム · 科学シミュレーション研究室',
    local_workspace: 'ローカル研究ワークスペース',
    status_ready: '準備完了',
    status_computing: '数値計算・物理シミュレーション中...',
    status_changed: 'パラメータ変更済み',
    model_notes_btn: '科学モデル解説 ↗',
    export_btn: '↓ 研究データ一式を出力',

    // Sidebar Headings
    section_experiment: '01 / 科学実験設定',
    main_title: '自然界の物理力を探求する',
    main_intro: '5大自然災害 · 独立した物理エンジン · 単一の地球モデル',

    // Hazards
    hazard_tsunami_title: '津波',
    hazard_tsunami_desc: '浅水長波の伝播ダイナミクス',
    hazard_dust_title: '砂塵嵐',
    hazard_dust_desc: '大気輸送・ストークス重力沈着',
    hazard_cyclone_title: '熱帯低気圧',
    hazard_cyclone_desc: 'ホランド渦と暴風高潮偏差',
    hazard_tornado_title: '竜巻（トルネード）',
    hazard_tornado_desc: '渦動力学・EFスケール被害帯',
    hazard_earthquake_title: '内陸直下型地震',
    hazard_earthquake_desc: '弾性波動伝播と最大加速度GMPE',

    // Settings
    scenario_settings: 'シナリオ設定',
    reset_btn: 'リセット',
    historical_benchmark: '歴史的検証ベンチマーク (USGS / NOAA / NCM / SGS)',
    benchmark_custom: '自由パラメータ探索と検証',
    benchmark_sumatra: '2004年スマトラ島沖津波 (Mw 9.1 · USGS)',
    benchmark_tohoku: '2011年東日本大震災津波 (Mw 9.0 · DART 21418)',
    benchmark_riyadh: '2018年リヤド巨大砂塵嵐 (WMO 40438)',
    benchmark_gonu: '2007年サイクロン・ゴヌ (Cat 5高潮)',
    benchmark_qassim: '2020年アル・カシーム竜巻 (EF2観測)',
    benchmark_alays: '2009年アル・アイス内陸地震 (Mw 5.7 · SGS SNSN)',

    // Geography & Inputs
    geo_location: '地理的位置および緯度経度',
    geo_custom: '📍 カスタム座標（手動／地図）',
    pick_on_map: '🗺️ 地図から選択',
    manual_coord: '⌨️ 手動入力',
    my_location: '🎯 現在地を取得',
    coord_picker_hint: '3D地球上の任意の場所をクリックして座標を直接選択してください',
    coord_picked_toast: '地理座標を取得しました！「シミュレーション実行」をクリックしてください',
    lat_label: '緯度 (°N/S)',
    lon_label: '経度 (°E/W)',
    spatial_res: '空間格子解像度',
    res_fast: '高速 · 61 × 61',
    res_balanced: '標準 · 81 × 81',
    res_fine: '高精度 · 121 × 121',
    run_btn: '地球物理シミュレーション実行 ↗',
    scenario_real_flag: 'WGS84実地形データ · 理想化物理モデル',

    // Viewport & Header Controls
    section_scene: '02 / 3次元可視化シーン',
    view_regional: '地域3D表示',
    view_globe: '地球儀表示',
    basemap_sat: '🛰️ 衛星写真 (Google Maps水準)',
    basemap_relief: '🗺️ 地形・水深図',
    loading_text: '地形読込中および数値積分方程式を求解中',
    loading_sub: 'NOAA ETOPOグリッドとWGS84高解像度衛星画像を読み込んでいます。',
    scene_caption: 'ドラッグで回転 · スクロールでズーム · 地表クリックで数値計測',

    // Metrics
    metric_peak: '最大物理量ピーク',
    metric_speed_depth: '波速 / 臨界水深',
    metric_time: 'シミュレーション経過時間',
    metric_grid: '空間格子間隔',
    alert_badge_title: '早期警報・警戒レベル',

    // Observations / Inspector
    section_obs: '03 / 観測と計測データ',
    obs_title: '物理場のリアルタイム計測',
    obs_intro: 'シーン内の任意の地点を選択またはクリックして時系列を追跡します。',
    chart_time_axis: '時間経過 →',
    obs_points_label: '固定観測地点',
    impact_forecast_title: '地理的影響範囲および早期警報予測',
    impact_col_name: '影響予想都市・要衝',
    impact_col_coords: '緯度経度 (WGS84)',
    impact_col_dist: '距離',
    impact_col_eta: '予想到達時刻 (ETA)',
    impact_col_threat: '予想警戒度',
    model_context_title: '物理モデル解説',
    equations_btn: '基礎方程式と仮定 ↗',

    // Controls
    gain_wave: '波高強調表示 × ',
    gain_dust: '砂塵高度強調 × ',
    gain_tornado: '竜巻渦強調 × ',
    gain_earthquake: '地震動振幅強調 × ',
    time_evolution: '時間発展コントロール',

    // Alert Levels
    alert_normal: '正常 / 監視',
    alert_advisory: '注意報',
    alert_watch: '警報 (警戒準備)',
    alert_warning: '特別警報 (直ちに避難)',

    // Fields
    param_mw: '地震モーメントマグニチュード (Mw)',
    param_focal_depth: '震源の深さ (km)',
    param_focal_depth_km: '震源の深さ (km)',
    param_fault_strike: '断層走向角 (°)',
    param_fault_strike_deg: '断層走向角 (°)',
    param_amplitude: '指定初期隆起量 (代替)',
    param_amplitude_m: '指定初期隆起量 (m)',
    param_wind_speed: '最大風速',
    param_wind_m_s: '風速 (m/s)',
    param_wind_dir: '風向方位角 (進行方向)',
    param_direction_deg: '風向方位角 (°)',
    param_diffusivity: '水平乱流拡散係数',
    param_diffusivity_m2_s: '水平乱流拡散係数 (m²/s)',
    param_mass: '放出全粉塵質量',
    param_mass_kg: '放出全粉塵質量 (kg)',
    param_particle: '粒子径 (PM)',
    param_particle_um: '粒子径 (µm)',
    param_removal: '大気沈着・除去率',
    param_removal_h: '大気沈着・除去率 (h⁻¹)',
    param_radius: '最大風速半径',
    param_radius_km: '最大風速半径 (km)',
    param_core_radius: '竜巻漏斗雲コア半径',
    param_core_radius_m: '竜巻漏斗雲コア半径 (m)',
    param_forward_speed: '竜巻移動速度',
    param_forward_speed_m_s: '竜巻移動速度 (m/s)',
    param_heading: '移動方向角',
    param_heading_deg: '移動方向角 (°)',
    param_duration: '計算時間',
    param_duration_min: '計算時間 (分)',

    // Status & Actions
    status_terrain_preview: '地形プレビュー',
    status_terrain_preview_note: '実地形プレビューモード — 設定を調整して「適用してシミュレート」をクリックすると影響範囲と警報が計算されます。',
    status_failed: '実行失敗',
    run_btn_dirty: '適用してシミュレート ↗',
    run_btn_preview: '読み込みとシミュレート ↗',
    auto_switched_to: '自動切り替え:',
    choose_water_point: 'このモデルでは水面上の点を選択してください。',
    switch_to_tsunami: '津波 ↗',
    switch_to_cyclone: 'サイクロン ↗',
    switch_to_dust: '砂嵐 ↗',
    switch_to_tornado: '竜巻 ↗',
    switch_to_earthquake: '内陸地震 ↗',
    switch_to_inland: '内陸地域（アル・アイス）に切り替え ↗',

    // Notes
    region_note_ready: '実際の地形が読み込まれました。設定を調整して実行すると更新されます。',
    region_note_preview: '選択された座標の陸地地形が読み込まれました。',
    region_note_coord_selected: '座標が選択されました。実行してここに実際の地形を読み込みます。',

    // Regions
    region_sumatra: 'スマトラ · インド洋（津波ベンチマーク）',
    region_riyadh: 'リヤド · アラビア半島',
    region_rubalkhali: 'ルブアルハリ砂漠（砂嵐ベンチマーク）',
    region_arabian: 'アラビア海 · サイクロン流域',
    region_redsea: '紅海 · 沿岸地溝盆地',
    region_japan: '日本 · 東北沿岸（太平洋ベンチマーク）',
    region_china: '中国 · ツァイダム盆地（38.56° N, 93.87° E）',
    region_qassim: 'アル・カシーム · 中央平原（竜巻ベンチマーク）',
    region_alays: 'アル・アイス · ハッラ・ルナイイル（地震ベンチマーク）',

    // Additional Metrics & Legends
    ground_truth_heading: '観測地上実測値検証 (GROUND TRUTH)',
    metric_tornado_wind: '最大地上風速',
    metric_tornado_pressure: '旋衡気圧降下',
    metric_dust_conc: '地上ダスト濃度',
    metric_wind_speed: '環境風速',
    metric_eq_pga: '最大地動加速度 (PGA)',
    metric_eq_mmi: '改正メルカリ震度',
    metric_peak_level: '海面最大変位',
    legend_ground_wind: '地上風速 · m/s',
    legend_dust_conc: '地上ダスト濃度 · µg/m³',
    legend_eq_disp: '地表地震変位 · m',
    legend_sea_disp: '海表面変位 · m',
    // Export Modal & Formats
    export_btn: '↓ シミュレーション出力',
    export_modal_title: '科学シミュレーション結果とメディアの出力',
    export_modal_subtitle: '学術報告、データ解析、メディア提示用の出力形式を選択してください：',
    export_card_pdf_title: '科学シミュレーション総合報告書 (PDF)',
    export_card_pdf_desc: 'シナリオ設定、物理検証、早期警報、被災想定地域を網羅した学術報告書。',
    export_card_pdf_btn: 'PDF報告書を保存 ↓',
    export_card_video_title: '3Dシミュレーション動画クリップ (Video)',
    export_card_video_desc: '3Dビューポートから全60フレームの動的伝播を直接記録した高解像度動画。',
    export_card_video_btn: '動画を録画・保存 ↓',
    export_card_exl_title: '整形済み多機能ワークブック (EXL / Excel)',
    export_card_exl_desc: 'シナリオ概要、観測点時系列、影響予測一覧を含むMicrosoft Excelワークブック。',
    export_card_exl_btn: 'Excel (.xlsx) を保存 ↓',
    export_card_mp3_title: '地球物理波動音響化と警報音 (MP3 Audio)',
    export_card_mp3_desc: '波動・渦動の力学周波数を可聴音に変換したソニフィケーションと早期警報チャイム。',
    export_card_mp3_btn: '音声 (MP3) を保存 ↓',
    export_card_csv_title: '標準テーブルデータ (CSV Data)',
    export_card_csv_desc: 'UTF-8 BOM付きCSV形式で、PythonやMATLAB、Excelですぐに解析可能。',
    export_card_csv_btn: 'CSVデータを保存 ↓',
    export_modal_note: '注記：開発者用生コードアーカイブは廃止され、学術発表に直結するメディアとデータが出力されます。',
    export_modal_close: '閉じる',
    export_recording_progress: '3Dキャンバスから動画クリップを録画中... ',
    export_generating: 'ファイルを生成中... しばらくお待ちください',
    export_success: 'ファイルの生成とダウンロードが完了しました！'
  }
};


Object.assign(I18N.ar, {"ui_extra_0": "تضاريس حقيقية وقناع بحري لهذا الموقع.", "ui_extra_1": "انتشار أمواج المحيط الضحلة", "ui_extra_2": "عادي / مستقر", "ui_extra_3": "إزاحة سطح البحر · م", "ui_extra_4": "−الذروة", "ui_extra_5": "0 (سطح البحر)", "ui_extra_6": "+الذروة", "ui_extra_7": "مضاعفة ارتفاع الموجة × 10,000", "ui_extra_8": "البداية", "ui_extra_9": "15 دقيقة", "ui_extra_10": "30 دقيقة", "ui_extra_11": "المحرك الفيزيائي المستقل", "ui_extra_12": "61 إطاراً · حوسبة عددية", "ui_extra_13": "ارتفاع سطح البحر", "ui_extra_14": "معادلات المياه الضحلة الخطية", "ui_extra_15": "انتشار محسوب للأمواج عبر جرف قاري وتضاريس بحرية حقيقية.", "ui_extra_16": "جاري تحضير الملف...", "ui_extra_17": "تحليل فيزيائي تفصيلي لانتشار الظاهرة وحساب المسافات الدقيقة وزمن الوصول التقديري (ETA) ومستوى الخطورة للمراكز الحضرية والموانئ والمطارات.", "ui_extra_18": "📍 اختر المدينة أو المنطقة:", "ui_extra_19": "🎯 موقعي الحالي", "ui_extra_20": "🔄 تحديث", "ui_extra_21": "درجة الحرارة", "ui_extra_22": "مقياس سطحي (2m)", "ui_extra_23": "الرطوبة النسبية", "ui_extra_24": "مؤشر جفاف التربة", "ui_extra_25": "الضغط الجوي", "ui_extra_26": "ضغط مستوى السطح", "ui_extra_27": "سرعة وهبات الرياح", "ui_extra_28": "هبات قصوى: — km/h", "ui_extra_29": "اتجاه الرياح السائدة", "ui_extra_30": "زاوية السمت: —°", "ui_extra_31": "مؤشر عدم الاستقرار (CAPE)", "ui_extra_32": "طاقة السحب الركامية", "ui_extra_33": "خطر العواصف الغبارية والرملية", "ui_extra_34": "جاري تحليل سرعة الاحتكاك الحرج $u_*$ ومستوى الرطوبة...", "ui_extra_35": "خطر الرياح العنيفة والتورنيدو", "ui_extra_36": "جاري تقييم طاقة الحمل الحراري والانفجارات الهابطة...", "ui_extra_37": "مخطط توقعات الرياح وهبات العواصف للـ 24 ساعة القادمة (ECMWF IFS):", "ui_extra_38": "الكل (All Events)", "ui_extra_39": "زلزال (Earthquake)", "ui_extra_40": "تسونامي (Tsunami)", "ui_extra_41": "إعصار مداري (Cyclone)", "ui_extra_42": "عاصفة رملية (Dust)", "ui_extra_43": "تورنيدو (Tornado)", "ui_attr_44": "رادار التوقعات الجوية الحية والإنذار المبكر", "ui_attr_45": "مكتبة الأحداث المرجعية التاريخية الموثقة", "ui_attr_46": "انقر في أي مكان على الكرة الأرضية لتحديد الإحداثيات", "ui_attr_47": "إدخال يدوي بالأرقام", "ui_attr_48": "تحديد موقعي الجغرافي الحالي عبر GPS", "ui_attr_49": "صور أقمار صناعية واقعية", "ui_attr_50": "تضاريس وأعماق طبوغرافية", "ui_attr_51": "إعادة ضبط زاوية الكاميرا", "ui_attr_52": "تدوير تلقائي للمشهد", "ui_attr_53": "التقاط صورة بدقة عالية", "ui_attr_54": "تنزيل جدول التأثير كـ CSV", "ui_attr_55": "تنزيل الجدول", "ui_attr_56": "تكبير وعرض كامل الجدول", "ui_attr_57": "تكبير الجدول", "ui_attr_58": "تنزيل جدول البيانات بصيغة CSV المتوافقة مع Excel", "ui_attr_59": "تنزيل مصنف بيانات Excel كامل", "ui_attr_60": "طباعة أو تصدير الجدول كـ PDF", "ui_attr_61": "إغلاق النافذة", "ui_attr_62": "إغلاق", "ui_attr_63": "جلب الطقس لموقعي الحالي عبر GPS", "ui_attr_64": "تحديث البيانات", "ui_attr_65": "إغلاق", "developer_credit": "تم تطويره من قبل: جود العسيري ورزان باسودان"});
Object.assign(I18N.en, {"ui_extra_0": "Real terrain and ocean mask for this location.", "ui_extra_1": "Shallow ocean wave propagation", "ui_extra_2": "Normal / Stable", "ui_extra_3": "Sea surface displacement · m", "ui_extra_4": "−Peak", "ui_extra_5": "0 (Mean sea level)", "ui_extra_6": "+Peak", "ui_extra_7": "Wave height exaggeration × 10,000", "ui_extra_8": "Start", "ui_extra_9": "15 minutes", "ui_extra_10": "30 minutes", "ui_extra_11": "Independent physics engine", "ui_extra_12": "61 frames · numerical computation", "ui_extra_13": "Sea surface elevation", "ui_extra_14": "Linear shallow water equations", "ui_extra_15": "Computed wave propagation across real bathymetry and continental shelf.", "ui_extra_16": "Preparing file…", "ui_extra_17": "Detailed geographic impact analysis, distances and estimated arrival times (ETA) for settlements, ports and airports.", "ui_extra_18": "📍 Select a city or region:", "ui_extra_19": "🎯 My location", "ui_extra_20": "🔄 Refresh", "ui_extra_21": "Temperature", "ui_extra_22": "Surface measurement (2m)", "ui_extra_23": "Relative humidity", "ui_extra_24": "Soil dryness indicator", "ui_extra_25": "Atmospheric pressure", "ui_extra_26": "Surface pressure", "ui_extra_27": "Wind speed and gusts", "ui_extra_28": "Max gust: — km/h", "ui_extra_29": "Prevailing wind direction", "ui_extra_30": "Azimuth: —°", "ui_extra_31": "Instability index (CAPE)", "ui_extra_32": "Convective available potential energy", "ui_extra_33": "Dust and sandstorm risk", "ui_extra_34": "Analyzing friction velocity and humidity…", "ui_extra_35": "Severe wind and tornado risk", "ui_extra_36": "Evaluating convection and downdrafts…", "ui_extra_37": "24-hour wind and gust forecast (ECMWF IFS):", "ui_extra_38": "All events", "ui_extra_39": "Earthquake", "ui_extra_40": "Tsunami", "ui_extra_41": "Cyclone", "ui_extra_42": "Dust storm", "ui_extra_43": "Tornado", "ui_attr_44": "Live weather radar and early warning", "ui_attr_45": "Historical benchmark library", "ui_attr_46": "Click the globe to select coordinates", "ui_attr_47": "Enter coordinates manually", "ui_attr_48": "Current location", "ui_attr_49": "More information", "ui_attr_50": "More information", "ui_attr_51": "More information", "ui_attr_52": "More information", "ui_attr_53": "More information", "ui_attr_54": "More information", "ui_attr_55": "More information", "ui_attr_56": "More information", "ui_attr_57": "More information", "ui_attr_58": "Download Excel-compatible CSV", "ui_attr_59": "Download Excel workbook", "ui_attr_60": "Print or export table as PDF", "ui_attr_61": "Close window", "ui_attr_62": "Close", "ui_attr_63": "Get weather for current GPS location", "ui_attr_64": "Refresh data", "ui_attr_65": "Close", "developer_credit": "Developed by: Joud AL-asiri & Razan Basudan"});
Object.assign(I18N.en, {"benchmarks_lib_btn": "📚 Historical events", "benchmarks_modal_subtitle": "Historical event catalog with agency references for comparison with observations.", "benchmarks_modal_title": "Historical benchmark library", "impact_modal_footer_note": "* Model estimates use NOAA ETOPO 2022 topography and WGS84 coordinates.", "impact_tab_local": "Local strategic hubs", "impact_tab_transboundary": "Regional cross-border impact (Saudi Arabia and Arabian Gulf)", "simulate_weather_btn": "🚀 Run a 3D simulation of these weather conditions ↗", "weather_modal_subtitle": "Numerical weather forecasts from global meteorological models.", "weather_modal_title": "Live weather radar and alerts", "weather_radar_btn": "📡 Live weather radar"});
Object.assign(I18N.ar, {"benchmarks_lib_btn": "📚 مكتبة الأحداث الواقعية", "benchmarks_modal_subtitle": "قاعدة بيانات أحداث حقيقية معتمدة من USGS, NOAA, SGS, NCM لمطابقة نتائج المحاكاة بأجهزة الرصد الميداني.", "benchmarks_modal_title": "مكتبة الأحداث المرجعية التاريخية الموثقة", "impact_modal_footer_note": "* البيانات مستندة إلى نماذج الحل العددي التفاضلي مع طبوغرافيا NOAA ETOPO 2022 وإحداثيات WGS84 Geodetic.", "impact_tab_local": "المواقع المحلية المباشرة", "impact_tab_transboundary": "🇸🇦 التأثير الإقليمي العابر للحدود", "simulate_weather_btn": "تشغيل محاكاة فيزيائية 3D لهذه الحالة الجوية في المنصة ↗", "weather_modal_subtitle": "تنبؤات عددية مستقاة عبر بروتوكولات WMO / ECMWF IFS لنماذج الأرصاد الجوية العالمية.", "weather_modal_title": "رادار التوقعات الجوية الحية ونظام الإنذار المبكر", "weather_radar_btn": "📡 رادار الطقس الحي والإنذار"});
let currentLang = 'en';

export function getLanguage() {
  return currentLang;
}

export function t(key) {
  return I18N[currentLang]?.[key] || I18N['en']?.[key] || '';
}

export function setLanguage(lang) {
  if (!I18N[lang]) lang = 'en';
  currentLang = lang;
  
  // Set document direction and language attribute
  const isRTL = lang === 'ar';
  document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  document.documentElement.setAttribute('lang', lang==='en'?'en-US':lang);
  document.body.classList.toggle('rtl', isRTL);
  document.querySelectorAll('input[type=number], input[type=range]').forEach(el => {el.lang='en-US'; el.dir='ltr';});

  // Apply to all elements with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const translation = t(key);
    if (translation) {
      if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) {
        el.value = translation;
      } else {
        el.textContent = translation;
      }
    }
  });

  // Apply to all elements with data-i18n-title
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    const translation = t(key);
    if (translation) el.setAttribute('title', translation);
  });

  for (const attr of ['aria-label','placeholder']) document.querySelectorAll('[data-i18n-'+attr+']').forEach(el=>{const value=t(el.getAttribute('data-i18n-'+attr));if(value)el.setAttribute(attr,value);});
  // Dispatch global event so UI components can re-render labels
  window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang } }));
}
