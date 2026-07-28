const http = require('http');

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Enterprise AI Workflow Copilot</title>
  <style>
    :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, Segoe UI, sans-serif; background: #0a0a0a; color: #e5e7eb; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; background: #0a0a0a; }
    .shell { min-height: 100vh; display: grid; grid-template-columns: 280px 1fr; }
    aside { border-right: 1px solid rgba(255,255,255,.1); background: #09090b; padding: 24px 16px; }
    main { padding: 24px; }
    a { color: inherit; text-decoration: none; }
    .brand { display: flex; gap: 12px; align-items: center; margin-bottom: 28px; }
    .mark { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 8px; background: rgba(34,211,238,.1); border: 1px solid rgba(34,211,238,.22); color: #a5f3fc; }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: .18em; color: #67e8f9; margin: 0; }
    h1, h2, h3, p { margin-top: 0; }
    h1 { font-size: 28px; margin-bottom: 8px; }
    h2 { font-size: 16px; margin: 0; }
    nav { display: grid; gap: 6px; }
    nav a { border-radius: 8px; padding: 10px 12px; color: #cbd5e1; font-size: 14px; }
    nav a.active, nav a:hover { background: rgba(34,211,238,.1); color: #ecfeff; outline: 1px solid rgba(34,211,238,.18); }
    header { display: flex; justify-content: space-between; gap: 16px; align-items: end; margin-bottom: 22px; }
    .top-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .button { border: 1px solid rgba(255,255,255,.1); background: #18181b; border-radius: 8px; padding: 9px 12px; color: #e2e8f0; font-size: 14px; }
    .grid { display: grid; gap: 16px; }
    .metrics { grid-template-columns: repeat(4, minmax(0,1fr)); }
    .cols { grid-template-columns: 1.2fr .8fr; }
    .panel { border: 1px solid rgba(255,255,255,.1); background: rgba(24,24,27,.72); border-radius: 8px; overflow: hidden; }
    .panel-head { border-bottom: 1px solid rgba(255,255,255,.1); padding: 14px 16px; display: flex; justify-content: space-between; gap: 12px; }
    .panel-body { padding: 16px; }
    .metric { border: 1px solid rgba(255,255,255,.1); background: #18181b; border-radius: 8px; padding: 16px; }
    .metric strong { display: block; margin-top: 8px; color: white; font-size: 26px; }
    .muted { color: #94a3b8; font-size: 14px; }
    .service { border: 1px solid rgba(255,255,255,.1); background: rgba(9,9,11,.45); border-radius: 8px; padding: 14px; }
    .services { grid-template-columns: repeat(3, minmax(0,1fr)); }
    .workflow { grid-template-columns: repeat(6, minmax(0,1fr)); }
    .node { min-height: 140px; border: 1px solid rgba(255,255,255,.1); background: #111827; border-radius: 8px; padding: 14px; }
    .bar { width: 42px; height: 8px; border-radius: 999px; background: #34d399; margin-bottom: 12px; }
    .bar.waiting { background: #fbbf24; }
    .pill { display: inline-flex; align-items: center; gap: 7px; border: 1px solid rgba(255,255,255,.1); border-radius: 6px; padding: 4px 8px; font-size: 12px; color: #cbd5e1; }
    .dot { width: 8px; height: 8px; border-radius: 999px; background: #34d399; }
    .dot.warn { background: #fbbf24; }
    .event { display: grid; grid-template-columns: 90px 1fr 150px; gap: 14px; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
    .route { display: none; }
    .route.active { display: grid; }
    @media (max-width: 1100px) { .shell { grid-template-columns: 1fr; } aside { min-height: auto; } .metrics, .services, .workflow, .cols { grid-template-columns: 1fr; } header { align-items: start; flex-direction: column; } }
  </style>
</head>
<body>
  <div class="shell">
    <aside>
      <div class="brand"><div class="mark">AI</div><div><p class="eyebrow">Enterprise AI</p><h2>Operating Platform</h2></div></div>
      <nav>
        <a href="#dashboard" class="active">Dashboard</a>
        <a href="#golden-path">Golden Path Demo</a>
        <a href="#workspace">Workspace Admin</a>
        <a href="#workflow-studio">Workflow Studio</a>
        <a href="#copilot">Copilot Workspace</a>
        <a href="#marketplace">Marketplace</a>
        <a href="#runtime">Runtime Monitoring</a>
        <a href="#observability">Observability</a>
        <a href="#agents">Agent Registry</a>
        <a href="#event-bus">Event Bus Monitor</a>
        <a href="#collaboration">Collaboration</a>
        <a href="#memory-graph">Memory Graph</a>
        <a href="#kubernetes">Kubernetes Status</a>
        <a href="#deployments">Deployment Dashboard</a>
      </nav>
    </aside>
    <main>
      <header>
        <div><p class="eyebrow">Unified shell</p><h1 id="title">Enterprise Platform Dashboard</h1><p class="muted">Tenant: Acme Enterprise · Role: Platform Administrator · API Gateway: http://localhost:8080</p></div>
        <div class="top-actions"><a class="button" href="http://localhost:3001">Grafana</a><a class="button" href="http://localhost:9090">Prometheus</a><a class="button" href="http://localhost:9001">MinIO</a></div>
      </header>
      <section class="grid metrics">
        <div class="metric"><span class="muted">Active workflow runs</span><strong>42</strong><span class="muted">Across runtime queues</span></div>
        <div class="metric"><span class="muted">Success rate</span><strong>98.2%</strong><span class="muted">Last 24 hours</span></div>
        <div class="metric"><span class="muted">Services healthy</span><strong>9/10</strong><span class="muted">Local runtime</span></div>
        <div class="metric"><span class="muted">Cost today</span><strong>$1,842</strong><span class="muted">Workflow execution</span></div>
      </section>
      <section id="dashboard" class="route active grid" style="margin-top:16px">
        <div class="panel"><div class="panel-head"><h2>Service Dependency Map</h2><span class="pill"><span class="dot"></span> Live</span></div><div class="panel-body grid services" id="services"></div></div>
        <div class="panel"><div class="panel-head"><h2>Workflow Execution Graph</h2><span class="muted">customer-resolution</span></div><div class="panel-body grid workflow" id="workflow"></div></div>
        <div class="grid cols"><div class="panel"><div class="panel-head"><h2>Live Event Streams</h2></div><div class="panel-body" id="events"></div></div><div class="panel"><div class="panel-head"><h2>Agent Activity</h2></div><div class="panel-body grid" id="agents"></div></div></div>
      </section>
      <section id="golden-path" class="route grid" style="margin-top:16px">
        <div class="panel"><div class="panel-head"><h2>Golden Path Demonstration Flow</h2><span class="pill"><span class="dot"></span> Showcase-ready</span></div><div class="panel-body">
          <p class="muted">One end-to-end journey: authenticate, generate workflow, load builder, save, publish, execute, observe, store memory, optimize, and summarize.</p>
          <div class="grid metrics" style="margin-top:16px">
            <div class="metric"><span class="muted">Progress</span><strong id="golden-progress">0/13</strong><span class="muted">Capabilities exercised</span></div>
            <div class="metric"><span class="muted">Execution</span><strong>succeeded</strong><span class="muted">exec-golden-001</span></div>
            <div class="metric"><span class="muted">Events</span><strong>26</strong><span class="muted">Lifecycle stream</span></div>
            <div class="metric"><span class="muted">Memory writes</span><strong>3</strong><span class="muted">Knowledge graph</span></div>
          </div>
          <button class="button" style="margin-top:16px" onclick="runGoldenPath()">Run walkthrough</button>
        </div></div>
        <div class="grid cols">
          <div class="panel"><div class="panel-head"><h2>Walkthrough Steps</h2></div><div class="panel-body" id="golden-steps"></div></div>
          <div class="panel"><div class="panel-head"><h2>Copilot Summary</h2></div><div class="panel-body"><p class="muted">The demo generated a governed incident response workflow, published it to Marketplace, executed it through the Runtime Engine, emitted lifecycle events, stored execution context, and produced planner recommendations.</p></div></div>
        </div>
      </section>
      <section id="workspace" class="route grid" style="margin-top:16px">
        <div class="panel"><div class="panel-head"><h2>Enterprise Workspace Management</h2><span class="pill"><span class="dot"></span> Tenant admin</span></div><div class="panel-body">
          <p class="muted">Organizations, teams, projects, environments, invitations, roles, audit center, API keys, service accounts, promotions, activity feeds, and resource ownership controls.</p>
          <div class="grid metrics" style="margin-top:16px">
            <div class="metric"><span class="muted">Members</span><strong>4</strong><span class="muted">Active and invited</span></div>
            <div class="metric"><span class="muted">Teams</span><strong>4</strong><span class="muted">Role-scoped groups</span></div>
            <div class="metric"><span class="muted">Projects</span><strong>3</strong><span class="muted">Owned resources</span></div>
            <div class="metric"><span class="muted">Environments</span><strong>3</strong><span class="muted">Promotion path</span></div>
          </div>
        </div></div>
        <div class="grid cols">
          <div class="panel"><div class="panel-head"><h2>Project Dashboards</h2></div><div class="panel-body grid" id="workspace-projects"></div></div>
          <div class="panel"><div class="panel-head"><h2>Audit and Activity</h2></div><div class="panel-body" id="workspace-audit"></div></div>
        </div>
      </section>
      <section id="workflow-studio" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Workflow Studio</h2><span class="muted">Visual orchestration canvas</span></div><div class="panel-body grid workflow" id="workflow-studio-nodes"></div></div></section>
      <section id="copilot" class="route grid cols" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Copilot Workspace</h2></div><div class="panel-body"><p class="muted">Reasoning traces, workflow generation, semantic memory retrieval, and multi-agent execution assistance are connected to the local API gateway.</p></div></div><div class="panel"><div class="panel-head"><h2>Memory Context</h2></div><div class="panel-body" id="memories"></div></div></section>
      <section id="marketplace" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Workflow Marketplace</h2></div><div class="panel-body grid services" id="marketplace-list"></div></div></section>
      <section id="runtime" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Runtime Monitoring</h2></div><div class="panel-body grid services" id="runtime-services"></div></div></section>
      <section id="observability" class="route grid cols" style="margin-top:16px"><iframe title="Grafana" src="http://localhost:3001" class="panel" style="width:100%;height:420px"></iframe><div class="panel"><div class="panel-head"><h2>Telemetry</h2></div><div class="panel-body grid"><div class="metric"><span class="muted">Traces/min</span><strong>1,840</strong></div><div class="metric"><span class="muted">Error budget</span><strong>92.4%</strong></div></div></div></section>
      <section id="agents" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Agent Registry</h2></div><div class="panel-body grid services" id="agents-full"></div></div></section>
      <section id="event-bus" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Event Bus Monitor</h2></div><div class="panel-body" id="events-full"></div></div></section>
      <section id="collaboration" class="route grid cols" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Realtime Collaboration Sessions</h2></div><div class="panel-body"><p class="muted">3 editors online · 2 workflow canvases active · websocket fallback connected.</p></div></div><div class="panel"><div class="panel-head"><h2>Presence Stream</h2></div><div class="panel-body" id="presence"></div></div></section>
      <section id="memory-graph" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Memory Graph Explorer</h2></div><div class="panel-body" id="memory-graph-list"></div></div></section>
      <section id="kubernetes" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Kubernetes Workloads</h2></div><div class="panel-body" id="k8s"></div></div></section>
      <section id="deployments" class="route grid" style="margin-top:16px"><div class="panel"><div class="panel-head"><h2>Deployment Dashboard</h2></div><div class="panel-body grid services" id="deployments-list"></div></div></section>
    </main>
  </div>
  <script>
    const services = ['orchestration-bff-service','auth-service','authorization-service','workflow-runtime-engine','workflow-compiler-service','universal-event-bus-service','agent-registry-service','realtime-collaboration-service','ai-memory-knowledge-graph-service','autonomous-planning-optimization-engine'];
    const nodes = ['Customer Event','Intent Classifier','Retrieve Policy Memory','High-Risk Approval','Execute Resolution','Publish Event'];
    const events = ['workflow.started · customer-resolution started','agent.degraded · Compliance Reviewer queue depth crossed threshold','memory.retrieved · 3 policy memories attached','presence.joined · sre.lead joined workflow studio'];
    const agents = ['Routing Strategist · online · queue 7','Workflow Repair · online · queue 3','Compliance Reviewer · degraded · queue 19'];
    const marketplace = ['Incident Response Automation','Vendor Risk Review','Market Research Briefing'];
    const memories = ['SOC2 data handling policy','Q2 escalation playbook','Agent cost benchmarks'];
    const workloads = ['enterprise-console · enterprise-ai · 3/3','orchestration-bff-service · enterprise-ai · 2/2','workflow-runtime-engine · enterprise-ai · 2/2','postgres · enterprise-data · 1/1'];
    const deployments = ['local · http://platform.local · ready','preview · https://pr-142.platform.company.ai · progressing','staging · https://staging.platform.company.ai · ready'];
    const workspaceProjects = ['Incident Response Automation · Reliability · staging','Workflow Marketplace · Workflow Automation · production','Memory Governance · Governance · development'];
    const workspaceAudit = ['role.assigned · Maya Patel -> SRE','environment.promotion.requested · staging -> production','api-key.rotated · Runtime deploy key'];
    const goldenSteps = ['User authenticates','Opens Copilot Workspace','Creates workflow from natural language','Workflow Builder loads generated graph','Workflow saved to workspace','Workflow published to Marketplace','Workflow executed','Runtime Engine processes execution','Event Bus emits lifecycle events','Observability UI displays execution','Memory Layer stores execution context','Autonomous Planning recommendations','Copilot summarizes execution'];
    function serviceCard(name, warn) { return '<div class="service"><p><strong>'+name+'</strong></p><p class="muted">http://localhost:'+ (name === 'orchestration-bff-service' ? '8080' : '81xx') +'</p><span class="pill"><span class="dot '+(warn?'warn':'')+'"></span>'+(warn?'degraded':'healthy')+'</span></div>'; }
    function render() {
      document.querySelectorAll('#services,#runtime-services').forEach(el => el.innerHTML = services.map((s,i)=>serviceCard(s,i===6)).join(''));
      document.querySelectorAll('#workflow,#workflow-studio-nodes').forEach(el => el.innerHTML = nodes.map((n,i)=>'<div class="node"><div class="bar '+(i===3?'waiting':'')+'"></div><p><strong>'+n+'</strong></p><p class="muted">'+(120+i*220)+' ms · governed</p></div>').join(''));
      document.querySelectorAll('#events,#events-full,#presence').forEach(el => el.innerHTML = events.map((e,i)=>'<div class="event"><span class="muted">10:24:'+String(12+i*7).padStart(2,'0')+'</span><span>'+e+'</span><span class="muted">event-bus</span></div>').join(''));
      document.querySelectorAll('#agents,#agents-full').forEach(el => el.innerHTML = agents.map((a,i)=>serviceCard(a,i===2)).join(''));
      document.querySelector('#marketplace-list').innerHTML = marketplace.map(m=>serviceCard(m,false)).join('');
      document.querySelectorAll('#memories,#memory-graph-list').forEach(el => el.innerHTML = memories.map(m=>'<div class="service"><p><strong>'+m+'</strong></p><p class="muted">Semantic policy context attached to active workflow execution.</p></div>').join(''));
      document.querySelector('#k8s').innerHTML = workloads.map(w=>'<div class="event"><span class="dot"></span><span>'+w+'</span><span class="muted">healthy</span></div>').join('');
      document.querySelector('#deployments-list').innerHTML = deployments.map(d=>serviceCard(d,d.includes('progressing'))).join('');
      document.querySelector('#workspace-projects').innerHTML = workspaceProjects.map(p=>serviceCard(p,false)).join('');
      document.querySelector('#workspace-audit').innerHTML = workspaceAudit.map((a,i)=>'<div class="event"><span class="muted">10:'+String(42-i*7).padStart(2,'0')+'</span><span>'+a+'</span><span class="muted">audit</span></div>').join('');
      document.querySelector('#golden-steps').innerHTML = goldenSteps.map((s,i)=>'<div class="event"><span class="dot" id="gold-dot-'+i+'"></span><span>'+s+'</span><span class="muted" id="gold-status-'+i+'">pending</span></div>').join('');
    }
    function runGoldenPath() {
      let i = 0;
      const timer = setInterval(() => {
        if (i >= goldenSteps.length) { clearInterval(timer); return; }
        document.querySelector('#gold-status-'+i).textContent = 'complete';
        document.querySelector('#golden-progress').textContent = (i+1) + '/13';
        i++;
      }, 260);
    }
    function route() {
      const id = location.hash.slice(1) || 'dashboard';
      document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#'+id));
      document.querySelectorAll('.route').forEach(section => section.classList.toggle('active', section.id === id));
      const active = document.querySelector('nav a.active');
      document.querySelector('#title').textContent = active ? active.textContent : 'Enterprise Platform Dashboard';
    }
    render(); route(); addEventListener('hashchange', route);
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/api/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'static-platform-preview' }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(html);
});

server.listen(port, host, () => {
  console.log(`Static platform preview ready on http://${host}:${port} (browser URL: http://localhost:${port})`);
});
