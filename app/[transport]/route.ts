import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";
import { analyzeTask, mockCandidates } from "../../lib/workflows";

const WIDGET_URI = "ui://baokuan-main-image/workbench-v1.html";

const imageFileSchema = z
  .object({
    download_url: z.string(),
    file_id: z.string(),
    mime_type: z.string().optional(),
    file_name: z.string().optional()
  })
  .optional();

const taskInputSchema = {
  mode: z.enum(["imitate", "innovate", "mix", "edit", "model", "element"]).default("imitate"),
  platform: z.enum(["京东", "淘宝", "天猫", "抖音"]).default("京东"),
  productType: z.string().default("液体类"),
  outputRatio: z.string().default("保持原图尺寸"),
  count: z.number().int().min(1).max(30).default(8),
  riskLevel: z.enum(["L1", "L2", "L3", "L4", "L5"]).default("L3"),
  preserve: z.array(z.string()).default(["主构图", "产品主体", "产品位置", "点击逻辑"]),
  change: z.array(z.string()).default(["模特样貌", "文案颜色", "字体", "光影", "背景质感"]),
  modelRequirement: z.string().default("姿势有吸引力，身材好，真实商业摄影感，性感妩媚但不低俗。"),
  copyRequirement: z.string().default("强点击、手机端一眼看懂、成人感但平台可控。"),
  requirement: z.string().default("保留竞品主构图和产品位置，模特更漂亮、更妩媚、更真实，文案颜色改暖金色，字体更粗，产品更清晰。"),
  competitorImage: imageFileSchema,
  productImage: imageFileSchema,
  modelReference: imageFileSchema
};

const handler = createMcpHandler(
  (server) => {
    registerAppResource(
      server,
      "baokuan-main-image-workbench",
      WIDGET_URI,
      {},
      async () => ({
        contents: [
          {
            uri: WIDGET_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: WORKBENCH_HTML,
            _meta: {
              ui: {
                prefersBorder: true,
                domain: "https://baokuan-main-image-ai.example.com",
                csp: {
                  connectDomains: [],
                  resourceDomains: ["https://*.oaistatic.com", "https://*.openai.com"]
                }
              },
              "openai/widgetDescription": "爆款主图 AI 工作台：用于填写主图作图需求、上传素材、拆解竞品、生成作图简报和候选方案。"
            }
          }
        ]
      })
    );

    registerAppTool(
      server,
      "open_main_image_workbench",
      {
        title: "打开爆款主图 AI 工作台",
        description: "打开一个干净的主图作图工作台，用于竞品模仿、元素创新、单图精修、模特生成和历史经验复用。",
        inputSchema: {
          focus: z.enum(["main", "imitate", "innovate", "edit", "model", "element", "history"]).default("main")
        },
        outputSchema: {
          title: z.string(),
          focus: z.string(),
          welcome: z.string(),
          defaultTask: z.any(),
          candidates: z.array(z.any())
        },
        annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
        _meta: {
          ui: { resourceUri: WIDGET_URI },
          "openai/toolInvocation/invoking": "正在打开主图作图工作台…",
          "openai/toolInvocation/invoked": "主图作图工作台已打开"
        }
      },
      async ({ focus }) => {
        const result = analyzeTask({});
        const structuredContent = {
          title: "爆款主图 AI 工作台",
          focus,
          welcome: "先选模式，再上传竞品图/产品图，最后填写需求。点击生成后，我会输出竞品分析、超越建议和候选方案。",
          defaultTask: result.task,
          analysis: result.analysis,
          promptBrief: result.promptBrief,
          candidates: mockCandidates(8)
        };
        return {
          structuredContent,
          content: [{ type: "text", text: "已打开爆款主图 AI 工作台。你可以在界面里填写主图作图任务。" }],
          _meta: structuredContent
        };
      }
    );

    registerAppTool(
      server,
      "analyze_main_image_task",
      {
        title: "分析并生成主图任务简报",
        description: "根据作图模式、平台、产品类型、保留/改变项和上传素材，输出竞品拆解、风险判断、超越方案和候选方案。",
        inputSchema: taskInputSchema,
        outputSchema: {
          task: z.any(),
          analysis: z.any(),
          promptBrief: z.string(),
          candidates: z.array(z.any())
        },
        annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: false },
        _meta: {
          ui: { resourceUri: WIDGET_URI, visibility: ["model", "app"] },
          "openai/fileParams": ["competitorImage", "productImage", "modelReference"],
          "openai/toolInvocation/invoking": "正在分析竞品和作图需求…",
          "openai/toolInvocation/invoked": "已生成主图作图简报"
        }
      },
      async (input) => {
        const result = analyzeTask(input);
        const candidates = mockCandidates(input.count ?? 8);
        const structuredContent = { ...result, candidates };
        return {
          structuredContent,
          content: [
            {
              type: "text",
              text: `已完成主图作图分析。\n\n${result.promptBrief}`
            }
          ],
          _meta: { ...structuredContent, receivedFiles: summarizeFiles(input) }
        };
      }
    );

    registerAppTool(
      server,
      "refine_single_image_task",
      {
        title: "单图精修任务",
        description: "对选中的一张主图进行对话式精修：改模特、衣服、背景、文案颜色、字体、产品大小、光影和风险尺度。",
        inputSchema: {
          selectedCandidateId: z.string().default("方案1"),
          editInstruction: z.string().default("保留构图，模特更妩媚一点，字体更粗，文案改成暖金色，产品再放大一点但不要变形。"),
          riskLevel: z.enum(["L1", "L2", "L3", "L4", "L5"]).default("L3")
        },
        outputSchema: {
          selectedCandidateId: z.string(),
          editInstruction: z.string(),
          refinedBrief: z.string(),
          checklist: z.array(z.string())
        },
        annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: false },
        _meta: {
          ui: { resourceUri: WIDGET_URI, visibility: ["model", "app"] },
          "openai/toolInvocation/invoking": "正在生成单图精修方案…",
          "openai/toolInvocation/invoked": "单图精修方案已生成"
        }
      },
      async ({ selectedCandidateId, editInstruction, riskLevel }) => {
        const structuredContent = {
          selectedCandidateId,
          editInstruction,
          refinedBrief: [
            `选中版本：${selectedCandidateId}`,
            `精修指令：${editInstruction}`,
            `风险尺度：${riskLevel}`,
            "执行原则：保持产品不变形，保留有效点击逻辑，提高真实商业摄影感，性感但不低俗。"
          ].join("\n"),
          checklist: ["产品主体清晰", "模特更真实妩媚", "文案手机端可读", "色彩更抓眼", "风险表达可控"]
        };
        return {
          structuredContent,
          content: [{ type: "text", text: structuredContent.refinedBrief }],
          _meta: structuredContent
        };
      }
    );
  },
  {},
  {
    basePath: "",
    maxDuration: 60,
    verboseLogs: true
  }
);

function summarizeFiles(input: any) {
  return {
    competitorImage: input.competitorImage?.file_name ?? null,
    productImage: input.productImage?.file_name ?? null,
    modelReference: input.modelReference?.file_name ?? null
  };
}

export { handler as GET, handler as POST };

const WORKBENCH_HTML = String.raw`
<div id="root"></div>
<style>
  :root{--bg:#f6f8fc;--card:#fff;--line:#e6ebf2;--line2:#d8e1ee;--text:#172033;--sub:#667085;--muted:#98a2b3;--blue:#2f6bff;--blue2:#edf3ff;--green:#12b76a;--orange:#f79009;--red:#f04438;--purple:#7a5af8;--shadow:0 14px 36px rgba(16,24,40,.08);--r:18px}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Arial,sans-serif}button,input,select,textarea{font:inherit}button{cursor:pointer}.app{min-height:720px;display:grid;grid-template-columns:168px minmax(430px,590px) minmax(480px,1fr);gap:14px;padding:14px}.side,.panel{background:#fff;border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow)}.side{padding:12px;display:grid;gap:8px;align-content:start}.brand{display:flex;gap:9px;align-items:center;font-weight:900;margin:4px 4px 12px}.logo{width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,#2f6bff,#7a5af8);display:grid;place-items:center;color:#fff}.nav{border:0;background:transparent;color:#344054;border-radius:12px;padding:10px 11px;text-align:left;font-weight:700}.nav.active,.nav:hover{background:var(--blue2);color:var(--blue)}.panel{overflow:hidden}.section{padding:16px;border-bottom:1px solid var(--line)}.section:last-child{border-bottom:0}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.head h3{font-size:16px;margin:0}.hint{font-size:12px;color:var(--muted)}.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.seg button,.chip,.check,.btn{border:1px solid var(--line2);background:#fff;border-radius:11px;padding:9px 10px;color:#475467;font-weight:700}.seg button.active,.chip.active,.check.active{border-color:#a9c3ff;background:var(--blue2);color:var(--blue)}.btn.primary{border-color:var(--blue);background:var(--blue);color:#fff}.btn.full{width:100%;justify-content:center}.btn.small{padding:7px 9px;font-size:12px}.chips{display:flex;flex-wrap:wrap;gap:8px}label{display:block;font-size:12px;font-weight:800;color:#344054;margin:12px 0 7px}select,textarea,input{width:100%;border:1px solid var(--line2);border-radius:12px;background:#fff;padding:9px 11px;outline:none;color:var(--text)}textarea{min-height:98px;resize:vertical;line-height:1.55}.field-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.upload-row{display:flex;gap:8px;flex-wrap:wrap}.upload{height:72px;min-width:100px;border:1px dashed #b9c7dc;border-radius:12px;background:#f8fafc;color:var(--muted);display:grid;place-items:center;text-align:center;font-size:12px}.upload.uploaded{border-style:solid;background:var(--blue2);color:var(--blue)}.right{display:grid;gap:14px}.analysis{padding:16px}.analysis ul{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:13px;line-height:1.55}.analysis li{display:grid;grid-template-columns:9px 78px 1fr;gap:7px;align-items:start}.dot{width:7px;height:7px;border-radius:50%;margin-top:7px}.b{background:var(--blue)}.g{background:var(--green)}.o{background:var(--orange)}.r{background:var(--red)}.result{padding:16px}.result-grid{display:grid;grid-template-columns:310px 1fr;gap:14px}.preview{height:390px;border-radius:16px;overflow:hidden;background:radial-gradient(circle at 70% 30%,rgba(255,213,128,.35),transparent 26%),linear-gradient(135deg,#1d1420,#3b1f34 46%,#0d0d14);color:#fff;position:relative;padding:22px}.preview h2{font-size:38px;line-height:1.05;margin:0 0 12px}.preview h2 span{color:#ffd36d}.preview .sub{display:inline-block;background:rgba(255,255,255,.16);border-radius:999px;padding:7px 11px}.model{position:absolute;right:76px;top:70px;width:150px;height:240px;border-radius:80px;background:linear-gradient(160deg,#ffe0c6,#8b4d48 48%,#1d1020);opacity:.86}.bottle{position:absolute;right:28px;bottom:58px;width:86px;height:168px;border-radius:28px;background:linear-gradient(120deg,#2b1852,#6f3cc8,#1c102f);box-shadow:0 18px 42px rgba(0,0,0,.45)}.bottom{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(90deg,#7f35da,#52269e);padding:12px 22px;font-size:18px;font-weight:900}.score-row{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}.score{border:1px solid var(--line);border-radius:12px;padding:9px;text-align:center;background:#fff}.score small{display:block;color:var(--sub);font-size:12px}.score strong{font-size:22px;color:var(--green)}.thumbs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.option{border:2px solid transparent;border-radius:12px;overflow:hidden;background:#f3f5f8}.option.active{border-color:var(--blue)}.fake{height:86px;background:linear-gradient(135deg,#2b1d37,#8b4fd0)}.option:nth-child(2n) .fake{background:linear-gradient(135deg,#2a1632,#d08a53)}.option:nth-child(3n) .fake{background:linear-gradient(135deg,#101827,#3268d7)}.option span{display:block;text-align:center;font-size:11px;padding:5px;background:#fff}.brief{white-space:pre-wrap;background:#f8fafc;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:12px;color:#344054;max-height:180px;overflow:auto}.refine{padding:16px}.chat{background:linear-gradient(135deg,#f7faff,#eef4ff);border:1px solid #dce8ff;border-radius:14px;padding:12px;font-size:13px;color:#344054;line-height:1.55}.input-row{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}@media(max-width:1100px){.app{grid-template-columns:1fr}.result-grid{grid-template-columns:1fr}.side{grid-template-columns:repeat(4,1fr)}.brand{grid-column:1/-1}}
</style>
<script>
(function(){
  const state={ selected:'方案1', files:{}, last:null };
  const defaults={ mode:'imitate', platform:'京东', productType:'液体类', outputRatio:'保持原图尺寸', count:8, riskLevel:'L3', preserve:['主构图','产品主体','产品位置','点击逻辑'], change:['模特样貌','文案颜色','字体','光影','背景质感'], modelRequirement:'姿势有吸引力，身材好，真实商业摄影感，性感妩媚但不低俗。', copyRequirement:'强点击、手机端一眼看懂、成人感但平台可控。', requirement:'保留竞品主构图和产品位置，模特更漂亮、更妩媚、更真实，文案颜色改暖金色，字体更粗，产品更清晰。'};
  function root(){return document.getElementById('root')}
  function render(data){
    const task=(data&&data.defaultTask)||defaults;
    const candidates=(data&&data.candidates)||Array.from({length:8},(_,i)=>({id:'方案'+(i+1),clickScore:88+i,conversionScore:82+i,risk:i%2?'中':'偏低'}));
    root().innerHTML=`<div class="app">
      <div class="side"><div class="brand"><div class="logo">✦</div><span>爆款主图</span></div>${['商品主图','竞品模仿','竞品创新','单图精修','模特生成','元素生成','历史经验'].map((x,i)=>`<button class="nav ${i===0?'active':''}">${x}</button>`).join('')}</div>
      <div class="panel">
        <div class="section"><div class="head"><h3>作图模式</h3><span class="hint">先模仿，再超越</span></div><div class="seg"><button data-mode="imitate" class="active">一比一模仿</button><button data-mode="innovate">元素创新</button><button data-mode="mix">混合模式</button></div></div>
        <div class="section"><div class="head"><h3>上传素材</h3><span class="hint">可选，上传后随工具调用传入</span></div><label>竞品主图</label><div class="upload-row"><button class="upload" data-file="competitorImage">+ 选择竞品图</button><button class="upload" data-file="productImage">+ 选择产品图</button><button class="upload" data-file="modelReference">+ 模特/服装参考</button></div></div>
        <div class="section"><div class="head"><h3>基础设置</h3></div><div class="field-grid"><div><label>平台</label><select id="platform">${['京东','淘宝','天猫','抖音'].map(x=>`<option ${x===task.platform?'selected':''}>${x}</option>`).join('')}</select></div><div><label>产品类型</label><select id="productType">${['液体类','喷剂类','膏霜类','丸粒类','器具类','情趣内衣类','其他'].map(x=>`<option ${x===task.productType?'selected':''}>${x}</option>`).join('')}</select></div><div><label>输出比例</label><select id="outputRatio">${['保持原图尺寸','1:1主图','4:5模特图','3:4详情图','自定义'].map(x=>`<option ${x===task.outputRatio?'selected':''}>${x}</option>`).join('')}</select></div><div><label>生成数量</label><select id="count">${[4,8,10,12,20,30].map(x=>`<option ${x===task.count?'selected':''}>${x}</option>`).join('')}</select></div></div><label>风险尺度</label><div class="chips">${['L1','L2','L3','L4','L5'].map(x=>`<button class="chip ${x===task.riskLevel?'active':''}" data-risk="${x}">${x}</button>`).join('')}</div></div>
        <div class="section"><div class="head"><h3>保留与变化</h3></div><label>保留</label><div class="chips" id="preserve">${['主构图','产品主体','产品位置','文案位置','背景氛围','点击逻辑'].map(x=>`<button class="check active" data-value="${x}">${x}</button>`).join('')}</div><label>改变</label><div class="chips" id="change">${['模特样貌','衣服更性感','文案颜色','字体','背景质感','光影高级','产品更清晰'].map(x=>`<button class="check active" data-value="${x}">${x}</button>`).join('')}</div></div>
        <div class="section"><div class="head"><h3>需求描述</h3><span class="hint">先讲需求，再生成</span></div><textarea id="requirement">${task.requirement}</textarea><label>模特要求</label><textarea id="modelRequirement">${task.modelRequirement}</textarea><label>文案要求</label><textarea id="copyRequirement">${task.copyRequirement}</textarea><button class="btn primary full" id="generate">开始分析并生成简报</button></div>
      </div>
      <div class="right"><div class="panel analysis"><div class="head"><h3>AI 设计分析</h3><span class="hint">工具结果会自动更新</span></div><ul id="analysisList">${analysisHtml(data&&data.analysis)}</ul></div><div class="panel result"><div class="head"><h3>生成结果</h3><button class="btn small" id="refresh">重新模拟</button></div><div class="result-grid"><div class="preview"><div class="model"></div><h2>深层快感<br><span>持续高感</span></h2><div class="sub">唤醒敏感 · 平台可控</div><div class="bottle"></div><div class="bottom">正品保障 · 保密发货</div></div><div><div class="score-row"><div class="score"><small>点击潜力</small><strong>${candidates[0]?.clickScore||92}</strong></div><div class="score"><small>转化潜力</small><strong>${candidates[0]?.conversionScore||88}</strong></div><div class="score"><small>风险等级</small><strong style="color:#f79009">${candidates[0]?.risk||'中'}</strong></div><div class="score"><small>产品清晰度</small><strong>高</strong></div></div><div class="thumbs">${candidates.slice(0,9).map((c,i)=>`<div class="option ${i===0?'active':''}" data-id="${c.id}"><div class="fake"></div><span>${c.id}</span></div>`).join('')}</div></div></div><label>生成给 ChatGPT 的作图简报</label><div class="brief" id="brief">${(data&&data.promptBrief)||'点击左侧“开始分析并生成简报”后，这里会出现完整作图简报。'}</div></div><div class="panel refine"><div class="head"><h3>单图精修</h3><span class="hint">像聊天一样改图</span></div><div class="chat">选中方案后，输入：保留构图，模特更妩媚一点；字体更粗，文案改成暖金色；产品再放大一点，不要变形。</div><div class="input-row"><input id="edit" placeholder="请输入精修要求"><button class="btn primary" id="refine">继续精修</button></div></div></div>
    </div>`;
    bind();
  }
  function analysisHtml(a){
    if(!a){return `<li><span class="dot b"></span><b>吸引点：</b><span>等待任务分析。</span></li><li><span class="dot g"></span><b>可模仿：</b><span>构图、产品位置、标题层级、成人氛围。</span></li><li><span class="dot r"></span><b>风险点：</b><span>避免低俗露骨和复制竞品。</span></li><li><span class="dot o"></span><b>超越：</b><span>更真实模特、更高级光影、更清晰产品。</span></li>`}
    return `<li><span class="dot b"></span><b>吸引点：</b><span>${a.attractionPoints?.[0]||''}</span></li><li><span class="dot g"></span><b>可模仿：</b><span>${(a.imitatePoints||[]).join('、')}</span></li><li><span class="dot r"></span><b>风险点：</b><span>${(a.riskPoints||[]).join(' ')}</span></li><li><span class="dot o"></span><b>超越：</b><span>${(a.surpassAdvice||[]).join(' ')}</span></li>`
  }
  function collect(){
    const mode=document.querySelector('.seg button.active')?.dataset.mode||'imitate';
    const riskLevel=document.querySelector('.chip.active')?.dataset.risk||'L3';
    const values=id=>Array.from(document.querySelectorAll('#'+id+' .check.active')).map(x=>x.dataset.value);
    return { mode, platform:document.getElementById('platform').value, productType:document.getElementById('productType').value, outputRatio:document.getElementById('outputRatio').value, count:Number(document.getElementById('count').value), riskLevel, preserve:values('preserve'), change:values('change'), requirement:document.getElementById('requirement').value, modelRequirement:document.getElementById('modelRequirement').value, copyRequirement:document.getElementById('copyRequirement').value, ...state.files };
  }
  async function callTool(name,args){
    try{
      if(window.openai && typeof window.openai.callTool==='function') return await window.openai.callTool(name,args);
    }catch(e){ console.warn(e) }
    return null;
  }
  function bind(){
    document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.seg button').forEach(x=>x.classList.remove('active'));b.classList.add('active')});
    document.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{document.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));b.classList.add('active')});
    document.querySelectorAll('.check').forEach(b=>b.onclick=()=>b.classList.toggle('active'));
    document.querySelectorAll('.option').forEach(o=>o.onclick=()=>{document.querySelectorAll('.option').forEach(x=>x.classList.remove('active'));o.classList.add('active');state.selected=o.dataset.id});
    document.querySelectorAll('.upload').forEach(b=>b.onclick=async()=>{
      const key=b.dataset.file;
      try{
        if(window.openai && typeof window.openai.selectFiles==='function'){
          const files=await window.openai.selectFiles({accept:'image/*',multiple:false});
          if(files&&files[0]){ state.files[key]=files[0]; b.classList.add('uploaded'); b.textContent='已选择：'+(files[0].file_name||key); }
        }else{ b.classList.add('uploaded'); b.textContent='当前环境不支持直接选文件'; }
      }catch(e){ b.textContent='选择失败，请在聊天里上传图片'; }
    });
    document.getElementById('generate').onclick=async()=>{
      const payload=collect();
      document.getElementById('brief').textContent='正在调用 analyze_main_image_task...';
      const result=await callTool('analyze_main_image_task',payload);
      if(result){ state.last=result.structuredContent||result; render(state.last); }
      else{ document.getElementById('brief').textContent=JSON.stringify(payload,null,2)+'\n\n提示：如果这里没有自动调用工具，请在聊天里说“用这些设置分析主图任务”。'; }
    };
    document.getElementById('refine').onclick=async()=>{
      const editInstruction=document.getElementById('edit').value||'保留构图，模特更妩媚一点，字体更粗，文案改成暖金色，产品再放大一点但不要变形。';
      const result=await callTool('refine_single_image_task',{selectedCandidateId:state.selected,editInstruction,riskLevel:document.querySelector('.chip.active')?.dataset.risk||'L3'});
      if(result){ document.getElementById('brief').textContent=(result.structuredContent&&result.structuredContent.refinedBrief)||JSON.stringify(result,null,2); }
      else{ document.getElementById('brief').textContent='精修指令：'+editInstruction; }
    };
  }
  window.addEventListener('message',(event)=>{
    if(event.source!==window.parent) return;
    const msg=event.data;
    if(!msg||msg.jsonrpc!=='2.0') return;
    if(msg.method==='ui/notifications/tool-result') render(msg.params?.structuredContent||msg.params);
  },{passive:true});
  render();
})();
</script>
`;
