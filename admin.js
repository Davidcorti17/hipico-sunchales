// ====== CONFIG ======
const ADMIN_PASSWORD = "admin123";
const CLASS_MINUTES   = 30;
const PROF_MAX_ALUMNOS = 5;
const RANDOM_VALUE = "__random__";
const DEFAULT_HORSES = ["Relámpago","Estrella","Tormenta"];

// ====== STORAGE ======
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
const setBloqueos = (arr) => localStorage.setItem("bloqueos", JSON.stringify(arr));

// Ausencias por profesor: [{fecha, profesor}]
const getAusencias = () => { try { return JSON.parse(localStorage.getItem("ausencias")) || []; } catch { return []; } };
const setAusencias = (arr) => localStorage.setItem("ausencias", JSON.stringify(arr));

// Notificaciones pendientes (solo WhatsApp)
// [{idTurno, nombre, profesor, fecha, hora, caballo, telefono, motivo, origen}]
const getNotifs = () => { try { return JSON.parse(localStorage.getItem("notifs")) || []; } catch { return []; } };
const setNotifs = (arr) => localStorage.setItem("notifs", JSON.stringify(arr));

// ====== TIME UTILS ======
const toDateTime = (f, h) => { const [y,m,d] = f.split("-").map(Number); const [hh,mm] = h.split(":").map(Number); return new Date(y, m-1, d, hh, mm, 0, 0); };
const addMinutes = (date, mins) => new Date(date.getTime() + mins*60000);
const overlap = (aS,aE,bS,bE) => aS < bE && bS < aE;
const fmtHora = (d) => `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
const rangeStr = (f,h) => { const s=toDateTime(f,h), e=addMinutes(s,CLASS_MINUTES); return `${fmtHora(s)}–${fmtHora(e)}`; };
const formatearFecha = (f) => { const [y,m,d]=f.split("-"); return `${d}/${m}/${y}`; };
const toYMD = (d)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dayOf = (f) => { const [y,m,d]=f.split("-").map(Number); return new Date(y,m-1,d).getDay(); }; // 0=Dom
const isSaturday = (f) => dayOf(f)===6;
const parseHM = (h) => { const [H,M]=h.split(":").map(Number); return H*60+M; };
const nowDT = () => new Date();

// Ventanas válidas (mismas reglas que en app.js)
const isWithinAllowedWindow = (f,h) => {
  const mins = parseHM(h), dow=dayOf(f);
  const morning = mins >= 480 && mins <= 690;    // 08:00–11:30
  const afternoon = mins >= 960 && mins <= 1170; // 16:00–19:30
  if (dow===0) return false;            // domingo
  if (dow===6) return morning;          // sábado
  return morning || afternoon;          // lun–vie
};
const isPastSlot = (f,h) => {
  const n = nowDT();
  const [Y,M,D]=f.split("-").map(Number);
  const [hh,mm]=h.split(":").map(Number);
  const s=new Date(Y,M-1,D,hh,mm);
  return s < n && s.toDateString()!==n.toDateString();
};

// ====== UI BOOTSTRAP ======
document.addEventListener("DOMContentLoaded", () => {
  const mensaje = document.getElementById("mensaje");
  const toast = (msg, type="exito") => {
    mensaje.textContent = msg;
    mensaje.className = `toast ${type==="error"?"error":"exito"}`;
    mensaje.style.display = "block";
    clearTimeout(toast.__t);
    toast.__t = setTimeout(()=> mensaje.style.display="none", 3000);
  };

  // Login
  const adminLogin = document.getElementById("adminLogin");
  const adminContent = document.getElementById("adminContent");
  const claveAdmin = document.getElementById("claveAdmin");
  const btnIngresar = document.getElementById("btnIngresar");

  // Filtros
  const filtroProfesor = document.getElementById("filtroProfesor");
  const filtroTipoFecha = document.getElementById("filtroTipoFecha");
  const filtroDia = document.getElementById("filtroDia");
  const filtroSemana = document.getElementById("filtroSemana");
  const filtroMes = document.getElementById("filtroMes");
  const filtroCaballo = document.getElementById("filtroCaballo");
  const filtroAlumno = document.getElementById("filtroAlumno");

  const btnHoy = document.getElementById("btnHoy");
  const btnSemana = document.getElementById("btnSemana");
  const btnMes = document.getElementById("btnMes");

  const btnLimpiarFiltros = document.getElementById("btnLimpiarFiltros");
  const btnExportarCSV = document.getElementById("btnExportarCSV");
  const btnVaciarTodo  = document.getElementById("btnVaciarTodo");
  const tablaAdminBody = document.getElementById("tablaAdminBody");
  const adminVacio = document.getElementById("adminVacio");

  // Caballos
  const nuevoCaballo = document.getElementById("nuevoCaballo");
  const btnAgregarCaballo = document.getElementById("btnAgregarCaballo");
  const listaCaballos = document.getElementById("listaCaballos");

  // Reglas
  const rrProfesor = document.getElementById("rrProfesor");
  const rrAlumno   = document.getElementById("rrAlumno");
  const rrDia      = document.getElementById("rrDia");
  const rrHora     = document.getElementById("rrHora");
  const rrDesde    = document.getElementById("rrDesde");
  const rrHasta    = document.getElementById("rrHasta");
  const rrCaballo  = document.getElementById("rrCaballo");
  const btnProgramarRegla = document.getElementById("btnProgramarRegla");

  // Bloqueos
  const bloqueoFecha = document.getElementById("bloqueoFecha");
  const btnAgregarBloqueo = document.getElementById("btnAgregarBloqueo");
  const listaBloqueos = document.getElementById("listaBloqueos");
  const sinBloqueos = document.getElementById("sinBloqueos");

  // Ausencias
  const ausenciaFecha = document.getElementById("ausenciaFecha");
  const ausCarolina = document.getElementById("ausCarolina");
  const ausDaniel = document.getElementById("ausDaniel");
  const btnAplicarAusencia = document.getElementById("btnAplicarAusencia");
  const listaAusencias = document.getElementById("listaAusencias");
  const sinAusencias = document.getElementById("sinAusencias");

  // Notificaciones
  const notifsWrap = document.getElementById("notifsWrap");
  const sinNotifs = document.getElementById("sinNotifs");
  const btnExportarNotifs = document.getElementById("btnExportarNotifs");
  const btnVaciarNotifs = document.getElementById("btnVaciarNotifs");

  // Login
  btnIngresar.addEventListener("click", ()=>{
    if (claveAdmin.value===ADMIN_PASSWORD){
      adminLogin.classList.add("hidden");
      adminContent.classList.remove("hidden");
      renderCaballosUI();
      renderBloqueosUI();
      renderAusenciasUI();
      renderAdminTable();
      renderNotifs();
      toast("Acceso admin 🔑","exito");
      if (typeof window.__showAdminView === 'function'){ window.__showAdminView(location.hash); }
    } else {
      toast("Clave incorrecta","error");
    }
  });

  // ======= Caballos UI + CRUD =======
  function renderCaballosUI(){
    const horses = getCaballos();

    // Chips con botón quitar
    listaCaballos.innerHTML = "";
    horses.forEach(h => {
      const tag=document.createElement("span");
      tag.className="tag";
      tag.textContent=h;

      const btnQuitar=document.createElement("button");
      btnQuitar.className="btn ghost";
      btnQuitar.style.marginLeft="8px";
      btnQuitar.textContent="❌ Quitar";
      btnQuitar.addEventListener("click", ()=> quitarCaballo(h));

      const wrap=document.createElement("span");
      wrap.appendChild(tag); wrap.appendChild(btnQuitar);
      listaCaballos.appendChild(wrap);
    });

    // Selector reglas
    rrCaballo.innerHTML = "";
    [{v:"",l:"(sin asignar)"},{v:RANDOM_VALUE,l:"Aleatorio (disponible)"}, ...horses.map(h=>({v:h,l:h}))].forEach(o=>{
      const opt=document.createElement("option"); opt.value=o.v; opt.textContent=o.l; rrCaballo.appendChild(opt);
    });

    // Filtro por caballo
    filtroCaballo.innerHTML = "";
    const filtroOpts = [{v:"__all__", l:"Todos los caballos"}, ...horses.map(h=>({v:h, l:h})), {v:"__none__", l:"(sin asignar)"}];
    filtroOpts.forEach(o=>{
      const opt=document.createElement("option"); opt.value=o.v; opt.textContent=o.l; filtroCaballo.appendChild(opt);
    });
  }

  btnAgregarCaballo.addEventListener("click", ()=>{
    const name=(nuevoCaballo.value||"").trim();
    if(!name) return toast("Ingresá un nombre","error");
    const list=getCaballos();
    if (list.some(c=>c.toLowerCase()===name.toLowerCase())) return toast("Ese caballo ya existe","error");
    setCaballos([...list, name]);
    nuevoCaballo.value="";
    renderCaballosUI(); renderAdminTable();
    toast("Caballo agregado ✅","exito");
  });

  function quitarCaballo(nombreCaballo){
    if (!confirm(`¿Quitar el caballo "${nombreCaballo}"? Se cancelarán turnos futuros asociados.`)) return;

    // 1) Remover caballo del catálogo
    const list = getCaballos().filter(c => c !== nombreCaballo);
    setCaballos(list);

    // 2) Cancelar turnos futuros con ese caballo y generar notificaciones
    const now = nowDT();
    const turnos = getTurnos();
    const futurosConCaballo = turnos.filter(t => t.caballo === nombreCaballo && toDateTime(t.fecha, t.hora) >= now);

    if (futurosConCaballo.length){
      // Removerlos de la agenda
      const restantes = turnos.filter(t => !(t.caballo === nombreCaballo && toDateTime(t.fecha, t.hora) >= now));
      setTurnos(restantes);

      // Notifs
      const notifs = getNotifs();
      futurosConCaballo.forEach(t=>{
        notifs.push({
          idTurno: t.id,
          nombre: t.nombre,
          profesor: t.profesor,
          fecha: t.fecha,
          hora: t.hora,
          caballo: t.caballo || "",
          telefono: t.telefono || "",
          motivo: `Caballo eliminado del sistema (${nombreCaballo})`,
          origen: "caballo_eliminado"
        });
      });
      setNotifs(notifs);
      renderNotifs();
    }

    renderCaballosUI();
    renderAdminTable();
    toast(`Caballo "${nombreCaballo}" quitado. ${futurosConCaballo.length} turno(s) cancelado(s).`,"exito");
  }

  // ====== BLOQUEOS GLOBALES ======
  function renderBloqueosUI(){
    const blocks = getBloqueos().slice().sort();
    listaBloqueos.innerHTML = "";
    if (!blocks.length){ sinBloqueos.style.display="block"; return; }
    sinBloqueos.style.display="none";
    blocks.forEach(f=>{
      const tag=document.createElement("span");
      tag.className="tag";
      tag.textContent = formatearFecha(f);
      const btn = document.createElement("button");
      btn.className="btn ghost";
      btn.style.marginLeft = "8px";
      btn.textContent = "Quitar";
      btn.addEventListener("click", ()=>{
        const rest = getBloqueos().filter(x=>x!==f);
        setBloqueos(rest);
        renderBloqueosUI();
        toast(`Día desbloqueado: ${formatearFecha(f)} ✅`,"exito");
      });
      const wrap=document.createElement("span");
      wrap.appendChild(tag); wrap.appendChild(btn);
      listaBloqueos.appendChild(wrap);
    });
  }

  btnAgregarBloqueo.addEventListener("click", ()=>{
    const f = bloqueoFecha.value;
    if (!f) return toast("Elegí una fecha para bloquear.","error");
    const today = new Date(); today.setHours(0,0,0,0);
    const [y,m,d]=f.split("-").map(Number);
    const sel = new Date(y,m-1,d);
    if (sel < today) return toast("No se puede bloquear una fecha pasada.","error");

    const blocks = getBloqueos();
    if (blocks.includes(f)) return toast("Ese día ya está bloqueado.","error");

    setBloqueos([...blocks, f]);
    renderBloqueosUI();
    toast(`Día bloqueado: ${formatearFecha(f)} ✅`,"exito");
  });

  // ====== AUSENCIAS POR PROFESOR ======
  function renderAusenciasUI(){
    const aus = getAusencias().slice().sort((a,b)=>(a.fecha+a.profesor).localeCompare(b.fecha+b.profesor));
    listaAusencias.innerHTML = "";
    if (!aus.length){ sinAusencias.style.display="block"; return; }
    sinAusencias.style.display="none";
    aus.forEach(a=>{
      const tag=document.createElement("span");
      tag.className="tag";
      tag.textContent = `${formatearFecha(a.fecha)} — ${a.profesor}`;
      const btn = document.createElement("button");
      btn.className="btn ghost"; btn.style.marginLeft="8px"; btn.textContent="Quitar";
      btn.addEventListener("click", ()=>{
        const rest = getAusencias().filter(x=> !(x.fecha===a.fecha && x.profesor===a.profesor));
        setAusencias(rest);
        renderAusenciasUI();
        toast(`Ausencia quitada: ${a.profesor} · ${formatearFecha(a.fecha)} ✅`,"exito");
      });
      const wrap=document.createElement("span");
      wrap.appendChild(tag); wrap.appendChild(btn);
      listaAusencias.appendChild(wrap);
    });
  }

  btnAplicarAusencia.addEventListener("click", ()=>{
    const f = ausenciaFecha.value;
    const ps = [];
    if (ausCarolina.checked) ps.push("Carolina");
    if (ausDaniel.checked) ps.push("Daniel");
    if (!f) return toast("Elegí la fecha.","error");
    if (!ps.length) return toast("Seleccioná al menos un profesor.","error");

    const today = new Date(); today.setHours(0,0,0,0);
    const [y,m,d]=f.split("-").map(Number);
    const sel = new Date(y,m-1,d);
    if (sel < today) return toast("No se puede asignar ausencia en una fecha pasada.","error");

    // Registrar ausencias
    let aus = getAusencias();
    ps.forEach(p=>{
      if (!aus.some(x=>x.fecha===f && x.profesor===p)) aus.push({fecha:f, profesor:p});
    });
    setAusencias(aus);
    renderAusenciasUI();

    // Cancelar turnos afectados + notificaciones
    let turnos = getTurnos();
    const afectados = turnos.filter(t => t.fecha===f && ps.includes(t.profesor));
    if (afectados.length){
      turnos = turnos.filter(t => !(t.fecha===f && ps.includes(t.profesor)));
      setTurnos(turnos);

      const notifs = getNotifs();
      afectados.forEach(t=>{
        notifs.push({
          idTurno: t.id,
          nombre: t.nombre,
          profesor: t.profesor,
          fecha: t.fecha,
          hora: t.hora,
          caballo: t.caballo || "",
          telefono: t.telefono || "",
          motivo: `Ausencia de ${t.profesor} el ${formatearFecha(t.fecha)}`,
          origen: "ausencia"
        });
      });
      setNotifs(notifs);
      renderNotifs();
      renderAdminTable();
      toast(`Se cancelaron ${afectados.length} turno(s) y se generaron notificaciones.`,`exito`);
    } else {
      toast("Ausencia aplicada. No había turnos que cancelar.","exito");
    }
  });

  // ====== FILTROS + TABLA ======
  function fechaEnRangoPorFiltro(t) {
    const tipo = filtroTipoFecha.value;
    if (tipo === "__all__") return true;

    if (tipo === "dia") {
      const f = filtroDia.value;
      return f ? t.fecha === f : true;
    }

    if (tipo === "semana") {
      const base = filtroSemana.value;
      if (!base) return true;
      const b = new Date(base);
      const day = b.getDay();
      const deltaToMonday = (day + 6) % 7;
      const start = new Date(b); start.setDate(b.getDate() - deltaToMonday);
      const end = new Date(start); end.setDate(start.getDate() + 6);

      const [y, m, d] = t.fecha.split("-").map(Number);
      const dt = new Date(y, m-1, d);
      start.setHours(0,0,0,0); end.setHours(23,59,59,999); dt.setHours(12,0,0,0);

      return dt >= start && dt <= end;
    }

    if (tipo === "mes") {
      const mm = filtroMes.value;
      return mm ? t.fecha.startsWith(mm) : true;
    }

    return true;
  }

  function pasaFiltros(t) {
    if (filtroProfesor.value !== "__all__" && t.profesor !== filtroProfesor.value) return false;

    const cab = filtroCaballo.value;
    if (cab !== "__all__") {
      if (cab === "__none__") {
        if (t.caballo && t.caballo.trim() !== "") return false;
      } else {
        if (t.caballo !== cab) return false;
      }
    }

    const q = (filtroAlumno.value || "").trim().toLowerCase();
    if (q && !t.nombre.toLowerCase().includes(q)) return false;

    if (!fechaEnRangoPorFiltro(t)) return false;

    return true;
  }

  function renderAdminTable(){
    let turnos = getTurnos().filter(pasaFiltros);
    turnos.sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));

    tablaAdminBody.innerHTML = "";
    if (!turnos.length){ adminVacio.style.display="block"; return; }
    adminVacio.style.display="none";

    turnos.forEach(t=>{
      const tr=document.createElement("tr");
      tr.innerHTML = `
        <td>${t.nombre}</td>
        <td>${t.profesor}</td>
        <td>${t.caballo && t.caballo.trim()!=="" ? t.caballo : "(sin asignar)"}</td>
        <td>${formatearFecha(t.fecha)}</td>
        <td>${rangeStr(t.fecha,t.hora)}</td>
        <td><button class="btn ghost">Eliminar</button></td>`;
      tr.querySelector("button").addEventListener("click", ()=>{
        setTurnos(getTurnos().filter(x=>x.id!==t.id));
        renderAdminTable();
        toast("Turno eliminado 🗑️","exito");
      });
      tablaAdminBody.appendChild(tr);
    });
  }

  function actualizarControlesFecha() {
    const tipo = filtroTipoFecha.value;
    filtroDia.style.display = (tipo === "dia") ? "" : "none";
    filtroSemana.style.display = (tipo === "semana") ? "" : "none";
    filtroMes.style.display = (tipo === "mes") ? "" : "none";
  }

  [filtroProfesor, filtroTipoFecha, filtroDia, filtroSemana, filtroMes, filtroCaballo, filtroAlumno]
    .forEach(el => el.addEventListener("input", ()=>{ actualizarControlesFecha(); renderAdminTable(); }));

  btnLimpiarFiltros.addEventListener("click", ()=>{
    filtroProfesor.value="__all__";
    filtroTipoFecha.value="__all__";
    filtroDia.value=""; filtroSemana.value=""; filtroMes.value="";
    filtroCaballo.value="__all__";
    filtroAlumno.value="";
    actualizarControlesFecha();
    renderAdminTable();
  });

  btnHoy.addEventListener("click", ()=>{
    const now = new Date();
    filtroTipoFecha.value = "dia";
    filtroDia.value = toYMD(now);
    actualizarControlesFecha();
    renderAdminTable();
  });
  btnSemana.addEventListener("click", ()=>{
    const now = new Date();
    filtroTipoFecha.value = "semana";
    filtroSemana.value = toYMD(now);
    actualizarControlesFecha();
    renderAdminTable();
  });
  btnMes.addEventListener("click", ()=>{
    const now = new Date();
    filtroTipoFecha.value = "mes";
    filtroMes.value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
    actualizarControlesFecha();
    renderAdminTable();
  });

  // ===== Notificaciones (solo WhatsApp) =====
  function buildWhatsApp(n){
    if (!n.telefono) return null;
    const text = encodeURIComponent(
`Hola ${n.nombre}. Te avisamos que la clase del ${formatearFecha(n.fecha)} a las ${n.hora} con ${n.profesor} fue cancelada (${n.motivo}). Disculpas. Podés reprogramar respondiendo a este mensaje. — Hípico Sunchales`);
    const phone = (n.telefono||"").replace(/\D/g,''); // normalización simple
    return `https://wa.me/${phone}?text=${text}`;
  }

  function renderNotifs(){
    const arr = getNotifs();
    notifsWrap.innerHTML = "";
    if (!arr.length){ sinNotifs.style.display="block"; return; }
    sinNotifs.style.display="none";
    arr.forEach((n, idx)=>{
      const li = document.createElement("div");
      li.className = "list";
      const item = document.createElement("div");
      item.className = "list-item";
      item.style = "display:flex; justify-content:space-between; align-items:center; gap:10px; width:100%; background:transparent; border:none; padding:0;";
      item.innerHTML = `
        <span>
          <strong>${n.nombre}</strong> — ${n.profesor}<br/>
          ${formatearFecha(n.fecha)} · ${n.hora} · Caballo: ${n.caballo||"(s/n)"}<br/>
          <span class="muted">Origen: ${n.origen||"—"} ${n.telefono ? " · 📱 "+n.telefono : " · ⚠️ sin teléfono"}</span>
        </span>
      `;
      const actions = document.createElement("span");
      actions.style = "display:flex; gap:8px;";
      const wa = buildWhatsApp(n);
      if (wa){ const a=document.createElement("a"); a.href=wa; a.target="_blank"; a.rel="noopener"; a.className="btn pill"; a.textContent="WhatsApp"; actions.appendChild(a); }
      const done = document.createElement("button"); done.className="btn subtle"; done.textContent="Marcar enviada";
      done.addEventListener("click", ()=>{
        const list = getNotifs(); list.splice(idx,1); setNotifs(list); renderNotifs(); toast("Notificación marcada como enviada ✅","exito");
      });
      actions.appendChild(done);
      item.appendChild(actions);
      li.appendChild(item);
      notifsWrap.appendChild(li);
    });
  }

  btnExportarNotifs.addEventListener("click", ()=>{
    const arr = getNotifs(); if (!arr.length) return toast("No hay notificaciones para exportar","error");
    const head=["Nombre","Profesor","Fecha","Hora","Caballo","Telefono","Motivo","Origen"];
    const rows=arr.map(n=>[n.nombre,n.profesor,formatearFecha(n.fecha),n.hora,n.caballo||"",n.telefono||"",n.motivo||"",n.origen||""]);
    const esc = (v)=>{ const s=String(v??""); return /[",;\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s; };
    const csv=[head,...rows].map(r=>r.map(esc).join(";")).join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
    const a=document.createElement("a"); const d=new Date(); const stamp=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    a.href=url; a.download=`notificaciones_${stamp}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    toast("CSV de notificaciones exportado ✅","exito");
  });

  btnVaciarNotifs.addEventListener("click", ()=>{
    if (!confirm("¿Vaciar la lista de notificaciones pendientes?")) return;
    setNotifs([]); renderNotifs(); toast("Lista de notificaciones vaciada ✅","exito");
  });

  // ===== CSV / VACIAR =====
  btnExportarCSV.addEventListener("click", ()=>{
    const t = getTurnos().filter(pasaFiltros);
    if (!t.length) return toast("No hay turnos para exportar","error");
    t.sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
    const head=["Alumno","Profesor","Caballo","Fecha","Hora inicio","Hora fin","Telefono"];
    const rows=t.map(x=>{ const s=toDateTime(x.fecha,x.hora), e=addMinutes(s,CLASS_MINUTES); return [x.nombre,x.profesor,x.caballo||"",formatearFecha(x.fecha),fmtHora(s),fmtHora(e),x.telefono||""]; });
    const esc = (v)=>{ const s=String(v??""); return /[",;\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s; };
    const csv=[head,...rows].map(r=>r.map(esc).join(";")).join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
    const a=document.createElement("a"); const d=new Date(); const stamp=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    a.href=url; a.download=`turnos_filtrados_${stamp}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    toast("CSV exportado ✅","exito");
  });

  btnVaciarTodo.addEventListener("click", ()=>{
    if (!confirm("¿Eliminar TODOS los turnos y restaurar caballos por defecto?")) return;
    setTurnos([]); setCaballos(DEFAULT_HORSES.slice());
    renderAdminTable(); renderCaballosUI();
    toast("Todo vaciado y caballos restaurados ✅","exito");
  });

  // ===== Reglas (respetan bloqueos/ausencias/horarios) =====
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

  btnProgramarRegla.addEventListener("click", ()=>{
    const profesor = rrProfesor.value;
    const alumno = rrAlumno.value.trim();
    const dia = parseInt(rrDia.value, 10);    // 1..6
    const hora = rrHora.value;
    const desde = rrDesde.value;
    const hasta = rrHasta.value;
    const caballoSel = rrCaballo.value;       // "", RANDOM_VALUE, o nombre

    if (!alumno || !hora || !desde || !hasta) { toast("Completá alumno, hora, desde y hasta.","error"); return; }

    const mins = parseHM(hora);
    const inMorning = mins >= 480 && mins <= 690;    // 08:00–11:30
    const inAfternoon = mins >= 960 && mins <= 1170; // 16:00–19:30
    if (dia === 6 && !inMorning) { toast("Sábado: solo 08:00–12:00 (últ. inicio 11:30).","error"); return; }
    if (dia >= 1 && dia <= 5 && !(inMorning || inAfternoon)) { toast("Lun–Vie: 08–12 (≤11:30) o 16–20 (≤19:30).","error"); return; }

    const dDesde = new Date(desde);
    const dHasta = new Date(hasta);
    if (dHasta < dDesde) { toast("Rango inválido: 'Hasta' < 'Desde'.","error"); return; }

    let turnos = getTurnos();
    let creados = 0, saltados = 0;

    const tryPickHorse = (fecha) => {
      if (caballoSel === "") return ""; // sin asignar
      if (caballoSel === RANDOM_VALUE){
        const horses = getCaballos();
        const free = horses.filter(x => !horseConflict(turnos, x, fecha, hora));
        return free.length ? free[Math.floor(Math.random()*free.length)] : null;
      }
      return caballoSel; // nombre fijo
    };

    const aus = getAusencias(); // respetar ausencias
    for (let d = new Date(desde); d <= dHasta; d.setDate(d.getDate()+1)) {
      const fecha = toYMD(d);
      if (d.getDay() !== dia) continue;
      if (getBloqueos().includes(fecha)) { saltados++; continue; }
      if (aus.some(a=>a.fecha===fecha && a.profesor===profesor)) { saltados++; continue; }
      if (!isWithinAllowedWindow(fecha, hora)) { saltados++; continue; }
      if (isSaturday(fecha) && parseHM(hora)>690) { saltados++; continue; }
      if (isPastSlot(fecha, hora)) { saltados++; continue; }

      let caballo = tryPickHorse(fecha);
      if (caballoSel === RANDOM_VALUE && !caballo) { saltados++; continue; }

      if (horseConflict(turnos, caballo, fecha, hora)) { saltados++; continue; }
      if (professorCapacityFull(turnos, profesor, fecha, hora)) { saltados++; continue; }
      if (studentOverlap(turnos, alumno, fecha, hora)) { saltados++; continue; }

      const turno = {
        id: Date.now() + Math.floor(Math.random()*100000),
        nombre: alumno,
        caballo: caballo || "",
        profesor,
        fecha,
        hora,
        telefono: "" // puede quedar vacío si lo programa el admin
      };
      turnos.push(turno);
      creados++;
    }

    setTurnos(turnos);
    renderAdminTable();
    toast(`Regla aplicada: ${creados} turno(s) creado(s), ${saltados} saltado(s).`,"exito");
  });

  // Init controles
  actualizarControlesFecha();
  function actualizarControlesFecha() {
    const tipo = filtroTipoFecha.value;
    filtroDia.style.display = (tipo === "dia") ? "" : "none";
    filtroSemana.style.display = (tipo === "semana") ? "" : "none";
    filtroMes.style.display = (tipo === "mes") ? "" : "none";
  }
});
