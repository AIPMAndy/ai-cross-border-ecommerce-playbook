(() => {
  'use strict';
  const start = document.querySelector('#first-task');
  if (!start) return;
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const meta = document.documentElement;
  const languageKey = 'ai-cross-border-ecommerce-playbook/locale';
  const query = new URLSearchParams(location.search);
  const valid = value => ['zh','en'].includes(value) && value;
  let saved;
  try { saved = localStorage.getItem(languageKey); } catch {}
  const preferred = (navigator.languages || [navigator.language]).find(s => /^(en|zh)\b/i.test(s));
  let lang = valid(query.get('lang')) || valid(saved) || (/^zh/i.test(preferred || navigator.language) ? 'zh' : 'en');
  const say = (cn,en) => lang === 'en' ? en : cn;
  const menu = one('.deck-menu');
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  document.addEventListener('click', e => {
    if(!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
  });
  document.addEventListener('focusin', e => { if(!menu.contains(e.target)) menu.open = false; });
  let timer = 0;
  function tell(message) {
    const el = one('#deck-toast');
    el.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { el.textContent = ''; },3200);
  }
  async function copy(value, success) {
    try { await navigator.clipboard.writeText(value); tell(success); return true; }
    catch {
      const modal = one('#deck-copy'), input = modal.querySelector('textarea');
      input.value = value;
      if (!modal.showModal) { window.prompt(say('请手动复制','Copy manually'),value); return; }
      modal.showModal();
      input.focus(); input.select();
    }
  }
  one('[data-copy-id]')?.addEventListener('click',() => copy('AIPMAndy',say('已复制微信号 AIPMAndy','WeChat ID copied · AIPMAndy')));
  const choices = all('[data-pick]');
  const options = [''];
  let position = 0;
  function choose(index) {
    position = index;
    start.dataset.step = index;
    choices.forEach((b,i) => b.setAttribute('aria-pressed',String(i === index)));
    all('[data-panel]').forEach(n => n.hidden = Number(n.dataset.panel) !== index);
    paint();
  }
  choices.forEach((el,i) => el.addEventListener('click',() => choose(i)));
  function publicLink(){
    const target = new URL(one('link[rel="canonical"]').href);
    target.searchParams.set('lang',lang);
    target.searchParams.set('via','share');
    target.searchParams.set('shipping',one('#xb-rate').value);
    return target.toString();
  }
  all('[data-share]').forEach(btn => btn.addEventListener('click',() => copy(publicLink(),say('分享链接已复制','Share link copied'))));
  const localized = ['AI 跨境电商手册 · 订单利润与现金测算','Cross-border pricing and cash flow · 跨境电商手册'];
  function language(){
    meta.lang = say('zh-CN','en');
    document.title = localized[Number(lang==='en')];
    one('meta[name="description"]').content = say('拖动运费查看订单贡献，核对首批现金需求。用 96 张操作卡和 30 天计划，验证选品、物流和收款条件。','Test shipping costs against margin, check cash needs and work through 96 action cards and a 30-day plan.');
    one('[data-language]').setAttribute('aria-label',say('EN · Switch to English','中文 · 切换至中文'));
    all('[data-english]').forEach(n => {
      if(!n.dataset.chinese) n.dataset.chinese=n.textContent;
      n.textContent = say(n.dataset.chinese,n.dataset.english);
    });
    all('[data-en-placeholder]').forEach(n => {
      if(!n.dataset.zhPlaceholder) n.dataset.zhPlaceholder = n.placeholder;
      n.placeholder = say(n.dataset.zhPlaceholder,n.dataset.enPlaceholder);
    });
    choose(position);
  }
  one('[data-language]').addEventListener('click',() => {
    lang = say('en','zh');
    try { localStorage.setItem(languageKey,lang); } catch {}
    if(query.has('lang') && location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('lang',lang); history.replaceState(history.state,'',url);
    }
    language();
  });
  const rate = one('#xb-rate');
  const initial = Number(query.get('shipping'));
  if (query.has('shipping') && initial>=0 && initial<=24 && Number.isInteger(initial*2)) rate.value = initial;
  function paint() {
    const fee = Number(rate.value);
    // Same example as the full calculator. Round only after applying all fees.
    const cents = Math.round((39 - 11 - 1.5 - .3 - .5 - 39 * .162 - 7 - fee) * 100);
    one('#xb-value').textContent = '−$'+fee.toFixed(2);
    one('#xb-sum').textContent = (cents<0?'−$':'$')+(Math.abs(cents)/100).toFixed(2);
    one('#xb-sum').classList.toggle('xb-loss',cents<0);
    rate.setAttribute('aria-valuetext',fee.toFixed(2)+' USD');
  }
  rate.addEventListener('input',paint);
  one('.xb-end a').addEventListener('click',() => {
    const ship=one('#shipping');
    ship.value=rate.value;
    ship.dispatchEvent(new Event('input',{bubbles:true}));
  });
  language();
  // Entries and draft text live in this page only. Event names carry no input values.
  function installWorksheet(config) {
    const panel=one('#worksheet');
    if(!panel)return;
    const by=id=>one('#wk-'+id);
    const inputs=all('#wk-form input');
    const text=v=>Array.isArray(v)?say(...v):v;
    const example=()=>config.example.map(text);
    const form=by('form'), request=by('ask');
    const source=query.get('via')==='share'?'share':!document.referrer?'direct':document.referrer.startsWith(location.origin+'/')?'internal':'referral';
    const events=Object.create(null);
    function record(action){
      events[action]=(events[action]||0)+1;
      panel.dispatchEvent(new CustomEvent('freekit:activity',{bubbles:true,detail:{source,action,count:events[action],tool:config.code}}));
    }
    const invalidLink=query.has('exercise')&&query.get('exercise')!=='1';
    let current=position;
    let usedExample=false, complete=false, changed=false, resultText='';
    const drafts=new Map();
    const labels=()=>Array.isArray(config.form[0][0])?config.form[position]:config.form;
    const label=()=>config.sections?text(config.sections[position]):
      choices[position]?.innerText.replace(/^\d+\s*/,'').trim()||say('单笔成本','Unit costs');
    const choice=()=>text(config.steps[position]);
    const trimValues=()=>inputs.map(input=>input.value.trim());
    function clearError(where){
      by(where===request?'ask-error':'error').textContent='';
      where.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
    }
    function error(where,input,message){
      by(where===request?'ask-error':'error').textContent=message;
      input.setAttribute('aria-invalid','true');input.focus();
    }
    function check(){
      clearError(form);
      const vals=trimValues();
      for(let n=0;n<vals.length;n++){
        const raw=vals[n], name=text(labels()[n]), kind=inputs[n].inputMode;
        if(!raw)return error(form,inputs[n],say('请填写「'+name+'」。','Enter a value for “'+name+'”.'));
        if(kind==='numeric'&&(!/^\d{1,9}$/.test(raw)||(!n&&Number(raw)===0)))
          return error(form,inputs[n],say(n?'请输入不超过九位的非负整数。':'样本数须为大于零的整数，最多九位。',n?'Use zero or a positive whole number, up to nine digits.':'Use a positive sample size, up to nine digits.'));
        if(kind==='decimal'&&(!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)||((!n||config.operation==='orders')&&Number(raw)===0)))
          return error(form,inputs[n],say('请检查「'+name+'」。金额最多八位整数、两位小数，售价和单笔贡献须为正。','Check “'+name+'”. Use up to eight digits and two decimals. Sale price and contribution must be positive.'));
        if(kind==='text'&&raw.length<2)
          return error(form,inputs[n],say('请把「'+name+'」写得更具体。','Add a little detail to “'+name+'”.'));
      }
      if(config.operation==='rate'&&Number(vals[1])>Number(vals[0]))
        return error(form,inputs[1],say('第二项应是第一项的子集，不能超过总数。','The second count cannot exceed the first.'));
      return true;
    }
    function outcome(values){
      const [a,b,c]=values, next=choice();
      const cents=x=>Math.round(Number(x)*100);
      const usd=x=>(x<0?'−$':'$')+(Math.abs(x)/100).toFixed(2);
      const ceiling=cents(a)-cents(b), contribution=ceiling-cents(c);
      return [usd(contribution)+say(' / 单',' per order'),
        usd(cents(a))+' − '+usd(cents(b))+' − '+usd(cents(c))+'\n'+say('订单贡献，未扣固定成本。','Contribution before fixed costs.'),
        [ceiling<0?say('免运费仍亏损，先核实售价和变动成本。','Even free shipping leaves a loss. Check pricing and variable costs.'):
         say('不亏损的运费上限为 ','Break-even shipping limit: ')+usd(ceiling)+say('。','.'),
         contribution<0?say('每笔还差 ','Shortfall per order: ')+usd(-contribution)+say('，扩大投放前先复核成本。','. Recheck costs before increasing ad spend.'):next]];
    }
    function draw(){
      const vals=complete?trimValues():example();
      const [headline,basis,items]=outcome(vals);
      const kind=complete&&!usedExample?say('本次结果','Your result'):say('教学示例','Worked example');
      by('label').textContent=kind;
      by('head').textContent=headline;
      by('basis').textContent=basis;

      by('list').replaceChildren(...items.map(item=>{
        const li=document.createElement('li');li.textContent=item;return li;
      }));
      by('feedback').textContent=changed?say('输入已改变。重新提交前显示示例。','Inputs changed. Showing the example until you submit again.'):'';
      resultText=[text(config.title),kind+' · '+label(),headline,basis,...items.map((s,i)=>(i+1)+'. '+s),'',say('练习来源','Exercise')+' · '+one('link[rel="canonical"]').href].join('\n');
    }
    function refresh(){
      clearError(form);clearError(request);
      if(current!==position){
        drafts.set(current,{values:trimValues(),usedExample,complete,changed});
        const old=drafts.get(position);current=position;
        usedExample=!!old?.usedExample;complete=!!old?.complete;changed=!!old?.changed;
        inputs.forEach((input,n)=>input.value=old?.values[n]||'');
        resetPreview();
      }
      labels().forEach((name,i)=>{
        by('label-'+i).textContent=text(name);
        inputs[i].placeholder=say('例如，','e.g. ')+example()[i];
        if(usedExample)inputs[i].value=example()[i];
      });
      by('goal').placeholder=text(config.ask);
      by('choice').textContent=label();
      if(query.has('exercise')){
        by('received').hidden=false;
        by('received').textContent=invalidLink?say('这个版本的链接无法识别。可以从当前示例开始。','Unknown link version. Start with the current example.'):
          say('你打开的是公开练习。用下方示例试一次，或直接填自己的信息。','This is a shared exercise. Try the example or use your own inputs.');
      }
      draw();
      if(!by('preview').hidden)draft();
      one('#deck-toast').textContent='';
      const description=one('meta[name="description"]').content;
      const title=document.title;
      for(const [key,value]of Object.entries({'og:title':title,'og:description':description,'og:locale':say('zh_CN','en_US'),'twitter:title':title,'twitter:description':description})){
        const tag=one('meta[property="'+key+'"],meta[name="'+key+'"]');
        if(tag)tag.content=value;
      }
    }
    function show(){
      draw();
      const output=by('output');
      output.focus({preventScroll:true});
      if(output.getBoundingClientRect().bottom>innerHeight-30||output.getBoundingClientRect().top<85)
        output.scrollIntoView({block:'start'});
    }
    form.addEventListener('input',()=>{
      clearError(form);usedExample=false;changed=changed||complete;complete=false;draw();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!check())return;
      complete=true;changed=false;show();
      record(usedExample?'example':'activation');
      if(!usedExample&&source==='share')record('share_activation');
    });
    by('example').addEventListener('click',()=>{
      clearError(form);
      inputs.forEach((input,i)=>input.value=example()[i]);
      usedExample=true;complete=true;changed=false;show();record('example');
    });
    by('copy').addEventListener('click',async()=>{
      if(await copy(resultText,say('结果已复制','Result copied')))record('result_copy');
    });
    by('download').addEventListener('click',()=>{
      const a=document.createElement('a');
      const file=new Blob(['\uFEFF',resultText],{type:'text/plain;charset=utf-8'});
      const url=URL.createObjectURL(file);
      a.href=url;a.download=languageKey.split('/')[0]+'-exercise.txt';
      a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
      by('feedback').textContent=say('已请求下载。请查看浏览器下载列表。','Download requested. Check your browser downloads.');
      record('result_download_request');
    });
    by('share').addEventListener('click',async()=>{
      const url=new URL(publicLink());
      url.searchParams.set('via','share');
      url.searchParams.set('exercise','1');
      url.hash='worksheet';
      if(await copy(url.href,say('已复制练习链接，未附带输入内容','Exercise link copied without your entries')))record('exercise_link_copied');
    });
    function resetPreview(){
      clearError(request);by('preview').hidden=true;by('text').value='';
    }
    function draft(){
      const time=by('time').selectedOptions[0].textContent.trim();
      by('text').value=[
        say('Andy 你好，我想咨询','Hi Andy, I’d like to discuss ')+text(config.subject)+' · '+label(),
        say('希望解决的问题','My goal')+' — '+by('goal').value.trim(),
        say('希望开始的时间','Preferred start')+' — '+time,
        say('想先确认适合的服务、交付内容、时间与费用。','Could we confirm the scope, deliverables, timing and fees?'),
        say('练习来源','Exercise')+' · '+one('link[rel="canonical"]').href
      ].join('\n');
      by('text').scrollTop=0;
    }
    request.addEventListener('input',resetPreview);
    request.addEventListener('submit',e=>{
      e.preventDefault();resetPreview();
      if(by('goal').value.trim().length<4)
        return error(request,by('goal'),say('请用一句话写下希望解决的问题。','Describe the specific problem in one sentence.'));
      if(!by('time').value)
        return error(request,by('time'),say('请选择希望开始的时间。','Choose a preferred start time.'));
      draft();by('preview').hidden=false;by('text').focus();by('text').setSelectionRange(0,0);by('text').scrollTop=0;record('brief_ready');
    });
    by('copy-request').addEventListener('click',async()=>{
      if(await copy(by('text').value,say('摘要已复制，尚未发送','Request copied, not sent')))record('brief_copied');
    });
    by('copy-id').addEventListener('click',async()=>{
      if(await copy('AIPMAndy',say('微信号已复制','WeChat ID copied')))record('contact_copy');
    });
    by('offer').addEventListener('click',()=>record('service_open'));
    by('service').addEventListener('toggle',()=>{if(by('service').open)record('consult_interest')});
    one('[data-language]').addEventListener('click',refresh);
    new MutationObserver(()=>{if(current!==position)refresh();}).observe(start,{attributes:true,attributeFilter:['data-step']});
    refresh();record('visit');
    if(source==='share')record('share_open');
  }
  installWorksheet({
  "code": "USD / ORDER",
  "title": [
    "一单最多承担多少运费？",
    "How much shipping can one order cover?"
  ],
  "operation": "margin",
  "form": [
    [
      "实际到账前的售价（美元）",
      "Sale price (USD)"
    ],
    [
      "除运费外的全部变动成本",
      "Other variable costs (USD)"
    ],
    [
      "实际运费（美元）",
      "Shipping cost (USD)"
    ]
  ],
  "example": [
    "39",
    "26.62",
    "8"
  ],
  "subject": [
    "跨境订单成本",
    "Cross-border unit costs"
  ],
  "ask": [
    "例如，退货后还剩多少投放空间",
    "How much can I spend on ads after returns?"
  ],
  "steps": [
    [
      "用一笔已结算订单核对平台费、收款费、退货准备和广告费，避免重复计入运费。",
      "Check platform fees, payment fees, return allowance and ads against a settled order. Count shipping once."
    ]
  ],
  "sections": null
});

})();

// Original evidence, customer disclosures and source documents stay in Chinese.
(() => {
  const strings = new Map(Object.entries({
  "正在读取备份…": "Reading the backup…",
  "你的条件适合哪条路线？": "Which route fits your situation?",
  "先用真实资源和准入条件决定下一步。推荐只给出可验证的行动，不代表平台已经批准你注册。": "Start with what you have and where you can sell. Check eligibility before spending.",
  "当前具备什么合法主体？": "What kind of business do you operate?",
  "还没有经营主体 / 不确定": "No registered business or unsure",
  "中国大陆合法企业主体": "Mainland Chinese business",
  "具备合法境外经营主体": "Registered overseas business",
  "你最大的真实优势是什么？": "What is your strongest asset?",
  "尚无供应链和内容受众": "No supply chain or audience yet",
  "工厂 / 供应商 / B2B 资源": "Factory, supplier or B2B network",
  "原创设计 / 实物打样能力": "Original designs or prototypes",
  "现成内容渠道 / 垂直受众": "Existing channel or niche audience",
  "可承受的测试损失（USD）": "Affordable test loss (USD)",
  "$1,500 及以上": "$1,500 or more",
  "实际收款资格核验到什么程度？": "Can you receive payments?",
  "尚未通过平台与提现验证": "Payments and payouts unverified",
  "已核对主体、支付、提现、合法结账": "Business, checkout and payouts verified",
  "想做的主要目标市场": "Primary market",
  "美国": "United States",
  "欧盟": "European Union",
  "其他市场 / 待定": "Other or undecided",
  "生成行动建议 ↗": "Show my next steps ↗",
  "别先花钱开店。": "Check eligibility first",
  "填写左侧真实信息，查看适合你的最短验证路径、必须解决的阻塞点和直接可复制的操作资料。": "Enter your circumstances to see a suggested path.",
  "先做7天最小验证": "Start with a seven-day test",
  "目标用户 → 资格 → 真实需求 → 竞品 → 供应商 → 压力测试 → 决策。": "Choose a buyer, verify eligibility, collect real needs and check costs.",
  "打开零基础开始指南 ↗": "Open the starter guide ↗",
  "领取7项准入门禁CSV ↗": "Get the eligibility CSV ↗",
  "比较不同的出海方式": "Compare sales channels",
  "经营主体、供应链、现金预算不同，适合的跨境电商模式也完全不同。这里的难度是经验判断，不是平台给出的保证。": "Filter by eligibility, supply, cash and your ability to deliver.",
  "路线 A": "Route A",
  "已有大陆主体": "Mainland business",
  "Amazon · 小批量验证": "Amazon · Small batch",
  "有商品或供应链能力，愿意承担平台费、认证、物流和备货测试。": "Consider this if you can source stock and manage returns.",
  "重点：准入与单笔贡献": "Check eligibility and margin",
  "完整步骤 ↗": "Full steps ↗",
  "路线 B": "Route B",
  "低库存": "Low inventory",
  "适合有设计与内容能力的人。先验证收款主体，POD仍需预付生产费。": "For original designers who can arrange samples and verify the payment process.",
  "重点：支付与真实样品": "Check payments and samples",
  "路线 C": "Route C",
  "工厂或B端资源": "Manufacturing or B2B",
  "AI + B2B 出口询盘": "AI-assisted B2B enquiries",
  "围绕现有制造和交付能力，AI辅助英文资料、采购商研究与个性化开发。": "Start with your production capacity and confirm buyer needs.",
  "重点：买家与交付能力": "Check buyers and fulfillment",
  "路线 D": "Route D",
  "内容和流量": "Existing audience",
  "短视频引流独立站": "Drive traffic with short videos",
  "先核对账号与国家资质。可以引流，不能默认TikTok Shop随处可开。": "Verify account and regional eligibility before testing a buying link.",
  "重点：用户购买动机": "Test purchase intent",
  "路线 E": "Route E",
  "可交付数字产品": "Digital goods",
  "自营数字商品": "Sell digital downloads",
  "设计、模板等产品适合低履约成本验证；平台和税务仍需独立核对。": "Check rights, payments and how customers will receive the files.",
  "重点：授权与可用支付": "Verify rights and payments",
  "准入核对 ↗": "Eligibility check ↗",
  "暂不推荐": "Use caution",
  "关键限制": "Restrictions",
  "中国大陆新开 Etsy": "New Etsy shops in mainland China",
  "Etsy官方明确：当前不能新开中国大陆店铺。可研究商业模式，但不能照抄国外教程。": "Consult the linked Etsy eligibility guidance before considering this route.",
  "禁止绕过主体审核": "Respect entity requirements",
  "官方来源 ↗": "Official source ↗",
  "先完成资格测试：": "Check eligibility first",
  "任何一条路线，都必须先过“合法经营主体 → 商品合规 → 支付可用 → 物流可追踪 → 逐单成本成立”五关。": "Confirm your entity, destination, payments, fulfillment and product eligibility before you spend.",
  "查看官方核对表 ↗": "Open the checklist ↗",
  "96 张操作卡。照着做。": "96 action cards",
  "每张都有目标、具体动作、交付物、失败处理。勾选进度只保存在本机；可以导出备份。": "Filter by stage or task. Open a card for the original Chinese steps and evidence checklist.",
  "已完成操作卡": "Completed cards",
  "全部阶段": "All stages",
  "仅看未完成": "Incomplete only",
  "清除筛选": "Clear filters",
  "没有匹配的操作卡。试试另一个关键词。": "No matching cards. Try another keyword.",
  "你的学习进度仅存在本机": "Stored on this device",
  "换电脑或手机可通过JSON手动转移。离线时仍能搜索、计算和打卡。": "Move your progress by exporting a JSON file before switching browsers.",
  "导出进度": "Export progress",
  "导入进度": "Import progress",
  "清空进度": "Reset progress",
  "真实商家怎么做？看原始案例。": "What the merchants reported",
  "“AI实证”明确有AI参与；“商业模式”研究需求和商业化，不伪称其使用AI；“失败复盘”找实际亏损机制。全部附原始来源。": "Source notes distinguish AI use, business models and failed experiments.",
  "全部案例": "All cases",
  "明确使用AI": "AI disclosed",
  "商业模式": "Business models",
  "失败复盘": "Lessons from failure",
  "案例中的数值来自相应平台、品牌或服务商披露，非作者独立审计。来源支持“发生过”，不能据此证明AI是增长唯一原因，也不能推导普遍净利润。": "Figures are reported by platforms, brands or providers. Check the sources before drawing conclusions.",
  "别看营业额。先算一单赚多少。": "Estimate contribution per order",
  "交互计算器使用你填入的假设或真实报价；默认数据仅作示范，并不代表任何平台最新费率。": "Replace the teaching figures with your own quotes. These are assumptions.",
  "每单单位经济模型": "Unit economics",
  "全部单位：USD / 单": "USD per order",
  "销售价格": "Selling price",
  "采购 / POD 生产费": "Product or print cost",
  "包装 + 物流": "Packing and shipping",
  "关税 / 税费预留": "Duty and tax allowance",
  "平台佣金（%）": "Platform fee (%)",
  "支付手续费（%）": "Payment fee (%)",
  "固定交易费": "Fixed transaction fee",
  "预计退款损失预留（%）": "Refund allowance (%)",
  "每单广告获客费用 CPA": "Acquisition cost per order",
  "换汇与其他变动费": "FX and other costs",
  "目标每单利润": "Target profit per sale",
  "月固定费用（示例）": "Monthly fixed costs",
  "复制测算": "Copy estimate",
  "恢复示例": "Reset example",
  "使用以上参数计算": "Results for these inputs",
  "广告前单笔贡献": "Before advertising",
  "最多可承受 CPA（盈亏平衡）": "Break-even CPA",
  "达到目标利润的 CPA 上限": "CPA for target profit",
  "盈亏平衡广告 ROAS": "Break-even ROAS",
  "覆盖月固定费所需订单": "Orders to cover fixed costs",
  "压力测试 · 市场变差时还赚吗？": "Stress test",
  "每个情景只是对当前输入做确定性冲击，非销量预测。": "Each scenario changes an input. Actual results will vary.",
  "情景": "Scenario",
  "单笔贡献": "Contribution",
  "正在计算": "Calculating",
  "按期望值估算：退款费 = 售价 × 预留比例；默认按整单营收归因算ROAS。固定费用单独核算，不把收入当净利润。税费、退款、广告归因必须按你的实际经营口径复核。": "The refund allowance equals price multiplied by the assumed loss rate.",
  "一单可能赚钱，但首批订单有钱垫吗？": "How much cash do you need upfront?",
  "这是首批销售前的最低现金预备演算；订单结算周期、真实账期、退款与补税需另用现金日历检查。": "Estimate expenses before the first sale. Check payment delays and deposits separately.",
  "首批现金预备": "Cash reserve",
  "教学假设，可全部修改": "Editable sample",
  "首批备货数量（件）": "Initial units",
  "每件先支付给供应商（USD）": "Prepayment per unit (USD)",
  "首批物流与入库（USD）": "Freight and storage (USD)",
  "样品、图片和准备（USD）": "Samples, photos and setup (USD)",
  "获客实验预留（USD）": "Marketing test (USD)",
  "准备阶段固定开销（USD）": "Other fixed costs (USD)",
  "额外现金缓冲（%）": "Extra cash buffer (%)",
  "填写真实报价后再决定备货数量。": "Check supplier quotes before committing to stock.",
  "单笔贡献为正 ≠ 已经收到现金。平台可能延迟结算，退货、补税和库存也会持续占用资金。": "A positive margin does not guarantee available cash. Account for payment holds.",
  "下载真实现金日历 ↗": "Download the cash calendar ↗",
  "查看可运行的样本输入 ↗": "See sample inputs ↗",
  "30 天，把商业验证跑完。": "30 days to test a market",
  "每天做一个能检查的动作。可以变慢，但不能把“没做”写成“已完成”。": "Complete one task a day. Keep the supporting evidence.",
  "完成天数": "Days complete",
  "只看未完成": "Incomplete only",
  "下载完整CSV ↗": "Download the plan CSV ↗",
  "30天后的三种结果都可以：": "Three possible decisions",
  "继续（真实询单或贡献为正）、调整（需求存在但履约/成本有问题）、停止（准入、需求或利润不成立）。最后交付一份完整证据包。": "Continue with evidence of demand, adjust your offer, or pause if the risks outweigh the opportunity.",
  "直接拿走，可复制可改。": "Guides and working files",
  "提示词、成本表、询价模版、真实案例、从零演练、审核清单都放在仓库中，完全可编辑。": "Chinese worksheets, examples and prompts to adapt.",
  "零基础7天开始": "Seven-day starter guide",
  "从用户、收款、真实需求，到第一次商业判断 ↗": "Define buyers, payments and demand.",
  "第一单全流程干跑": "Dry-run your first order",
  "真实交付的每一个证据点；虚构数字明确标注 ↗": "Check each fulfillment step before a real order.",
  "利润+资金+压力测试": "Margin and cash",
  "逐单成本、现金占用与可复现脚本 ↗": "Costs, working capital and stress tests.",
  "AI 提示词工具包": "AI prompt kit",
  "调研、选品、翻译、主图脚本、客服、反对者审计 ↗": "Research, selection, translation and creative briefs.",
  "完整演练 A：POD": "Example A · Print on demand",
  "针对北美小众礼品，从需求到履约 ↗": "A niche gift test for North America.",
  "完整演练 B：Amazon": "Example B · Amazon",
  "中国卖家美国站，上架之前的每个检查点 ↗": "Preparing a US listing as a mainland seller.",
  "完整演练 C：B2B": "Example C · B2B",
  "工厂资源如何转化为海外采购商询盘 ↗": "Turn factory capabilities into buyer enquiries.",
  "对抗式审核报告": "Adversarial review",
  "从资格、利润、证据、交付逐条找漏洞 ↗": "Check evidence, eligibility and fulfillment risks.",
  "官方来源与规则": "Official sources",
  "价格、入驻、税费、消费者权益核对入口 ↗": "Platform onboarding, prices and other requirements.",
  "想把 AI 跨境生意真正做起来？": "Discuss your cross-border plan",
  "手册免费开源。想交流 AI 选品、海外获客、跨境业务或企业合作，可联系作者 AI 酋长 Andy。": "The playbook is free. Contact Andy to discuss your business.",
  "个人微信": "WeChat",
  "复制微信号": "Copy ID",
  "个人官网": "Personal site",
  "添加微信时，可备注“跨境电商”及你的问题。": "Mention cross-border commerce when getting in touch.",
  "AI 酋长 Andy": "Andy",
  "用 AI 把想法": "Using AI to test",
  "变成真实生意。": "a real business.",
  "访问我的个人官网": "Visit my site",
  "常见问题": "Common questions",
  "没有营业执照或没有海外公司，能直接开跨境网店吗？": "Can I start without a company?",
  "不能一概而论。不同平台对主体、个人身份、国家、收款和税务的要求不同。先完成第2章的核验，不以借用身份作为解决办法。": "Requirements vary. Confirm eligibility for your country, platform and payment provider.",
  "完全不会英语，AI真的能帮我做跨境吗？": "Can AI help if I do not speak English?",
  "AI能协助翻译、英文商品页、供应商询价和邮件，但商品规格、认证、物流时效、售后承诺需要人工基于事实复核。英文流畅不等于内容真实。": "Use AI for translation and drafts. Review specifications, obligations and customer messages carefully.",
  "是不是“零库存、零成本”？": "Is print on demand cost-free?",
  "不是。POD和按单生产通常仍需支付样品、平台订阅、付款手续费、生产款、物流、退款与广告测试费，也可能有先付供应商货款、后收平台结算的现金缺口。": "There are still sample, production, payment and service costs.",
  "30天一定能出单吗？": "Will I get orders within 30 days?",
  "不能保证。30天交付的是合规资格、真实市场数据、商品样本、单位经济模型、可测试的购买路径，以及是否继续的判断。第30天允许做“停止”决策。": "No guarantee. The goal is to gather evidence for your next decision.",
  "案例里的50%、100万是否可以当作我的收入预期？": "Can I expect the same numbers as the case studies?",
  "不可以。案例是来源披露的特定商家、市场和期间的成果；有些只是销售额，有些是平台广告归因。网站独立区分“明确使用AI”“商业模式”“失败复盘”。": "No. These are source-specific examples, with different costs and conditions.",
  "离线版本和进度备份可以用吗？": "Can I work offline and keep my progress?",
  "可以。下载仓库的 offline.html，双击即可离线搜索、筛选、计算和打卡。进度在本机浏览器，可以手动导出JSON并在另一设备导入。": "Use offline.html and export your JSON progress before changing devices.",
  "确定国家与客户": "Select a market and buyer",
  "列出资金与时间止损": "Limit time and losses",
  "核验平台与收款资格": "Verify platform and payment access",
  "查目标市场的商品准入": "Check market eligibility",
  "收集15条真实需求": "Find 15 needs",
  "收集剩余15条需求": "Find another 15",
  "复盘需求和平台资格": "Review demand and eligibility",
  "列20个商品候选": "List 20 candidates",
  "拿10个竞品价格": "Collect ten prices",
  "找20条竞品差评": "Review 20 complaints",
  "给商品打分并选3个": "Choose three candidates",
  "询价2家供应商": "Ask two suppliers",
  "询价另外4家供应商": "Ask four more",
  "选1个最小SKU并算利润": "Estimate one unit",
  "订购或验证样品": "Check a sample",
  "确认物流和目的国运费": "Verify shipping rates",
  "完成第一批真实照片": "Take real photos",
  "用AI生成英文产品页草稿": "Draft an English listing",
  "完成图片/视频素材核实": "Check your media",
  "配置商店测试环境或卖家上架资料": "Prepare a test store",
  "测试结账和配送流程": "Test checkout and delivery",
  "准备3套内容脚本": "Write three scripts",
  "发布第一条原创内容或合法询盘": "Publish or enquire",
  "配置来源追踪与数据表": "Set up tracking",
  "完成小额测试或5个精准询盘": "Test a small campaign",
  "分析点击到订单漏斗": "Inspect order conversion",
  "做一次售后和退款演练": "Rehearse a refund",
  "用压力测试再算一遍利润": "Stress-test margin",
  "决定继续、调整或退出": "Make a decision",
  "完成30天结案报告": "Write a final review",
  "查看完整动作和验收": "Steps and checks (Chinese)",
  "已完成": "Done",
  "验收物：": "Output",
  "卡住时：": "If blocked",
  "全部": "All",
  "当前输入": "Current inputs",
  "售价下降10%": "Price −10%",
  "物流增加 $3": "Shipping +$3",
  "CPA 增加 $5": "CPA +$5",
  "三个冲击同时发生": "All three changes",
  "查看原始案例 ↗": "Original source ↗",
  "可借鉴：": "Try this",
  "RECOMMENDED NEXT STEP · 不是平台资格批准": "Suggested next step · Eligibility unverified",
  "下一步先完成：": "Next actions",
  "必须处理的阻塞点：": "Issues to resolve",
  "先做资格和需求验证，不要急着开店": "Check eligibility and demand before launching",
  "经营主体和平台准入未确认": "Business and platform eligibility are unconfirmed.",
  "确定目标市场与用户场景": "Choose the target market and buyer.",
  "研究10条真实购买问题": "Find ten real buying questions.",
  "查主体/平台/支付资格后再做付费动作": "Verify platform and payment access before spending.",
  "真实收款、提现和结账尚未验证；不能开放实际支付": "Test checkout and payouts before accepting payments.",
  "预算不足以验证样品/履约时，先完成免费调研；不要预付会员和广告": "Research demand before paying for ads or subscriptions.",
  "美国进口税费需要按真实商品/清关路径核对，不能默认小额包裹免税": "Check actual import costs for your product and shipping route.",
  "需求调研手册 ↗": "Demand research ↗",
  "确定客户与目标国": "Choose customers and a market",
  "给起步设置止损线": "Set a loss limit",
  "确认能否合法收钱": "Verify payment eligibility",
  "选一条最短路径": "Choose a route",
  "中国大陆Amazon入驻核对": "Review Amazon seller eligibility",
  "Shopify收款资格核对": "Check Shopify payments",
  "Etsy/TikTok适用性核验": "Review Etsy and TikTok availability",
  "国家合规速查": "Check destination requirements",
  "收集30条原始需求": "Collect 30 customer questions",
  "归纳5种购买动机": "Group five buying motives",
  "访谈5位目标用户": "Talk to five buyers",
  "产出3个可测小需求": "Choose three needs to test",
  "保存10个直接竞品": "Find ten competitors",
  "抓取差评与退货线索": "Review complaints and returns",
  "绘制价格-价值矩阵": "Map price against value",
  "推演价位与利润": "Model price and margin",
  "建立20个候选": "List 20 products",
  "打分并注明证据": "Score the evidence",
  "选前3名做询价": "Request three quotes",
  "明确淘汰条件": "Define rejection criteria",
  "筛选3个供应商": "Choose three suppliers",
  "发送结构化RFQ": "Send a structured RFQ",
  "下样与验收": "Check a sample",
  "谈清售后与缺陷责任": "Agree on defect handling",
  "比较3种履约": "Compare three fulfillment options",
  "试算重量和尺寸": "Estimate shipping weight",
  "完成一笔试发": "Test a shipment",
  "设计异常履约SOP": "Plan for delivery exceptions",
  "核对SKU品类管制": "Review product restrictions",
  "核对商标与内容版权": "Verify trademarks and licenses",
  "确定关税/增值税口径": "Check duties and VAT",
  "核对美国与欧盟规则": "Review US and EU rules",
  "完整列成本栈": "List every cost",
  "计算盈亏平衡CPA": "Calculate break-even CPA",
  "测试三种极端情况": "Try three stress scenarios",
  "区分利润与现金流": "Separate margin and cash flow",
  "准备商品事实表": "Build a product fact sheet",
  "生成3个英文标题": "Draft three English titles",
  "写详情与FAQ": "Write details and FAQs",
  "制作多语版本": "Prepare local editions",
  "拍摄真实基础素材": "Photograph the actual item",
  "设计6组AI创意变量": "Vary six creative elements",
  "生成15秒产品短视频": "Make a 15-second product video",
  "做广告素材事实审查": "Verify ad claims",
  "配置基础信任页": "Publish trust information",
  "发布1个产品": "List one product",
  "走一次结账测试": "Test checkout",
  "检查手机端购买流程": "Check the mobile journey",
  "创建卖家资料并验证": "Verify the seller profile",
  "核对类目与ASIN规则": "Review category and ASIN rules",
  "用官方费用计算器": "Use the official fee calculator",
  "复核首批补货阈值": "Set a reorder point",
  "验证支付和主体": "Verify the entity and payment setup",
  "寻找POD产品与产地": "Choose a print product and location",
  "做一份原创设计": "Create an original design",
  "模拟一笔POD订单": "Rehearse a print order",
  "选2个采购商画像": "Define two buyer profiles",
  "做英文能力页": "Write a capabilities page",
  "发送10封个性化询盘": "Personalize ten enquiries",
  "设计报价和合同信息": "Prepare a quote and terms",
  "确认平台地区/资质": "Verify the platform and market",
  "找到20条真实受欢迎视频": "Review 20 popular videos",
  "生成5条钩子并实拍": "Test five openings on camera",
  "设置带来源的链接": "Add source tracking",
  "挖出30个长尾词": "Find 30 long-tail queries",
  "划分购买意图": "Classify purchase intent",
  "写1篇实测比较页": "Publish a tested comparison",
  "接入搜索观测": "Measure organic search",
  "设计最小广告实验": "Plan a small ad test",
  "核算可承受CPA": "Set an affordable CPA",
  "按预设阈值做复盘": "Review against prior thresholds",
  "停掉不成立的投放": "Stop unviable campaigns",
  "设计订单确认邮件": "Write an order confirmation",
  "建立合法订阅机制": "Set up opt-in subscriptions",
  "设置补货与售后触发": "Set aftercare triggers",
  "衡量毛利而非邮件归因炫耀": "Measure margin on email orders",
  "建立英文客服回复库": "Write English support replies",
  "设置48小时内初步响应目标": "Set a first response target",
  "逐条分析退货原因": "Review reasons for returns",
  "做月度商品淘汰": "Retire weak products monthly",
  "定义每日10个指标": "Choose ten daily measures",
  "计算关键转化率": "Calculate conversion rates",
  "复盘1次真实订单": "Review a real order",
  "每周只改1-2项": "Change one or two things a week",
  "建立可审计Prompt": "Document an auditable prompt",
  "批量生成草稿但抽检": "Sample drafts for quality",
  "自动汇总订单CSV": "Summarize order CSVs",
  "设置人工批准关口": "Require human approval",
  "演练A：POD宠物礼物": "Rehearse a pet gift order",
  "演练B：Amazon家居SKU": "Rehearse an Amazon home listing",
  "演练C：B2B采购线索": "Rehearse a B2B enquiry",
  "复盘演练结果": "Review your dry run",
  "执行前7天的入场测试": "Days 1–7 · Entry checks",
  "第8-14天取得样品和报价": "Days 8–14 · Quotes and samples",
  "第15-21天跑通购买链路": "Days 15–21 · Purchasing",
  "第22-30天判断保留或退出": "Days 22–30 · Decide",
  "开始学习 ↗": "Read lesson ↗",
  "打开保姆级步骤": "Read the lesson",
  "公司官网": "Company",
  "微信": "WeChat",
  "个人微信：": "WeChat",
  "作者：AI 酋长 Andy": "By Andy",
  "咨询服务": "Consulting",
  "访问个人官网 ↗": "Personal site ↗",
  "访问星觉科技官网 ↗": "Company site ↗",
  "已复制 ✓": "Copied ✓",
  "标记完成": "Mark complete",
  "不可达到": "Not reachable",
  "已保存到当前浏览器。": "Saved in this browser.",
  "按当前假设每单广告后贡献": "Contribution after advertising",
  "当前假设下每单亏损": "Loss per order",
  "当前假设下每单刚好不亏": "Break-even",
  "这一组假设的单笔贡献为正；下一步核对收款、交付、退货和真实订单成本。": "Positive contribution. Check payment, delivery and returns against actual costs.",
  "当前成本结构不能达到你设定的每单目标利润。": "These costs exceed the target margin.",
  "广告获客费吃掉了贡献：先设损失上限，检查真实报价和渠道转化，不要扩大投放。": "Acquisition exceeds available margin. Check the quotes and actual conversion rate before scaling.",
  "广告前单笔贡献已经不为正：先调整售价、供货、物流或费用结构，广告不能修复负贡献。": "There is no contribution before ads. Review product and delivery costs first.",
  "验收：一张目标用户卡": "One buyer profile",
  "验收：止损线": "Loss limit",
  "验收：资格矩阵": "Eligibility checklist",
  "验收：品类合规表": "Category compliance table",
  "验收：需求原文15条": "15 original requests",
  "验收：需求原文30条": "30 original requests",
  "验收：首周Go/No-Go": "Week one decision",
  "验收：候选列表": "Shortlist",
  "验收：竞品表10行": "Ten competitor records",
  "验收：评论与分类": "Reviews by category",
  "验收：评分表": "Scorecard",
  "验收：真实RFQ记录": "Actual quote requests",
  "验收：6份询价记录": "Six enquiries",
  "验收：利润表V1": "First margin estimate",
  "验收：样品计划/订单": "Sample plan or order",
  "验收：物流报价": "Delivery quote",
  "验收：素材4张": "Four images",
  "验收：详情页V1": "Draft product page",
  "验收：审核记录": "Review log",
  "验收：店铺检查清单": "Shop checklist",
  "验收：端到端验收": "End-to-end test",
  "验收：脚本3条": "Three scripts",
  "验收：发布/外联记录": "Publication or outreach log",
  "验收：归因表": "Attribution sheet",
  "验收：测试日志": "Test log",
  "验收：漏斗表": "Conversion funnel",
  "验收：客服SOP": "Support procedure",
  "验收：最坏情景损益": "Worst-case profit and loss",
  "验收：Go/Pivot/Stop决定": "Continue, change or stop",
  "验收：证据包和下月计划": "Evidence and next month’s plan",
  "定位": "Positioning",
  "需求": "Demand",
  "供应链": "Supply",
  "经济": "Economics",
  "转化": "Conversion",
  "渠道": "Channels",
  "获客": "Acquisition",
  "增长": "Growth",
  "实践": "Practice",
  "对应记录模板 ↗": "Worksheet ↗",
  "具体实操教程 ↗": "Detailed steps ↗",
  "AI实证": "AI cases",
  "AI01 / AI实证": "AI01 / AI cases",
  "AI02 / AI实证": "AI02 / AI cases",
  "AI03 / AI实证": "AI03 / AI cases",
  "AI04 / AI实证": "AI04 / AI cases",
  "AI05 / AI实证": "AI05 / AI cases",
  "AI06 / AI实证": "AI06 / AI cases",
  "AI07 / AI实证": "AI07 / AI cases",
  "AI08 / AI实证": "AI08 / AI cases",
  "AI09 / AI实证": "AI09 / AI cases",
  "AI10 / AI实证": "AI10 / AI cases",
  "AI11 / AI实证": "AI11 / AI cases",
  "AI12 / AI实证": "AI12 / AI cases",
  "B01 / 商业模式": "B01 / Business models",
  "B02 / 商业模式": "B02 / Business models",
  "B03 / 商业模式": "B03 / Business models",
  "B04 / 商业模式": "B04 / Business models",
  "B05 / 商业模式": "B05 / Business models",
  "B06 / 商业模式": "B06 / Business models",
  "B07 / 商业模式": "B07 / Business models",
  "B08 / 商业模式": "B08 / Business models",
  "B09 / 商业模式": "B09 / Business models",
  "B10 / 商业模式": "B10 / Business models",
  "B11 / 商业模式": "B11 / Business models",
  "F01 / 失败复盘": "F01 / Lessons from failure",
  "F02 / 失败复盘": "F02 / Lessons from failure",
  "优先验证 AI + B2B 采购询盘": "Start with B2B sourcing enquiries",
  "向2家真实工厂索取同规格报价": "Ask two factories to quote the same specification.",
  "研究5位潜在海外采购商的真实需求": "Study requests from five potential buyers abroad.",
  "制作英文能力页和个性化联系记录": "Write an English capabilities page. Log each conversation.",
  "若想做零售，再比较Amazon小批量与B2B现金占用": "Compare cash requirements for a small Amazon batch and a B2B order.",
  "先做原创样品；收款通过后再测试 POD": "Make a sample before testing print on demand",
  "核对图案、字体与授权": "Check the rights to artwork and fonts.",
  "取得1个真实印刷样品并拍摄": "Order one printed sample and photograph it.",
  "询2份目标国家物流/退货报价": "Get two quotes for shipping and returns in your target market.",
  "先用现有内容受众验证购买意图": "Check buying intent with your audience",
  "收集3个已经出现的真实购买问题": "Collect three questions from potential buyers.",
  "用原创实拍内容测试需求而不是空做店铺": "Use original product footage to test interest before opening a shop.",
  "寻找有真实交付能力的合作供应商": "Choose a supplier who can fulfill orders.",
  "先做零预算的需求研究": "Research demand without spending money",
  "找30条真实需求和可买替代品": "Find 30 genuine requests and alternatives already for sale.",
  "从20个商品缩到3个可询价候选": "Shortlist three of 20 products for quotes.",
  "试算单位成本与支付资格": "Estimate unit costs and check payment eligibility.",
  "B2B行动手册 ↗": "B2B guide ↗",
  "POD行动手册 ↗": "Print-on-demand guide ↗",
  "内容验证手册 ↗": "Audience testing guide ↗",
  "欧盟消费品安全、产品信息和适用EU负责人要求必须逐SKU核实": "Check EU safety, disclosure and any responsible person requirements for each product.",
  "目标国家未定：本项目的美国/EU政策不能直接代替目的国规则": "Choose a country and check its rules. US and EU examples may not apply.",
  "确认商品与目的国合规及收款状态已持续有效": "Recheck the product, destination rules and payment setup.",
  "准入核验清单 ↗": "Eligibility checklist ↗",
  "请填写有效且非负的数值，费率不得超过100%。": "Use nonnegative values. Rates cannot exceed 100%.",
  "请先修正输入参数。": "Check the input fields first.",
  "输入无效": "Invalid input",
  "输入无效，无法复制。": "Correct the inputs before copying.",
  "测算已复制": "Estimate copied",
  "测算已复制（兼容模式）": "Estimate copied",
  "复制失败，请手动记下结果": "Select and copy the figures manually.",
  "请填写合法且非负的金额、整数件数与0–100%的缓冲比例。": "Enter a whole unit count, nonnegative amounts and a buffer of 0–100%.",
  "备份读取失败。": "Could not read the backup.",
  "导入失败：文件格式不支持或数据无效。": "Import failed. Check the backup format and values.",
  "此浏览器限制本地保存，请使用“导出进度”备份。": "Browser storage unavailable. Export a backup to keep your progress.",
  "进度读取失败，可尝试导入上次备份。": "Could not read progress. Try your last backup.",
  "已复制微信号 AIPMAndy。添加时可备注“跨境电商”。": "WeChat ID AIPMAndy copied.",
  "无法自动复制。请手动复制上方微信号：AIPMAndy": "Select and copy AIPMAndy manually."
}));
  const previous = new WeakMap();
  const en = () => document.documentElement.lang === 'en';
  function renderText(node) {
    const value=node.nodeValue.trim();
    if (!value) return;
    if(!en()) {
      if(previous.has(node)) {
        node.nodeValue=previous.get(node);
        previous.delete(node);
      }
      return;
    }
    if (previous.has(node) || !/[\u3400-\u9fff]/.test(value)) return;
    const parent=node.parentElement;
    if(!parent || parent.closest('#worksheet,.deck,.deck-mast,#author-links,#deck-toast,#deck-copy,script,style,textarea,pre,code,dialog')) return;
    let translation=strings.get(value);
    if(!translation) {
      const clean=value
        .replace(/^导入成功：(\d+)张卡 \/ (\d+)天。$/, (s,c,d)=>'Imported '+c+(c==='1'?' card':' cards')+' and '+d+(d==='1'?' day.':' days.'))
        .replace(/^(\d+)\s*章$/,'$1 lessons').replace(/^第\s*(\d+)\s*章$/,'Lesson $1')
        .replace(/^已完成 (\d+ \/ 30) 天$/,'$1 complete').replace(/^(\d+ \/ \d+) (?:已完成|项已完成|项)$/,'$1 complete')
        .replace(/^(\d+\/\d+) (章|例|个)$/,'$1').replace(/^找到 (.+) 张操作卡$/,'$1 cards')
        .replace(/^(\d+) 单$/,'$1 orders').replace(/^([\d.-]+) 元$/,'CNY $1')
        .replace(/^CHAPTER (\d+).*$/,'Lesson $1').replace(/^CH (\d+) · .+$/,'Lesson $1')
        .replace(/^(\d\d-\d\d) \/ .+$/,'Task $1')
        .replace(/^DAY (\d+) \/ .+$/,'Day $1').replace(/^第 (\d+) 天/,'Day $1')
        .replace(/^(\d+)件样本开卖前预备现金.+$/,'Cash reserve for $1 units. Verify the quotes and payout schedule separately.')
        .replace(/(.+)｜第一步$/,(_,name)=>(strings.get(name)||name)+' · First step')
        .replace(/^(\d+) 个动作 · (\d+) 分钟$/,'$1 actions · $2 min');
      if(clean!==value) translation=clean;
    }
    if (!translation) return;
    if (parent.localName==='option'&&!parent.hasAttribute('value')) parent.value=parent.textContent;
    previous.set(node,node.nodeValue);
    node.nodeValue=node.nodeValue.replace(value,()=>translation);
  }
  function cardLabels(tree) {
    for(const box of tree.querySelectorAll('[data-card-check]')){
      const title=box.closest('article')?.querySelector('h3')?.textContent;
      if(!title) continue;
      box.setAttribute('aria-label',en()?'Complete '+(strings.get(title)||title):'完成'+title);
    }
  }
  function render(tree) {
    if(tree.nodeType===Node.TEXT_NODE){renderText(tree);return;}
    if(tree.nodeType!==Node.ELEMENT_NODE) return;
    const walker=document.createTreeWalker(tree,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) renderText(walker.currentNode);
    cardLabels(tree);
  }
  function install() {
    document.querySelectorAll('[data-search]').forEach(a=>{
      const title=a.querySelector('h3')?.textContent;
      if(strings.has(title)) a.dataset.search+=' '+strings.get(title).toLowerCase();
    });
    // Preserve full option descriptions below each compact native picker.
    const descriptions=[];
    const choices={
      advisorEntity:['Business registration',['暂无或不确定','None or unsure'],['中国大陆企业','Mainland China'],['境外企业','Overseas business']],
      advisorEdge:['Strongest asset',['暂时没有','None yet'],['供应链或 B2B','Supply or B2B'],['设计或打样','Design or prototypes'],['现有渠道或受众','Existing audience']],
      advisorPayment:['Payment setup',['尚未验证','Not verified'],['已完成核验','Verified']],
      advisorMarket:['Primary market'],advisorBudget:['Test budget'],stageFilter:['Filter by stage']
    };
    for(const [id,[label,...labels]] of Object.entries(choices)){
      const el=document.getElementById(id);
      const original=el.getAttribute('aria-label');
      descriptions.push(()=>el.setAttribute('aria-label',en()?label:original));
      if(!labels.length) continue;
      const long=Array.from(el.options,o=>o.text);
      const help=document.createElement('small');
      help.id=id+'-detail';
      help.className='advisor-detail';
      el.after(help);
      el.setAttribute('aria-describedby',help.id);
      function explain() {
        const i=el.selectedIndex;
        help.textContent=en()?strings.get(long[i])||long[i]:long[i];
      }
      el.addEventListener('change',explain);
      descriptions.push(()=>{
        Array.from(el.options).forEach((o,i)=>{o.text=labels[i][Number(en())]});
        explain();
      });
    }
    const placeholders={"cardSearch": "Search actions"};
    function refresh(){
      render(document.querySelector('main'));
      descriptions.forEach(update=>update());
      document.querySelectorAll('footer,aside.author-strip').forEach(render);
      for(const [key,label] of Object.entries(placeholders)) {
        const input=document.getElementById(key);
        if(!input)continue;
        if(!input.dataset.original)input.dataset.original=input.placeholder;
        input.placeholder=en()?label:input.dataset.original;
      }
    }
    refresh();
    document.querySelector('[data-language]').addEventListener('click',refresh);
    const watch = new MutationObserver(records=>{
      if(!en())return;
      records.forEach(record=>record.addedNodes.forEach(render));
    });
    watch.observe(document.querySelector('main'),{subtree:true,childList:true});
  }
  if(document.readyState==='complete') install();
  else window.addEventListener('DOMContentLoaded',install,{once:true});
})();

// Keep large catalogues scannable. Searching or filtering always reveals all matches.
(() => {
  const groups = ["cardList", "caseList"];
  const setup = () => {
    for (const selector of groups) {
      const target = document.querySelector('#'+selector);
      if (!target) continue;
      const list = selector.includes(' ') ? target.parentElement : target;
      const section = list.closest('section');
      const expand = document.createElement('button');
      const limit = 6;
      expand.type = 'button';
      expand.className='browse-catalog';
      list.after(expand);
      if (!list.id) list.id=section.id+'-library';
      expand.setAttribute('aria-controls',list.id);
      let open = false;
      function update() {
        const active = section.querySelector('input[type="search"],input[type="text"]')?.value.trim()
          || Array.from(section.querySelectorAll('select')).some(e => e.selectedIndex>0)
          || section.querySelector('.filters button.active:not(:first-child), .case-pill.active:not(:first-child), .stage-pill.active:not(:first-child), .toolbar input:checked, #cardUnfinished:checked');
        const n = list.children.length;
        const full = !!active || n<=limit || open;
        list.classList.toggle('catalog-condensed',!full);
        expand.hidden=!!active || n<=limit;
        expand.setAttribute('aria-expanded',String(full));
        const en=document.documentElement.lang==='en';
        expand.textContent = full ? (en?'Show fewer ↑':'收起列表 ↑') : (en?'Show all '+n+' ↓':'展开全部 '+n+' 项 ↓');
      }
      expand.addEventListener('click',() => {
        open = !open;
        update();
        if(open) {
          const child = list.children[limit];
          if(child){child.tabIndex=-1; child.focus({preventScroll:true}); child.scrollIntoView({block:'start'});}
        } else {list.scrollIntoView({block:'start'});}
      });
      new MutationObserver(update).observe(list,{childList:true});
      section.addEventListener('input',update);
      section.addEventListener('change',update);
      section.addEventListener('click',e => {if(e.target!==expand)queueMicrotask(update);});
      document.querySelector('[data-language]').addEventListener('click',update);
      update();
    }
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',setup);
  else {window.addEventListener('DOMContentLoaded',setup,{once:true});}
})();
