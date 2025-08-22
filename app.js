// ====== CONFIG ======
const CLASS_MINUTES    = 30;
const PROF_MAX_ALUMNOS = 5;
const RANDOM_VALUE     = "__random__";
const DEFAULT_HORSES   = ["Relámpago","Estrella","Tormenta"];

// ====== STORAGE (LS) ======
const getTurnos = () => { try { return JSON.parse(localStorage.getItem("turnos")) || []; } catch { return []; } };
const setTurnos = (t) => localStorage.setItem("turnos", JSON.stringify(t));

const getCaballos = () => {
  try {
    let c = JSON.parse(localStorage.getItem("caballos"));
    if (!Array.isArray(c) || c.length === 0) { c = DEFAULT_HORSES.slice(); setCaballos(c); }
    return c;
  } catch {
    const def = DEFAULT_HORSES.slice(); setCaballos(def); return def;
  }
};
const setCaballos = (arr) => localStorage.setItem("caballos", JSON.stringify(arr));

const getBloqueos = () => { try { return JSON.parse(localStorage.getItem("bloqueos")) || []; } catch { return []; } };
const getAusencias = () => { try { return JSON.parse(localStorage.getItem("ausencias")) || []; } catch { return []; } };

// ====== TIME / UTILS ======
const toDateTime = (f, h) => { const [y,m,d] = f.split("-").map(Number); const [hh,mm] = h.split(":").map(Number); return new Date(y, m-1, d, hh, mm, 0, 0); };
const addMinutes = (date, mins) => new Date(date.getTime() + mins*60000);
const overlap = (aS,aE,bS,bE) => aS < bE && bS < aE;
const fmtHora = (d) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
const rangeStr = (f,h) => { const s=toDateTime(f,h), e=addMinutes(s,CLASS_MINUTES); return `${fmtHora(s)}–${fmtHora(e)}`; };
const formatearFecha = (f) => { const [y,m,d]=f.split("-"); return `${d}/${m}/${y}`; };
const dayOf = (f) => { const [y,m,d]=f.split("-").map(Number); return new Date(y,m-1,d).getDay(); }; // 0=Dom
const isSunday = (f) => dayOf(f)===0;
const isSaturday = (f) => dayOf(f)===6;
const parseHM = (h) => { const [H,M]=h.split(":").map(Number); return H*60+M; };
const isPastSlot = (f,h) => {
  const now=new Date(); const s=toDateTime(f,h);
  return s < now && !(s.toDateString()===now.toDateString());
};

// Ventanas válidas
const isWithinAllowedWindow = (f,h) => {
  const mins = parseHM(h), dow=dayOf(f);
  const morning = mins >= 480 && mins <= 690;    // 08:00–11:30 (último inicio 11:30)
  const afternoon = mins >= 960 && mins <= 1170; // 16:00–19:30 (último inicio 19:30)
  if (dow===0) return false;            // domingo
  if (dow===6) return morning;          // sábado
  return morning || afternoon;          // lun–vie
};

// ====== REGLAS NEGOCIO ======
const horseConflict = (turnos, caballo, f, h) => {
  if (!caballo) return false;
  const s=toDateTime(f,h), e=addMinutes(s,CLASS_MINUTES);
  return turnos.some(t => t.caballo===caballo && overlap(s,e,toDateTime(t.fecha,t.hora), addMinutes(toDateTime(t.fecha,t.hora), CLASS_MINUTES)));
};

const professorCapacityFull = (turnos, prof, f, h) => {
  const s=toDateTime(f,h), e=addMinutes(s,CLASS_MINUTES);
  const n = turnos.filter(t => t.profesor===prof && overlap(s,e,toDateTime(t.fecha,t.hora), addMinutes(toDateTime(t.fecha,t.hora), CLASS_MINUTES))).length;
  return n >= PROF_MAX_ALUMNOS;
};

const studentOverlap = (turnos, alumno, f, h) => {
  const s=toDateTime(f,h), e=addMinutes(s,CLASS_MINUTES);
  return turnos.some(t => t.nombre.toLowerCase()===alumno.toLowerCase() && overlap(s,e,toDateTime(t.fecha,t.hora), addMinutes(toDateTime(t.fecha,t.hora), CLASS_MINUTES)));
};

const isProfessorDayOff = (f, prof) => getAusencias().some(a => a.fecha===f && a.profesor===prof);

// Validación integral
const validateSlot = (f,h,prof,toast,showBloqueoAviso,showAusenciaAviso) => {
  if (getBloqueos().includes(f)) {
    if (showBloqueoAviso) showBloqueoAviso(true);
    toast("Ese día no hay clases (bloqueado por administración) ❌","error");
    return false;
  }
  if (isProfessorDayOff(f, prof)){
    if (showAusenciaAviso) showAusenciaAviso(true);
    toast("El profesor seleccionado no da clases ese día ❌","error");
    return false;
  }
  if (isSunday(f)) { toast("No se puede reservar domingos ❌","error"); return false; }
  if (!isWithinAllowedWindow(f,h)) {
    const dow = dayOf(f);
    toast(dow===6 ? "Sáb: 08:00–12:00 (últ. inicio 11:30) ❌" : "Horarios: 08–12 (≤11:30) y 16–20 (≤19:30) ❌","error");
    return false;
  }
  if (isSaturday(f) && parseHM(h)>690) { toast("Sáb: última clase inicia 11:30 ❌","error"); return false; }
  if (isPastSlot(f,h)) { toast("No se permiten turnos en el pasado ❌","error"); return false; }
  return true;
};

// ====== UI ======
document.addEventListener("DOMContentLoaded", () => {
  const mensaje = document.getElementById("mensaje");
  const bloqueoAviso = document.getElementById("bloqueoAviso");
  const ausenciaAviso = document.getElementById("ausenciaAviso");

  const toast = (msg, type="exito") => {
    mensaje.textContent = msg;
    mensaje.className = `toast ${type==="error"?"error":"exito"}`;
    mensaje.style.display = "block";
    clearTimeout(toast.__t);
    toast.__t = setTimeout(()=> mensaje.style.display="none", 3000);
  };
  const setBloqueoAviso = (visible) => bloqueoAviso && (bloqueoAviso.style.display = visible ? "block" : "none");
  const setAusenciaAviso = (visible) => ausenciaAviso && (ausenciaAviso.style.display = visible ? "block" : "none");

  const listaTurnos = document.getElementById("listaTurnos");
  const sinTurnos = document.getElementById("sinTurnos");
  const fechaInput = document.getElementById("fecha");
  const horaInput  = document.getElementById("hora");
  const caballoSelect = document.getElementById("caballo");
  const profesorSelect = document.getElementById("profesor");

  // Render caballos (incluye aleatorio)
  const renderCaballoSelect = () => {
    const horses = getCaballos();
    caballoSelect.innerHTML = "";
    const options = [
      {v:"", l:"Seleccionar"},
      {v:RANDOM_VALUE, l:"Aleatorio (disponible)"},
      ...horses.map(h=>({v:h, l:h}))
    ];
    options.forEach(o=>{
      const opt=document.createElement("option");
      opt.value=o.v; opt.textContent=o.l;
      caballoSelect.appendChild(opt);
    });
  };

  // Render lista de turnos
  const renderUserList = () => {
    const turnos = getTurnos().sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
    listaTurnos.innerHTML = "";
    if (!turnos.length){ sinTurnos.style.display="block"; return; }
    sinTurnos.style.display="none";
    turnos.forEach(t=>{
      const li=document.createElement("li");
      li.innerHTML = `
        <span><strong>${t.nombre}</strong> · ${t.profesor} · Caballo: <strong>${t.caballo||"(sin asignar)"}</strong><br/>
        ${formatearFecha(t.fecha)} — ${rangeStr(t.fecha,t.hora)}</span>
        <button class="btn warn">Cancelar</button>`;
      li.querySelector("button").addEventListener("click", ()=> {
        setTurnos(getTurnos().filter(x=>x.id!==t.id));
        renderUserList();
        toast("Turno cancelado ❌","error");
      });
      listaTurnos.appendChild(li);
    });
  };

  // Fecha mínima hoy
  (function setMinDateToday(){
    const n=new Date(); const y=n.getFullYear(), m=String(n.getMonth()+1).padStart(2,"0"), d=String(n.getDate()).padStart(2,"0");
    fechaInput.min = `${y}-${m}-${d}`;
  })();

  function reevaluateWarnings(){
    const f = fechaInput.value;
    const p = profesorSelect.value;
    setBloqueoAviso(f && getBloqueos().includes(f));
    setAusenciaAviso(f && p && isProfessorDayOff(f,p));
  }

  fechaInput.addEventListener("change", ()=>{
    const f=fechaInput.value; if(!f) return;
    reevaluateWarnings();

    if (isSunday(f)){
      toast("No se puede seleccionar domingo","error");
      fechaInput.value="";
      return;
    }
    // Si es hoy, hora mínima ahora (redondeada a 30’)
    const now=new Date();
    const ymd=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
    if (f===ymd){
      let H=now.getHours(), M=now.getMinutes();
      const rounded = M%30===0 ? M : M + (30 - (M%30));
      if (rounded===60){ H+=1; M=0; } else { M=rounded; }
      horaInput.min = `${String(H).padStart(2,"0")}:${String(M).padStart(2,"0")}`;
    } else {
      horaInput.min = "00:00";
    }
  });

  profesorSelect.addEventListener("change", reevaluateWarnings);

  horaInput.addEventListener("change", ()=>{
    const f=fechaInput.value, h=horaInput.value; if(!f||!h) return;
    reevaluateWarnings();
    if (getBloqueos().includes(f)) { toast("Ese día está bloqueado por administración.","error"); horaInput.value=""; return; }
    if (profesorSelect.value && isProfessorDayOff(f, profesorSelect.value)) { toast("Ese profesor no da clases ese día.","error"); horaInput.value=""; return; }
    if (!isWithinAllowedWindow(f,h)){ toast(isSaturday(f)?"Sáb: 08–12 (≤11:30)":"Horarios: 08–12 (≤11:30) y 16–20 (≤19:30)","error"); horaInput.value=""; return; }
    if (isSaturday(f) && parseHM(h)>690){ toast("Sáb: última clase inicia 11:30","error"); horaInput.value=""; }
  });

  // Reservar
  document.getElementById("turnoForm").addEventListener("submit", (e)=>{
    e.preventDefault();
    const nombre = document.getElementById("nombre").value.trim();
    const profesor = profesorSelect.value;
    const fecha = fechaInput.value;
    const hora  = horaInput.value;
    const telefono = (document.getElementById("telefono").value || "").trim();
    let caballo = caballoSelect.value;

    if (!telefono){
      toast("Ingresá tu WhatsApp (obligatorio) ❌","error");
      return;
    }

    if (!validateSlot(fecha, hora, profesor, toast, setBloqueoAviso, setAusenciaAviso)) return;

    const turnos = getTurnos();

    if (caballo === RANDOM_VALUE){
      const horses = getCaballos();
      const free = horses.filter(x => !horseConflict(turnos, x, fecha, hora));
      if (!free.length) return toast("No hay caballos disponibles en ese horario ❌","error");
      caballo = free[Math.floor(Math.random()*free.length)];
    }

    if (horseConflict(turnos, caballo, fecha, hora))         return toast("Ese caballo ya está ocupado en esa franja ❌","error");
    if (professorCapacityFull(turnos, profesor, fecha, hora)) return toast("Cupo del profesor lleno (máx. 5) ❌","error");
    if (studentOverlap(turnos, nombre, fecha, hora))         return toast("Ese alumno ya tiene una reserva superpuesta ❌","error");

    const turno = { id: Date.now(), nombre, caballo, profesor, fecha, hora, telefono };
    setTurnos([...turnos, turno]);
    e.target.reset(); setBloqueoAviso(false); setAusenciaAviso(false);
    renderUserList(); toast(`Turno reservado ✅ (Caballo: ${caballo})`,"exito");
  });

  // Init
  renderCaballoSelect();
  renderUserList();
  setBloqueoAviso(false);
  setAusenciaAviso(false);
});
