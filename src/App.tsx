import React, { useState, useEffect, useMemo, useRef } from 'react';

const TASKS = {
  fri: [
    { id: 'f1', tag: 'Setup', title: 'Checar evento de Lead no pixel', desc: 'Testar no Events Manager e confirmar disparo no envio do formulário.' },
    { id: 'f2', tag: 'Setup', title: 'Testar página de captura no celular', desc: 'Abrir em 4G e Wi-Fi, conferir carregamento e formulário.' },
    { id: 'f3', tag: 'Setup', title: 'Revisar UTMs e tracking', desc: 'Conferir parâmetros, destino e se o CRM está recebendo.' },
    { id: 'f4', tag: 'Setup', title: 'Conferir criativos e copies no Ads Manager', desc: 'Ver se todos os 21 anúncios carregaram certo e com CTA correto.' },
    { id: 'f5', tag: 'Execução', title: 'Subir campanha em ABO', desc: '7 conjuntos, 3 anúncios em cada, orçamento R$ 140 por conjunto, total aproximado R$ 980.' },
    { id: 'f6', tag: 'Execução', title: 'Ativar campanha e registrar horário de início', desc: 'Anotar horário para leituras consistentes.' },
    { id: 'f7', tag: 'Monitoramento', title: 'Monitorar após 3 horas', desc: 'Anotar gasto, leads e CPL.' },
    { id: 'f8', tag: 'Otimização', title: 'Aplicar regra de corte por conjunto', desc: 'Pausar se CPL maior que R$ 8, ou gasto R$ 25 sem lead.' },
    { id: 'f9', tag: 'Monitoramento', title: 'Rodar segunda checagem', desc: 'Repetir leitura, reforçar cortes e anotar candidatos a vencedor.' },
    { id: 'f10', tag: 'Decisão', title: 'Fechar o dia com top 3 ou 4 vencedores', desc: 'Listar ganchos vencedores e planejar duplicações para sábado.' }
  ],
  sat: [
    { id: 's1', tag: 'Otimização', title: 'Pausar conjuntos fracos', desc: 'Deixar só os que bateram CPL bom e constância de leads.' },
    { id: 's2', tag: 'Escala', title: 'Duplicar vencedores', desc: 'Duplicar cada conjunto vencedor para formar 8 conjuntos no total.' },
    { id: 's3', tag: 'Escala', title: 'Ajustar orçamento por conjunto', desc: 'Definir R$ 170 por conjunto, total aproximado R$ 1.360.' },
    { id: 's4', tag: 'Otimização', title: 'Limpar criativos ruins dentro dos vencedores', desc: 'Pausar anúncios com CTR baixo ou CPL alto, manter 2 anúncios por conjunto.' },
    { id: 's5', tag: 'Monitoramento', title: 'Leitura de meio do dia', desc: 'Conferir se o gasto está no ritmo e se o CPL continua saudável.' },
    { id: 's6', tag: 'Escala', title: 'Ajuste fino de escala horizontal', desc: 'Se precisar gastar mais, duplicar vencedores, não aumentar orçamento demais.' },
    { id: 's7', tag: 'Decisão', title: 'Fechar sábado definindo top 3', desc: 'Escolher os 3 melhores para dominar o domingo.' }
  ],
  sun: [
    { id: 'u1', tag: 'Decisão', title: 'Manter apenas top 3', desc: 'Pausar o restante para concentrar qualidade.' },
    { id: 'u2', tag: 'Escala', title: 'Duplicar novamente para atingir 8 conjuntos', desc: 'Distribuir duplicações entre os top 3 até somar 8 conjuntos.' },
    { id: 'u3', tag: 'Escala', title: 'Definir orçamento por conjunto', desc: 'R$ 200 por conjunto, total aproximado R$ 1.600.' },
    { id: 'u4', tag: 'Monitoramento', title: 'Monitorar mais de perto', desc: 'Fazer leituras mais frequentes, a cada 2 ou 3 horas.' },
    { id: 'u5', tag: 'Otimização', title: 'Aplicar regra dura de corte', desc: 'CPL passando de R$ 9, pausar rápido para proteger média.' },
    { id: 'u6', tag: 'Fechamento', title: 'Fechar o fim de semana', desc: 'Salvar notas, registrar resultados e vencedores para reaproveitar.' }
  ]
};

const BUDGETS = { fri: 1000, sat: 1400, sun: 1600 };
const DAY_LABELS = { fri: 'Sexta', sat: 'Sábado', sun: 'Domingo' };

const TAG_COLORS = {
  'Setup': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Execução': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Monitoramento': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Otimização': 'bg-red-500/20 text-red-300 border-red-500/30',
  'Escala': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Decisão': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  'Fechamento': 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
};

const defaultState = {
  activeDay: 'fri',
  tasksDone: {},
  notes: { fri: '', sat: '', sun: '' },
  metrics: {
    fri: { spent: '', leads: '', cplCap: '7.00', cplCurrent: '4.70' },
    sat: { spent: '', leads: '', cplCap: '7.00', cplCurrent: '4.70' },
    sun: { spent: '', leads: '', cplCap: '7.00', cplCurrent: '4.70' }
  },
  timer: { secondsLeft: 25 * 60, running: false, lastTick: Date.now() }
};

const loadState = () => {
  if (typeof window === 'undefined') return defaultState;
  const saved = localStorage.getItem('dashboard_abo_state');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        ...defaultState,
        ...parsed,
        timer: {
          ...defaultState.timer,
          ...(parsed.timer || {}),
          running: false,
          lastTick: Date.now()
        }
      };
    } catch (e) {
      return defaultState;
    }
  }
  return defaultState;
};

export default function DashboardABO() {
  const [state, setState] = useState(loadState);
  const [saveTime, setSaveTime] = useState('');

  // Auto-save
  useEffect(() => {
    localStorage.setItem('dashboard_abo_state', JSON.stringify(state));
    const now = new Date();
    setSaveTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);
  }, [state]);

  // Timer logic
  useEffect(() => {
    let interval;
    if (state.timer.running) {
      interval = setInterval(() => {
        setState(prev => {
          if (!prev.timer.running) return prev;
          const now = Date.now();
          const delta = Math.floor((now - prev.timer.lastTick) / 1000);
          
          if (delta >= 1) {
            const newSeconds = prev.timer.secondsLeft - delta;
            if (newSeconds <= 0) {
              setTimeout(() => alert("Timer finalizado. Faça uma pausa rápida e volte para as tarefas."), 50);
              return {
                ...prev,
                timer: { secondsLeft: 25 * 60, running: false, lastTick: now }
              };
            }
            return {
              ...prev,
              timer: { ...prev.timer, secondsLeft: newSeconds, lastTick: now }
            };
          }
          return prev;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [state.timer.running]);

  const activeDay = state.activeDay;
  const currentTasks = TASKS[activeDay];
  const budget = BUDGETS[activeDay];
  
  const tasksDoneCount = currentTasks.filter(t => state.tasksDone[t.id]).length;
  const progressPct = Math.round((tasksDoneCount / currentTasks.length) * 100) || 0;

  const handleTaskToggle = (id) => {
    setState(prev => ({
      ...prev,
      tasksDone: { ...prev.tasksDone, [id]: !prev.tasksDone[id] }
    }));
  };

  const markAll = (done) => {
    setState(prev => {
      const newTasksDone = { ...prev.tasksDone };
      currentTasks.forEach(t => { newTasksDone[t.id] = done; });
      return { ...prev, tasksDone: newTasksDone };
    });
  };

  const resetAll = () => {
    if (window.confirm("Tem certeza que deseja apagar todos os dados e recomeçar?")) {
      setState(defaultState);
    }
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "dashboard_piramide_abo_progresso.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const updateMetric = (field, value) => {
    setState(prev => ({
      ...prev,
      metrics: {
        ...prev.metrics,
        [activeDay]: {
          ...prev.metrics[activeDay],
          [field]: value
        }
      }
    }));
  };

  const toggleTimer = () => {
    setState(prev => ({
      ...prev,
      timer: {
        ...prev.timer,
        running: !prev.timer.running,
        lastTick: Date.now()
      }
    }));
  };

  const resetTimer = () => {
    setState(prev => ({
      ...prev,
      timer: { secondsLeft: 25 * 60, running: false, lastTick: Date.now() }
    }));
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Metrics Calculations
  const metrics = state.metrics[activeDay];
  const spentNum = parseFloat(metrics.spent.replace(',', '.')) || 0;
  const leadsNum = parseInt(metrics.leads) || 0;
  const cplCapNum = parseFloat(metrics.cplCap.replace(',', '.')) || 7;
  const cplCurrentNum = parseFloat(metrics.cplCurrent.replace(',', '.')) || 4.7;
  
  const cplCalc = leadsNum > 0 ? spentNum / leadsNum : 0;
  const saldo = budget - spentNum;
  const spentPct = (spentNum / budget) * 100;

  let ritmoMsg = "";
  if (spentPct < 35) ritmoMsg = "Ritmo baixo, pode precisar escalar hoje.";
  else if (spentPct <= 75) ritmoMsg = "Ritmo ok, mantenha leituras e cortes.";
  else ritmoMsg = "Ritmo alto, monitore CPL para não estourar.";

  let alertType = "neutral";
  let alertTitle = "Sem alertas";
  let alertBody = "Dentro do esperado. Continue seguindo o checklist e registre decisões nas notas.";

  if (cplCalc > cplCapNum) {
    alertType = "red";
    alertTitle = "CPL do dia acima do limite";
    alertBody = "Ação: pausar conjuntos fracos, aplicar cortes e manter só vencedores. Priorize duplicação horizontal.";
  } else if (cplCurrentNum > cplCapNum) {
    alertType = "yellow";
    alertTitle = "CPL atual está pressionando";
    alertBody = "Ação: revisar criativos, pausar anúncios com CTR baixo e manter 2 anúncios por conjunto.";
  } else if (spentPct < 35 && spentNum > 0) {
    alertType = "yellow";
    alertTitle = "Gasto abaixo do ritmo";
    alertBody = "Ação: duplicar vencedores hoje para aumentar entrega, sem subir orçamento demais.";
  } else if (spentPct > 90 && cplCalc <= cplCapNum) {
    alertType = "yellow";
    alertTitle = "Gasto quase concluído";
    alertBody = "Ação: mexer pouco, fazer cortes pontuais se necessário.";
  }

  const alertStyles = {
    red: "bg-red-900/40 border-red-500/50 text-red-100",
    yellow: "bg-amber-900/40 border-amber-500/50 text-amber-100",
    neutral: "bg-slate-800 border-slate-700 text-slate-300"
  };

  return (
    <div className="min-h-screen bg-[#0a0c10] text-slate-200 font-sans selection:bg-[#0066FF] selection:text-white pb-20">
      
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-[#0f1115]/90 backdrop-blur-md border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Dashboard, Pirâmide ABO, 3 dias
            </h1>
            <div className="flex flex-wrap gap-2 text-xs md:text-sm">
              <span className="px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
                Dia selecionado: <strong className="text-[#6CE9FF]">{DAY_LABELS[activeDay]}</strong>
              </span>
              <span className="px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
                Progresso: <strong className="text-emerald-400">{progressPct}%</strong>
              </span>
              <span className="px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
                Orçamento do dia: <strong className="text-white">R$ {budget.toFixed(2).replace('.', ',')}</strong>
              </span>
              <span className="px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400">
                Salvo {saveTime}
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-6 overflow-x-auto pb-1 scrollbar-hide">
            {['fri', 'sat', 'sun'].map(day => (
              <button
                key={day}
                onClick={() => setState(prev => ({ ...prev, activeDay: day }))}
                className={`px-6 py-3 rounded-t-lg font-medium transition-colors whitespace-nowrap ${
                  activeDay === day 
                    ? 'bg-[#0066FF] text-white' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {DAY_LABELS[day]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Tasks & Notes */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Tasks Section */}
            <section className="bg-[#14171f] rounded-2xl border border-slate-800 p-4 md:p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white">Checklist de {DAY_LABELS[activeDay]}</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Progresso: {tasksDoneCount} de {currentTasks.length} tarefas concluídas
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => markAll(true)} className="px-4 py-2 text-sm font-medium bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors">
                    Marcar tudo como feito
                  </button>
                  <button onClick={() => markAll(false)} className="px-4 py-2 text-sm font-medium bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors">
                    Desmarcar tudo
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-800 rounded-full h-2.5 mb-6 overflow-hidden">
                <div 
                  className="bg-[#6CE9FF] h-2.5 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressPct}%` }}
                ></div>
              </div>

              <div className="space-y-3">
                {currentTasks.map((task) => {
                  const isDone = !!state.tasksDone[task.id];
                  return (
                    <div 
                      key={task.id}
                      onClick={() => handleTaskToggle(task.id)}
                      className={`group flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
                        isDone 
                          ? 'bg-slate-800/50 border-slate-700/50 opacity-60' 
                          : 'bg-slate-800 border-slate-700 hover:border-[#0066FF]/50 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="pt-1">
                        <div className={`w-6 h-6 rounded border flex items-center justify-center transition-colors ${
                          isDone ? 'bg-[#0066FF] border-[#0066FF]' : 'border-slate-500 group-hover:border-[#0066FF]'
                        }`}>
                          {isDone && (
                            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className={`font-semibold text-base ${isDone ? 'text-slate-400 line-through' : 'text-white'}`}>
                            {task.title}
                          </h3>
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${TAG_COLORS[task.tag] || 'bg-slate-700 text-slate-300'}`}>
                            {task.tag}
                          </span>
                        </div>
                        <p className={`text-sm ${isDone ? 'text-slate-500' : 'text-slate-400'}`}>
                          {task.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Notes Section */}
            <section className="bg-[#14171f] rounded-2xl border border-slate-800 p-4 md:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white">Notas do dia</h2>
                <span className="text-sm text-slate-400">{state.notes[activeDay].length} caracteres</span>
              </div>
              <textarea
                value={state.notes[activeDay]}
                onChange={(e) => setState(prev => ({
                  ...prev,
                  notes: { ...prev.notes, [activeDay]: e.target.value }
                }))}
                placeholder="Registre aqui os ganchos vencedores, cortes feitos e observações importantes..."
                className="w-full h-40 bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-1 focus:ring-[#0066FF] resize-none"
              />
            </section>

          </div>

          {/* Right Column: Metrics, Timer, Rules */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Timer Section */}
            <section className="bg-[#14171f] rounded-2xl border border-slate-800 p-6 shadow-xl text-center">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Timer de foco</h2>
              <div className="text-5xl font-mono font-light text-white mb-6 tabular-nums tracking-tight">
                {formatTime(state.timer.secondsLeft)}
              </div>
              <div className="flex justify-center gap-3">
                <button 
                  onClick={toggleTimer}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold transition-colors ${
                    state.timer.running 
                      ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' 
                      : 'bg-[#0066FF] text-white hover:bg-blue-600'
                  }`}
                >
                  {state.timer.running ? 'Pausar' : 'Iniciar'}
                </button>
                <button 
                  onClick={resetTimer}
                  className="py-3 px-6 rounded-xl font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  Reset
                </button>
              </div>
            </section>

            {/* Metrics Section */}
            <section className="bg-[#14171f] rounded-2xl border border-slate-800 p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-6">Métricas do dia</h2>
              
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Gasto do dia, R$</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={metrics.spent}
                    onChange={(e) => updateMetric('spent', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#6CE9FF]"
                    placeholder="Ex: 450.50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Leads do dia</label>
                  <input 
                    type="number" 
                    value={metrics.leads}
                    onChange={(e) => updateMetric('leads', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#6CE9FF]"
                    placeholder="Ex: 85"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">CPL máximo, R$</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={metrics.cplCap}
                      onChange={(e) => updateMetric('cplCap', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#6CE9FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">CPL atual, R$</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={metrics.cplCurrent}
                      onChange={(e) => updateMetric('cplCurrent', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#6CE9FF]"
                    />
                  </div>
                </div>
              </div>

              {/* Computed Outputs */}
              <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-400">CPL calculado do dia</span>
                  <span className={`font-bold text-lg ${cplCalc > cplCapNum ? 'text-red-400' : 'text-emerald-400'}`}>
                    R$ {cplCalc.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-400">Saldo para gastar hoje</span>
                  <span className="font-bold text-lg text-white">
                    R$ {saldo.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-800">
                  <span className="text-sm text-slate-400 block mb-1">Ritmo do gasto ({spentPct.toFixed(1)}%)</span>
                  <span className="text-sm font-medium text-slate-300">{ritmoMsg}</span>
                </div>
              </div>
            </section>

            {/* Alerts Section */}
            <section className={`rounded-2xl border p-5 shadow-xl ${alertStyles[alertType]}`}>
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {alertType === 'red' && (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  )}
                  {alertType === 'yellow' && (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  {alertType === 'neutral' && (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{alertTitle}</h3>
                  <p className="text-sm opacity-90 leading-relaxed">{alertBody}</p>
                </div>
              </div>
            </section>

            {/* Business Rules */}
            <section className="bg-[#14171f] rounded-2xl border border-slate-800 p-6 shadow-xl">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Regras de Ouro (ABO)</h2>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex gap-2">
                  <span className="text-[#6CE9FF]">•</span>
                  Cortar conjunto se CPL maior que R$ 8, ou gasto R$ 25 sem lead.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#6CE9FF]">•</span>
                  Em ABO, prefira duplicar vencedores em vez de subir orçamento agressivamente.
                </li>
                <li className="flex gap-2">
                  <span className="text-[#6CE9FF]">•</span>
                  Pausar anúncio se CPL maior que R$ 9, CTR menor que 1%.
                </li>
              </ul>
            </section>

            {/* Global Actions */}
            <section className="pt-4 space-y-3">
              <button 
                onClick={exportData}
                className="w-full py-4 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Exportar progresso
              </button>
              <button 
                onClick={resetAll}
                className="w-full py-4 px-4 bg-transparent hover:bg-red-900/30 text-red-400 font-bold rounded-xl border border-red-900/50 transition-colors"
              >
                Reset geral
              </button>
            </section>

          </div>
        </div>
      </main>
    </div>
  );
}
