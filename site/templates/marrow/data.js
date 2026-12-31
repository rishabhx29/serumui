// Sample data. Replace it with your own; main.js only reads what is exported here.
export const TYPES = ["O+", "O\u2212", "A+", "A\u2212", "B+", "B\u2212", "AB+", "AB\u2212"];
export const SPOKEN = ["O positive", "O negative", "A positive", "A negative", "B positive", "B negative", "AB positive", "AB negative"];

/** One entry a site. Every list follows the order of TYPES: units in stock, room, use a day, and units that expire within three days. */
export const SITES = [
  { name: "Central", stock: [212, 34, 168, 41, 74, 19, 38, 14], room: [260, 90, 220, 80, 120, 50, 60, 30], use: [34, 11, 27, 7, 9, 3, 4, 1.4], ageing: [9, 0, 6, 2, 3, 0, 2, 1] },
  { name: "Harbour", stock: [96, 11, 88, 20, 41, 8, 17, 6], room: [130, 50, 120, 45, 65, 25, 30, 15], use: [15, 6, 13, 3, 5, 1.5, 2, 0.6], ageing: [4, 0, 3, 1, 2, 0, 0, 1] },
];

export const STATUSES = ["Waiting", "Sent", "Arrived"];
/** `urgency` is 0 for now, 1 for today and 2 for planned. `type` counts through TYPES, `site` through SITES. */
export const REQUESTS = [
  { id: 4127, place: "St. Anselm Emergency", type: 1, units: 8, urgency: 0, status: 0, site: 0, minutes: 4 },
  { id: 4126, place: "Kestrel Trauma Centre", type: 0, units: 24, urgency: 0, status: 0, site: 0, minutes: 11 },
  { id: 4125, place: "Dockside Surgical", type: 2, units: 14, urgency: 1, status: 0, site: 1, minutes: 38 },
  { id: 4124, place: "Fernhill Maternity", type: 1, units: 4, urgency: 1, status: 0, site: 1, minutes: 52 },
  { id: 4123, place: "Ashgrove Oncology", type: 5, units: 5, urgency: 1, status: 0, site: 0, minutes: 95 },
  { id: 4122, place: "Quayle Heart Unit", type: 4, units: 18, urgency: 2, status: 0, site: 0, minutes: 140 },
  { id: 4121, place: "Northmoor General", type: 6, units: 6, urgency: 2, status: 0, site: 1, minutes: 205 },
  { id: 4120, place: "Kestrel Trauma Centre", type: 0, units: 30, urgency: 0, status: 1, site: 0, minutes: 260 },
  { id: 4119, place: "Fernhill Maternity", type: 3, units: 4, urgency: 1, status: 1, site: 1, minutes: 310 },
  { id: 4118, place: "St. Anselm Emergency", type: 2, units: 20, urgency: 0, status: 2, site: 0, minutes: 420 },
  { id: 4117, place: "Ashgrove Oncology", type: 7, units: 2, urgency: 2, status: 2, site: 0, minutes: 560 },
  { id: 4116, place: "Dockside Surgical", type: 0, units: 16, urgency: 1, status: 2, site: 1, minutes: 700 },
];

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Units given each month, by site. */
export const YEARS = {
  now: [[2380, 2210, 2540, 2475, 2610, 2390, 2080, 1985, 2450, 2720, 2790, 2465], [1090, 1040, 1180, 1125, 1230, 1110, 940, 905, 1150, 1265, 1310, 1130]],
  before: [[2210, 2150, 2360, 2390, 2420, 2310, 2140, 2060, 2280, 2440, 2510, 2280], [980, 955, 1060, 1090, 1105, 1020, 930, 915, 1015, 1090, 1140, 1010]],
};

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Donors in an average week, by site, part of the day and weekday. */
export const WEEK = {
  parts: ["Morning", "Midday", "Afternoon", "Evening"],
  sites: [
    [[42, 38, 45, 40, 36, 78, 52], [55, 49, 58, 53, 61, 91, 64], [38, 41, 44, 39, 47, 58, 40], [66, 72, 69, 81, 48, 22, 12]],
    [[18, 15, 21, 17, 16, 40, 26], [24, 22, 27, 25, 29, 46, 31], [16, 19, 18, 17, 22, 27, 18], [31, 33, 30, 38, 21, 9, 5]],
  ],
};
/** Share of requests that arrived in time this month, by site, and the change since last month in points. */
export const ON_TIME = [[97.8, 0.6], [95.9, -0.4]];
