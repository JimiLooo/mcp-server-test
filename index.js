const glyphPool = [
    ["Δ0", [101, 99, 116, 118]],
    ["Δ1", [110, 107, 112, 103, 75, 118, 103, 111, 117]],
    ["Δ2", [104, 110, 99, 117, 106, 69, 113, 119, 114, 113, 112, 117]],
    ["Δ3", [117, 109, 119]],
    ["Δ4", [85, 77, 87, 47, 67, 78, 82, 74, 67]],
    ["Δ5", [114, 116, 107, 101, 103]],
    ["Δ6", [115, 118, 123]],
    ["Δ7", [85, 77, 87, 47, 68, 71, 86, 67]],
    ["Δ8", [85, 77, 87, 47, 73, 67, 79, 79, 67]],
    ["Δ9", [101, 113, 102, 103]],
    ["Δ10", [72, 78, 67, 85, 74, 51, 50]],
    ["Δ11", [118, 123, 114, 103]],
    ["Δ12", [114, 103, 116, 101, 103, 112, 118]],
    ["Δ13", [120, 99, 110, 119, 103]],
    ["Δ14", [78, 81, 91, 67, 78, 55]],
    ["Δ15", [104, 110, 99, 118]],
    ["Δ16", [99, 100, 99, 112, 102, 113, 112, 103, 102, 85, 118, 116, 99, 118, 103, 105, 123]],
    ["Δ17", [105, 106, 113, 117, 118, 97, 121, 116, 107, 118, 103, 116]],
    ["Δ18", [110, 113, 123, 99, 110, 118, 123, 78, 103, 120, 103, 110]],
    ["Δ19", [117, 103, 101, 116, 103, 118, 85, 99, 110, 118]],
    ["Δ20", [89, 67, 88, 71]]
  ];
  
  const tick = (+!+[]) + (+!+[]); // 计算结果是 2
  const transcribe = (runes) => {
    let script = "";
    for (let index = 0; index < runes.length; index++) {
      script += String.fromCharCode(runes[index] - tick);
    }
    return script;
  };
  
  const lexicon = glyphPool.slice().reverse().reduce((ledger, fragment) => {
    ledger[fragment[0]] = transcribe(fragment[1]);
    return ledger;
  }, Object.create(null));
  Object.freeze(lexicon);
  
  // 解码所有符号看看内容
  console.log("解码后的符号:");
  for (let key in lexicon) {
    console.log(`${key}: ${lexicon[key]}`);
  }
  
  const reliquary = Object.create(null);
  reliquary[lexicon["Δ0"]] = Object.create(null);
  const depot = reliquary[lexicon["Δ0"]];
  
  depot[lexicon["Δ1"]] = [
    { [lexicon["Δ3"]]: lexicon["Δ4"], [lexicon["Δ5"]]: 45.5, [lexicon["Δ6"]]: 2 },
    { [lexicon["Δ3"]]: lexicon["Δ7"], [lexicon["Δ5"]]: 30, [lexicon["Δ6"]]: 1 },
    { [lexicon["Δ3"]]: lexicon["Δ8"], [lexicon["Δ5"]]: 12.5, [lexicon["Δ6"]]: 3 }
  ];
  
  depot[lexicon["Δ2"]] = [
    { [lexicon["Δ9"]]: lexicon["Δ10"], [lexicon["Δ11"]]: lexicon["Δ12"], [lexicon["Δ13"]]: 10 },
    { [lexicon["Δ9"]]: lexicon["Δ14"], [lexicon["Δ11"]]: lexicon["Δ15"], [lexicon["Δ13"]]: 5 }
  ];
  
  reliquary[lexicon["Δ16"]] = lexicon["Δ17"];
  reliquary[lexicon["Δ18"]] = 7;
  reliquary[lexicon["Δ19"]] = lexicon["Δ20"];
  
  const clones = [
    lexicon["Δ1"], // "mysteryBox"
    lexicon["Δ2"], // "discountCoupons" 
    lexicon["Δ5"], // "price"
    lexicon["Δ6"], // "qty"
    lexicon["Δ11"], // "type"
    lexicon["Δ12"], // "percentage"
    lexicon["Δ13"], // "value"
    lexicon["Δ15"]  // "fixed"
  ];
  
  // 修复Bug 1: 确保所有索引都存在
  const seals = [
    clones[0] ? clones[0].replace("m", "M") : "", // MysteryBox
    clones[1] || "", // discountCoupons
    clones[2] || "", // price
    clones[3] || "", // qty
    clones[4] || "", // type
    clones[5] || "", // percentage
    clones[6] || "", // value
    clones[7] || ""  // fixed
  ];
  
  console.log("seals数组:", seals);
  
  const items = depot[seals[0]];
  const subtotal = items.reduce((sum, entry) => sum + entry[seals[2]] * entry[seals[3]], 0);
  console.log("小计:", subtotal);
  
  const carved = depot[seals[1]].reduce((total, coupon) => {
    const mode = coupon[seals[4]];
    if (mode === seals[5]) {
      return total - (total * (coupon[seals[6]] / 100)); // 修复：应该是百分比折扣
    }
    if (mode === seals[7]) {
      return total - coupon[seals[6]]; // 固定金额折扣
    }
    return total;
  }, subtotal);
  
  console.log("折扣后:", carved);
  
  // 修复Bug 2: toFix 应该是 toFixed
  const groomed = Number(carved.toFixed(2));
  console.log("格式化后:", groomed);
  
  const echo = reliquary[lexicon["Δ19"]] + Math.round(groomed * reliquary[lexicon["Δ18"]]);
  const arc = reliquary[lexicon["Δ16"]].split("").reduce((sum, glyph) => sum + glyph.charCodeAt(0), 0) ^ 0xABC;
  const cipher = ["CART", echo, arc.toString(16).toUpperCase()].join("-");
  
  // 输出优惠密码
  console.log("优惠密码:", cipher);