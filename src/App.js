import { useState, useEffect } from "react";

const NICOTINE_START = new Date("2026-03-22");
const WEIGHT_START = 93;
const WEIGHT_TARGET = 85;
const EXERCISE_GOAL = 4;
const ALCOHOL_FREE_GOAL = 4;

const ACTIVITIES = [
  { id: "swim", label: "Swim", emoji: "🏊" },
  { id: "strength", label: "Strength", emoji: "🏋️" },
  { id: "yoga", label: "Yoga", emoji: "🧘" },
  { id: "hiit", label: "HIIT", emoji: "⚡" },
  { id: "run", label: "Run", emoji: "🏃" },
  { id: "boxing", label: "Boxing", emoji: "🥊" },
];

const today = new Date();
const todayKey = today.toISOString().split("T")[0];

function getWeekKey(date) {
  const d = new Date(date || today);
  d.setHours(0,0,0,0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().split("T")[0];
}

function getWeekDays(weekKey) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekKey);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function daysSince(date) {
  return Math.floor((today - new Date(date)) / 86400000);
}

function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; }
    catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(val)); }, [key, val]);
  return [val, setVal];
}

function Ring({ pct, size=80, stroke=8, color="#6c63ff", children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(pct, 1));
  return (
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e8e8e8" strokeWidth={stroke}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
        strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" style={{ transition:"stroke-dashoffset 0.5s ease" }}/>
      <foreignObject x={0} y={0} width={size} height={size} style={{ transform:"rotate(90deg)" }}>
        <div style={{ width:size, height:size, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column" }}>
          {children}
        </div>
      </foreignObject>
    </svg>
  );
}

function Card({ children, style={} }) {
  return (
    <div style={{ background:"#fff", borderRadius:16, padding:"18px 20px", boxShadow:"0 2px 12px rgba(0,0,0,0.07)", marginBottom:16, ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({ emoji, title }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
      <span style={{ fontSize:20 }}>{emoji}</span>
      <span style={{ fontWeight:700, fontSize:17 }}>{title}</span>
    </div>
  );
}

function WeightChart({ weights }) {
  const entries = Object.entries(weights).sort(([a],[b]) => a.localeCompare(b));
  if (entries.length < 2) return (
    <div style={{ textAlign:"center", color:"#bbb", fontSize:13, padding:"20px 0" }}>
      Log at least 2 weights to see your trend chart.
    </div>
  );

  const vals = entries.map(([,v]) => v);
  const allVals = [...vals, WEIGHT_TARGET];
  const minV = Math.min(...allVals) - 1;
  const maxV = Math.max(...allVals) + 1;
  const W = 320, H = 140, PAD = 28;
  const plotW = W - PAD * 2, plotH = H - PAD * 2;

  const toX = i => PAD + (i / (entries.length - 1)) * plotW;
  const toY = v => PAD + plotH - ((v - minV) / (maxV - minV)) * plotH;

  const points = entries.map(([,v], i) => [toX(i), toY(v)]);
  const pathD = points.map(([x,y], i) => `${i===0?"M":"L"}${x},${y}`).join(" ");
  const targetY = toY(WEIGHT_TARGET);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width:"100%", overflow:"visible" }}>
      {/* target line */}
      <line x1={PAD} y1={targetY} x2={W-PAD} y2={targetY} stroke="#22c55e" strokeWidth={1.5} strokeDasharray="4 3" opacity={0.6}/>
      <text x={W-PAD+4} y={targetY+4} fontSize={10} fill="#22c55e">85kg</text>
      {/* path */}
      <path d={pathD} fill="none" stroke="#f59e0b" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>
      {/* fill */}
      <path d={`${pathD} L${points[points.length-1][0]},${H-PAD} L${PAD},${H-PAD} Z`}
        fill="url(#wg)" opacity={0.18}/>
      <defs>
        <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59e0b"/>
          <stop offset="100%" stopColor="#f59e0b" stopOpacity={0}/>
        </linearGradient>
      </defs>
      {/* dots */}
      {points.map(([x,y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={3.5} fill="#f59e0b"/>
          {i === points.length-1 && (
            <text x={x} y={y-8} textAnchor="middle" fontSize={11} fontWeight="700" fill="#f59e0b">
              {vals[i]}kg
            </text>
          )}
        </g>
      ))}
      {/* x-axis labels: first & last */}
      {[0, entries.length-1].map(i => (
        <text key={i} x={toX(i)} y={H-4} textAnchor="middle" fontSize={9} fill="#bbb">
          {new Date(entries[i][0]).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}
        </text>
      ))}
    </svg>
  );
}

const DAY_LABELS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const DAY_SHORT = ["M","T","W","T","F","S","S"];

// ─── DASHBOARD ───────────────────────────────────────────────
function Dashboard({ exercise, setExercise, weights, setWeights, alcohol, setAlcohol }) {
  const weekKey = getWeekKey();
  const weekDays = getWeekDays(weekKey);
  const weekExercise = exercise[weekKey] || {};
  const totalSessions = Object.values(weekExercise).reduce((a,b) => a+b, 0);
  const weekAlcohol = alcohol[weekKey] || {};
  const freeDays = Object.values(weekAlcohol).filter(Boolean).length;
  const nicotineStreak = daysSince(NICOTINE_START);
  const [weightInput, setWeightInput] = useState("");

  const latestWeight = (() => {
    const keys = Object.keys(weights).sort().reverse();
    return keys.length ? weights[keys[0]] : null;
  })();
  const weightProgress = latestWeight ? Math.max(0,(WEIGHT_START - latestWeight)/(WEIGHT_START - WEIGHT_TARGET)) : 0;
  const allGreen = totalSessions >= EXERCISE_GOAL && freeDays >= ALCOHOL_FREE_GOAL;

  function logActivity(id) {
    setExercise(prev => {
      const w = { ...(prev[weekKey]||{}) };
      w[id] = (w[id]||0) + 1;
      return { ...prev, [weekKey]: w };
    });
  }
  function removeActivity(id) {
    setExercise(prev => {
      const w = { ...(prev[weekKey]||{}) };
      if (w[id] > 0) w[id] -= 1;
      return { ...prev, [weekKey]: w };
    });
  }
  function logWeight() {
    const v = parseFloat(weightInput);
    if (isNaN(v)||v<40||v>200) return;
    setWeights(prev => ({ ...prev, [todayKey]: v }));
    setWeightInput("");
  }
  function toggleAFD(dk) {
    setAlcohol(prev => {
      const w = { ...(prev[weekKey]||{}) };
      w[dk] = !w[dk];
      return { ...prev, [weekKey]: w };
    });
  }

  return (
    <div>
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:24, fontWeight:800, margin:0 }}>
          {allGreen ? "🏆 All Green This Week!" : "2026 Non-Negotiables"}
        </h1>
        <p style={{ color:"#888", marginTop:4, fontSize:14 }}>
          {today.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}
        </p>
      </div>

      {/* Exercise */}
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <SectionTitle emoji="🏋️" title="Exercise"/>
          <Ring pct={totalSessions/EXERCISE_GOAL} color={totalSessions>=EXERCISE_GOAL?"#22c55e":"#6c63ff"}>
            <div style={{ fontWeight:800, fontSize:15, textAlign:"center", lineHeight:1.1 }}>
              <span style={{ fontSize:18 }}>{totalSessions}</span>
              <span style={{ color:"#aaa", fontSize:11 }}>/{EXERCISE_GOAL}</span>
            </div>
          </Ring>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
          {ACTIVITIES.map(a => {
            const count = weekExercise[a.id]||0;
            return (
              <div key={a.id} onClick={() => logActivity(a.id)}
                style={{ borderRadius:12, padding:"10px 8px", textAlign:"center", cursor:"pointer",
                  background:count>0?"#ede9fe":"#f5f5f8",
                  border:count>0?"2px solid #6c63ff":"2px solid transparent",
                  position:"relative", transition:"all 0.15s" }}>
                <div style={{ fontSize:22 }}>{a.emoji}</div>
                <div style={{ fontSize:12, fontWeight:600, marginTop:4, color:count>0?"#6c63ff":"#555" }}>{a.label}</div>
                {count>0 && <div style={{ position:"absolute", top:6, right:8, fontSize:11, fontWeight:700, color:"#6c63ff" }}>×{count}</div>}
              </div>
            );
          })}
        </div>
        {totalSessions>0 && (
          <div style={{ marginTop:10, display:"flex", flexWrap:"wrap", gap:6 }}>
            {ACTIVITIES.filter(a=>(weekExercise[a.id]||0)>0).map(a=>(
              <button key={a.id} onClick={()=>removeActivity(a.id)}
                style={{ fontSize:11, padding:"3px 10px", borderRadius:20, border:"1px solid #ddd", background:"#fff", cursor:"pointer", color:"#888" }}>
                − {a.label}
              </button>
            ))}
          </div>
        )}
        <p style={{ color:"#aaa", fontSize:12, marginTop:10, marginBottom:0 }}>Tap to log a session. Goal: {EXERCISE_GOAL}/week.</p>
      </Card>

      {/* Weight */}
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <SectionTitle emoji="⚖️" title="Weight"/>
          <Ring pct={weightProgress} color="#f59e0b">
            <div style={{ fontWeight:800, fontSize:13, textAlign:"center", lineHeight:1.2 }}>
              <div style={{ fontSize:16 }}>{latestWeight?`${latestWeight}kg`:"–"}</div>
              <div style={{ fontSize:10, color:"#aaa" }}>logged</div>
            </div>
          </Ring>
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10, fontSize:13, color:"#888" }}>
          <span>Start: <b style={{ color:"#333" }}>93kg</b></span>
          <span>Target: <b style={{ color:"#22c55e" }}>85kg</b></span>
          {latestWeight && <span>To go: <b style={{ color:"#f59e0b" }}>{Math.max(0,latestWeight-WEIGHT_TARGET).toFixed(1)}kg</b></span>}
        </div>
        <div style={{ background:"#f0f0f0", borderRadius:8, height:8, marginBottom:14 }}>
          <div style={{ background:"#f59e0b", height:8, borderRadius:8, width:`${Math.min(weightProgress*100,100)}%`, transition:"width 0.5s ease" }}/>
        </div>
        <WeightChart weights={weights}/>
        <div style={{ display:"flex", gap:8, marginTop:10 }}>
          <input type="number" placeholder="Log today's weight (kg)"
            value={weightInput} onChange={e=>setWeightInput(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&logWeight()}
            style={{ flex:1, padding:"10px 12px", borderRadius:10, border:"1px solid #ddd", fontSize:15, outline:"none" }}/>
          <button onClick={logWeight}
            style={{ padding:"10px 16px", borderRadius:10, background:"#f59e0b", color:"#fff", border:"none", fontWeight:700, cursor:"pointer", fontSize:15 }}>
            Log
          </button>
        </div>
      </Card>

      {/* Nicotine */}
      <Card style={{ background:"linear-gradient(135deg,#1a1a2e,#16213e)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ color:"#aaa", fontSize:13, marginBottom:4 }}>🚭 Nicotine Free</div>
            <div style={{ color:"#fff", fontSize:36, fontWeight:800 }}>{nicotineStreak} {nicotineStreak===1?"day":"days"}</div>
            <div style={{ color:"#aaa", fontSize:13, marginTop:2 }}>
              {nicotineStreak===0 ? "Streak starts today 💪" : "Keep going — you're doing great"}
            </div>
          </div>
          <div style={{ fontSize:52 }}>{nicotineStreak>=7?"🔥":nicotineStreak>=3?"⚡":"🌱"}</div>
        </div>
      </Card>

      {/* Alcohol */}
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <SectionTitle emoji="🍺" title="Alcohol-Free Days"/>
          <Ring pct={freeDays/ALCOHOL_FREE_GOAL} color={freeDays>=ALCOHOL_FREE_GOAL?"#22c55e":"#ef4444"}>
            <div style={{ fontWeight:800, fontSize:15, textAlign:"center" }}>
              <span style={{ fontSize:18 }}>{freeDays}</span>
              <span style={{ color:"#aaa", fontSize:11 }}>/{ALCOHOL_FREE_GOAL}</span>
            </div>
          </Ring>
        </div>
        <p style={{ fontSize:13, color:"#888", marginTop:0, marginBottom:12 }}>Tap days you were alcohol-free this week.</p>
        <div style={{ display:"flex", gap:8, justifyContent:"space-between" }}>
          {weekDays.map((d,i) => {
            const dk = d.toISOString().split("T")[0];
            const isFree = weekAlcohol[dk]||false;
            const isToday = dk===todayKey;
            const isPast = d<=today;
            return (
              <div key={dk} onClick={()=>isPast&&toggleAFD(dk)}
                style={{ flex:1, textAlign:"center", padding:"10px 0", borderRadius:10,
                  cursor:isPast?"pointer":"default",
                  background:isFree?"#dcfce7":isToday?"#f0f0ff":"#f5f5f5",
                  border:isToday?"2px solid #6c63ff":"2px solid transparent",
                  opacity:isPast?1:0.35, transition:"all 0.15s" }}>
                <div style={{ fontSize:18 }}>{isFree?"✅":"○"}</div>
                <div style={{ fontSize:11, fontWeight:600, color:"#888", marginTop:4 }}>{DAY_SHORT[i]}</div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ─── PLAN ────────────────────────────────────────────────────
function Plan({ plans, setPlans }) {
  const weekKey = getWeekKey();
  const weekDays = getWeekDays(weekKey);
  const plan = plans[weekKey] || {};

  function toggleExDay(dk) {
    setPlans(prev => {
      const w = { ...(prev[weekKey]||{}) };
      const d = { ...(w[dk]||{}) };
      d.exercise = !d.exercise;
      return { ...prev, [weekKey]: { ...w, [dk]: d } };
    });
  }
  function toggleAFDay(dk) {
    setPlans(prev => {
      const w = { ...(prev[weekKey]||{}) };
      const d = { ...(w[dk]||{}) };
      d.alcoholFree = !d.alcoholFree;
      return { ...prev, [weekKey]: { ...w, [dk]: d } };
    });
  }
  function setNote(dk, val) {
    setPlans(prev => {
      const w = { ...(prev[weekKey]||{}) };
      const d = { ...(w[dk]||{}) };
      d.note = val;
      return { ...prev, [weekKey]: { ...w, [dk]: d } };
    });
  }

  const exDays = weekDays.filter(d => (plan[d.toISOString().split("T")[0]]||{}).exercise).length;
  const afDays = weekDays.filter(d => (plan[d.toISOString().split("T")[0]]||{}).alcoholFree).length;

  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h2 style={{ fontSize:22, fontWeight:800, margin:0 }}>📅 Weekly Plan</h2>
        <p style={{ color:"#888", fontSize:14, marginTop:4 }}>
          Plan your week ahead. Use this at the end of the week to set intentions.
        </p>
      </div>

      <Card style={{ display:"flex", gap:0, padding:"14px 20px" }}>
        <div style={{ flex:1, textAlign:"center" }}>
          <div style={{ fontSize:28, fontWeight:800, color:"#6c63ff" }}>{exDays}</div>
          <div style={{ fontSize:12, color:"#888" }}>exercise days planned</div>
          <div style={{ fontSize:11, color:exDays>=EXERCISE_GOAL?"#22c55e":"#f59e0b", fontWeight:600, marginTop:2 }}>
            {exDays>=EXERCISE_GOAL?"✓ Goal met":"Goal: "+EXERCISE_GOAL}
          </div>
        </div>
        <div style={{ width:1, background:"#eee", margin:"0 16px" }}/>
        <div style={{ flex:1, textAlign:"center" }}>
          <div style={{ fontSize:28, fontWeight:800, color:"#ef4444" }}>{afDays}</div>
          <div style={{ fontSize:12, color:"#888" }}>alcohol-free days planned</div>
          <div style={{ fontSize:11, color:afDays>=ALCOHOL_FREE_GOAL?"#22c55e":"#f59e0b", fontWeight:600, marginTop:2 }}>
            {afDays>=ALCOHOL_FREE_GOAL?"✓ Goal met":"Goal: "+ALCOHOL_FREE_GOAL}
          </div>
        </div>
      </Card>

      {weekDays.map((d, i) => {
        const dk = d.toISOString().split("T")[0];
        const dp = plan[dk] || {};
        const isToday = dk === todayKey;
        return (
          <Card key={dk} style={{ border: isToday ? "2px solid #6c63ff" : "2px solid transparent" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
              <div>
                <span style={{ fontWeight:700, fontSize:15 }}>{DAY_LABELS[i]}</span>
                <span style={{ color:"#aaa", fontSize:13, marginLeft:8 }}>
                  {d.toLocaleDateString("en-GB",{day:"numeric",month:"short"})}
                </span>
                {isToday && <span style={{ marginLeft:8, fontSize:11, background:"#6c63ff", color:"#fff", borderRadius:20, padding:"2px 8px" }}>today</span>}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={()=>toggleExDay(dk)}
                  style={{ padding:"5px 12px", borderRadius:20, fontSize:12, fontWeight:600, cursor:"pointer",
                    background:dp.exercise?"#ede9fe":"#f5f5f8",
                    border:dp.exercise?"2px solid #6c63ff":"2px solid #ddd",
                    color:dp.exercise?"#6c63ff":"#888" }}>
                  🏋️ Exercise
                </button>
                <button onClick={()=>toggleAFDay(dk)}
                  style={{ padding:"5px 12px", borderRadius:20, fontSize:12, fontWeight:600, cursor:"pointer",
                    background:dp.alcoholFree?"#dcfce7":"#f5f5f8",
                    border:dp.alcoholFree?"2px solid #22c55e":"2px solid #ddd",
                    color:dp.alcoholFree?"#22c55e":"#888" }}>
                  🍃 AF Day
                </button>
              </div>
            </div>
            <input placeholder="Add a note for this day..." value={dp.note||""}
              onChange={e=>setNote(dk,e.target.value)}
              style={{ width:"100%", padding:"8px 10px", borderRadius:8, border:"1px solid #eee",
                fontSize:13, color:"#555", outline:"none", boxSizing:"border-box", background:"#fafafa" }}/>
          </Card>
        );
      })}
    </div>
  );
}

// ─── METRICS ─────────────────────────────────────────────────
function Metrics({ exercise, alcohol, weights }) {
  // Build last 8 weeks of data
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - i * 7);
    const wk = getWeekKey(d);
    const wDays = getWeekDays(wk);
    const sessions = Object.values(exercise[wk]||{}).reduce((a,b)=>a+b,0);
    const afDays = Object.values(alcohol[wk]||{}).filter(Boolean).length;
    const label = new Date(wk).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
    return { wk, label, sessions, afDays, days: wDays };
  }).reverse();

  const weightEntries = Object.entries(weights).sort(([a],[b])=>a.localeCompare(b));

  const exHit = weeks.filter(w=>w.sessions>=EXERCISE_GOAL).length;
  const afHit = weeks.filter(w=>w.afDays>=ALCOHOL_FREE_GOAL).length;
  const nicotineStreak = daysSince(NICOTINE_START);

  // Mini sparkline bar chart
  function BarChart({ data, goal, color }) {
    const max = Math.max(...data.map(d=>d.val), goal);
    return (
      <div style={{ display:"flex", gap:4, alignItems:"flex-end", height:60 }}>
        {data.map((d,i) => (
          <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
            <div style={{ width:"100%", background:d.val>=goal?color:"#e0e0e0", borderRadius:"4px 4px 0 0",
              height:`${Math.max((d.val/max)*52,d.val>0?4:0)}px`, transition:"height 0.4s ease", position:"relative" }}>
              {d.val>=goal && <div style={{ position:"absolute", top:-14, left:0, right:0, textAlign:"center", fontSize:10 }}>✓</div>}
            </div>
            <div style={{ fontSize:9, color:"#bbb", textAlign:"center", whiteSpace:"nowrap" }}>{d.label}</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom:20 }}>
        <h2 style={{ fontSize:22, fontWeight:800, margin:0 }}>📊 Metrics</h2>
        <p style={{ color:"#888", fontSize:14, marginTop:4 }}>Your progress over the last 8 weeks.</p>
      </div>

      {/* Summary tiles */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:16 }}>
        {[
          { label:"Exercise weeks hit", val:`${exHit}/8`, color:"#6c63ff" },
          { label:"AF goal weeks hit", val:`${afHit}/8`, color:"#22c55e" },
          { label:"Nicotine-free days", val:nicotineStreak, color:"#f59e0b" },
        ].map(t => (
          <div key={t.label} style={{ background:"#fff", borderRadius:14, padding:"14px 12px", textAlign:"center", boxShadow:"0 2px 8px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize:26, fontWeight:800, color:t.color }}>{t.val}</div>
            <div style={{ fontSize:11, color:"#888", marginTop:4, lineHeight:1.3 }}>{t.label}</div>
          </div>
        ))}
      </div>

      {/* Exercise bar chart */}
      <Card>
        <SectionTitle emoji="🏋️" title="Weekly Sessions"/>
        <BarChart data={weeks.map(w=>({ val:w.sessions, label:w.label }))} goal={EXERCISE_GOAL} color="#6c63ff"/>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:8 }}>
          <div style={{ width:12, height:12, borderRadius:2, background:"#6c63ff" }}/>
          <span style={{ fontSize:11, color:"#aaa" }}>✓ = goal hit ({EXERCISE_GOAL} sessions)</span>
        </div>
      </Card>

      {/* Alcohol bar chart */}
      <Card>
        <SectionTitle emoji="🍃" title="Alcohol-Free Days per Week"/>
        <BarChart data={weeks.map(w=>({ val:w.afDays, label:w.label }))} goal={ALCOHOL_FREE_GOAL} color="#22c55e"/>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:8 }}>
          <div style={{ width:12, height:12, borderRadius:2, background:"#22c55e" }}/>
          <span style={{ fontSize:11, color:"#aaa" }}>✓ = goal hit ({ALCOHOL_FREE_GOAL} AF days)</span>
        </div>
      </Card>

      {/* Weight history */}
      <Card>
        <SectionTitle emoji="⚖️" title="Weight Trend"/>
        {weightEntries.length < 2
          ? <div style={{ color:"#bbb", fontSize:13, textAlign:"center", padding:"12px 0" }}>Log a few weights to see your trend.</div>
          : <WeightChart weights={weights}/>
        }
        {weightEntries.length > 0 && (
          <div style={{ marginTop:12, display:"flex", flexDirection:"column", gap:6, maxHeight:180, overflowY:"auto" }}>
            {[...weightEntries].reverse().map(([dk,v]) => (
              <div key={dk} style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:"#555", padding:"4px 0", borderBottom:"1px solid #f5f5f5" }}>
                <span>{new Date(dk).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})}</span>
                <span style={{ fontWeight:700 }}>{v} kg</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Activity breakdown */}
      <Card>
        <SectionTitle emoji="🎯" title="Activity Breakdown (8 weeks)"/>
        {ACTIVITIES.map(a => {
          const total = weeks.reduce((sum,w) => sum+(exercise[w.wk]?.[a.id]||0), 0);
          return (
            <div key={a.id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
              <span style={{ width:24, textAlign:"center", fontSize:18 }}>{a.emoji}</span>
              <span style={{ width:80, fontSize:13, color:"#555" }}>{a.label}</span>
              <div style={{ flex:1, background:"#f0f0f0", borderRadius:6, height:8 }}>
                <div style={{ background:"#6c63ff", height:8, borderRadius:6, width:`${Math.min((total/16)*100,100)}%`, transition:"width 0.5s" }}/>
              </div>
              <span style={{ fontSize:13, fontWeight:700, color:"#6c63ff", width:28, textAlign:"right" }}>{total}</span>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

// ─── APP SHELL ───────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [exercise, setExercise] = useLocalStorage("nn_exercise", {});
  const [weights, setWeights] = useLocalStorage("nn_weights", {});
  const [alcohol, setAlcohol] = useLocalStorage("nn_alcohol", {});
  const [plans, setPlans] = useLocalStorage("nn_plans", {});

  const tabs = [
    { id:"dashboard", label:"Today", emoji:"🏠" },
    { id:"plan", label:"Plan", emoji:"📅" },
    { id:"metrics", label:"Metrics", emoji:"📊" },
  ];

  return (
    <div style={{ background:"#f4f4f8", minHeight:"100vh", fontFamily:"'Segoe UI', sans-serif" }}>
      <div style={{ maxWidth:480, margin:"0 auto", padding:"24px 16px 100px" }}>
        {tab==="dashboard" && <Dashboard exercise={exercise} setExercise={setExercise} weights={weights} setWeights={setWeights} alcohol={alcohol} setAlcohol={setAlcohol}/>}
        {tab==="plan" && <Plan plans={plans} setPlans={setPlans}/>}
        {tab==="metrics" && <Metrics exercise={exercise} alcohol={alcohol} weights={weights}/>}
      </div>

      {/* Bottom nav */}
      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"#fff", borderTop:"1px solid #eee",
        display:"flex", justifyContent:"center", padding:"8px 0 12px", gap:0 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)}
            style={{ flex:1, maxWidth:120, background:"none", border:"none", cursor:"pointer", padding:"6px 0",
              display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
            <span style={{ fontSize:22 }}>{t.emoji}</span>
            <span style={{ fontSize:11, fontWeight:600, color:tab===t.id?"#6c63ff":"#bbb" }}>{t.label}</span>
            {tab===t.id && <div style={{ width:20, height:2, background:"#6c63ff", borderRadius:2 }}/>}
          </button>
        ))}
      </div>
    </div>
  );
}