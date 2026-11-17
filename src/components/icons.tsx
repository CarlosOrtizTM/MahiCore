// Set de iconos de trazo (24x24). Sin dependencias externas.
const RUTAS = {
  dashboard: ["M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"],
  equipos: ["M5 4h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 13h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zM7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"],
  ubicaciones: ["M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
  responsables: ["M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 16.5a3.2 3.2 0 0 1 6 0M14.5 10h3.5M14.5 14h3.5"],
  usuarios: ["M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a4 4 0 0 0-3-3.9M16 5.1a3 3 0 0 1 0 5.8"],
  boveda: ["M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8 11V8a4 4 0 0 1 8 0v3M12 15v2"],
  sedes: ["M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M14 9h5a1 1 0 0 1 1 1v11M2 21h20M8 8h2M8 12h2M8 16h2"],
  rack: ["M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 8h8M8 12h8M8 16h4"],
  puertos: ["M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0V7zM12 16v5"],
  enlaces: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"],
  editar: ["M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"],
  eliminar: ["M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"],
  ruta: ["M3 11l18-8-8 18-2-8-8-2z"],
  mapa: ["M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"],
  pisos: ["M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"],
  sala: ["M4 5h16v14H4zM4 10h16M10 10v9"],
  externo: ["M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"],
  eq_switch: ["M4 8h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM6 12h.01M10 12h.01M14 12h.01M18 12h.01"],
  eq_router: ["M4 14h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM7 14V6M17 14V6M6.5 17h.01M10.5 17h.01"],
  eq_firewall: ["M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3zM8.5 10h7M8.5 13.5h7"],
  eq_camara: ["M4 7h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM16 11l6-3v8l-6-3zM9 12h.01"],
  eq_access_point: ["M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01M2 9a14.5 14.5 0 0 1 20 0"],
  eq_servidor: ["M4 3h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM4 10h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM4 17h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1zM7 6h.01M7 13h.01M7 18.5h.01"],
  eq_patch_panel: ["M3 5h18v7H3zM6.5 8.5h.01M9.5 8.5h.01M12.5 8.5h.01M15.5 8.5h.01M18.5 8.5h.01M7 12v3c0 2.5 2 3 2 6M17 12v3c0 2.5-2 3-2 6"],
  eq_otro: ["M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"],
  flecha: ["M5 12h14M13 6l6 6-6 6"],
  vacio: ["M3 13l2.5-7a2 2 0 0 1 1.9-1.3h9.2a2 2 0 0 1 1.9 1.3L21 13M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5M3 13h5l1 2h6l1-2h5"],
} as const;

export type NombreIcono = keyof typeof RUTAS;

export function Icono({ nombre, className = "h-5 w-5" }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {RUTAS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
