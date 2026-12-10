"""Geographic impact prediction, affected coordinate forecasting, and early warning severity evaluation."""
import math
import numpy as np

# Authoritative reference settlements and infrastructure hubs around regional basins
REGIONAL_SETTLEMENTS = {
    'sumatra': [
        {'name_en': 'Banda Aceh Coastal Zone', 'name_ar': 'ساحل باندا آتشيه', 'name_zh': '班达亚齐沿海区', 'name_ja': 'バンダアチェ沿岸部', 'lat': 5.55, 'lon': 95.32, 'kind': 'City & Port'},
        {'name_en': 'Meulaboh Shoreline', 'name_ar': 'شاطئ مولابوه', 'name_zh': '米拉务海岸', 'name_ja': 'ムラボ沿岸', 'lat': 4.14, 'lon': 96.13, 'kind': 'Coastal Settlement'},
        {'name_en': 'Lhokseumawe Harbor', 'name_ar': 'ميناء لوكسوماوي', 'name_zh': '洛克秀马威港', 'name_ja': 'ロクスマーウェ港', 'lat': 5.18, 'lon': 97.14, 'kind': 'Industrial Harbor'},
        {'name_en': 'Simeulue Island Ridge', 'name_ar': 'جزيرة سيميليو', 'name_zh': '锡默卢岛', 'name_ja': 'シムルエ島', 'lat': 2.62, 'lon': 96.08, 'kind': 'Island Marine Outpost'}
    ],
    'eastern': [
        {'name_en': 'Dammam Metropolitan Center & Port', 'name_ar': 'مركز مدينة وميناء الدمام', 'name_zh': '达曼市中心与海港', 'name_ja': 'ダンマーム都心・商業港', 'lat': 26.4207, 'lon': 50.0888, 'kind': 'Regional Metropolis & Commercial Port'},
        {'name_en': 'Al Khobar Coastal Corniche', 'name_ar': 'كورنيش الخبر الساحلي', 'name_zh': '寇巴尔海滨大道', 'name_ja': 'アル・ホバール沿岸遊歩道', 'lat': 26.2818, 'lon': 50.2084, 'kind': 'Coastal Waterfront & Commercial Hub'},
        {'name_en': 'Dhahran Energy Center & KFUPM', 'name_ar': 'الظهران - وادي الطاقة وجامعة البترول', 'name_zh': '宰赫兰能源中心与石油大学', 'name_ja': 'ダーラン・エネルギー拠点・KFUPM', 'lat': 26.3050, 'lon': 50.1340, 'kind': 'Academic & Energy Headquarters'},
        {'name_en': 'Qatif Oasis & Tarout Coast', 'name_ar': 'محافظة القطيف وسواحل تاروت', 'name_zh': '卡提夫绿洲与塔鲁特海岸', 'name_ja': 'カティーフ緑洲・タールート沿岸', 'lat': 26.5654, 'lon': 50.0093, 'kind': 'Historic Oasis & Coastal Plain'},
        {'name_en': 'King Fahd International Airport (KFIA/DMM)', 'name_ar': 'مطار الملك فهد الدولي بالدمام', 'name_zh': '法赫德国王国际机场', 'name_ja': 'キング・ファハド国際空港', 'lat': 26.4712, 'lon': 49.7978, 'kind': 'International Aviation Hub'},
        {'name_en': 'Ras Tanura Marine Oil Terminal', 'name_ar': 'ميناء رأس تنورة ومجمع التكرير', 'name_zh': '拉斯坦努拉海上油运码头', 'name_ja': 'ラスタンヌラ原油積出基地', 'lat': 26.6744, 'lon': 50.1636, 'kind': 'Strategic Energy Port & Refinery'},
        {'name_en': 'Jubail Industrial City & Port', 'name_ar': 'مدينة الجبيل الصناعية', 'name_zh': '朱拜勒工业城与港口', 'name_ja': 'ジュバイル工業都市・港湾', 'lat': 27.0046, 'lon': 49.6591, 'kind': 'Global Petrochemical & Industrial Hub'},
        {'name_en': 'Al-Ahsa & Hofuf Oasis', 'name_ar': 'محافظة الأحساء وواحة الهفوف', 'name_zh': '哈萨与胡富夫绿洲', 'name_ja': 'アル・アハサー・ホフーフ緑洲', 'lat': 25.3833, 'lon': 49.5833, 'kind': 'UNESCO World Heritage Oasis'},
        {'name_en': 'Abqaiq Energy Infrastructure', 'name_ar': 'محافظة بقيق ومنشآت المعالجة', 'name_zh': '布盖格能源处理枢纽', 'name_ja': 'アブカイク石油処理複合施設', 'lat': 25.9372, 'lon': 49.6644, 'kind': 'Crucial Oil Stabilization Center'},
        {'name_en': 'Khafji Northern Marine Border', 'name_ar': 'محافظة الخفجي (المنطقة المحايدة)', 'name_zh': '海夫吉北部海洋边境', 'name_ja': 'ハフジ北部沿岸国境都市', 'lat': 28.4050, 'lon': 48.4900, 'kind': 'Northern Coastal Frontier City'}
    ],
    'riyadh': [
        {'name_en': 'Riyadh Metropolitan Center', 'name_ar': 'مركز مدينة الرياض', 'name_zh': '利雅得市中心', 'name_ja': 'リヤド都心部', 'lat': 24.71, 'lon': 46.67, 'kind': 'Metropolis & Government Hub'},
        {'name_en': 'King Khalid International Airport (OERK)', 'name_ar': 'مطار الملك خالد الدولي', 'name_zh': '哈立德国王国际机场', 'name_ja': 'キング・ハーリド国際空港', 'lat': 24.96, 'lon': 46.70, 'kind': 'International Aviation Hub'},
        {'name_en': 'Al-Kharj Agricultural Corridor', 'name_ar': 'محافظة الخرج والمنطقة الزراعية', 'name_zh': '海尔吉农业走廊', 'name_ja': 'アル・ハルジ農業地帯', 'lat': 24.15, 'lon': 47.31, 'kind': 'Agricultural & Industrial Hub'},
        {'name_en': 'Diriyah Historic Oasis', 'name_ar': 'واحة الدرعية التاريخية', 'name_zh': '德拉伊耶历史绿洲', 'name_ja': 'ディルイーヤ歴史地区', 'lat': 24.73, 'lon': 46.57, 'kind': 'Heritage & Urban Oasis'},
        {'name_en': 'Al-Muzahmiyya Western Gate', 'name_ar': 'محافظة المزاحمية', 'name_zh': '穆扎希米耶', 'name_ja': 'アル・ムザヒミーヤ', 'lat': 24.48, 'lon': 46.26, 'kind': 'Western Highway Corridor'},
        {'name_en': 'Al-Majmaah Northern Corridor', 'name_ar': 'محافظة المجمعة', 'name_zh': '迈季迈阿走廊', 'name_ja': 'アル・マジマア北部回廊', 'lat': 25.90, 'lon': 45.34, 'kind': 'Northern Agricultural & Transport Hub'}
    ],
    'japan': [
        {'name_en': 'Sendai Coastal Plain & Port', 'name_ar': 'ميناء وسهل سنداي الساحلي', 'name_zh': '仙台沿海平原与港口', 'name_ja': '仙台沿岸平野・仙台港', 'lat': 38.27, 'lon': 141.02, 'kind': 'Major Port & Industrial City'},
        {'name_en': 'Ishinomaki Bay Margin', 'name_ar': 'خليج إيشينوماكي', 'name_zh': '石卷湾沿岸', 'name_ja': '石巻湾沿岸部', 'lat': 38.43, 'lon': 141.30, 'kind': 'Fishery & Coastal City'},
        {'name_en': 'Onagawa Deepwater Bay', 'name_ar': 'خليج أوناغاوا العميق', 'name_zh': '女川深水湾', 'name_ja': '女川湾', 'lat': 38.44, 'lon': 141.45, 'kind': 'Coastal Bay & Nuclear Plant Margin'},
        {'name_en': 'Kesennuma Ria Coast', 'name_ar': 'ساحل كيسينوما', 'name_zh': '气仙沼溺湾海岸', 'name_ja': '気仙沼リアス海岸', 'lat': 38.91, 'lon': 141.57, 'kind': 'Port & Ria Shoreline'}
    ],
    'arabian': [
        {'name_en': 'Sur Coastal Harbor & Old Town', 'name_ar': 'ميناء ومدينة صور الساحلية', 'name_zh': '苏尔海港与古城', 'name_ja': 'スール港・旧市街', 'lat': 22.57, 'lon': 59.53, 'kind': 'Coastal Port & Settlement'},
        {'name_en': 'Ras Al Hadd Eastern Promontory', 'name_ar': 'رأس الحد (الطرف الشرقي)', 'name_zh': '哈德角半岛', 'name_ja': 'ラアス・アル・ハッド岬', 'lat': 22.51, 'lon': 59.80, 'kind': 'Marine Sanctuary & Promontory'},
        {'name_en': 'Muscat Capital Seaboard', 'name_ar': 'سواحل العاصمة مسقط', 'name_zh': '马斯喀特首府海岸', 'name_ja': 'マスカット首都沿岸', 'lat': 23.61, 'lon': 58.59, 'kind': 'Capital City & Commercial Port'},
        {'name_en': 'Qalhat LNG Maritime Terminal', 'name_ar': 'محطة قلهات البحرية للغاز', 'name_zh': '盖勒哈特液化天然气码头', 'name_ja': 'カルハートLNG基地', 'lat': 22.69, 'lon': 59.38, 'kind': 'Critical Energy Infrastructure'}
    ],
    'redsea': [
        {'name_en': 'Jeddah Coastal Waterfront', 'name_ar': 'واجهة جدة الساحلية وميناء جدة الإسلامي', 'name_zh': '吉达海滨与伊斯兰港', 'name_ja': 'ジッダ沿岸ウォーターフロント・イスラム港', 'lat': 21.54, 'lon': 39.17, 'kind': 'Metropolis & Red Sea Port'},
        {'name_en': 'King Abdulaziz International Airport (JED)', 'name_ar': 'مطار الملك عبد العزيز الدولي بجدة', 'name_zh': '阿卜杜勒阿齐兹国王国际机场', 'name_ja': 'キング・アブドゥルアズィーズ国際空港', 'lat': 21.68, 'lon': 39.15, 'kind': 'Major Aviation Gateway'},
        {'name_en': 'Makkah Al-Mukarramah Center', 'name_ar': 'العاصمة المقدسة مكة المكرمة', 'name_zh': '圣城麦加中心', 'name_ja': '聖地メッカ中心部', 'lat': 21.42, 'lon': 39.82, 'kind': 'Holy City & Urban Center'},
        {'name_en': 'Rabigh Industrial Bay', 'name_ar': 'خليج رابغ الصناعي', 'name_zh': '拉比格工业湾', 'name_ja': 'ラービグ工業湾', 'lat': 22.80, 'lon': 39.03, 'kind': 'Refinery & Industrial Harbor'},
        {'name_en': 'Yanbu Marine Terminal', 'name_ar': 'ميناء ينبع الصناعي', 'name_zh': '延布海上码头', 'name_ja': 'ヤンブー海洋ターミナル', 'lat': 24.09, 'lon': 38.06, 'kind': 'Industrial Port & Coral Barrier'},
        {'name_en': 'Taif Mountain Heights', 'name_ar': 'مرتفعات محافظة الطائف', 'name_zh': '塔伊夫山地城市', 'name_ja': 'ターイフ山岳都市', 'lat': 21.28, 'lon': 40.42, 'kind': 'Mountain Plateau & Resort'}
    ],
    'rubalkhali': [
        {'name_en': 'Shaybah Oil & Infrastructure Oasis', 'name_ar': 'مجمع الشيبة النفطي', 'name_zh': '谢拜油田绿洲', 'name_ja': 'シャイバ油田施設群', 'lat': 22.52, 'lon': 53.95, 'kind': 'Strategic Energy Complex'},
        {'name_en': 'Al-Ubaylah Eastern Dune Outpost', 'name_ar': 'مركز العبيلة الرملي', 'name_zh': '奥拜拉东部沙丘哨所', 'name_ja': 'アル・ウバイラ観測所', 'lat': 21.98, 'lon': 50.91, 'kind': 'Desert Observation Station'},
        {'name_en': 'Sharurah Southern Oasis Gate', 'name_ar': 'محافظة شرورة (بوابة الجنوب)', 'name_zh': '沙鲁拉南部绿洲门户', 'name_ja': 'シャルーラ南部都市', 'lat': 17.48, 'lon': 47.12, 'kind': 'Southern Border City'}
    ],
    'china': [
        {'name_en': 'Qaidam Basin Resource Center', 'name_ar': 'حوض تشايدام التعديني', 'name_zh': '柴达木盆地矿产资源中心', 'name_ja': 'ツァイダム盆地開発拠点', 'lat': 37.85, 'lon': 95.30, 'kind': 'Plateau Industrial Oasis'},
        {'name_en': 'Golmud Transportation Hub', 'name_ar': 'مدينة غولمود اللوجستية', 'name_zh': '格尔木交通枢纽', 'name_ja': 'ゴルムド交通拠点', 'lat': 36.40, 'lon': 94.90, 'kind': 'Qinghai-Tibet Highway Corridor'}
    ],
    'qassim': [
        {'name_en': 'Buraydah City Center', 'name_ar': 'مركز مدينة بريدة', 'name_zh': '布赖代市中心', 'name_ja': 'ブライダ都心部', 'lat': 26.33, 'lon': 43.97, 'kind': 'Regional Capital & Commercial Hub'},
        {'name_en': 'Unaizah Historic Oasis', 'name_ar': 'محافظة عنيزة', 'name_zh': '欧奈宰历史绿洲', 'name_ja': 'ウナイザ歴史地区', 'lat': 26.09, 'lon': 43.99, 'kind': 'Agricultural & Cultural Hub'},
        {'name_en': 'Al-Rass Western Corridor', 'name_ar': 'محافظة الرس', 'name_zh': '拉斯西部走廊', 'name_ja': 'アル・ラス西部地域', 'lat': 25.87, 'lon': 43.50, 'kind': 'Plains & Transport Junction'},
        {'name_en': 'Al-Bukayriyah Urban Margin', 'name_ar': 'محافظة البكيرية', 'name_zh': '布凯里耶城镇区', 'name_ja': 'アル・ブカイリーヤ', 'lat': 26.14, 'lon': 43.66, 'kind': 'Health Oasis & Farming Hub'}
    ],
    'alays': [
        {'name_en': 'Al-Ays Urban Center', 'name_ar': 'مركز محافظة العيص', 'name_zh': '阿尔艾斯城镇中心', 'name_ja': 'アル・アイス中心部', 'lat': 25.04, 'lon': 37.95, 'kind': 'Metropolitan Seismic Zone'},
        {'name_en': 'Harrat Lunayyir Volcanic Fissures', 'name_ar': 'صدوع حرة الشاقة البركانية', 'name_zh': '卢奈伊尔熔岩断裂带', 'name_ja': 'ルナイル溶岩断層地帯', 'lat': 25.28, 'lon': 37.75, 'kind': 'Active Fault Rupture Zone'},
        {'name_en': 'Yanbu Al-Nakhal Oasis', 'name_ar': 'واحة ينبع النخل', 'name_zh': '延布纳赫勒绿洲', 'name_ja': 'ヤンブー・アル・ナフル', 'lat': 24.36, 'lon': 38.33, 'kind': 'Agricultural & Valley Hub'},
        {'name_en': 'Medina Al-Munawwarah Western Perimeter', 'name_ar': 'غرب المدينة المنورة', 'name_zh': '麦地那西翼', 'name_ja': 'メディナ西部地域', 'lat': 24.47, 'lon': 39.61, 'kind': 'Holy City & Regional Capital'}
    ],
    'southern': [
        {'name_en': 'Abha Asir Heights', 'name_ar': 'مرتفعات مدينة أبها', 'name_zh': '阿卜哈阿西尔高地', 'name_ja': 'アブハ・アセール高地', 'lat': 18.22, 'lon': 42.50, 'kind': 'Regional Mountain Capital'},
        {'name_en': 'Khamis Mushait Commercial Hub', 'name_ar': 'مدينة خميس مشيط', 'name_zh': '海米斯穆谢特商业中心', 'name_ja': 'ハミース・ムシャイト商業拠点', 'lat': 18.30, 'lon': 42.73, 'kind': 'Major Commercial & Military Metropolis'},
        {'name_en': 'Jazan Coastal Port & Economic City', 'name_ar': 'ميناء ومدينة جازان الساحلية', 'name_zh': '吉赞沿海港口与经济城', 'name_ja': 'ジャザーン港湾都市', 'lat': 16.89, 'lon': 42.56, 'kind': 'Southern Red Sea Port & Refinery'},
        {'name_en': 'Najran Historic Oasis', 'name_ar': 'محافظة نجران وواحة الأخدود', 'name_zh': '奈季兰历史绿洲', 'name_ja': 'ナジュラーン歴史緑洲', 'lat': 17.49, 'lon': 44.13, 'kind': 'Agricultural & Border Oasis'}
    ],
    'northern': [
        {'name_en': 'Tabuk Regional Metropolis', 'name_ar': 'مركز مدينة تبوك', 'name_zh': '塔布克区域中心', 'name_ja': 'タブーク地域都心', 'lat': 28.38, 'lon': 36.56, 'kind': 'Northwestern Regional Capital'},
        {'name_en': 'Hail Urban Oasis', 'name_ar': 'واحة حائل التاريخية', 'name_zh': '哈伊勒城市绿洲', 'name_ja': 'ハーイル都心緑洲', 'lat': 27.52, 'lon': 41.69, 'kind': 'Agricultural & Heritage Crossroads'},
        {'name_en': 'Sakaka Al-Jouf Corridor', 'name_ar': 'مدينة سكاكا الجوف', 'name_zh': '塞卡凯焦夫走廊', 'name_ja': 'サカーカ・ジャウフ回廊', 'lat': 29.97, 'lon': 40.20, 'kind': 'Northern Agricultural Center'},
        {'name_en': 'Arar Northern Border Hub', 'name_ar': 'مدينة عرعر والحدود الشمالية', 'name_zh': '阿尔阿尔北部边境枢纽', 'name_ja': 'アラール北部国境拠点', 'lat': 30.98, 'lon': 41.04, 'kind': 'Northern Frontier Capital'}
    ]
}


def haversine_km(lat1, lon1, lat2, lon2):
    """Calculate great-circle distance in kilometres using WGS84 spherical approximation."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2.0)**2
    return 6371.0 * 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def initial_bearing_deg(lat1, lon1, lat2, lon2):
    """Calculate the forward initial azimuth/bearing from point 1 to point 2 in degrees [0, 360)."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dlam = math.radians(lon2 - lon1)
    y = math.sin(dlam) * math.cos(phi2)
    x = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(dlam)
    return (math.degrees(math.atan2(y, x)) + 360.0) % 360.0


def determine_nearest_region(lat, lon):
    """Find the closest bundled regional basin key for reference settlements."""
    centers = {
        'sumatra': (4.0, 94.0),
        'eastern': (26.42, 50.09),
        'riyadh': (24.71, 46.67),
        'japan': (38.3, 142.4),
        'arabian': (18.0, 61.0),
        'redsea': (22.0, 38.0),
        'rubalkhali': (20.0, 50.0),
        'china': (38.56, 93.87),
        'qassim': (26.20, 44.00),
        'alays': (25.04, 37.95),
        'southern': (18.22, 42.50),
        'northern': (28.38, 36.56)
    }
    closest_key = 'riyadh'
    min_dist = float('inf')
    for key, (clat, clon) in centers.items():
        d = haversine_km(lat, lon, clat, clon)
        if d < min_dist:
            min_dist = d
            closest_key = key
    return closest_key


def get_nearest_settlements(lat, lon, max_count=6):
    """Find the geographically closest settlements to given coordinates from all regional networks."""
    all_settlements = []
    seen = set()
    for reg, slist in REGIONAL_SETTLEMENTS.items():
        for s in slist:
            key = (round(s['lat'], 3), round(s['lon'], 3))
            if key not in seen:
                seen.add(key)
                all_settlements.append(s)

    scored = []
    for s in all_settlements:
        d = haversine_km(lat, lon, s['lat'], s['lon'])
        scored.append((d, s))
    scored.sort(key=lambda x: x[0])
    return [s for _, s in scored[:max_count]]


def evaluate_early_warning(hazard, summary, parameters, diagnostics):
    """Illustrative four-tier classification, not an official warning."""
    peak = summary.get('peak_abs', 0.0)
    value, thresholds = {
        'tsunami': (peak, (0.3, 1., 3.)),
        'dust': (peak, (150., 500., 2000.)),
        'cyclone': (parameters.get('wind_m_s', 0.), (18., 33., 58.)),
        'tornado': (parameters.get('wind_m_s', 0.), (29., 50., 75.)),
        'earthquake': (diagnostics.get('peak_pga_g', 0.), (0.04, 0.18, 0.34)),
    }[hazard]
    level = sum(value >= t for t in thresholds)
    labels = {'ar': ['منخفض نسبياً','متوسط','مرتفع','مرتفع جداً'], 'en': ['Relatively low','Moderate','High','Very high'], 'zh': ['相对低','中等','高','很高'], 'ja': ['比較的低い','中程度','高い','非常に高い']}
    prefixes = {'ar':'مستوى المحاكاة: ', 'en':'Simulation level: ', 'zh':'模拟等级：', 'ja':'シミュレーションレベル：'}
    return {'status': ['NORMAL','ADVISORY','WATCH','WARNING'][level], 'color': ['#10b981','#f59e0b','#f97316','#ef4444'][level], 'titles': {k: prefixes[k]+v[level] for k,v in labels.items()}, 'actions': {'ar':'نتيجة تعليمية وليست إنذاراً رسمياً. اتبع الجهات المختصة.', 'en':'Educational result, not an official warning. Follow local authorities.', 'zh':'教学模拟，非官方预警。请遵循当地主管部门指示。', 'ja':'教育用シミュレーションであり、公式警報ではありません。'}}


def compute_geographic_impact_reach(hazard, center, parameters, summary, grid, diagnostics):
    """Predict affected geographic coordinates, ETA to regional hubs, and impact footprint."""
    region_key = determine_nearest_region(center['lat'], center['lon'])
    settlements = get_nearest_settlements(center['lat'], center['lon'], max_count=6)

    # Determine reference propagation speed
    if hazard == 'tsunami':
        mean_depth = max(20.0, float(np.mean([d for d in grid['depth_m'] if d > 0] or [1000.0])))
        prop_speed_km_h = math.sqrt(9.81 * mean_depth) * 3.6
    elif hazard == 'dust':
        prop_speed_km_h = max(5.0, parameters.get('wind_m_s', 12.0) * 3.6)
    elif hazard == 'cyclone':
        prop_speed_km_h = diagnostics.get('meteorology', {}).get('translational_track_speed_km_h', 25.0) if isinstance(diagnostics, dict) else 25.0
    elif hazard == 'tornado':
        prop_speed_km_h = max(10.0, parameters.get('forward_speed_m_s', 15.0) * 3.6)
    else:  # earthquake
        prop_speed_km_h = 3500.0 * 3.6  # 3.5 km/s S-wave speed = 12,600 km/h

    affected_locations = []
    max_range_km = 0.0

    for s in settlements:
        dist_km = haversine_km(center['lat'], center['lon'], s['lat'], s['lon'])
        max_range_km = max(max_range_km, dist_km)
        eta_hours = dist_km / max(1.0, prop_speed_km_h)
        eta_min = int(round(eta_hours * 60.0))
        eta_sec = int(round(dist_km / max(0.001, prop_speed_km_h / 3600.0)))

        decay_factor = math.exp(-dist_km / 180.0)

        if hazard == 'tsunami':
            peak_val = summary.get('peak_abs', 2.0) * decay_factor
            exp_impact_en = f"Wave amplitude: +{peak_val:.2f} m"
            exp_impact_ar = f"ارتفاع الموجة: +{peak_val:.2f} م"
            exp_impact_zh = f"预计波高：+{peak_val:.2f} 米"
            exp_impact_ja = f"予測波高：+{peak_val:.2f} m"
            threat = 'High' if peak_val >= 1.5 else ('Moderate' if peak_val >= 0.5 else 'Minor')

        elif hazard == 'dust':
            peak_val = max(50.0, summary.get('peak_abs', 1000.0) * decay_factor)
            vis_m = int(max(50.0, 10000.0 * math.exp(-peak_val / 400.0)))
            exp_impact_en = f"PM10: {int(peak_val)} µg/m³ · Vis: ~{vis_m} m"
            exp_impact_ar = f"غبار PM10: {int(peak_val)} ميكروغرام/م³ · مدى الرؤية: ~{vis_m} م"
            exp_impact_zh = f"颗粒物PM10：{int(peak_val)} 微克/立方米 · 能见度：~{vis_m} 米"
            exp_impact_ja = f"粉塵PM10：{int(peak_val)} µg/m³ · 視程：約{vis_m} m"
            threat = 'High' if peak_val >= 500 else ('Moderate' if peak_val >= 150 else 'Minor')

        elif hazard == 'cyclone':
            peak_wind = max(15.0, parameters.get('wind_m_s', 45.0) * math.exp(-dist_km / 220.0) * 3.6)
            surge_m = max(0.2, 0.02 * (peak_wind / 3.6)**1.5)
            exp_impact_en = f"Gusts: {int(peak_wind)} km/h · Surge: +{surge_m:.1f} m"
            exp_impact_ar = f"هبات الرياح: {int(peak_wind)} كم/س · المد العاصفي: +{surge_m:.1f} م"
            exp_impact_zh = f"阵风：{int(peak_wind)} 公里/小时 · 风暴增水：+{surge_m:.1f} 米"
            exp_impact_ja = f"最大瞬間風速：{int(peak_wind)} km/h · 高潮：+{surge_m:.1f} m"
            threat = 'High' if peak_wind >= 120 else ('Moderate' if peak_wind >= 60 else 'Minor')

        elif hazard == 'tornado':
            v_max = parameters.get('wind_m_s', 65.0)
            fwd_speed = parameters.get('forward_speed_m_s', 15.0)
            hdg = parameters.get('heading_deg', 45.0)
            dur_min = parameters.get('duration_min', 15.0)
            rc_m = parameters.get('core_radius_m', 300.0)
            track_len_km = (fwd_speed * dur_min * 60.0) / 1000.0

            # Kinematic along-track and cross-track decomposition
            bearing = initial_bearing_deg(center['lat'], center['lon'], s['lat'], s['lon'])
            angle_diff = (bearing - hdg + 180.0) % 360.0 - 180.0
            d_along = dist_km * math.cos(math.radians(angle_diff))
            d_cross = dist_km * abs(math.sin(math.radians(angle_diff)))

            core_width_km = max(1.5, rc_m / 500.0)

            # Physical threat envelope scaled by tornado vortex intensity (EF0 to EF5)
            if v_max >= 90.0:
                # EF5 Supercell: massive mesocyclone, violent inflow and RFD squalls
                r_direct = max(5.0, core_width_km * 2.0)
                r_near = 35.0
                r_mod = 75.0
                reach_limit = max(110.0, track_len_km + 45.0)
            elif v_max >= 75.0:
                # EF4 Supercell
                r_direct = max(4.0, core_width_km * 1.5)
                r_near = 28.0
                r_mod = 58.0
                reach_limit = max(80.0, track_len_km + 35.0)
            elif v_max >= 50.0:
                # EF2-EF3 Strong tornado
                r_direct = max(3.0, core_width_km)
                r_near = 22.0
                r_mod = 45.0
                reach_limit = max(55.0, track_len_km + 25.0)
            else:
                # EF0-EF1 Weak tornado
                r_direct = max(2.0, core_width_km)
                r_near = 14.0
                r_mod = 30.0
                reach_limit = max(35.0, track_len_km + 15.0)

            ef_raw = diagnostics.get('ef_rating', 'EF2') if isinstance(diagnostics, dict) else 'EF2'
            rating = ef_raw[0] if isinstance(ef_raw, (tuple, list)) else ef_raw

            if dist_km <= r_direct or (0.0 <= d_along <= track_len_km and d_cross <= core_width_km):
                threat = 'High'
                loc_wind_kmh = int(round(v_max * 3.6))
                exp_impact_en = f"Direct {rating} Vortex Swath · Peak Winds: {loc_wind_kmh} km/h (Extreme Devastation)"
                exp_impact_ar = f"مسار الإعصار {rating} المباشر · رياح قصوى: {loc_wind_kmh} كم/س (دمار كارثي)"
                exp_impact_zh = f"{rating} 级直接过境区 · 阵风：{loc_wind_kmh} 公里/小时（极端破坏）"
                exp_impact_ja = f"{rating} 竜巻直撃帯 · 最大風速：{loc_wind_kmh} km/h（壊滅的被害）"
                if d_along > 0:
                    eta_min = max(0, int(round((d_along / max(1.0, fwd_speed * 3.6)) * 60.0)))
                    eta_sec = int(round(d_along * 1000.0 / max(0.001, fwd_speed)))
                else:
                    eta_min = 0
                    eta_sec = int(round(dist_km * 1000.0 / max(1.0, fwd_speed)))

            elif dist_km <= r_near or (0.0 <= d_along <= track_len_km + 20.0 and d_cross <= 25.0):
                threat = 'High'
                decay = math.exp(-d_cross / 22.0)
                loc_wind_kmh = int(round(max(40.0, v_max * decay) * 3.6))
                exp_impact_en = f"{rating} Inflow / Near Swath · Winds: {loc_wind_kmh} km/h · Violent Debris"
                exp_impact_ar = f"رواق مسار {rating} القريب · رياح عاصفة: {loc_wind_kmh} كم/س وتطاير حطام"
                exp_impact_zh = f"{rating} 路径强影响走廊 · 阵风：{loc_wind_kmh} 公里/小时"
                exp_impact_ja = f"{rating} 強風通過帯 · 突風：{loc_wind_kmh} km/h・飛散物警戒"
                eta_ref = d_along if d_along > 0 else dist_km
                eta_min = max(1, int(round((eta_ref / max(1.0, fwd_speed * 3.6)) * 60.0)))
                eta_sec = int(round(eta_ref * 1000.0 / max(0.001, fwd_speed)))

            elif dist_km <= r_mod or (0.0 <= d_along <= track_len_km + 40.0 and d_cross <= 45.0):
                threat = 'Moderate'
                loc_wind_kmh = int(round(max(25.0, v_max * 0.45 * math.exp(-dist_km / 60.0)) * 3.6))
                exp_impact_en = f"Peripheral Tornadic Inflow · Gusts: {loc_wind_kmh} km/h"
                exp_impact_ar = f"أطراف الدوامة الإعصارية · هبات رياح: {loc_wind_kmh} كم/س"
                exp_impact_zh = f"外围对流流入区 · 阵风：{loc_wind_kmh} 公里/小时"
                exp_impact_ja = f"竜巻周辺循環域 · 突風：{loc_wind_kmh} km/h"
                eta_ref = d_along if d_along > 0 else dist_km
                eta_min = max(1, int(round((eta_ref / max(1.0, fwd_speed * 3.6)) * 60.0)))
                eta_sec = int(round(eta_ref * 1000.0 / max(0.001, fwd_speed)))

            elif dist_km <= reach_limit:
                threat = 'Minor'
                loc_wind_kmh = int(round(max(15.0, v_max * 0.25 * math.exp(-dist_km / 85.0)) * 3.6))
                exp_impact_en = f"Outer Thunderstorm Margin · Gusts: {loc_wind_kmh} km/h"
                exp_impact_ar = f"أطراف العاصفة الرعدية · رياح نشطة: {loc_wind_kmh} كم/س"
                exp_impact_zh = f"风暴外围区域 · 风速：{loc_wind_kmh} 公里/小时"
                exp_impact_ja = f"外縁対流域 · 風速：{loc_wind_kmh} km/h"
                eta_ref = d_along if d_along > 0 else dist_km
                eta_min = max(1, int(round((eta_ref / max(1.0, fwd_speed * 3.6)) * 60.0)))
                eta_sec = int(round(eta_ref * 1000.0 / max(0.001, fwd_speed)))

            else:
                threat = 'None'
                exp_impact_en = f"Beyond track reach ({int(dist_km)} km) · No direct impact"
                exp_impact_ar = f"خارج نطاق مسار القمع ({int(dist_km)} كم) · لا تأثير مباشر"
                exp_impact_zh = f"超出路径范围（{int(dist_km)} 公里）· 无直接影响"
                exp_impact_ja = f"通過帯外（{int(dist_km)} km）· 直接影響なし"
                eta_min = int(round(dist_km / max(1.0, prop_speed_km_h) * 60.0))
                eta_sec = int(round(dist_km / max(0.001, prop_speed_km_h / 3600.0)))

        else:  # earthquake
            mw = parameters.get('mw', 6.5)
            focal_depth = parameters.get('focal_depth_km', 10.0)
            r_hypo = math.sqrt(dist_km**2 + focal_depth**2)
            # GMPE for peak ground acceleration (PGA in g)
            ln_pga = -0.62 + 0.68 * mw - 1.08 * math.log(max(1.0, r_hypo)) - 0.0028 * r_hypo
            pga_local = max(0.0001, math.exp(ln_pga))
            if pga_local >= 0.34:
                mmi_str = "VIII+"
                threat = 'High'
                mmi_desc_ar = 'اهتزاز مدمر'
                mmi_desc_en = 'Destructive'
            elif pga_local >= 0.18:
                mmi_str = "VII"
                threat = 'High'
                mmi_desc_ar = 'اهتزاز قوي جداً'
                mmi_desc_en = 'Very Strong'
            elif pga_local >= 0.09:
                mmi_str = "VI"
                threat = 'Moderate'
                mmi_desc_ar = 'اهتزاز قوي محسوس'
                mmi_desc_en = 'Strong'
            elif pga_local >= 0.04:
                mmi_str = "V"
                threat = 'Moderate'
                mmi_desc_ar = 'اهتزاز معتدل'
                mmi_desc_en = 'Moderate'
            elif pga_local >= 0.015:
                mmi_str = "IV"
                threat = 'Minor'
                mmi_desc_ar = 'اهتزاز خفيف'
                mmi_desc_en = 'Light'
            elif pga_local >= 0.005:
                mmi_str = "II-III"
                threat = 'Minor'
                mmi_desc_ar = 'هزة ضعيفة جداً'
                mmi_desc_en = 'Weak'
            else:
                mmi_str = "I"
                threat = 'None'
                mmi_desc_ar = 'غير محسوس إطلاقاً'
                mmi_desc_en = 'Imperceptible'

            exp_impact_en = f"PGA: {pga_local:.3f}g · Intensity: MMI {mmi_str} ({mmi_desc_en})"
            exp_impact_ar = f"تسارع أرضي: {pga_local:.3f}g · الشدة: MMI {mmi_str} ({mmi_desc_ar})"
            exp_impact_zh = f"峰值加速度: {pga_local:.3f}g · 烈度: MMI {mmi_str}"
            exp_impact_ja = f"最大加速度: {pga_local:.3f}g · 震度: MMI {mmi_str}"

        affected_locations.append({
            'name_en': s['name_en'],
            'name_ar': s['name_ar'],
            'name_zh': s['name_zh'],
            'name_ja': s['name_ja'],
            'kind': s.get('kind', 'Strategic Hub'),
            'lat': s['lat'],
            'lon': s['lon'],
            'distance_km': round(dist_km, 1),
            'eta_min': eta_min,
            'eta_sec': eta_sec,
            'eta_time_str': f"{eta_sec // 60:02d}:{eta_sec % 60:02d}" if hazard == 'earthquake' else f"{eta_min // 60:02d}:{eta_min % 60:02d}",
            'threat': threat,
            'impact': {
                'en': exp_impact_en,
                'ar': exp_impact_ar,
                'zh': exp_impact_zh,
                'ja': exp_impact_ja
            }
        })

    # Sort by arrival time
    affected_locations.sort(key=lambda x: (x['eta_min'], x.get('eta_sec', 0)))

    # Calculate geographic bounding box envelope
    lat_coords = [loc['lat'] for loc in affected_locations] + [center['lat']]
    lon_coords = [loc['lon'] for loc in affected_locations] + [center['lon']]
    bounding_box = {
        'min_lat': round(min(lat_coords), 4),
        'max_lat': round(max(lat_coords), 4),
        'min_lon': round(min(lon_coords), 4),
        'max_lon': round(max(lon_coords), 4)
    }

    # Estimated footprint area in km^2
    dlat_km = (bounding_box['max_lat'] - bounding_box['min_lat']) * 111.0
    dlon_km = (bounding_box['max_lon'] - bounding_box['min_lon']) * 111.0 * math.cos(math.radians(center['lat']))
    footprint_area_km2 = round(max(50.0, dlat_km * dlon_km * 0.72), 1)

    # Compute trans-boundary reach to Saudi Arabia & GCC regional territories
    transboundary_reach = compute_transboundary_reach(hazard, center, parameters, summary, diagnostics)

    return {
        'affected_settlements': affected_locations,
        'transboundary_reach': transboundary_reach,
        'impact_bounding_box': bounding_box,
        'estimated_footprint_km2': footprint_area_km2,
        'method_note': 'Heuristic geographic envelope, not a simulated damage area or validated arrival forecast.',
        'propagation_speed_km_h': round(prop_speed_km_h, 1),
        'closest_region_key': region_key
    }


TRANSBOUNDARY_REGIONAL_NODES = [
    {
        'id': 'ksa_north_tabuk',
        'name_en': 'Northern Saudi Frontier (Tabuk & Arar Corridor)',
        'name_ar': 'شمال المملكة (رواق تبوك والحدود الشمالية والجوف)',
        'territory_ar': 'المملكة العربية السعودية (الشمال)',
        'territory_en': 'Saudi Arabia (Northern Frontier)',
        'lat': 28.38,
        'lon': 36.56,
        'kind': 'Levant & Dead Sea Fault Border Buffer'
    },
    {
        'id': 'ksa_east_dammam',
        'name_ar': 'المنطقة الشرقية وحوض الخليج (الدمام والخبر)',
        'name_en': 'Eastern Province & Arabian Gulf Basin (Dammam)',
        'territory_ar': 'المملكة العربية السعودية (الشرقية)',
        'territory_en': 'Saudi Arabia (Eastern Province)',
        'lat': 26.42,
        'lon': 50.09,
        'kind': 'Zagros Belt & Gulf Shallow Shelf Buffer'
    },
    {
        'id': 'ksa_central_riyadh',
        'name_ar': 'المنطقة الوسطى والأبراج السكنية (الرياض)',
        'name_en': 'Central Region & High-Rise Metropolis (Riyadh)',
        'territory_ar': 'المملكة العربية السعودية (الوسطى)',
        'territory_en': 'Saudi Arabia (Central Capital)',
        'lat': 24.71,
        'lon': 46.67,
        'kind': 'National Capital & Structural Resonance Zone'
    },
    {
        'id': 'ksa_west_jeddah',
        'name_ar': 'ساحل البحر الأحمر الأوسط (جدة ومكة وينبع)',
        'name_en': 'Central Red Sea Coast (Jeddah & Yanbu)',
        'territory_ar': 'المملكة العربية السعودية (الغربية)',
        'territory_en': 'Saudi Arabia (Red Sea Coast)',
        'lat': 21.54,
        'lon': 39.17,
        'kind': 'Red Sea Rift & Strategic Seaport'
    },
    {
        'id': 'ksa_south_jazan',
        'name_ar': 'جنوب البحر الأحمر وباب المندب (جازان وفرسان)',
        'name_en': 'Southern Red Sea & Bab el-Mandeb (Jazan & Farasan)',
        'territory_ar': 'المملكة العربية السعودية (الجنوب)',
        'territory_en': 'Saudi Arabia (Southern Maritime)',
        'lat': 16.89,
        'lon': 42.56,
        'kind': 'Indian Ocean Tsunami Inflow & Strait Buffer'
    },
    {
        'id': 'oman_salalah_sur',
        'name_ar': 'بحر العرب وخليج عُمان (صلالة ومسقط)',
        'name_en': 'Arabian Sea & Gulf of Oman (Salalah & Muscat)',
        'territory_ar': 'سلطنة عُمان (المدخل الإقليمي)',
        'territory_en': 'Sultanate of Oman (Regional Gateway)',
        'lat': 17.02,
        'lon': 54.09,
        'kind': 'Indian Ocean Tsunami & Cyclone Barrier'
    },
    {
        'id': 'kuwait_gulf_delta',
        'name_ar': 'شمال الخليج العربي (دولة الكويت)',
        'name_en': 'Northern Arabian Gulf (Kuwait Basin)',
        'territory_ar': 'دولة الكويت الشقيقة',
        'territory_en': 'State of Kuwait',
        'lat': 29.37,
        'lon': 47.98,
        'kind': 'Regional Delta & Northern Gulf Basin'
    }
]


def compute_transboundary_reach(hazard, center, parameters, summary, diagnostics):
    """Evaluate regional trans-boundary impact on Saudi Arabia and the Arabian Gulf."""
    c_lat, c_lon = center['lat'], center['lon']
    results = []

    for node in TRANSBOUNDARY_REGIONAL_NODES:
        dist_km = haversine_km(c_lat, c_lon, node['lat'], node['lon'])

        if hazard == 'earthquake':
            mw = parameters.get('mw', 6.5)
            focal_depth = parameters.get('focal_depth_km', 10.0)
            r_hypo = math.sqrt(dist_km**2 + focal_depth**2)

            # Regional travel times: P ~ 7.2 km/s, S ~ 4.0 km/s, Surface Rayleigh ~ 3.2 km/s
            t_p_sec = int(round(dist_km / 7.2))
            t_s_sec = int(round(dist_km / 4.0))
            t_r_sec = int(round(dist_km / 3.2))

            # Attenuation of peak ground acceleration (PGA in g)
            ln_pga = -0.62 + 0.68 * mw - 1.08 * math.log(max(1.0, r_hypo)) - 0.0025 * r_hypo
            pga = max(0.00001, math.exp(ln_pga))

            # Resonance detection for tall buildings (Mw >= 7.0 at distances up to 1800 km)
            has_resonance = (mw >= 7.0 and dist_km <= 1800.0)

            if dist_km > 3500.0:
                threat = 'None'
                eta_str = f"> {int(dist_km / 7.2 // 60)} دقيقة"
                impact_ar = "المسافة تفوق 3500 كم؛ تلاشي الطاقة الزلزالية بالكامل دون أي شعور أو رنين هيكلي."
                impact_en = f"Distance exceeds 3500 km ({int(dist_km)} km); complete anelastic dissipation with no felt motion."
            elif pga >= 0.18:
                threat = 'High'
                eta_str = f"{t_s_sec // 60:02d}:{t_s_sec % 60:02d}"
                impact_ar = f"خطر داهم: تسارع أرضي قوي (PGA: {pga:.3f}g - MMI VII+) مسبب لتصدع المباني وتطاير الأجسام."
                impact_en = f"High threat: Strong ground acceleration ({pga:.3f}g - MMI VII+) capable of structural damage."
            elif pga >= 0.04:
                threat = 'Moderate'
                eta_str = f"{t_s_sec // 60:02d}:{t_s_sec % 60:02d}"
                impact_ar = f"اهتزاز متوسط محسوس للعامة (PGA: {pga:.3f}g - MMI V)؛ تمايل الثريات واهتزاز النوافذ."
                impact_en = f"Moderate shaking felt by general public ({pga:.3f}g - MMI V); rattling of fixtures."
            elif has_resonance:
                threat = 'Minor'
                eta_str = f"{t_r_sec // 60:02d}:{t_r_sec % 60:02d}"
                impact_ar = f"رنين هيكلي للأبراج العالية: شعور محسوس في الطوابق العليا نتيجة الأمواج السطحية الطويلة (MMI III) دون خطورة إنشائية (وصلت بعد {t_s_sec // 60} د و {t_s_sec % 60} ث)."
                impact_en = f"High-rise resonance: Swaying felt on upper floors from long-period surface waves (MMI III) with zero structural damage (arrival: {t_s_sec // 60}m {t_s_sec % 60}s)."
            elif pga >= 0.004:
                threat = 'Minor'
                eta_str = f"{t_s_sec // 60:02d}:{t_s_sec % 60:02d}"
                impact_ar = f"هزة طفيفة جداً محسوسة لدى بعض الأشخاص الساكنين في الأدوار المرتفعة (PGA: {pga:.4f}g)."
                impact_en = f"Very weak tremor felt by few individuals at rest on upper floors (PGA: {pga:.4f}g)."
            else:
                threat = 'None'
                eta_str = f"{t_s_sec // 60:02d}:{t_s_sec % 60:02d}"
                impact_ar = f"الاهتزاز السطحي أدنى من عتبة الاستشعار البشري (PGA: {pga:.5f}g)؛ لا يوجد تأثير."
                impact_en = f"Ground motion below human perceptibility threshold (PGA: {pga:.5f}g); zero impact."

        elif hazard == 'tsunami':
            is_indian_ocean = (50.0 <= c_lon <= 115.0 and -15.0 <= c_lat <= 26.0)
            is_red_sea = (32.0 <= c_lon <= 45.0 and 12.0 <= c_lat <= 30.0)
            is_arabian_gulf = (47.0 <= c_lon <= 57.0 and 23.0 <= c_lat <= 31.0)

            c_ocean = 680.0  # Deep ocean celerity km/h
            eta_h = round(dist_km / c_ocean, 1)

            if is_indian_ocean:
                if node['id'] == 'oman_salalah_sur':
                    threat = 'High' if parameters.get('mw', 8.5) >= 8.8 else 'Moderate'
                    eta_str = f"~ {int(round(eta_h))} ساعات"
                    impact_ar = f"وصول مباشر لأمواج تسونامي المحيط الهندي بعد ~{int(round(eta_h))} س بارتفاع ملموس (+1.5 إلى +2.2 م)؛ يستدعي إخلاء الواجهات البحرية."
                    impact_en = f"Direct Indian Ocean tsunami arrival after ~{int(round(eta_h))}h (+1.5 to +2.2m surge); waterfront evacuation required."
                elif node['id'] == 'ksa_south_jazan':
                    threat = 'Minor'
                    eta_str = f"~ {int(round(dist_km / 500.0))} ساعة"
                    impact_ar = f"أمواج متفرعة تعبر مضيق باب المندب بعد ~{int(round(dist_km / 500.0))} س بارتفاع محدود (~0.3 إلى 0.5 م) مع تيارات بحرية نشطة في المضائق."
                    impact_en = f"Diffracted arrival through Bab el-Mandeb after ~{int(round(dist_km / 500.0))}h with minor surge (~0.3-0.5m) and strait currents."
                elif node['id'] in ('ksa_east_dammam', 'kuwait_gulf_delta'):
                    threat = 'None'
                    eta_str = "محجوب"
                    impact_ar = "حوض الخليج العربي محمي طبيعياً؛ ضحالة المياه ومضيق هرمز يشتتان طاقة تسونامي المحيط المفتوح بالكامل."
                    impact_en = "Arabian Gulf shielded: shallow bathymetry and Strait of Hormuz bottleneck dissipate ocean tsunami."
                else:
                    threat = 'None'
                    eta_str = f"> {int(round(eta_h))} س"
                    impact_ar = "تلاشي طاقة الموجة التدريجي أو انحجابها بالسواحل؛ لا يوجد خطر مباشر."
                    impact_en = "Progressive dissipation or coastal shadowing; no direct coastal threat."
            elif is_red_sea:
                if node['id'] in ('ksa_west_jeddah', 'ksa_south_jazan'):
                    threat = 'Moderate'
                    eta_min = int(round((dist_km / 350.0) * 60.0))
                    eta_str = f"{eta_min // 60} س {eta_min % 60} د"
                    impact_ar = f"أمواج تسونامي حوضية داخل البحر الأحمر تصل خلال {eta_str}؛ اضطراب مائي وارتفاع منسوب الشواطئ."
                    impact_en = f"Internal Red Sea tsunami waves arriving in {eta_str}; coastal surge and shoreline disturbance."
                else:
                    threat = 'None'
                    eta_str = "محجوب"
                    impact_ar = "محجوب باليابسة القارية لشبه الجزيرة العربية."
                    impact_en = "Shielded by the Arabian continental landmass."
            elif is_arabian_gulf:
                if node['id'] in ('ksa_east_dammam', 'kuwait_gulf_delta'):
                    threat = 'Moderate'
                    eta_min = int(round((dist_km / 120.0) * 60.0))
                    eta_str = f"{eta_min // 60} س {eta_min % 60} د"
                    impact_ar = f"اضطراب أمواج مد حوضي ضحل في الخليج العربي يصل خلال {eta_str}؛ تيارات ساحلية نشطة."
                    impact_en = f"Shallow Gulf seiche disturbance arriving in {eta_str}; active nearshore currents."
                else:
                    threat = 'None'
                    eta_str = "محجوب"
                    impact_ar = "محجوب باليابسة القارية لشبه الجزيرة العربية."
                    impact_en = "Shielded by the Arabian continental landmass."
            else:
                threat = 'None'
                eta_str = "محجوب"
                impact_ar = "محجوب جغرافياً بالكتلة القارية لآسيا وإفريقيا؛ لا يمكن للموجات عبور اليابسة إلى شبه الجزيرة العربية."
                impact_en = "Geographically blocked by Afro-Eurasian continental landmass; zero marine propagation."

        elif hazard == 'dust':
            wind_speed = parameters.get('wind_m_s', 14.0)
            wind_dir = parameters.get('direction_deg', 60.0)
            bearing = initial_bearing_deg(c_lat, c_lon, node['lat'], node['lon'])
            angle_diff = abs((bearing - wind_dir + 180.0) % 360.0 - 180.0)

            # Plume dispersion angle envelope ~ 45 degrees
            if angle_diff <= 45.0 and dist_km <= 1500.0:
                threat = 'Moderate' if wind_speed >= 12.0 else 'Minor'
                eta_hours = int(round(dist_km / max(1.0, wind_speed * 3.6)))
                eta_str = f"~ {eta_hours} ساعات"
                impact_ar = f"انتقال جبهة الغبار العالق مع الرياح السائدة ({int(wind_speed * 3.6)} كم/س)؛ وصول متوقع خلال {eta_hours} س مع تدني الرؤية الأفقية."
                impact_en = f"Downwind transport of mineral dust ({int(wind_speed * 3.6)} km/h); arrival in ~{eta_hours}h causing reduced visibility."
            else:
                threat = 'None'
                eta_str = "خارج المسار"
                impact_ar = "خارج مسار هبوب الرياح السائدة ونطاق انتشار الجبهة الترابية."
                impact_en = "Outside prevailing downwind advection corridor; zero dust impact."

        elif hazard == 'cyclone':
            if dist_km <= 400.0:
                threat = 'High'
                eta_str = f"~ {int(round(dist_km / 25.0))} ساعات"
                impact_ar = f"ضمن النطاق المباشر للمنخفض المداري؛ رياح عاتية وأمواج هائجة وأمطار غزيرة متوقعة."
                impact_en = f"Within direct tropical cyclone envelope; gale-force winds and heavy surge expected."
            elif dist_km <= 900.0:
                threat = 'Moderate'
                eta_str = f"~ {int(round(dist_km / 25.0))} ساعات"
                impact_ar = f"أطراف المنخفض المداري؛ تدفق سحب ركامية ورياح نشطة واضطراب في حالة البحر."
                impact_en = f"Outer peripheral convective bands; active wind gusts and rough sea state."
            else:
                threat = 'None'
                eta_str = "بعيد"
                impact_ar = f"يبعد {int(dist_km)} كم عن مركز الإعصار؛ لا تأثير مباشر."
                impact_en = f"Located {int(dist_km)} km from storm center; no direct impact."

        else:  # tornado
            if dist_km <= 80.0:
                threat = 'Moderate'
                eta_str = f"{int(dist_km / 0.8)} د"
                impact_ar = "ضمن نطاق السحابة الرعدية الخارقة الإقليمية."
                impact_en = "Within regional parent supercell storm zone."
            else:
                threat = 'None'
                eta_str = "بعيد جداً"
                impact_ar = "خارج النطاق المجهري للإعصار القمعي."
                impact_en = "Far beyond microscale tornadic vortex reach."

        results.append({
            'id': node['id'],
            'name_ar': node['name_ar'],
            'name_en': node['name_en'],
            'territory_ar': node['territory_ar'],
            'territory_en': node['territory_en'],
            'kind': node['kind'],
            'lat': node['lat'],
            'lon': node['lon'],
            'distance_km': round(dist_km, 1),
            'eta_str': eta_str,
            'threat': threat,
            'impact_ar': impact_ar,
            'impact_en': impact_en
        })

    # Localize legacy ETA labels without changing numerical estimates.
    import re
    eta_words = {'محجوب': 'Blocked', 'خارج المسار': 'Outside track', 'بعيد': 'Distant', 'بعيد جداً': 'Very distant', 'دقيقة': 'min', 'ساعات': 'h', 'ساعة': 'h', 'س': 'h', 'د': 'min'}
    for row in results:
        eta = row['eta_str']
        english = eta_words.get(eta, re.sub(r'(?<!\S)(دقيقة|ساعات|ساعة|س|د)(?!\S)', lambda m: eta_words[m.group()], eta))
        row['eta_str_en'] = english
        row['impact_en'] = row['impact_en'].replace(eta, english)

    # Sort so most critical threats / closest distances appear first
    threat_rank = {'High': 0, 'Moderate': 1, 'Minor': 2, 'None': 3}
    results.sort(key=lambda x: (threat_rank.get(x['threat'], 3), x['distance_km']))
    return results

