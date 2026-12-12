(() => {
  const el = (selector) => document.querySelector(selector);
  const chinese = () => document.documentElement.lang.startsWith("zh");
  const input = el("#help-query"),
    counter = el("#result-count");
  const normalize = (s) =>
    s
      .toLowerCase()
      .replace(/(取消自动续费|取消续费|退订)/g, "取消订阅")
      .replace(/验证码|授权码|注册码/g, "激活码")
      .replace(/没收到|未收到|收不到/g, "未收到")
      .replace(/subscription(s)?/g, "subscription")
      .replace(/[\s\-，、/]+/g, "");
  function filter() {
    let total = 0,
      query = normalize(input.value),
      best = null,
      score = -1;
    const terms = input.value
      .trim()
      .replace(/([一-龥])([a-z0-9])/gi, "$1 $2")
      .replace(/([a-z0-9])([一-龥])/gi, "$1 $2")
      .split(/[\s/]+/)
      .map(normalize)
      .filter(Boolean);
    for (const section of document.querySelectorAll(".topic")) {
      let n = 0;
      for (const row of section.querySelectorAll("details")) {
        const words = normalize(
          section.querySelector("h2").textContent + row.textContent,
        );
        row.hidden =
          !words.includes(query) && !terms.every((t) => words.includes(t));
        row.open = false;
        if (!row.hidden) {
          n++;
          total++;
          const title = normalize(row.querySelector("summary").textContent);
          const rank =
            terms.reduce((v, t) => v + (title.includes(t) ? 3 : 0), 0) +
            (title.includes(query) ? 2 : 0);
          if (rank > score) {
            score = rank;
            best = row;
          }
        }
      }
      section.hidden = n === 0;
    }
    if (best) best.open = true;
    counter.hidden = !query || total === 0;
    counter.textContent = chinese()
      ? "找到 " + total + " 个相关问题"
      : total + (total === 1 ? " matching question" : " matching questions");
    el("#help-empty").hidden = total !== 0;
  }
  input.addEventListener("input", filter);
  el("#reset-help").onclick = () => {
    input.value = "";
    filter();
    input.focus();
  };
  el("#help-jump").onclick = () => {
    el("#contact").scrollIntoView({ block: "start" });
    el(".mail-address").focus({ preventScroll: true });
  };
  const btn = el("#copy-mail");
  let timeout;
  btn.onclick = async () => {
    const addr = el(".mail-address");
    try {
      await navigator.clipboard.writeText(addr.textContent.trim());
      btn.textContent = chinese() ? "邮箱地址已复制" : "Email address copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(addr);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      btn.textContent = chinese()
        ? "已选中，请手动复制"
        : "Selected. Copy manually.";
    }
    clearTimeout(timeout);
    timeout = setTimeout(
      () =>
        (btn.textContent = chinese() ? "复制邮箱地址" : "Copy email address"),
      3000,
    );
  };

  new MutationObserver(() => {
    clearTimeout(timeout);
    if (input.value) filter();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
