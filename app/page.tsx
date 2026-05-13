export default function Home() {
  return (
    <main style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif', padding: 32, maxWidth: 920, margin: '0 auto', lineHeight: 1.7 }}>
      <h1>爆款主图 AI 工作台</h1>
      <p>这是给 ChatGPT Apps / Connector 使用的 MCP 服务项目。</p>
      <ol>
        <li>部署到 Vercel 后，复制部署域名。</li>
        <li>在 ChatGPT Developer Mode 里创建 Connector。</li>
        <li>Connector URL 填：<code>https://你的域名.vercel.app/mcp</code></li>
        <li>在聊天中说：<b>打开爆款主图 AI 工作台</b>。</li>
      </ol>
      <p>本页面只是说明页，真正的 ChatGPT App 入口是 <code>/mcp</code>。</p>
    </main>
  );
}
