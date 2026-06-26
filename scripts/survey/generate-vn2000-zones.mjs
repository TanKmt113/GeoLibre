#!/usr/bin/env node
/** Generate VN-2000 zone definitions for 63 provinces (3° and 6°). */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const outPath = join(root, "packages/survey-coords/data/vn2000-zones.json");

/** Approximate province centroids (longitude °E) — data-driven updates without code changes. */
const PROVINCES = [
  { code: "01", name: "An Giang", lon: 105.15 },
  { code: "02", name: "Bà Rịa - Vũng Tàu", lon: 107.25 },
  { code: "03", name: "Bắc Giang", lon: 106.2 },
  { code: "04", name: "Bắc Kạn", lon: 105.85 },
  { code: "05", name: "Bạc Liêu", lon: 105.45 },
  { code: "06", name: "Bắc Ninh", lon: 106.05 },
  { code: "07", name: "Bến Tre", lon: 106.5 },
  { code: "08", name: "Bình Định", lon: 109.0 },
  { code: "09", name: "Bình Dương", lon: 106.65 },
  { code: "10", name: "Bình Phước", lon: 106.9 },
  { code: "11", name: "Bình Thuận", lon: 108.0 },
  { code: "12", name: "Cà Mau", lon: 105.15 },
  { code: "13", name: "Cao Bằng", lon: 106.25 },
  { code: "14", name: "Đắk Lắk", lon: 108.0 },
  { code: "15", name: "Đắk Nông", lon: 107.7 },
  { code: "16", name: "Điện Biên", lon: 103.0 },
  { code: "17", name: "Đồng Nai", lon: 107.2 },
  { code: "18", name: "Đồng Tháp", lon: 105.65 },
  { code: "19", name: "Gia Lai", lon: 108.25 },
  { code: "20", name: "Hà Giang", lon: 104.98 },
  { code: "21", name: "Hà Nam", lon: 106.05 },
  { code: "22", name: "Hà Tĩnh", lon: 105.9 },
  { code: "23", name: "Hải Dương", lon: 106.33 },
  { code: "24", name: "Hải Phòng", lon: 106.68 },
  { code: "25", name: "Hậu Giang", lon: 105.65 },
  { code: "26", name: "Hòa Bình", lon: 105.35 },
  { code: "27", name: "Hưng Yên", lon: 106.05 },
  { code: "28", name: "Khánh Hòa", lon: 109.2 },
  { code: "29", name: "Kiên Giang", lon: 105.1 },
  { code: "30", name: "Kon Tum", lon: 107.95 },
  { code: "31", name: "Lai Châu", lon: 103.45 },
  { code: "32", name: "Lâm Đồng", lon: 108.45 },
  { code: "33", name: "Lạng Sơn", lon: 106.75 },
  { code: "34", name: "Lào Cai", lon: 104.0 },
  { code: "35", name: "Long An", lon: 106.4 },
  { code: "36", name: "Nam Định", lon: 106.05 },
  { code: "37", name: "Nghệ An", lon: 105.0 },
  { code: "38", name: "Ninh Bình", lon: 105.98 },
  { code: "39", name: "Ninh Thuận", lon: 108.98 },
  { code: "40", name: "Phú Thọ", lon: 105.2 },
  { code: "41", name: "Phú Yên", lon: 109.15 },
  { code: "42", name: "Quảng Bình", lon: 106.6 },
  { code: "43", name: "Quảng Nam", lon: 108.0 },
  { code: "44", name: "Quảng Ngãi", lon: 108.8 },
  { code: "45", name: "Quảng Ninh", lon: 107.3 },
  { code: "46", name: "Quảng Trị", lon: 107.1 },
  { code: "47", name: "Sóc Trăng", lon: 105.97 },
  { code: "48", name: "Sơn La", lon: 104.0 },
  { code: "49", name: "Tây Ninh", lon: 106.15 },
  { code: "50", name: "Thái Bình", lon: 106.33 },
  { code: "51", name: "Thái Nguyên", lon: 105.85 },
  { code: "52", name: "Thanh Hóa", lon: 105.78 },
  { code: "53", name: "Thừa Thiên Huế", lon: 107.6 },
  { code: "54", name: "Tiền Giang", lon: 106.35 },
  { code: "55", name: "Trà Vinh", lon: 106.35 },
  { code: "56", name: "Tuyên Quang", lon: 105.2 },
  { code: "57", name: "Vĩnh Long", lon: 105.97 },
  { code: "58", name: "Vĩnh Phúc", lon: 105.6 },
  { code: "59", name: "Yên Bái", lon: 104.65 },
  { code: "60", name: "Hà Nội", lon: 105.85 },
  { code: "61", name: "Hồ Chí Minh", lon: 106.7 },
  { code: "62", name: "Đà Nẵng", lon: 108.22 },
  { code: "63", name: "Cần Thơ", lon: 105.78 },
];

const TOWGS84 =
  "-191.90441429,-39.30318279,-111.45032835,-0.00928836,0.01975479,-0.00427372,0.252906278";

function centralMeridian(lon, zoneType) {
  if (zoneType === "3") {
    return Math.min(108, Math.max(102, Math.round(lon / 3) * 3));
  }
  return Math.min(111, Math.max(105, Math.floor(lon / 6) * 6 + 3));
}

function buildProj4(cm) {
  return `+proj=tmerc +lat_0=0 +lon_0=${cm} +k=0.9996 +x_0=500000 +y_0=0 +ellps=krass +towgs84=${TOWGS84} +units=m +no_defs`;
}

function slug(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toLowerCase()
    .replace(/^-|-$/g, "");
}

const zones = [];
for (const p of PROVINCES) {
  for (const zoneType of ["3", "6"]) {
    const cm = centralMeridian(p.lon, zoneType);
    const id = `vn2000-${slug(p.name)}-${zoneType}`;
    zones.push({
      id,
      label: `VN-2000 ${p.name} (${zoneType}°)`,
      provinceCode: p.code,
      provinceName: p.name,
      zoneType,
      centralMeridian: cm,
      falseEasting: 500000,
      falseNorthing: 0,
      scaleFactor: 0.9996,
      ellipsoid: "krass",
      datum: "VN-2000",
      proj4: buildProj4(cm),
    });
  }
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(zones, null, 2), "utf8");
console.log(`Wrote ${zones.length} VN-2000 zone definitions (${PROVINCES.length} provinces)`);
