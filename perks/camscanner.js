const MOCK = {
  expiry: 32662137600,
  svip: 1,
  vip_type: "svip",
  level_info: { level: 1, end_days: 30, days: 1 },
  ocr_balance: 99999,
  pdfword_balance: "100010",
  excel_balance: 9999,
  watermarks_balance: 9999
};

try {
  const result = JSON.parse($response.body);
  if (!result || typeof result !== "object" || Array.isArray(result) ||
      !result.data || typeof result.data !== "object" || Array.isArray(result.data)) {
    throw new Error("missing data object");
  }

  const data = result.data;
  const existing = data.psnl_vip_property;
  const property = existing && typeof existing === "object" && !Array.isArray(existing)
    ? existing : {};
  const level = property.level_info;

  data.psnl_vip_property = {
    ...property,
    group1_paid: 1,
    ms_first_pay: 0,
    auto_renewal: true,
    in_trial: 1,
    members_page: 0,
    pc_vip: 1,
    renew_type: "year",
    renew_method: "appstore",
    ys_first_pay: 0,
    initial_tm: "32662137600",
    product_id: "com.intsig.camscanner.premiums.oneyear.autorenewable.free.test1",
    vip_level_info: { score: 0, level: 0, next_score: 1, start_score: 0, create_time: 0 },
    nxt_renew_tm: "32662137600",
    last_payment_method: "appstore",
    grade: 2,
    pending: 0,
    inherited_flag: 0,
    group2_paid: 0,
    expiry: MOCK.expiry,
    svip: MOCK.svip,
    vip_type: MOCK.vip_type,
    level_info: {
      ...(level && typeof level === "object" && !Array.isArray(level) ? level : {}),
      ...MOCK.level_info
    }
  };
  data.ocr_balance = MOCK.ocr_balance;
  data.pdfword_balance = MOCK.pdfword_balance;
  data.excel_balance = MOCK.excel_balance;
  data.watermarks_balance = MOCK.watermarks_balance;
  data.fax_balance = "99999";
  data.used_points = "99999";
  data.points = "99999";
  data.bookmode_balance = 100010;
  data.immt_expy_points = "99999";
  data.no_login_ocr_balance = "99999";
  data.CamScanner_RoadMap = 100000;

  $done({ body: JSON.stringify(result) });
} catch (error) {
  console.log(`query-property mock: ${error}`);
  $done({ body: $response.body });
}
