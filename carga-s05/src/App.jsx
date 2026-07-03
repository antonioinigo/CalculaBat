import { useState, useEffect, useMemo } from "react";

// ─── Datos del Deepal S05 ────────────────────────────────────────
const BATERIA_KWH = 68.8; // capacidad bruta LFP (CATL)
const EFICIENCIA_AC = 0.9; // pérdidas típicas de carga en AC (~10%)

const CARGADORES = [
  { id: "schuko", nombre: "Enchufe doméstico", detalle: "Schuko · 10 A", kw: 2.3 },
  { id: "reforzado", nombre: "Enchufe reforzado", detalle: "16 A monofásico", kw: 3.7 },
  { id: "wallbox7", nombre: "Wallbox 7,4 kW", detalle: "32 A monofásico", kw: 7.4 },
  { id: "wallbox11", nombre: "Wallbox 11 kW", detalle: "16 A trifásico · máx. AC del S05", kw: 11 },
  { id: "custom", nombre: "Otra potencia", detalle: "introduce los kW", kw: null },
];

function formatoDuracion(horas) {
  const totalMin = Math.round(horas * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function formatoHora(date) {
  return date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [ahora, setAhora] = useState(new Date());
  const [actual, setActual] = useState(30);
  const [objetivo, setObjetivo] = useState(100);
  const [cargadorId, setCargadorId] = useState("wallbox11");
  const [kwCustom, setKwCustom] = useState(6);
  // Hora de inicio: null = "ahora" (sigue al reloj); si el usuario la edita, se fija
  const [inicioManual, setInicioManual] = useState(null); // formato "HH:MM"

  // Reloj vivo (se actualiza cada 30 s)
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const cargador = CARGADORES.find((c) => c.id === cargadorId);
  const potencia = cargador.kw ?? Math.max(0.1, Number(kwCustom) || 0.1);
  const potenciaEfectiva = Math.min(potencia, 11); // el S05 admite máx. 11 kW en AC

  // Construye la fecha de inicio a partir de la hora manual (si ya ha pasado hoy, se asume mañana)
  const inicio = useMemo(() => {
    if (!inicioManual) return ahora;
    const [h, m] = inicioManual.split(":").map(Number);
    const d = new Date(ahora);
    d.setHours(h, m, 0, 0);
    if (d.getTime() < ahora.getTime() - 60000) d.setDate(d.getDate() + 1);
    return d;
  }, [inicioManual, ahora]);

  const inicioEsManana = inicioManual && inicio.getDate() !== ahora.getDate();

  const calculo = useMemo(() => {
    const delta = Math.max(0, objetivo - actual);
    const energia = (BATERIA_KWH * delta) / 100; // kWh que entran en la batería
    let horas = energia / (potenciaEfectiva * EFICIENCIA_AC);
    // Equilibrado de celdas LFP al llegar al 100 %
    const balanceo = objetivo >= 99 && delta > 0 ? 10 / 60 : 0;
    horas += balanceo;
    const fin = new Date(inicio.getTime() + horas * 3600 * 1000);
    const cruzaDia = fin.getDate() !== inicio.getDate();
    return { delta, energia, horas, fin, cruzaDia, balanceo };
  }, [actual, objetivo, potenciaEfectiva, inicio]);

  const pctBloqueado = potencia > 11;

  return (
    <div className="min-h-screen" style={{ background: "#0E1B24", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap');
        input[type=range] { -webkit-appearance: none; appearance: none; height: 6px; border-radius: 3px; outline: none; width: 100%; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 28px; height: 28px; border-radius: 50%; background: #fff; border: 4px solid #35D0A5; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.4); }
        .range-obj::-webkit-slider-thumb { border-color: #4FB8FF; }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
      `}</style>

      <div className="max-w-md mx-auto px-5 pb-10 pt-8">
        {/* Cabecera */}
        <p className="text-xs tracking-widest uppercase" style={{ color: "#5E7A8A" }}>Deepal S05 · Batería LFP 68,8 kWh</p>
        <h1 className="text-2xl font-bold text-white mt-1 mb-6">Calculadora de carga</h1>

        {/* Gauge de batería: actual → objetivo */}
        <div className="rounded-2xl p-5 mb-5" style={{ background: "#152836" }}>
          <div className="flex justify-between text-white mb-3">
            <div>
              <p className="text-xs" style={{ color: "#5E7A8A" }}>Ahora</p>
              <p className="text-3xl font-bold" style={{ color: "#35D0A5" }}>{actual}%</p>
            </div>
            <div className="text-right">
              <p className="text-xs" style={{ color: "#5E7A8A" }}>Objetivo</p>
              <p className="text-3xl font-bold" style={{ color: "#4FB8FF" }}>{objetivo}%</p>
            </div>
          </div>

          {/* Barra con tramo de carga */}
          <div className="h-4 rounded-full relative overflow-hidden mb-5" style={{ background: "#0E1B24" }}>
            <div className="absolute top-0 bottom-0 rounded-full" style={{ left: 0, width: `${actual}%`, background: "#35D0A5" }} />
            <div className="absolute top-0 bottom-0" style={{ left: `${actual}%`, width: `${Math.max(0, objetivo - actual)}%`, background: "linear-gradient(90deg, #35D0A5, #4FB8FF)", opacity: 0.55, transition: "all .2s" }} />
          </div>

          <label className="text-xs block mb-1" style={{ color: "#5E7A8A" }}>Porcentaje actual</label>
          <input type="range" min="0" max="100" value={actual} style={{ background: "#0E1B24" }}
            onChange={(e) => { const v = +e.target.value; setActual(v); if (v > objetivo) setObjetivo(v); }} />

          <label className="text-xs block mb-1 mt-4" style={{ color: "#5E7A8A" }}>Porcentaje objetivo</label>
          <input type="range" min="0" max="100" value={objetivo} className="range-obj" style={{ background: "#0E1B24" }}
            onChange={(e) => { const v = +e.target.value; setObjetivo(v); if (v < actual) setActual(v); }} />
        </div>

        {/* Selector de cargador */}
        <div className="rounded-2xl p-5 mb-5" style={{ background: "#152836" }}>
          <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "#5E7A8A" }}>Cargador</p>
          <div className="grid grid-cols-1 gap-2">
            {CARGADORES.map((c) => (
              <button key={c.id} onClick={() => setCargadorId(c.id)}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-left"
                style={{
                  background: cargadorId === c.id ? "#1E3D52" : "transparent",
                  border: `1px solid ${cargadorId === c.id ? "#4FB8FF" : "#22384A"}`,
                }}>
                <div>
                  <p className="text-white text-sm font-medium">{c.nombre}</p>
                  <p className="text-xs" style={{ color: "#5E7A8A" }}>{c.detalle}</p>
                </div>
                <span className="text-sm font-bold" style={{ color: "#4FB8FF" }}>{c.kw ? `${c.kw} kW` : "—"}</span>
              </button>
            ))}
          </div>
          {cargadorId === "custom" && (
            <div className="mt-3">
              <label className="text-xs block mb-1" style={{ color: "#5E7A8A" }}>Potencia (kW)</label>
              <input type="number" min="0.5" max="22" step="0.1" value={kwCustom}
                onChange={(e) => setKwCustom(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-white text-lg"
                style={{ background: "#0E1B24", border: "1px solid #22384A" }} />
              {pctBloqueado && (
                <p className="text-xs mt-2" style={{ color: "#F5B84F" }}>El S05 limita la carga AC a 11 kW: se calcula con 11 kW.</p>
              )}
            </div>
          )}
        </div>

        {/* Resultado */}
        <div className="rounded-2xl p-6" style={{ background: "linear-gradient(135deg, #16405A, #113048)", border: "1px solid #2A5B7A" }}>
          {calculo.delta === 0 ? (
            <p className="text-white text-center py-4">La batería ya está en el objetivo. Nada que cargar. ⚡</p>
          ) : (
            <>
              <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "#7FB3CC" }}>Tiempo de carga</p>
              <p className="text-5xl font-bold text-white mb-4">{formatoDuracion(calculo.horas)}</p>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,.06)" }}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs" style={{ color: "#7FB3CC" }}>Inicio de carga</p>
                    {inicioManual && (
                      <button onClick={() => setInicioManual(null)}
                        className="text-xs font-bold rounded-full px-2 py-0.5"
                        style={{ background: "rgba(79,184,255,.18)", color: "#4FB8FF" }}>
                        Ahora
                      </button>
                    )}
                  </div>
                  <input type="time"
                    value={inicioManual ?? `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`}
                    onChange={(e) => setInicioManual(e.target.value || null)}
                    className="w-full text-xl font-bold text-white bg-transparent"
                    style={{ colorScheme: "dark", border: "none", outline: "none" }} />
                  <p className="text-xs" style={{ color: "#7FB3CC" }}>
                    {inicioManual ? (inicioEsManana ? "mañana" : "hoy") : "hora actual"}
                  </p>
                </div>
                <div className="rounded-xl p-3" style={{ background: "rgba(53,208,165,.12)", border: "1px solid #35D0A5" }}>
                  <p className="text-xs mb-1" style={{ color: "#35D0A5" }}>Fin de carga</p>
                  <p className="text-xl font-bold" style={{ color: "#35D0A5" }}>
                    {formatoHora(calculo.fin)}{calculo.cruzaDia ? " (+1 día)" : ""}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: "#7FB3CC" }}>
                {calculo.energia.toFixed(1)} kWh a {potenciaEfectiva} kW · incluye ~10 % de pérdidas AC
                {calculo.balanceo > 0 ? " y 10 min de equilibrado de celdas al 100 %" : ""}.
                Programa en el coche: inicio a las <span className="font-bold text-white">{formatoHora(inicio)}</span> y fin a las <span className="font-bold text-white">{formatoHora(calculo.fin)}</span>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
