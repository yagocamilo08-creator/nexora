// Desenho do hero: livro aberto sob um transferidor, com uma figura para cada matéria dos atalhos da tela inicial.
// Traço em currentColor e destaque em --primary, para acompanhar os temas claro e escuro.
type Point = [number, number];
const n = (v: number) => v.toFixed(1);
const path = (points: Point[]) => "M" + points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L");

const CENTER: Point = [300, 405];
const polar = (radius: number, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  return [CENTER[0] + radius * Math.cos(a), CENTER[1] - radius * Math.sin(a)];
};
const ticks = (major: boolean) =>
  Array.from({ length: 91 }, (_, i) => i * 2)
    .filter((deg) => (deg % 10 === 0) === major)
    .map((deg) => path([polar(265, deg), polar(major ? 245 : 257, deg)]))
    .join("");
const MAJOR_TICKS = ticks(true);
const MINOR_TICKS = ticks(false);

// Página esquerda: curvas de Bézier das bordas de cima e de baixo, da lombada para fora. A direita é o espelho.
const TOP: Point[] = [[300, 452], [255, 418], [150, 414], [84, 434]];
const BOTTOM: Point[] = [[300, 548], [245, 512], [130, 508], [54, 530]];
const bezier = (p: Point[], t: number, axis: 0 | 1) =>
  (1 - t) ** 3 * p[0][axis] + 3 * (1 - t) ** 2 * t * p[1][axis] + 3 * (1 - t) * t * t * p[2][axis] + t ** 3 * p[3][axis];
/** Ponto da página: t vai da lombada à borda, v vai do topo à base. */
const onPage = (t: number, v: number): Point => {
  const at = (axis: 0 | 1) => bezier(TOP, t, axis) * (1 - v) + bezier(BOTTOM, t, axis) * v;
  return [at(0), at(1)];
};
const pageLine = (v: number, end: number) =>
  path(Array.from({ length: 19 }, (_, i) => onPage(0.14 + ((end - 0.14) * i) / 18, v)));
const TEXT_LINES = [[0.16, 0.9], [0.3, 0.9], [0.44, 0.8], [0.58, 0.9], [0.72, 0.9], [0.86, 0.55]]
  .map(([v, end]) => pageLine(v, end)).join("");
const GRAPH_LINES = [0.16, 0.52, 0.86].map((v) => pageLine(v, 0.88)).join("");
const WAVE = path(Array.from({ length: 41 }, (_, i) =>
  onPage(0.16 + (0.7 * i) / 40, 0.52 - 0.2 * Math.sin((i / 40) * Math.PI * 3))));

function Page({ children }: { children: React.ReactNode }) {
  return (
    <>
      <path d="M300 452C255 418 150 414 84 434L54 530C130 508 245 512 300 548Z" fill="var(--bg)" />
      <path d="M54 530L52 537C130 515 245 519 300 555M52 537L50 544C130 522 245 526 300 562" strokeOpacity=".5" />
      {children}
    </>
  );
}

export function StudyIllustration() {
  return (
    <svg
      viewBox="25 115 550 455" className="study-art" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"
    >
      {/* Transferidor */}
      <path d="M35 405A265 265 0 0 1 565 405M35 405H68M532 405H565" strokeOpacity=".6" />
      <path d="M68 405A232 232 0 0 1 532 405" strokeOpacity=".35" />
      <path d={MAJOR_TICKS} strokeOpacity=".65" />
      <path d={MINOR_TICKS} strokeOpacity=".35" />
      <g fill="currentColor" fillOpacity=".6" stroke="none" fontSize="11" textAnchor="middle">
        {[30, 60, 90, 120, 150].map((deg) => {
          const [x, y] = polar(219, deg);
          return <text key={deg} x={n(x)} y={n(y + 4)}>{deg}°</text>;
        })}
      </g>

      {/* Livro */}
      <Page><path d={TEXT_LINES} strokeOpacity=".4" /></Page>
      <g transform="translate(600 0) scale(-1 1)">
        <Page>
          <path d={GRAPH_LINES} strokeOpacity=".4" />
          <path d={WAVE} stroke="var(--primary)" strokeWidth="2" />
        </Page>
      </g>
      <path d="M300 452V562" />

      <g strokeWidth="1.5" strokeOpacity=".9">
        {/* Matemática */}
        <g transform="translate(130 362) scale(.85)">
          <path d="M-34 26H34L-34 -26ZM-34 17H-25V26" />
          <g fill="currentColor" stroke="none" fontSize="14" fontStyle="italic" fontFamily="Georgia, serif">
            <text x="-45" y="4">a</text><text x="-3" y="42">b</text><text x="7" y="-6">c</text>
          </g>
        </g>
        {/* Programação */}
        <path transform="translate(300 358) scale(.9)" d="M-20 -15L-36 0L-20 15M20 -15L36 0L20 15M7 -21L-7 21" />
        {/* Física */}
        <g transform="translate(300 256)">
          {[30, 90, 150].map((deg) => <ellipse key={deg} rx="42" ry="15" transform={`rotate(${deg})`} />)}
          <circle r="6" fill="var(--primary)" stroke="none" />
          <g fill="currentColor" stroke="none">
            <circle cx="36" cy="21" r="3" /><circle cx="-36" cy="21" r="3" /><circle cy="-42" r="3" />
          </g>
        </g>
        {/* Química (fenol) */}
        <g transform="translate(182 280)">
          <path d="M0 -26L22.5 -13V13L0 26L-22.5 13V-13ZM0 -20L17.3 -10M17.3 10L0 20M-17.3 10V-10M22.5 -13L32.9 -19" />
          <text x="38" y="-17" fontSize="13" fill="currentColor" stroke="none">OH</text>
        </g>
        {/* Biologia */}
        <g transform="translate(410 275) scale(.85)">
          <path d="M0 40C-30 18 -28 -18 0 -42C28 -18 30 18 0 40ZM0 52V-42" />
          <path d="M-14 8L0 26L14 8M-20 -7L0 13L20 -7M-20 -20L0 0L20 -20M-14 -30L0 -14L14 -30" strokeOpacity=".6" />
        </g>
        {/* História */}
        <g transform="translate(470 360) scale(.85)">
          <path d="M-28 -38H28V-31H-28ZM-22 -31L-17 -23H17L22 -31M-20 30H20V36H-20ZM-27 36H27V43H-27ZM-15 -23L-16 30M15 -23L16 30" />
          <path d="M-7.5 -23L-8 30M0 -23V30M7.5 -23L8 30" strokeOpacity=".55" />
        </g>
      </g>
    </svg>
  );
}
