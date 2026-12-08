/* =============================================================================
   ATLAS · Red y seguridad Fortinet — datos de la demo
   Fuente: BOM del proyecto (16 líneas) y diagrama draw.io de topología
   (4 zonas, 13 nodos, 13 enlaces, 5 riesgos). Ver README para trazabilidad.
   ========================================================================== */

const META = {
  nombre: "Atlas",
  lema: "Mapa vivo de red y seguridad",
  escenario: "Referencia 1",
  version: "1.0",
  fecha: "2026-12-01",
};

const ZONAS = [
  {
    id: "zn_int",
    nombre: "Internet y servicios en nube",
    corto: "Internet",
    color: "#2563d8",
    x: 40, y: 36, w: 1200, h: 128,
  },
  {
    id: "zn_per",
    nombre: "Perímetro",
    corto: "Perímetro",
    color: "#b4501c",
    x: 260, y: 188, w: 690, h: 112,
  },
  {
    id: "zn_nuc",
    nombre: "Núcleo",
    corto: "Núcleo",
    color: "#7a55d6",
    x: 300, y: 324, w: 630, h: 112,
  },
  {
    id: "zn_lan",
    nombre: "LAN y Wi-Fi",
    corto: "LAN y Wi-Fi",
    color: "#0b7d70",
    x: 170, y: 460, w: 900, h: 330,
  },
];

const NODOS = [
  {
    id: "isp", zona: "zn_int", icono: "router", x: 150, y: 110,
    nombre: "ISP fibra", rol: "Enlace único de salida a Internet",
    ficha: [["Rol", "Salida a Internet"], ["Enlaces", "Uno, sin respaldo"]],
    riesgo: "R1",
  },
  {
    id: "internet", zona: "zn_int", icono: "globo", x: 450, y: 110,
    nombre: "Internet", rol: "Tráfico público que entra y sale del sitio",
    ficha: [["Rol", "Red pública"], ["Control", "En el perímetro"]],
  },
  {
    id: "fortiguard", zona: "zn_int", icono: "nube", x: 760, y: 110,
    nombre: "FortiGuard", rol: "Firmas y ratings para los controles del perímetro",
    ficha: [["Rol", "Servicio de firmas"], ["Consume", "Perímetro"]],
  },
  {
    id: "forticloud", zona: "zn_int", icono: "nube", x: 1060, y: 110,
    nombre: "FortiCloud", rol: "Activación y administración de licencias",
    ficha: [["Rol", "Gestión de licencias"], ["Consume", "Perímetro y acceso"]],
  },
  {
    id: "fw1", zona: "zn_per", icono: "escudo", x: 430, y: 258,
    nombre: "FortiGate 120G", rol: "Nodo activo: inspecciona, decide la ruta y registra la sesión",
    ficha: [
      ["Rol", "Perímetro activo"],
      ["Interfaces", "18×GE · 8×SFP · 4×10GE"],
      ["Suscripción", "3 años FortiCare Premium + Enterprise Protection"],
    ],
  },
  {
    id: "fw2", zona: "zn_per", icono: "escudo", x: 770, y: 258,
    nombre: "FortiGate 120G · HA", rol: "Nodo pasivo del par: sostiene la sesión si el activo falla",
    ficha: [["Rol", "Perímetro en espera"], ["Alta disponibilidad", "Par con el nodo activo"]],
  },
  {
    id: "core1", zona: "zn_nuc", icono: "switch", x: 440, y: 394,
    nombre: "FortiSwitch 1024E", rol: "Núcleo de fibra: agregación de los enlaces de acceso",
    ficha: [
      ["Capa", "Núcleo"],
      ["Puertos", "24×GE/10GE SFP/SFP+ · 2×100GE"],
      ["Unidades", "2 equipos"],
    ],
  },
  {
    id: "core2", zona: "zn_nuc", icono: "switch", x: 790, y: 394,
    nombre: "FortiSwitch 1024E", rol: "Segundo nodo del núcleo: camino alterno de agregación",
    ficha: [
      ["Capa", "Núcleo"],
      ["Puertos", "24×GE/10GE SFP/SFP+ · 2×100GE"],
      ["Unidades", "2 equipos"],
    ],
  },
  {
    id: "sw_poe", zona: "zn_lan", icono: "switch", x: 320, y: 536,
    nombre: "FortiSwitch 124G-FPOE", rol: "Acceso multigigabit con PoE para puntos de acceso",
    ficha: [
      ["Capa", "Acceso"],
      ["Puertos", "24×2.5G · 6×10G SFP+"],
      ["PoE", "Hasta 780 W"],
      ["Unidades", "4 equipos"],
    ],
    riesgo: "R4",
  },
  {
    id: "sw_acc", zona: "zn_lan", icono: "switch", x: 760, y: 536,
    nombre: "FortiSwitch 124F", rol: "Acceso de 1G para puestos de trabajo",
    ficha: [
      ["Capa", "Acceso"],
      ["Puertos", "24×1G · 4×10G SFP+"],
      ["Unidades", "6 equipos"],
    ],
    riesgo: "R2",
  },
  {
    id: "usuarios", zona: "zn_lan", icono: "usuarios", x: 320, y: 680,
    nombre: "Puestos de trabajo", rol: "Usuarios de la LAN (VLAN 10)",
    ficha: [["Rol", "Usuario interno"], ["Segmento", "VLAN 10"]],
  },
  {
    id: "ap243", zona: "zn_lan", icono: "ap", x: 620, y: 680,
    nombre: "FortiAP 243K", rol: "Puntos de acceso Wi-Fi 7 con antenas externas",
    ficha: [
      ["Radio", "Wi-Fi 7 tri-banda"],
      ["Unidades", "9 puntos de acceso"],
      ["Antenas", "Externas"],
    ],
    riesgo: "R5",
  },
  {
    id: "ap231", zona: "zn_lan", icono: "ap", x: 900, y: 680,
    nombre: "FortiAP 231K", rol: "Puntos de acceso Wi-Fi 7 con antenas internas",
    ficha: [
      ["Radio", "Wi-Fi 7 tri-banda"],
      ["Unidades", "2 puntos de acceso"],
      ["Antenas", "Internas"],
    ],
  },
];

const ENLACES = [
  { de: "isp", a: "fw1", tipo: "wan", etiqueta: "Fibra" },
  { de: "internet", a: "fw1", tipo: "internet", etiqueta: "Salida NAT" },
  { de: "fw1", a: "fw2", tipo: "trunk", etiqueta: "HA" },
  { de: "fw1", a: "fortiguard", tipo: "nube", etiqueta: "Firmas y ratings" },
  { de: "fw1", a: "forticloud", tipo: "nube", etiqueta: "Licencias" },
  { de: "fw1", a: "core1", tipo: "trunk", etiqueta: "FortiLink 10G" },
  { de: "fw2", a: "core2", tipo: "trunk", etiqueta: "FortiLink 10G" },
  { de: "core1", a: "core2", tipo: "trunk", etiqueta: "100G" },
  { de: "core1", a: "sw_poe", tipo: "trunk", etiqueta: "10G fibra" },
  { de: "core2", a: "sw_acc", tipo: "trunk", etiqueta: "10G fibra" },
  { de: "sw_poe", a: "usuarios", tipo: "lan", etiqueta: "VLAN 10" },
  { de: "sw_acc", a: "ap243", tipo: "lan", etiqueta: "PoE 802.3bt" },
  { de: "sw_acc", a: "ap231", tipo: "lan", etiqueta: "PoE + GPI" },
];

const TIPOS_ENLACE = {
  wan: { nombre: "WAN / ISP", color: "#b4501c" },
  internet: { nombre: "Salida a Internet", color: "#2563d8" },
  trunk: { nombre: "Troncal / FortiLink", color: "#7a55d6" },
  nube: { nombre: "Servicio en nube", color: "#0f8fc0" },
  lan: { nombre: "Acceso / PoE", color: "#0b7d70" },
};

const RIESGOS = [
  {
    id: "R1", titulo: "Un solo proveedor de Internet",
    texto: "El enlace del ISP no tiene respaldo: su caída deja el sitio sin salida y sin VPN.",
    nodos: ["isp"],
  },
  {
    id: "R2", titulo: "Acceso sin NAC ni 802.1X",
    texto: "El acceso de usuarios no tiene control de identidad; la segmentación depende de la VLAN.",
    nodos: ["sw_acc"],
  },
  {
    id: "R3", titulo: "Registro sin analizador central",
    texto: "El BOM no incluye un analizador de registros: la retención queda en el propio firewall.",
    nodos: ["fw1"],
  },
  {
    id: "R4", titulo: "Cinco inyectores para once AP",
    texto: "El BOM trae 2 GPI-130 y 3 GPI-145; los demás puntos de acceso toman PoE del conmutador.",
    nodos: ["sw_poe"],
  },
  {
    id: "R5", titulo: "Banda de 6 GHz sujeta a regulación",
    texto: "La operación en 6 GHz depende de la aprobación regulatoria local del sitio.",
    nodos: ["ap243"],
  },
];

const BOM = [
  { n: 1, equipo: "FortiGate 120G (bundle 3 años)", sku: "FG-120G-BDL-809-36", desc: "Firewall NGFW 1 RU: 18×GE RJ45, 8×GE SFP, 4×10GE SFP+. Incluye 3 años de FortiCare Premium y FortiGuard Enterprise Protection", cant: 2, tipo: "hardware" },
  { n: 2, equipo: "FortiSwitch 1024E", sku: "FS-1024E", desc: "Conmutador L2/L3: 24×GE/10GE SFP/SFP+ y 2×100GE QSFP28, fuentes AC redundantes", cant: 2, tipo: "hardware" },
  { n: 3, equipo: "FortiCare Premium 3 años · FS-1024E", sku: "FC-10-S1E24-247-02-36", desc: "Soporte FortiCare Premium por 3 años", cant: 2, tipo: "servicio" },
  { n: 4, equipo: "FortiSwitch 124G-FPOE", sku: "FS-124G-FPOE", desc: "Conmutador L2 PoE: 24×2.5G (8×802.3bt 90 W y 16×802.3af/at), 6×10G SFP+ y 780 W", cant: 4, tipo: "hardware" },
  { n: 5, equipo: "FortiCare Premium 3 años · FS-124G-FPOE", sku: "FC-10-S24GF-247-02-36", desc: "Soporte FortiCare Premium por 3 años", cant: 4, tipo: "servicio" },
  { n: 6, equipo: "FortiSwitch 124F", sku: "FS-124F", desc: "Conmutador L2: 24×1G RJ45 y 4×10G SFP+, sin ventilador", cant: 6, tipo: "hardware" },
  { n: 7, equipo: "FortiCare Premium 3 años · FS-124F", sku: "FC-10-S124N-247-02-36", desc: "Soporte FortiCare Premium por 3 años", cant: 6, tipo: "servicio" },
  { n: 8, equipo: "Transceptor 10GE SFP+ SR", sku: "FN-TRAN-SFP+SR", desc: "10GE SFP+ de corto alcance: 300 m, LC, fibra multimodo 850 nm", cant: 34, tipo: "optica" },
  { n: 9, equipo: "FortiAP 243K", sku: "FAP-243K-A", desc: "Punto de acceso Wi-Fi 7 tri-banda 2+2+2, 4 radios, antenas externas, puertos de 10G y 1G", cant: 9, tipo: "hardware" },
  { n: 10, equipo: "FortiCare Premium 3 años · FAP-243K", sku: "FC-10-P243K-247-02-36", desc: "Soporte FortiCare Premium por 3 años", cant: 9, tipo: "servicio" },
  { n: 11, equipo: "FortiAP 231K", sku: "FAP-231K-A", desc: "Punto de acceso Wi-Fi 7 tri-banda 2+2+2, 3 radios, antenas internas, puerto de 2.5G", cant: 2, tipo: "hardware" },
  { n: 12, equipo: "FortiCare Premium 3 años · FAP-231K", sku: "FC-10-P231K-247-02-36", desc: "Soporte FortiCare Premium por 3 años", cant: 2, tipo: "servicio" },
  { n: 13, equipo: "Inyector PoE GPI-130", sku: "GPI-130", desc: "Inyector PoE de 1 puerto GE, 802.3at, hasta 30 W", cant: 2, tipo: "optica" },
  { n: 14, equipo: "Inyector PoE GPI-145", sku: "GPI-145", desc: "Inyector PoE de 1 puerto 10G/2.5G, 802.3bt, hasta 60 W", cant: 3, tipo: "optica" },
  { n: 15, equipo: "Cable DAC SFP+ de 1 m", sku: "FN-CABLE-SFP+1", desc: "Cable DAC pasivo 10GE SFP+ de 1 m, transceptores incluidos", cant: 2, tipo: "optica" },
  { n: 16, equipo: "Cable DAC SFP+ de 3 m", sku: "FN-CABLE-SFP+3", desc: "Cable DAC pasivo 10GE SFP+ de 3 m, transceptores incluidos", cant: 6, tipo: "optica" },
];

const FILTROS = [
  { id: "todo", nombre: "Todo el mapa", nodos: null },
  { id: "perimetro", nombre: "Perímetro", nodos: ["isp", "internet", "fortiguard", "forticloud", "fw1", "fw2"] },
  { id: "nucleo", nombre: "Núcleo", nodos: ["fw1", "fw2", "core1", "core2"] },
  { id: "acceso", nombre: "Acceso y Wi-Fi", nodos: ["core1", "core2", "sw_poe", "sw_acc", "usuarios", "ap243", "ap231"] },
  { id: "riesgos", nombre: "Riesgos", nodos: ["isp", "fw1", "sw_acc", "sw_poe", "ap243"] },
];

/* Remediation plan: same five risks, with the action and the mandatory elements.
   Source: BOM (16 lines) and the topology diagram (4 zones, 13 nodes). */
const REMEDIACION = [
  {
    id: "R1",
    titulo: "Un solo proveedor de Internet",
    causa: "El enlace del ISP no tiene respaldo: su caída deja el sitio sin salida y sin VPN.",
    impacto: "Alto",
    prioridad: "Alta",
    accion: "Contratar un segundo enlace WAN con otro proveedor y publicarlo en el FortiGate como miembro alterno de la ruta por defecto, con health-check y conmutación automática.",
    solucion: "Dos rutas activas: si la primaria cae, el tráfico sale por la secundaria sin intervención manual y regresa sola al restablecerse.",
    elementos: [
      "Segundo enlace WAN (proveedor distinto, IP pública y bloque de direcciones)",
      "Interfaz y política de SD-WAN o rutas estáticas con health-check en el FortiGate",
      "Monitoreo del estado de ambos enlaces",
      "Modelo y SKU del segundo enlace: por confirmar"
    ],
    criterio: "Prueba de caída del enlace primario: el sitio sigue navegando y la VPN se restablece sin tocar el equipo.",
    nodos: ["isp"],
    chip: "2.º enlace WAN"
  },
  {
    id: "R2",
    titulo: "Acceso sin NAC ni 802.1X",
    causa: "El acceso de usuarios no tiene control de identidad; la segmentación depende de la VLAN y del puerto.",
    impacto: "Medio",
    prioridad: "Media",
    accion: "Habilitar 802.1X en los puertos de acceso con un servidor de identidad (RADIUS) y perfilar el acceso por usuario o dispositivo; el puerto sin autenticar queda en una VLAN de cuarentena.",
    solucion: "Cada puerto pide identidad antes de dar red: lo que no se autentica no llega a la VLAN de usuarios.",
    elementos: [
      "Servidor RADIUS o FortiAuthenticator (modelo por confirmar)",
      "802.1X configurado en los FortiSwitch 124F y 124G-FPOE",
      "VLAN de cuarentena y política de excepción para impresoras y equipos sin cliente",
      "Inventario de dispositivos del sitio"
    ],
    criterio: "Un equipo sin credenciales no obtiene dirección en la VLAN 10 y cae en cuarentena.",
    nodos: ["sw_acc"],
    chip: "802.1X + NAC"
  },
  {
    id: "R3",
    titulo: "Registro sin analizador central",
    causa: "El BOM no incluye un analizador: la retención de registros queda en el propio firewall.",
    impacto: "Medio",
    prioridad: "Media",
    accion: "Definir destino y retención de registros y añadir un colector central: FortiAnalyzer para los equipos Fortinet, o syslog externo si el cliente ya tiene plataforma.",
    solucion: "Los registros del perímetro, el núcleo y el acceso se concentran en un solo destino con retención definida y consulta por evento.",
    elementos: [
      "FortiAnalyzer (familia; modelo y SKU por confirmar) o servidor syslog del cliente",
      "Política de retención acordada con el cliente (plazo por confirmar)",
      "Registro habilitado en FortiGate y en los FortiSwitch",
      "Sincronización de hora (NTP) en todos los equipos"
    ],
    criterio: "Se consulta una sesión de una fecha anterior desde un único destino y coincide con el registro del equipo.",
    nodos: ["fw1"],
    chip: "Registro central"
  },
  {
    id: "R4",
    titulo: "Cinco inyectores para once AP",
    causa: "El BOM trae 2 GPI-130 y 3 GPI-145; los demás puntos de acceso tendrían que tomar PoE del conmutador.",
    impacto: "Bajo",
    prioridad: "Baja",
    accion: "Confirmar en el levantamiento qué AP quedan lejos de un puerto PoE y completar la lista: seis inyectores adicionales, o declarar por escrito que el resto se alimenta del 124G-FPOE.",
    solucion: "Cada punto de acceso tiene una fuente definida y documentada: por inyector o por puerto PoE del switch.",
    elementos: [
      "Conteo definitivo de AP por ubicación",
      "Inyectores adicionales GPI-130 o GPI-145 según el puerto del AP (cantidad por confirmar)",
      "Cálculo de carga PoE del 124G-FPOE",
      "Acta con la decisión de alimentación por AP"
    ],
    criterio: "Los once AP encienden con su fuente declarada y la carga PoE del switch queda dentro de su presupuesto.",
    nodos: ["sw_poe"],
    chip: "Fuente por AP"
  },
  {
    id: "R5",
    titulo: "Banda de 6 GHz sujeta a regulación",
    causa: "La operación en 6 GHz depende de la aprobación regulatoria local del sitio.",
    impacto: "Bajo",
    prioridad: "Baja",
    accion: "Verificar la habilitación de 6 GHz para la ubicación del sitio y dejar el perfil de radio preparado para activarla cuando esté aprobada.",
    solucion: "El diseño Wi-Fi 7 no depende de 6 GHz para operar: si la banda no está habilitada, los AP siguen dando servicio en 2,4 y 5 GHz.",
    elementos: [
      "Confirmación regulatoria para la ubicación (por confirmar)",
      "Perfil de radio con 6 GHz deshabilitado por defecto",
      "Plan de canales para 2,4 y 5 GHz",
      "Prueba de cobertura en sitio"
    ],
    criterio: "Los AP operan con el perfil aprobado y la cobertura se valida con medición en las áreas críticas.",
    nodos: ["ap243"],
    chip: "6 GHz validado"
  }
];

/* Exportación global: la demo funciona también abriendo index.html sin servidor. */
window.ATLAS = { META, ZONAS, NODOS, ENLACES, TIPOS_ENLACE, RIESGOS, BOM, FILTROS, REMEDIACION };