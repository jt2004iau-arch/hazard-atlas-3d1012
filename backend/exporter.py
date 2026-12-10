# -*- coding: utf-8 -*-
"""Scientific Exporters for Hazard Atlas 3D: Excel, CSV, PDF, and Audio Sonification.

Generates beautiful, publication-ready simulation reports, multi-tab spreadsheets,
clean CSV data, and acoustic sonification briefings without developer code/npz files.
"""
import io
import csv
import json
import math
import subprocess
import time
from pathlib import Path
import numpy as np

# Excel generation with openpyxl
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Audio synthesis
import wave
import struct

PROJECT_DIR = Path(__file__).resolve().parent.parent

# Professional Color Palette for Excel Reports
COLOR_PRIMARY_DARK = "0F2B38"   # Deep Navy
COLOR_PRIMARY_MID  = "185368"   # Steel Blue
COLOR_ACCENT_TEAL  = "10B981"   # Emerald Teal
COLOR_WARN_RED     = "DC2626"   # Warning Crimson
COLOR_WARN_AMBER   = "F59E0B"   # Watch Amber
COLOR_WARN_YELLOW  = "EAB308"   # Advisory Yellow
COLOR_BG_ZEBRA     = "F8FAFC"   # Light Slate
COLOR_BORDER_LIGHT = "CBD5E1"   # Subtle Slate Border
COLOR_WHITE        = "FFFFFF"


def _make_border(top=True, bottom=True, left=True, right=True, style="thin", color=COLOR_BORDER_LIGHT):
    s = Side(border_style=style, color=color)
    return Border(
        top=s if top else None,
        bottom=s if bottom else None,
        left=s if left else None,
        right=s if right else None
    )


def _autofit_columns(ws, min_width=12, padding=3):
    """Auto-fit column widths so no text is clipped."""
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        max_len = 0
        for cell in col:
            val = cell.value
            if val is not None:
                lines = str(val).split("\n")
                for line in lines:
                    w = sum(1.3 if ord(c) > 127 else 1.0 for c in line)
                    if w > max_len:
                        max_len = w
        ws.column_dimensions[col_letter].width = max(min_width, min(max_len + padding, 55))


def build_scientific_dossier_interpretation(result: dict) -> dict:
    """Generate comprehensive academic, physical, and emergency interpretation of the simulation run."""
    hazard = result.get("hazard", "")
    p = result.get("parameters", {})
    diag = result.get("diagnostics", {})
    summ = result.get("summary", {})
    center = result.get("center", {"lat": 0.0, "lon": 0.0})
    ew = result.get("early_warning", {})
    status = ew.get("status", "NORMAL").upper()

    # Default location name resolution based on coordinates
    lat, lon = center.get("lat", 0.0), center.get("lon", 0.0)
    if 25.5 <= lat <= 28.5 and 49.0 <= lon <= 51.0:
        loc_desc = "المنطقة الشرقية (نطاق الدمام، الخبر، الظهران، الجبيل)"
        loc_desc_en = "Eastern Province (Dammam, Khobar, Dhahran, Jubail Corridor)"
    elif 23.5 <= lat <= 25.5 and 45.5 <= lon <= 48.0:
        loc_desc = "منطقة الرياض ووسط المملكة"
        loc_desc_en = "Riyadh & Central Saudi Arabia Basin"
    elif 25.0 <= lat <= 27.5 and 42.5 <= lon <= 45.0:
        loc_desc = "منطقة القصيم وشمال وسط المملكة"
        loc_desc_en = "Al-Qassim Regional Plain"
    elif 20.5 <= lat <= 23.0 and 38.5 <= lon <= 40.5:
        loc_desc = "المنطقة الغربية وحوض البحر الأحمر (جدة ومكة المكرمة)"
        loc_desc_en = "Western Province & Red Sea Basin (Jeddah, Makkah)"
    elif 2.0 <= lat <= 7.0 and 92.0 <= lon <= 98.0:
        loc_desc = "حوض سومطرة وشرق المحيط الهندي"
        loc_desc_en = "Sumatra Basin & Eastern Indian Ocean"
    elif 37.0 <= lat <= 40.0 and 140.0 <= lon <= 144.0:
        loc_desc = "حوض توهوكو وسواحل سنداي البحرية في اليابان"
        loc_desc_en = "Tohoku Offshore Subduction Zone (Sendai, Japan)"
    else:
        loc_desc = f"الإحداثيات الجغرافية ({lat:.2f}°N, {lon:.2f}°E)"
        loc_desc_en = f"Geographic Grid Coordinates ({lat:.2f}°N, {lon:.2f}°E)"

    # All levels are illustrative, not probabilities or operational alerts.
    from .impact import evaluate_early_warning
    ew = evaluate_early_warning(hazard, summ, p, diag)
    level = {'NORMAL': 1, 'ADVISORY': 2, 'WATCH': 3, 'WARNING': 4}[ew['status']]
    risk_pct = f"{level}/4"
    risk_badge = ew['titles']['ar']
    risk_color = ew['color']
    rating = risk_badge
    rating_label = risk_badge
    scale_desc = "تصنيف استرشادي خاص بالمحاكاة، وليس احتمال خطر أو إنذاراً رسمياً."
    action_level = "محاكاة تعليمية / Educational simulation"
    action_text = "لا تستخدم هذه النتائج لاتخاذ قرارات الطوارئ؛ اتبع تعليمات الجهات الرسمية."
    params_table = [("الموقع (Coordinates)", f"{lat:.4f}, {lon:.4f}", loc_desc)]
    diag_table = []
    def add(table, name, value, unit, note):
        table.append((name, "N/A" if value is None else f"{value:.4g} {unit}", note))
    for key, unit in {'duration_min':'min','grid_points':'','wind_m_s':'m/s','radius_km':'km','core_radius_m':'m','forward_speed_m_s':'m/s','heading_deg':'deg','direction_deg':'deg','diffusivity_m2_s':'m²/s','mass_kg':'kg','particle_um':'µm','removal_h':'h⁻¹','mw':'','focal_depth_km':'km','fault_strike_deg':'deg','amplitude_m':'m'}.items():
        if key in p:
            add(params_table, key, p[key], unit, 'مدخل النموذج (Model input)')
    if hazard == 'tornado':
        rating = diag.get('ef_rating', 'N/A')
        rating_label = f"{rating} — wind-speed comparison only"
        add(diag_table, 'Peak sampled wind', summ.get('max'), 'm/s', 'أقصى سرعة على الشبكة')
        add(diag_table, 'Central pressure deficit', diag.get('central_pressure_deficit_hpa'), 'hPa', 'عجز الضغط في النموذج')
        add(diag_table, 'Peak parameterized updraft', diag.get('max_updraft_m_s'), 'm/s', 'قيمة نموذجية')
        add(diag_table, 'Threshold swath width', diag.get('damage_swath_width_m'), 'm', 'مساحة تجاوز 29 م/ث مقسومة على طول المسار؛ ليست عرض دمار مرصود')
        add(diag_table, 'Threshold swath area', diag.get('threshold_swath_area_km2'), 'km²', 'مساحة خلايا الشبكة التي تجاوزت 29 م/ث؛ تتأثر بالدقة')
        if diag.get('core_resolution_warning'):
            diag_table.append(('Grid limitation', 'Core under-resolved', 'حجم الخلية أكبر من نصف قطر النواة؛ البصمة تقريبية'))
        provenance_equations = 'Gaussian-modulated parametric vortex; EF wind-speed comparison, not damage assessment.'
    elif hazard == 'cyclone':
        met = diag.get('meteorology', {})
        rating = met.get('storm_category', 'N/A')
        rating_label = f'{rating} — illustrative wind comparison'
        add(diag_table, 'Peak positive water elevation', summ.get('max'), 'm', 'ارتفاع سطح الماء المحاكى؛ ليس غمراً برياً')
        add(diag_table, 'Central pressure deficit', met.get('central_pressure_deficit_hpa'), 'hPa', 'من النموذج')
        add(diag_table, 'Minimum central pressure', met.get('minimum_central_pressure_hpa'), 'hPa', 'من النموذج')
        provenance_equations = 'Holland (1980) vortex + forced shallow-water solver; fixed shoreline.'
    elif hazard == 'earthquake':
        rating = f"Mw {p.get('mw', 0):.1f}"
        rating_label = rating
        add(diag_table, 'Peak PGA', diag.get('peak_pga_g'), 'g', 'تقدير غير معاير؛ ليس MMI')
        add(diag_table, 'Peak displacement', summ.get('peak_abs'), 'm', 'إزاحة سطحية محاكاة')
        add(diag_table, 'Radiated energy estimate', diag.get('radiated_energy_joules'), 'J', 'علاقة تجريبية تقريبية')
        provenance_equations = 'Kinematic Ricker pulse and illustrative uncalibrated attenuation.'
    elif hazard == 'tsunami':
        add(diag_table, 'Peak absolute surface displacement', summ.get('peak_abs'), 'm', 'ليس ارتفاع الغمر الساحلي')
        add(diag_table, 'Peak positive surface elevation', summ.get('max'), 'm', 'ذروة ارتفاع سطح الماء على الشبكة')
        add(diag_table, 'Maximum model wave speed', diag.get('wave_speed_max_m_s'), 'm/s', 'سرعة محسوبة من العمق')
        diag_table.append(('Coastal run-up / arrival time', 'N/A', 'غير محسوبين في هذا التقرير'))
        source = diag.get('source', {})
        if source.get('domain_truncation_warning'):
            diag_table.append(('Domain limitation', 'Rupture exceeds domain', 'قد لا يغطي المجال كامل الصدع'))
        provenance_equations = result.get('model', 'Shallow-water solver') + '; ' + source.get('type', 'prescribed source')
    else:
        add(diag_table, 'Peak dust concentration', summ.get('peak_abs'), 'µg/m³', 'تركيز لحظي محاكى؛ ليس AQI أو قياس رؤية')
        add(diag_table, 'Friction velocity', diag.get('friction_velocity_m_s'), 'm/s', 'سرعة الاحتكاك السطحي')
        add(diag_table, 'Stokes settling velocity', diag.get('settling_velocity_m_s'), 'm/s', 'سرعة الترسيب')
        add(diag_table, 'Dry deposition velocity', diag.get('dry_deposition_velocity_m_s'), 'm/s', 'تقدير مقاومة سطحية مبسط')
        provenance_equations = 'Gaussian advection–diffusion plume with Stokes settling and simplified dry deposition.'

    return {
        "hazard": hazard,
        "risk_pct": risk_pct,
        "risk_badge": risk_badge,
        "risk_color": risk_color,
        "scale_name": "تصنيف المحاكاة الاسترشادي",
        "scale_rating": rating,
        "scale_rating_label": rating_label,
        "scale_desc": scale_desc,
        "location_desc": loc_desc,
        "location_desc_en": loc_desc_en,
        "parameters_table": params_table,
        "diagnostics_table": diag_table,
        "action_level": action_level,
        "action_text": action_text,
        "provenance_equations": provenance_equations
    }


def export_excel(result: dict) -> bytes:
    """Generate a multi-tab Microsoft Excel (.xlsx) workbook with publication-grade formatting."""
    wb = openpyxl.Workbook()
    interp = build_scientific_dossier_interpretation(result)
    
    hazard_names = {
        "tsunami": ("تسونامي (أمواج المحيط الضحلة)", "Tsunami (Shallow Water Wave Propagation)"),
        "dust": ("عاصفة رملية (انتقال الغبار وترسيب ستوكس)", "Dust Storm (Advection-Diffusion & Stokes Settling)"),
        "cyclone": ("إعصار مداري (دوامة هولاند والمد العاصفي)", "Tropical Cyclone (Holland Vortex & Storm Surge)"),
        "tornado": ("إعصار قمعي / تورنيدو (دوامة ضغط ومسار دمار)", "Tornado Vortex (Cyclostrophic Deficit & Damage Swath)"),
        "earthquake": ("زلزال بري / يابسة (الموجات السيزمية وتسارع PGA)", "Continental Earthquake (Seismic Wavefield & GMPE)"),
        "terrain": ("معاينة التضاريس الحقيقية", "Real Terrain Preview")
    }
    h_ar, h_en = hazard_names.get(result.get("hazard", ""), ("محاكاة فيزيائية", "Physical Simulation"))
    
    # ----------------------------------------------------
    # SHEET 1: تقرير تقييم المخاطر التنفيذي والإنذار المبكر
    # ----------------------------------------------------
    ws_sum = wb.active
    ws_sum.title = "تقييم المخاطر والإنذار"
    ws_sum.views.sheetView[0].showGridLines = True
    
    # Header Banner
    ws_sum.merge_cells("A1:G2")
    title_cell = ws_sum["A1"]
    title_cell.value = f"HAZARD ATLAS 3D — تقرير تقييم المخاطر التنفيذي والإنذار المبكر\n{h_ar} · {h_en}"
    title_cell.font = Font(name="Segoe UI", size=14, bold=True, color=COLOR_WHITE)
    title_cell.fill = PatternFill(start_color=COLOR_PRIMARY_DARK, end_color=COLOR_PRIMARY_DARK, fill_type="solid")
    title_cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    # Grand Risk Banner
    ws_sum.merge_cells("A4:G5")
    risk_cell = ws_sum["A4"]
    risk_cell.value = f"🔴 مستوى المحاكاة العام: {interp['risk_pct']} — {interp['risk_badge']}\n{interp['scale_rating_label']}"
    risk_cell.font = Font(name="Segoe UI", size=12, bold=True, color=COLOR_WHITE)
    risk_cell.fill = PatternFill(start_color=interp["risk_color"].replace("#", ""), end_color=interp["risk_color"].replace("#", ""), fill_type="solid")
    risk_cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    # Metadata Table
    ws_sum["A7"] = "1. المعطيات الجغرافية وإعدادات السيناريو (Scenario Metadata)"
    ws_sum["A7"].font = Font(name="Segoe UI", size=11, bold=True, color=COLOR_PRIMARY_DARK)
    
    meta_headers = [
        ("معرّف التشغيل (Run ID)", result.get("run_id", "N/A")),
        ("تاريخ وساعة الإصدار (Timestamp)", time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())),
        ("نوع الكارثة والنموذج (Hazard Model)", f"{h_ar} / {h_en}"),
        ("الإحداثيات المركزية WGS84 (Center Coordinates)", f"{result.get('center', {}).get('lat', 0):.4f}° N/S, {result.get('center', {}).get('lon', 0):.4f}° E/W"),
        ("النطاق الجغرافي المعني (Geographic Area)", interp["location_desc"]),
        ("المرجع الجيوديسي والارتفاعات (Datum)", "NOAA ETOPO 2022 (EGM2008 Datum · EPSG:4326)"),
        ("دقة الشبكة الحسابية (Spatial Grid)", f"{result.get('grid', {}).get('nx', 0)} × {result.get('grid', {}).get('ny', 0)} points"),
        ("مدة المحاكاة الفيزيائية (Duration)", f"{result.get('parameters', {}).get('duration_min', 0)} دقيقة / minutes"),
    ]
    
    row_idx = 8
    for lbl, val in meta_headers:
        c1 = ws_sum.cell(row=row_idx, column=1, value=lbl)
        c2 = ws_sum.cell(row=row_idx, column=2, value=str(val))
        ws_sum.merge_cells(start_row=row_idx, start_column=2, end_row=row_idx, end_column=5)
        c1.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_PRIMARY_MID)
        c1.fill = PatternFill(start_color=COLOR_BG_ZEBRA, end_color=COLOR_BG_ZEBRA, fill_type="solid")
        c1.border = _make_border()
        c2.font = Font(name="Segoe UI", size=10)
        c2.border = _make_border()
        row_idx += 1
        
    # Physical Diagnostics
    row_idx += 1
    ws_sum.cell(row=row_idx, column=1, value="2. مخرجات النموذج الديناميكي الحسابي (Computational Diagnostics)").font = Font(name="Segoe UI", size=11, bold=True, color=COLOR_PRIMARY_DARK)
    row_idx += 1
    
    for lbl, val, desc in interp["diagnostics_table"]:
        c1 = ws_sum.cell(row=row_idx, column=1, value=lbl)
        c2 = ws_sum.cell(row=row_idx, column=2, value=str(val))
        c3 = ws_sum.cell(row=row_idx, column=3, value=str(desc))
        ws_sum.merge_cells(start_row=row_idx, start_column=3, end_row=row_idx, end_column=7)
        c1.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_PRIMARY_MID)
        c1.fill = PatternFill(start_color=COLOR_BG_ZEBRA, end_color=COLOR_BG_ZEBRA, fill_type="solid")
        c1.border = _make_border()
        c2.font = Font(name="Segoe UI", size=10, bold=True)
        c2.border = _make_border()
        c3.font = Font(name="Segoe UI", size=9.5)
        c3.border = _make_border()
        row_idx += 1

    # Early Warning Directive
    row_idx += 1
    ws_sum.cell(row=row_idx, column=1, value="3. بروتوكول وإجراءات الطوارئ والحماية المدنية (Action Protocol)").font = Font(name="Segoe UI", size=11, bold=True, color=COLOR_PRIMARY_DARK)
    row_idx += 1
    
    c_act_lbl = ws_sum.cell(row=row_idx, column=1, value=interp["action_level"])
    c_act_val = ws_sum.cell(row=row_idx, column=2, value=interp["action_text"])
    ws_sum.merge_cells(start_row=row_idx, start_column=2, end_row=row_idx, end_column=7)
    c_act_lbl.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
    c_act_lbl.fill = PatternFill(start_color=interp["risk_color"].replace("#", ""), end_color=interp["risk_color"].replace("#", ""), fill_type="solid")
    c_act_lbl.border = _make_border()
    c_act_val.font = Font(name="Segoe UI", size=10, bold=True)
    c_act_val.border = _make_border()
    c_act_val.alignment = Alignment(wrap_text=True)
    
    _autofit_columns(ws_sum)

    # ----------------------------------------------------
    # SHEET 2: التفسير الفيزيائي للمعطيات المدخلة
    # ----------------------------------------------------
    ws_param = wb.create_sheet(title="التفسير الفيزيائي للمعطيات")
    ws_param.views.sheetView[0].showGridLines = True
    
    ws_param.row_dimensions[1].height = 28
    headers_p = ["المعطى الفيزيائي المدخل (Parameter)", "القيمة والتحويل (Simulated Value)", "التفسير الفيزيائي والأثر الميداني (Physical Meaning & Real-World Impact)"]
    for col_i, h in enumerate(headers_p, start=1):
        cell = ws_param.cell(row=1, column=col_i, value=h)
        cell.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
        cell.fill = PatternFill(start_color=COLOR_PRIMARY_MID, end_color=COLOR_PRIMARY_MID, fill_type="solid")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = _make_border(color="1E293B")
        
    for r_k, (p_name, p_val, p_desc) in enumerate(interp["parameters_table"], start=2):
        ws_param.row_dimensions[r_k].height = 24
        bg = COLOR_BG_ZEBRA if r_k % 2 == 0 else COLOR_WHITE
        fill_zebra = PatternFill(start_color=bg, end_color=bg, fill_type="solid")
        
        c1 = ws_param.cell(row=r_k, column=1, value=p_name)
        c2 = ws_param.cell(row=r_k, column=2, value=p_val)
        c3 = ws_param.cell(row=r_k, column=3, value=p_desc)
        
        for c in (c1, c2, c3):
            c.fill = fill_zebra
            c.border = _make_border()
            c.font = Font(name="Segoe UI", size=10)
        c1.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_PRIMARY_DARK)
        c2.font = Font(name="Segoe UI", size=10, bold=True)
        c3.alignment = Alignment(wrap_text=True)
        
    _autofit_columns(ws_param)

    # ----------------------------------------------------
    # SHEET 3: نطاق التأثير والمدن والمرافق المتأثرة
    # ----------------------------------------------------
    ws_imp = wb.create_sheet(title="نطاق التأثير والمدن")
    ws_imp.views.sheetView[0].showGridLines = True
    
    imp_headers = [
        "المدينة / المركز السكاني (Settlement)",
        "خط العرض (Latitude °N)",
        "خط الطول (Longitude °E)",
        "المسافة من البؤرة (Distance km)",
        "زمن الوصول المتوقع (Estimated Arrival ETA)",
        "مستوى التهديد (Forecast Threat)",
        "تقرير الأثر الفيزيائي المحاكى (Physical Impact & Action)"
    ]
    
    ws_imp.row_dimensions[1].height = 28
    for col_i, h in enumerate(imp_headers, start=1):
        cell = ws_imp.cell(row=1, column=col_i, value=h)
        cell.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
        cell.fill = PatternFill(start_color=COLOR_PRIMARY_MID, end_color=COLOR_PRIMARY_MID, fill_type="solid")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = _make_border(color="1E293B")
        
    settlements = result.get("impact_forecast", {}).get("affected_settlements") or result.get("impact_forecast", {}).get("settlements", [])
    for row_k, s in enumerate(settlements, start=2):
        ws_imp.row_dimensions[row_k].height = 22
        bg = COLOR_BG_ZEBRA if row_k % 2 == 0 else COLOR_WHITE
        fill_zebra = PatternFill(start_color=bg, end_color=bg, fill_type="solid")
        
        th_str = s.get("threat", "NORMAL")
        th_ar = {"high": "مرتفع (High)", "moderate": "متوسط (Moderate)", "minor": "طفيف (Minor)", "none": "لا يوجد خطر (None)"}.get(th_str.lower(), th_str)
        th_c = {"high": COLOR_WARN_RED, "moderate": COLOR_WARN_AMBER, "minor": COLOR_WARN_YELLOW}.get(th_str.lower(), COLOR_ACCENT_TEAL)
        
        eta_str = f"{s.get('eta_min', 0)} دقيقة ({s.get('eta_sec', 0)} ثانية)" if s.get('eta_min', 0) > 0 else (f"{s.get('eta_sec', 0)} ثانية" if s.get('eta_sec') else "< 1 دقيقة")
        dist_val = s.get("distance_km", s.get("dist_km", 0))
        impact_desc = s.get("impact", {}).get("ar", s.get("impact", {}).get("en", s.get("action", "مراقبة دورية")))

        c_name = ws_imp.cell(row=row_k, column=1, value=s.get("name_ar", s.get("name", "")))
        c_lat  = ws_imp.cell(row=row_k, column=2, value=round(s.get("lat", 0), 4))
        c_lon  = ws_imp.cell(row=row_k, column=3, value=round(s.get("lon", 0), 4))
        c_dist = ws_imp.cell(row=row_k, column=4, value=f"{dist_val:.1f} كم")
        c_eta  = ws_imp.cell(row=row_k, column=5, value=eta_str)
        c_th   = ws_imp.cell(row=row_k, column=6, value=th_ar)
        c_act  = ws_imp.cell(row=row_k, column=7, value=impact_desc)
        
        for c in (c_name, c_lat, c_lon, c_dist, c_eta, c_act):
            c.fill = fill_zebra
            c.border = _make_border()
            c.font = Font(name="Segoe UI", size=10)
        c_name.font = Font(name="Segoe UI", size=10, bold=True)
        c_th.border = _make_border()
        c_th.fill = PatternFill(start_color=th_c, end_color=th_c, fill_type="solid")
        c_th.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
        c_th.alignment = Alignment(horizontal="center")
        c_act.alignment = Alignment(wrap_text=True)
        
    _autofit_columns(ws_imp)

    # ----------------------------------------------------
    # SHEET 3b: التأثير الإقليمي العابر للحدود (Trans-boundary Reach)
    # ----------------------------------------------------
    transboundary = result.get("impact_forecast", {}).get("transboundary_reach", [])
    if transboundary:
        ws_tr = wb.create_sheet(title="التأثير الإقليمي العابر للحدود")
        ws_tr.views.sheetView[0].rightToLeft = True
        ws_tr.views.sheetView[0].showGridLines = True
        ws_tr.sheet_properties.tabColor = "0369A1"
        ws_tr.row_dimensions[1].height = 28
        tr_headers = [
            "المنطقة / الرواق الاستراتيجي",
            "الإقليم / الدولة",
            "نوع الموقع الحرج",
            "خط العرض (N)",
            "خط الطول (E)",
            "المسافة (كم)",
            "زمن الوصول (ETA)",
            "مستوى التهديد الإقليمي",
            "الأثر الفيزيائي والتوجيهات"
        ]
        for col_k, h in enumerate(tr_headers, start=1):
            cell = ws_tr.cell(row=1, column=col_k, value=h)
            cell.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
            cell.fill = PatternFill(start_color="0369A1", end_color="0369A1", fill_type="solid")
            cell.border = _make_border()
            cell.alignment = Alignment(horizontal="center", vertical="center")
        for row_k, s in enumerate(transboundary, start=2):
            ws_tr.row_dimensions[row_k].height = 24
            bg = COLOR_BG_ZEBRA if row_k % 2 == 0 else COLOR_WHITE
            fill_z = PatternFill(start_color=bg, end_color=bg, fill_type="solid")
            th_str = s.get("threat", "NORMAL")
            th_c = {"high": COLOR_WARN_RED, "moderate": COLOR_WARN_AMBER, "minor": COLOR_WARN_YELLOW}.get(th_str.lower(), COLOR_ACCENT_TEAL)
            c1 = ws_tr.cell(row=row_k, column=1, value=s.get("name_ar", ""))
            c2 = ws_tr.cell(row=row_k, column=2, value=s.get("territory_ar", ""))
            c3 = ws_tr.cell(row=row_k, column=3, value=s.get("kind", ""))
            c4 = ws_tr.cell(row=row_k, column=4, value=s.get("lat", 0))
            c5 = ws_tr.cell(row=row_k, column=5, value=s.get("lon", 0))
            c6 = ws_tr.cell(row=row_k, column=6, value=f"{s.get('distance_km', 0):.1f} كم")
            c7 = ws_tr.cell(row=row_k, column=7, value=s.get("eta_str", "—"))
            c8 = ws_tr.cell(row=row_k, column=8, value=th_str)
            c9 = ws_tr.cell(row=row_k, column=9, value=s.get("impact_ar", ""))
            for c in (c1, c2, c3, c4, c5, c6, c7, c9):
                c.fill = fill_z
                c.border = _make_border()
                c.font = Font(name="Segoe UI", size=10)
            c1.font = Font(name="Segoe UI", size=10, bold=True)
            c8.fill = PatternFill(start_color=th_c, end_color=th_c, fill_type="solid")
            c8.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
            c8.border = _make_border()
            c8.alignment = Alignment(horizontal="center")
            c9.alignment = Alignment(wrap_text=True)
        _autofit_columns(ws_tr)

    # ----------------------------------------------------
    # SHEET 4: سجلات المحطات الزمنية (Station Time Series)
    # ----------------------------------------------------
    ws_ts = wb.create_sheet(title="سجلات المحطات الزمنية")
    ws_ts.views.sheetView[0].showGridLines = True
    
    ts_headers = ["الزمن (ثانية) / Time (s)"]
    probes = result.get("probes", [])
    unit = result.get("units", "")
    for p_obj in probes:
        ts_headers.append(f"{p_obj.get('name', 'Station')} [{unit}]")
        
    ws_ts.row_dimensions[1].height = 28
    for col_i, h in enumerate(ts_headers, start=1):
        cell = ws_ts.cell(row=1, column=col_i, value=h)
        cell.font = Font(name="Segoe UI", size=10, bold=True, color=COLOR_WHITE)
        cell.fill = PatternFill(start_color=COLOR_PRIMARY_DARK, end_color=COLOR_PRIMARY_DARK, fill_type="solid")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = _make_border(color="1E293B")
        
    time_series = result.get("time_s", [])
    for row_k, t_sec in enumerate(time_series, start=2):
        ws_ts.row_dimensions[row_k].height = 18
        bg = COLOR_BG_ZEBRA if row_k % 2 == 0 else COLOR_WHITE
        fill_zebra = PatternFill(start_color=bg, end_color=bg, fill_type="solid")
        
        c_time = ws_ts.cell(row=row_k, column=1, value=round(t_sec, 1))
        c_time.alignment = Alignment(horizontal="center")
        c_time.fill = fill_zebra
        c_time.border = _make_border()
        
        for p_idx, p_obj in enumerate(probes, start=2):
            val = p_obj.get("series", [])[row_k - 2] if row_k - 2 < len(p_obj.get("series", [])) else 0.0
            cell = ws_ts.cell(row=row_k, column=p_idx, value=round(float(val), 4))
            cell.alignment = Alignment(horizontal="right")
            cell.fill = fill_zebra
            cell.border = _make_border()
            
    _autofit_columns(ws_ts)

    # Save to memory buffer
    excel_io = io.BytesIO()
    wb.save(excel_io)
    return excel_io.getvalue()


def export_csv(result: dict) -> bytes:
    """Generate clean UTF-8 with BOM CSV dossier containing risk assessment, parameters and settlements."""
    out = io.StringIO()
    interp = build_scientific_dossier_interpretation(result)
    
    out.write("# ==============================================================================\n")
    out.write("# HAZARD ATLAS 3D — SCIENTIFIC SIMULATION DOSSIER & RISK ASSESSMENT\n")
    out.write(f"# Hazard: {result.get('hazard', 'N/A')}\n")
    out.write(f"# Run ID: {result.get('run_id', 'N/A')}\n")
    out.write(f"# Illustrative simulation level: {interp['risk_pct']} — {interp['risk_badge']}\n")
    out.write(f"# International Classification: {interp['scale_rating_label']}\n")
    out.write(f"# Geographic Area: {interp['location_desc']}\n")
    out.write(f"# Timestamp: {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())}\n")
    out.write("# ==============================================================================\n\n")

    # Section 1: Parameters Physical Interpretation
    out.write("# SECTION 1: DETAILED PHYSICAL PARAMETERS & REAL-WORLD IMPLICATIONS\n")
    w = csv.writer(out)
    w.writerow(["parameter_name", "simulated_value", "physical_meaning_and_real_world_impact"])
    for name, val, desc in interp["parameters_table"]:
        w.writerow([name, val, desc])
    out.write("\n")

    # Section 2: Dynamical Computational Diagnostics
    out.write("# SECTION 2: COMPUTATIONAL DYNAMICAL DIAGNOSTICS\n")
    w.writerow(["diagnostic_metric", "computed_value", "physical_and_field_meaning"])
    for name, val, desc in interp["diagnostics_table"]:
        w.writerow([name, val, desc])
    out.write("\n")

    # Section 3: Impacted Settlements Reach
    out.write("# SECTION 3: GEOGRAPHIC IMPACT REACH & SETTLEMENTS FORECAST\n")
    w.writerow(["settlement_name", "latitude_deg", "longitude_deg", "distance_km", "eta_min", "threat_level", "physical_impact"])
    settlements = result.get("impact_forecast", {}).get("affected_settlements") or result.get("impact_forecast", {}).get("settlements", [])
    for s in settlements:
        dist_val = s.get("distance_km", s.get("dist_km", 0))
        impact_desc = s.get("impact", {}).get("ar", s.get("impact", {}).get("en", s.get("action", "Normal monitoring")))
        w.writerow([
            s.get("name_ar", s.get("name", "")),
            round(s.get("lat", 0), 4),
            round(s.get("lon", 0), 4),
            round(dist_val, 1),
            round(s.get("eta_min", 0), 1) if s.get("eta_min") is not None else "immediate",
            s.get("threat", "NORMAL"),
            impact_desc
        ])
    out.write("\n")

    # Section 4: Station Time Series Table
    out.write("# SECTION 4: STATION TIME SERIES DATA\n")
    ts_headers = ["time_s"]
    for p in result.get("probes", []):
        ts_headers.append(f"{p.get('name', 'Station')}_{result.get('units', '')}")
    w.writerow(ts_headers)
    
    time_series = result.get("time_s", [])
    probes = result.get("probes", [])
    for k, t_sec in enumerate(time_series):
        row = [round(t_sec, 2)]
        for p in probes:
            series = p.get("series", [])
            val = series[k] if k < len(series) else 0.0
            row.append(round(float(val), 5))
        w.writerow(row)
        
    return ("\ufeff" + out.getvalue()).encode("utf-8")


def export_audio_sonification(result: dict) -> bytes:
    """Synthesize high-fidelity physical sonification audio (44.1 kHz 16-bit PCM WAV)."""
    sample_rate = 44100
    duration_s = 6.0
    num_samples = int(sample_rate * duration_s)
    
    hazard = result.get("hazard", "tsunami")
    summary = result.get("summary", {})
    peak = abs(float(summary.get("peak_abs", 1.0)))
    
    probes = result.get("probes", [])
    series = probes[0].get("series", [0.0]*60) if probes else [0.0]*60
    series_arr = np.array(series, dtype=np.float32)
    if len(series_arr) < 60:
        series_arr = np.pad(series_arr, (0, 60 - len(series_arr)))
    
    t_axis = np.linspace(0, duration_s, num_samples, endpoint=False)
    envelope = np.interp(np.linspace(0, 59, num_samples), np.arange(len(series_arr)), series_arr)
    max_env = np.max(np.abs(envelope))
    if max_env > 1e-6:
        envelope = envelope / max_env
    else:
        envelope = np.ones_like(t_axis) * 0.5

    # Hazard-specific frequency modulation
    if hazard == "earthquake":
        f0, f1 = 45.0, 110.0
        audio = np.sin(2 * np.pi * (f0 + (f1 - f0) * (t_axis / duration_s)**2) * t_axis)
        noise = np.random.normal(0, 0.25, num_samples)
        audio = (audio * 0.75 + noise * 0.25) * np.abs(envelope)
    elif hazard == "tornado":
        f_base = 55.0 + 85.0 * np.clip(envelope, 0, 1)
        phase = 2 * np.pi * np.cumsum(f_base) / sample_rate
        audio = np.sin(phase) + 0.35 * np.sin(2 * phase) + np.random.normal(0, 0.4, num_samples)
        audio = audio * np.clip(np.abs(envelope) * 1.2, 0.2, 1.0)
    elif hazard == "cyclone":
        f_base = 80.0 + 60.0 * np.sin(2 * np.pi * 0.8 * t_axis)
        phase = 2 * np.pi * np.cumsum(f_base) / sample_rate
        noise = np.random.normal(0, 0.3, num_samples)
        audio = (np.sin(phase) + noise) * np.abs(envelope)
    elif hazard == "tsunami":
        f_base = 65.0 + 120.0 * np.clip(envelope, 0, 1)
        phase = 2 * np.pi * np.cumsum(f_base) / sample_rate
        audio = np.sin(phase) * np.abs(envelope)
    else:  # dust
        noise = np.random.normal(0, 0.5, num_samples)
        f_cut = 120.0 + 100.0 * np.clip(envelope, 0, 1)
        phase = 2 * np.pi * np.cumsum(f_cut) / sample_rate
        audio = (noise * 0.7 + 0.3 * np.sin(phase)) * np.abs(envelope)

    # Master envelope fade-in and fade-out to prevent clicks
    fade_len = int(sample_rate * 0.1)
    fade_in = np.linspace(0, 1, fade_len)
    fade_out = np.linspace(1, 0, fade_len)
    audio[:fade_len] *= fade_in
    audio[-fade_len:] *= fade_out

    # Normalize to 16-bit PCM
    max_amp = np.max(np.abs(audio))
    if max_amp > 1e-5:
        audio = audio / max_amp * 0.85
    audio_int16 = (audio * 32767).astype(np.int16)

    wav_io = io.BytesIO()
    with wave.open(wav_io, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(audio_int16.tobytes())
        
    return wav_io.getvalue()


def export_pdf_report(result: dict) -> bytes:
    """Generate high-resolution printable PDF dossier with comprehensive scientific and risk analysis."""
    hazard_names = {
        "tsunami": "تسونامي (أمواج المحيط الضحلة والمد البحري)",
        "dust": "عاصفة رملية جدارية وترسيب ستوكس",
        "cyclone": "إعصار مداري ومد عاصفي",
        "tornado": "إعصار قمعي كارثي (تورنيدو)",
        "earthquake": "زلزال بري وانتشار سيزمي"
    }
    h_title = hazard_names.get(result.get("hazard", ""), "محاكاة فيزيائية")
    run_id = result.get("run_id", "N/A")
    interp = build_scientific_dossier_interpretation(result)
    settlements = result.get("impact_forecast", {}).get("affected_settlements") or result.get("impact_forecast", {}).get("settlements", [])
    
    # Format Parameters Table HTML
    params_rows_html = "".join([
        f"""<tr>
            <td style="font-weight: bold; width: 28%; background: #f8fafc; color: #0f2b38;">{p_name}</td>
            <td style="font-weight: bold; width: 27%; direction: ltr; text-align: left; color: #1e293b;">{p_val}</td>
            <td style="color: #334155; font-size: 9pt;">{p_desc}</td>
        </tr>""" for p_name, p_val, p_desc in interp["parameters_table"]
    ])

    # Format Diagnostics Table HTML
    diag_rows_html = "".join([
        f"""<tr>
            <td style="font-weight: bold; width: 28%; background: #f8fafc; color: #0f2b38;">{d_name}</td>
            <td style="font-weight: bold; width: 27%; color: #dc2626;">{d_val}</td>
            <td style="color: #334155; font-size: 9pt;">{d_desc}</td>
        </tr>""" for d_name, d_val, d_desc in interp["diagnostics_table"]
    ])

    # Format Settlements Table HTML
    settlements_html = "".join([
        f"""<tr>
            <td><strong>{s.get('name_ar', s.get('name', ''))}</strong></td>
            <td style="direction: ltr; text-align: center;"><code>{s.get('lat', 0):.2f}°, {s.get('lon', 0):.2f}°</code></td>
            <td style="text-align: center;">{s.get('distance_km', s.get('dist_km', 0)):.1f} كم</td>
            <td style="text-align: center; font-weight: bold; color: #0369a1;">{f"{s.get('eta_min', 0)} دقيقة" if s.get('eta_min', 0) > 0 else "< 1 دقيقة"}</td>
            <td style="text-align: center;"><span class="threat-tag threat-{s.get('threat', 'NORMAL').lower()}">{s.get('threat', 'NORMAL')}</span></td>
            <td style="font-size: 8.5pt;">{s.get('impact', {}).get('ar', s.get('impact', {}).get('en', s.get('action', 'مراقبة')))}</td>
        </tr>""" for s in settlements[:8]
    ])

    # Format Trans-boundary Reach Table HTML
    transboundary = result.get("impact_forecast", {}).get("transboundary_reach", [])
    transboundary_html = "".join([
        f"""<tr>
            <td><strong>{s.get('name_ar', '')}</strong></td>
            <td style="text-align: center;"><span style="font-size: 8pt; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 3px; font-weight: bold;">{s.get('territory_ar', '')}</span></td>
            <td style="text-align: center;">{s.get('distance_km', 0):.1f} كم</td>
            <td style="text-align: center; font-weight: bold; color: #0369a1;">{s.get('eta_str', '—')}</td>
            <td style="text-align: center;"><span class="threat-tag threat-{s.get('threat', 'NORMAL').lower()}">{s.get('threat', 'NORMAL')}</span></td>
            <td style="font-size: 8pt;">{s.get('impact_ar', '')}</td>
        </tr>""" for s in transboundary[:7]
    ])
    
    html_content = f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>Hazard Atlas 3D — تقرير نتائج المحاكاة التعليمية</title>
<style>
  @page {{ size: A4; margin: 12mm 14mm; }}
  body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b; background: #fff; margin: 0; padding: 0; line-height: 1.45; font-size: 10pt; }}
  .header {{ border-bottom: 2.5px solid #0f2b38; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-start; }}
  .brand {{ font-size: 17pt; font-weight: 900; color: #0f2b38; letter-spacing: 0.5px; }}
  .brand-sub {{ font-size: 8.5pt; color: #64748b; margin-top: 2px; font-weight: 600; }}
  .badge {{ background: #0f2b38; color: #fff; padding: 4px 10px; border-radius: 4px; font-size: 8.5pt; font-weight: bold; }}
  
  .meta-strip {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 7px 12px; margin-bottom: 12px; font-size: 9pt; display: flex; justify-content: space-between; flex-wrap: wrap; }}
  
  .risk-banner {{ background: {interp['risk_color']}; color: #ffffff; padding: 10px 14px; border-radius: 6px; margin-bottom: 14px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
  .risk-title {{ font-size: 13.5pt; font-weight: 900; margin-bottom: 3px; letter-spacing: 0.3px; }}
  .risk-sub {{ font-size: 9.5pt; opacity: 0.95; font-weight: 600; }}

  h2 {{ color: #0f2b38; font-size: 11pt; margin-top: 13px; margin-bottom: 6px; border-right: 4px solid #185368; padding-right: 8px; font-weight: 800; }}
  
  table {{ width: 100%; border-collapse: collapse; margin-top: 4px; margin-bottom: 10px; font-size: 9pt; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 5px 8px; text-align: right; }}
  th {{ background: #f1f5f9; color: #0f2b38; font-weight: 700; font-size: 8.5pt; }}
  
  .threat-tag {{ display: inline-block; padding: 2px 6px; border-radius: 3px; font-weight: bold; font-size: 8pt; }}
  .threat-high, .threat-warning {{ background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }}
  .threat-moderate, .threat-watch {{ background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }}
  .threat-minor, .threat-advisory {{ background: #fefce8; color: #ca8a04; border: 1px solid #fef08a; }}
  .threat-none, .threat-normal {{ background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }}
  
  .action-box {{ background: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 9pt; }}
  .action-box strong {{ color: #be123c; }}
  
  .box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 8px 12px; margin-bottom: 10px; font-size: 8.5pt; line-height: 1.5; color: #334155; }}
  .footer {{ margin-top: 14px; font-size: 7.5pt; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 6px; }}
  .page-break {{ page-break-before: always; }}
</style>
</head>
<body>
  <p style="font-size:10pt">محاكاة تعليمية وليست إنذاراً رسمياً. تقديرات المدن والأزمنة استرشادية غير متحققة ميدانياً.</p>
  <!-- PAGE 1 -->
  <div class="header">
    <div>
      <div class="brand">HAZARD ATLAS 3D</div>
      <div class="brand-sub">منصة المحاكاة الفيزيائية الحاسوبية التعليمية</div>
    </div>
    <div>
      <span class="badge">تقرير محاكاة تعليمية</span>
    </div>
  </div>

  <div class="meta-strip">
    <div><strong>السيناريو:</strong> {h_title}</div>
    <div><strong>معرّف التشغيل:</strong> <code>{run_id}</code></div>
    <div><strong>النطاق الجغرافي:</strong> {interp['location_desc']}</div>
    <div><strong>التاريخ:</strong> {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}</div>
  </div>

  <div class="risk-banner">
    <div class="risk-title">🔴 مستوى المحاكاة: {interp['risk_pct']} — {interp['risk_badge']}</div>
    <div class="risk-sub">{interp['scale_rating_label']}</div>
  </div>

  <h2>1. التصنيف الفيزيائي وفق المقاييس العالمية المعتمدة</h2>
  <div class="box">
    <strong>المقياس المعتمد:</strong> {interp['scale_name']} &nbsp;|&nbsp; <strong>الدرجة الفيزيائية:</strong> <code>{interp['scale_rating']}</code><br>
    {interp['scale_desc']}
  </div>

  <h2>2. التفسير الفيزيائي التفصيلي للمعطيات المدخلة</h2>
  <table>
    <thead>
      <tr>
        <th>المعطى الفيزيائي المدخل</th>
        <th>القيمة والتحويل</th>
        <th>التفسير الفيزيائي والقدرة التدميرية</th>
      </tr>
    </thead>
    <tbody>
      {params_rows_html}
    </tbody>
  </table>

  <h2>3. مخرجات النموذج الديناميكي الحسابي (Diagnostics)</h2>
  <table>
    <thead>
      <tr>
        <th>المتغير الديناميكي المحاكى</th>
        <th>القيمة المحسوبة</th>
        <th>الدلالة الفيزيائية والأثر الميداني</th>
      </tr>
    </thead>
    <tbody>
      {diag_rows_html}
    </tbody>
  </table>

  <div class="page-break"></div>

  <!-- PAGE 2 -->
  <div class="header">
    <div>
      <div class="brand" style="font-size: 13pt;">HAZARD ATLAS 3D — نطاق التأثير الجغرافي وبروتوكول الطوارئ</div>
      <div class="brand-sub">تقرير ملحق بالنتائج المكانية والمدن المستهدفة بالإخلاء والحماية المدنية</div>
    </div>
    <div>
      <span class="badge" style="background:#185368;">Run: {run_id}</span>
    </div>
  </div>

  <h2>4. نطاق التأثير الجغرافي والمدن والمرافق الحيوية المتأثرة مباشرة</h2>
  <table>
    <thead>
      <tr>
        <th>المدينة / المنشأة الحيوية</th>
        <th>الإحداثيات</th>
        <th>المسافة</th>
        <th>وقت الوصول (ETA)</th>
        <th>التهديد</th>
        <th>تقرير الأثر الفيزيائي المحاكى</th>
      </tr>
    </thead>
    <tbody>
      {settlements_html or "<tr><td colspan='6' style='text-align:center;'>لا توجد تجمعات سكانية متأثرة مباشرة ضمن هذا النطاق.</td></tr>"}
    </tbody>
  </table>

  <h2>4.2 نطاق التأثير الإقليمي العابر للحدود (المملكة العربية السعودية والخليج العربي)</h2>
  <table>
    <thead>
      <tr>
        <th>الرواق الاستراتيجي / المنطقة</th>
        <th>الإقليم / الدولة</th>
        <th>المسافة</th>
        <th>الوصول (ETA)</th>
        <th>التهديد</th>
        <th>طبيعة الأثر الجيوديسي والفيزيائي</th>
      </tr>
    </thead>
    <tbody>
      {transboundary_html or "<tr><td colspan='6' style='text-align:center;'>لا يوجد تأثير عابر للحدود مسجل.</td></tr>"}
    </tbody>
  </table>

  <h2>5. بروتوكول وإجراءات الطوارئ والحماية المدنية (Emergency Action Protocol)</h2>
  <div class="action-box">
    <div style="font-weight: 900; color: #be123c; font-size: 10pt; margin-bottom: 4px;">
      🚨 حالة الطوارئ: {interp['action_level']}
    </div>
    <div style="color: #4c0519; font-weight: 600; line-height: 1.5;">
      {interp['action_text']}
    </div>
  </div>

  <h2>6. المعادلات الرياضية والمصداقية العلمية (Scientific Provenance)</h2>
  <div class="box">
    <strong>النمذجة الرياضية والمعادلات:</strong> {interp['provenance_equations']}<br>
    <strong>البيانات الجيومكانية والارتفاعات:</strong> مصفوفات NOAA NCEI ETOPO 2022 (EGM2008 Datum · EPSG:4326) بحسب مصدر التضاريس المتاح في التشغيل.<br>
    <strong>جهات الاعتماد والمطابقة:</strong> مراجع وبيانات سياقية؛ لا تعني اعتماد النموذج أو مطابقته للرصد.
  </div>

  <div class="footer">
    Hazard Atlas 3D Computational Platform · Generated on {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())} · Department of Physics / Graduation Research Project
  </div>
</body>
</html>"""

    # Compile to PDF using Edge headless
    exports_dir = PROJECT_DIR / "scratch" / "exports"
    exports_dir.mkdir(parents=True, exist_ok=True)
    temp_html = exports_dir / f"report_{run_id}.html"
    temp_pdf  = exports_dir / f"report_{run_id}.pdf"
    
    temp_html.write_text(html_content, encoding="utf-8")
    
    try:
        from weasyprint import HTML
        return HTML(string=html_content, base_url=str(PROJECT_DIR)).write_pdf()
    except (ImportError, OSError):
        pass
    import shutil
    import tempfile
    candidates = [r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe", shutil.which('chromium'), shutil.which('google-chrome')]
    for browser in candidates:
        if not browser or not Path(browser).exists():
            continue
        try:
            with tempfile.TemporaryDirectory(prefix='hazard_pdf_') as profile:
                temp_pdf.unlink(missing_ok=True)
                cmd = [browser, '--headless', '--disable-gpu', '--disable-dev-shm-usage', '--no-sandbox', '--no-pdf-header-footer', '--disable-extensions', f'--user-data-dir={profile}', f'--print-to-pdf={temp_pdf.resolve()}', temp_html.resolve().as_uri()]
                subprocess.run(cmd, capture_output=True, timeout=120)
                if temp_pdf.exists():
                    data = temp_pdf.read_bytes()
                    if data.startswith(b'%PDF') and len(data) > 1000:
                        return data
        except (OSError, subprocess.TimeoutExpired):
            continue
    return html_content.encode('utf-8')
